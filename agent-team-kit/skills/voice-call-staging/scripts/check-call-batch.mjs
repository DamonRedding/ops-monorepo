#!/usr/bin/env node
/**
 * check-call-batch: a deterministic gate that runs before any outbound AI-voice call batch can be dispatched.
 *
 * It checks every row of a proposed batch against the consent ledger, the do-not-call list, prior attempts,
 * the calling window in the callee's local time, and the approved scripts and purposes. It prints a report,
 * the batch's SHA-256 and the config's SHA-256. The owner approves both hashes, so the batch dialed is the
 * batch approved, checked under the rules approved. dispatch-batch.mjs re-runs this check at dial time.
 *
 * v3 keeps every v2 rule and only adds failures:
 *  - fixes where v2's code was looser than v2's own rules (found by the v3 merge round table, MERGE-009):
 *    one revocation now blocks the number even if another consent row exists, unless consent was captured
 *    again after it; consent must match the contact_id too and carry source, evidence and captured_at;
 *    attempts after a backdated scheduled_at still count; a missing DNC file is an input error, not an
 *    empty list, and the DNC list must say when it was last synced; config.now is ignored on the CLI;
 *  - a floor: a value looser than v2's house rule (or outside the 08:00-21:00 federal solicitation window)
 *    is a config error unless counsel confirmed it;
 *  - optional stricter rules, active only when the config names them (allowed_country_codes,
 *    allowed_states + accepted_state_sources, max_consent_age_days, require_reason);
 *  - a provenance entry for every threshold, and --require-confirmed, which fails the batch if any rule in
 *    force rests on a value nobody qualified has confirmed (see references/thresholds.md);
 *  - --test-numbers (a test number in a real batch fails) and --pilot (a holdout-arm contact fails);
 *  - --self-test and --json.
 *
 * This enforces house rules. It is not legal advice. Have counsel confirm the config for your use case.
 *
 * Usage:
 *   node check-call-batch.mjs --batch voice/batches/B-007.csv --ledger voice/consent-ledger.csv \
 *     --dnc voice/dnc.txt --attempts voice/attempts.csv --config voice/voice-config.json \
 *     [--test-numbers voice/test-numbers.txt] [--pilot voice/pilot-design.md] [--require-confirmed] [--json]
 *   node check-call-batch.mjs --self-test
 * Exit 0 = every row passes; 1 = at least one row (or the provenance check) fails; 2 = bad input.
 * Zero dependencies. Node 18+.
 */
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((v) => v.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((v) => v.trim() !== "")) rows.push(row);
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
}

export function readList(text) {
  return new Set(text.split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith("#")));
}
/** The DNC list's "# synced: YYYY-MM-DD" header, as a Date, or null if absent. */
export function dncSyncedAt(text) {
  const m = /^#\s*synced:\s*(\S+)/im.exec(text);
  const d = m ? new Date(m[1]) : null;
  return d && !isNaN(d) ? d : null;
}
/** Deterministic pilot arm: "holdout" or "ai". Same contact_id + seed always gives the same arm. */
export function pilotArm(contactId, pilot) {
  if (!pilot) return "ai";
  const h = parseInt(createHash("sha256").update(`${pilot.assignment_seed}:${contactId}`).digest("hex").slice(0, 8), 16) / 0x100000000;
  return h < Number(pilot.holdout_share) ? "holdout" : "ai";
}

const E164 = /^\+[1-9]\d{7,14}$/;
const yes = (v) => /^(y|yes|true|1)$/i.test(v ?? "");
export const sha256 = (s) => createHash("sha256").update(s).digest("hex");

function localHM(date, tz) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(date);
  const h = parts.find((p) => p.type === "hour").value, m = parts.find((p) => p.type === "minute").value;
  return `${h}:${m}`;
}
function validTz(tz) {
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; }
}

/** Config keys that are thresholds or policy choices, and therefore need a provenance entry. */
export const ALWAYS_IN_FORCE = ["window", "max_attempts_24h", "max_attempts_30d", "written_consent_required_for", "dnc_max_age_days"];
export const THRESHOLD_KEYS = [
  ...ALWAYS_IN_FORCE,
  "allowed_country_codes", "allowed_states", "accepted_state_sources", "max_consent_age_days", "require_reason",
];
/** Provenance values that count as confirmed for --require-confirmed. Only counsel-confirmed: a "law" tag is
 * a pointer to the rule a value comes from, and an agent could write it on anything, so it still needs counsel. */
export const CONFIRMED = new Set(["counsel-confirmed"]);

/** Which threshold keys are in force for this config (v2 keys always are; v3 keys only if present). */
export function keysInForce(config) {
  return THRESHOLD_KEYS.filter((k) => ALWAYS_IN_FORCE.includes(k) || config[k] !== undefined);
}

/** v2's house rules are the floor. Returns config problems (not row failures): values looser than v2 that
 * counsel hasn't confirmed, and anything outside the federal 08:00-21:00 solicitation window regardless. */
export const V2_FLOOR = { window: { start: "09:00", end: "20:00" }, max_attempts_24h: 1, max_attempts_30d: 3, written_consent_required_for: ["marketing"], dnc_max_age_days: 31 };
export function floorProblems(config) {
  const out = [];
  const ok = (k) => config.provenance?.[k]?.source === "counsel-confirmed" && !!config.provenance?.[k]?.ref;
  const w = config.window ?? V2_FLOOR.window;
  if (!/^\d\d:\d\d$/.test(w.start ?? "") || !/^\d\d:\d\d$/.test(w.end ?? "") || w.start >= w.end) out.push("window must be HH:MM start < end");
  if (w.start < "08:00" || w.end > "21:00") out.push(`window ${w.start}-${w.end} is outside the federal 08:00-21:00 solicitation window (47 CFR 64.1200(c)(1)); no confirmation can widen that`);
  if ((w.start < V2_FLOOR.window.start || w.end > V2_FLOOR.window.end) && !ok("window")) out.push(`window ${w.start}-${w.end} is wider than v2's 09:00-20:00; loosening needs counsel-confirmed provenance`);
  for (const k of ["max_attempts_24h", "max_attempts_30d", "dnc_max_age_days"]) {
    if (config[k] !== undefined && (typeof config[k] !== "number" || config[k] < 0)) out.push(`${k} must be a non-negative number`);
    if ((config[k] ?? V2_FLOOR[k]) > V2_FLOOR[k] && !ok(k)) out.push(`${k} = ${config[k]} is looser than v2's ${V2_FLOOR[k]}; loosening needs counsel-confirmed provenance`);
  }
  const wf = config.written_consent_required_for ?? V2_FLOOR.written_consent_required_for;
  if (!wf.includes("marketing") && !ok("written_consent_required_for")) out.push("written_consent_required_for must include marketing unless counsel confirmed otherwise");
  return out;
}

/** Returns [{key, source, ref, confirmed}] for every threshold in force. */
export function provenanceReport(config) {
  const prov = config.provenance ?? {};
  return keysInForce(config).map((k) => {
    const p = prov[k] ?? {};
    const source = p.source ?? "unrecorded";
    return { key: k, source, ref: p.ref ?? "", confirmed: CONFIRMED.has(source) && !!p.ref };
  });
}

export function checkBatch({ batch, ledger, dnc, attempts, config, dncSynced, testNumbers = new Set(), pilot = null }) {
  const now = config.now ? new Date(config.now) : new Date();
  const dncMaxAge = config.dnc_max_age_days ?? V2_FLOOR.dnc_max_age_days;
  const win = config.window ?? { start: "09:00", end: "20:00" };
  const max24 = config.max_attempts_24h ?? 1;
  const max30 = config.max_attempts_30d ?? 3;
  const scripts = new Set(config.approved_scripts ?? []);
  const purposes = new Set(config.allowed_purposes ?? []);
  const writtenFor = new Set(config.written_consent_required_for ?? ["marketing"]);
  const countries = config.allowed_country_codes ? config.allowed_country_codes.map(String) : null;
  const states = config.allowed_states ? new Set(config.allowed_states) : null;
  const stateSources = config.accepted_state_sources ? new Set(config.accepted_state_sources) : null;
  const maxAgeDays = config.max_consent_age_days;
  const ledgerBy = new Map(), ledgerById = new Map();
  for (const e of ledger) {
    ledgerBy.set(e.phone, [...(ledgerBy.get(e.phone) ?? []), e]);
    if (e.contact_id) ledgerById.set(e.contact_id, [...(ledgerById.get(e.contact_id) ?? []), e]);
  }
  const seen = new Set();
  const results = [];

  for (const [i, r] of batch.entries()) {
    const fails = [], warns = [];
    const p = r.phone;
    if (!E164.test(p ?? "")) fails.push("phone is not E.164 (+15551234567)");
    if (seen.has(p)) fails.push("duplicate phone in batch");
    seen.add(p);
    if (dnc.has(p)) fails.push("on do-not-call list");
    // dncSynced: undefined = library caller didn't supply it; null = the list has no "# synced:" header.
    if (dncSynced === null) fails.push('DNC list has no "# synced: YYYY-MM-DD" line, so nobody can tell whether it is current');
    else if (dncSynced && r.call_type !== "informational" && (now - dncSynced) / 864e5 > dncMaxAge) fails.push(`DNC list last synced ${dncSynced.toISOString().slice(0, 10)}, more than dnc_max_age_days (${dncMaxAge}) ago`);
    if (testNumbers.has(p)) fails.push("this is an approved test number; it doesn't belong in a real batch");
    if (pilotArm(r.contact_id, pilot) === "holdout") fails.push("contact is in the pilot's holdout arm, which gets the existing non-AI process");
    if (!purposes.has(r.purpose)) fails.push(`purpose "${r.purpose}" is not in allowed_purposes`);
    if (!scripts.has(r.script_id)) fails.push(`script "${r.script_id}" is not in approved_scripts`);
    if (!["informational", "marketing"].includes(r.call_type)) fails.push('call_type must be "informational" or "marketing"');

    const when = r.scheduled_at ? new Date(r.scheduled_at) : null;
    const ref = when && !isNaN(when) ? when : now;

    // Every ledger row for this phone or this contact_id. A revocation anywhere covers all AI-voice calls
    // (v2 compliance.md), unless consent was captured again after the latest revocation.
    const related = [...new Set([...(ledgerBy.get(p) ?? []), ...(r.contact_id ? ledgerById.get(r.contact_id) ?? [] : [])])];
    const revokedAt = related.map((e) => e.revoked_at && new Date(e.revoked_at)).filter((d) => d && !isNaN(d));
    const lastRevoked = revokedAt.length ? new Date(Math.max(...revokedAt)) : null;
    const entries = related.filter((e) => e.phone === p && !e.revoked_at && (!e.contact_id || !r.contact_id || e.contact_id === r.contact_id));
    const covering = entries.filter((e) =>
      yes(e.covers_ai_voice) &&
      (e.purposes ?? "").split(";").map((s) => s.trim()).includes(r.purpose) &&
      (!writtenFor.has(r.call_type) || e.consent_type === "written") &&
      e.source && e.evidence && e.captured_at && !isNaN(new Date(e.captured_at)) &&
      (!lastRevoked || new Date(e.captured_at) > lastRevoked));
    const revoked = !!lastRevoked;
    if (!covering.length) {
      if (revoked) fails.push("consent was revoked");
      else if (!entries.length) fails.push("no consent record in ledger");
      else if (entries.some((e) => !e.source || !e.evidence || !e.captured_at)) fails.push("consent record is missing its source, evidence or captured_at");
      else fails.push("consent on file doesn't cover AI voice + this purpose (+ written consent if marketing)");
    } else if (maxAgeDays !== undefined) {
      const fresh = covering.filter((e) => { const c = new Date(e.captured_at); return !isNaN(c) && (ref - c) / 864e5 <= maxAgeDays; });
      if (!fresh.length) fails.push(`consent is older than max_consent_age_days (${maxAgeDays})`);
    }

    const tz = r.timezone;
    if (!tz || !validTz(tz)) fails.push("missing or invalid IANA timezone for callee");
    if (when && isNaN(when)) fails.push("scheduled_at is not a valid ISO timestamp");
    if (when && !isNaN(when) && tz && validTz(tz)) {
      const hm = localHM(when, tz);
      if (hm < win.start || hm >= win.end) fails.push(`scheduled ${hm} callee-local is outside ${win.start}-${win.end}`);
    }
    if (!when) warns.push("no scheduled_at: the dispatcher must enforce the calling window");

    const prior = attempts.filter((a) => a.phone === p).map((a) => new Date(a.called_at)).filter((d) => !isNaN(d));
    // Count everything from 24h/30d before the scheduled time up to now, so a backdated scheduled_at can't
    // hide attempts made since.
    const upTo = Math.max(ref, now);
    const in24 = prior.filter((d) => d > ref - 864e5 && d <= upTo).length;
    const in30 = prior.filter((d) => d > ref - 30 * 864e5 && d <= upTo).length;
    if (in24 >= max24) fails.push(`attempt limit: ${in24} call(s) in prior 24h (max ${max24})`);
    if (in30 >= max30) fails.push(`attempt limit: ${in30} call(s) in prior 30d (max ${max30})`);

    // Optional stricter rules (v3). Each is active only if the config names it.
    if (countries && E164.test(p ?? "") && !countries.some((cc) => p.startsWith(`+${cc}`))) {
      fails.push(`country code not in allowed_country_codes (${countries.join(", ")})`);
    }
    if (states) {
      if (!r.state) fails.push("allowed_states is set but the row has no state");
      else if (!states.has(r.state)) fails.push(`state ${r.state} is not in allowed_states`);
      if (stateSources && !stateSources.has(r.state_source ?? "")) fails.push(`state_source "${r.state_source ?? ""}" is not an accepted way of knowing the callee's location`);
    }
    if (config.require_reason === true && !r.reason_id) fails.push("require_reason is set but the row has no reason_id");

    results.push({ row: i + 2, contact_id: r.contact_id, phone: p, pass: fails.length === 0, fails, warns });
  }
  return results;
}

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}
const flag = (name) => process.argv.includes(`--${name}`);

/** Load inputs from paths. Exported for dispatch-batch.mjs. */
export function loadInputs(paths) {
  const batchText = readFileSync(paths.batch, "utf8");
  const configText = readFileSync(paths.config, "utf8");
  // Fail closed: a missing DNC or attempts file is an input error, never an empty list.
  for (const k of ["dnc", "attempts"]) if (!paths[k] || !existsSync(paths[k])) throw new InputError(`--${k} file is required and must exist (an empty list is a file with only its header)`);
  const dncText = readFileSync(paths.dnc, "utf8");
  let pilot = null;
  if (paths.pilot) {
    if (!existsSync(paths.pilot)) throw new InputError(`--pilot file not found: ${paths.pilot}`);
    pilot = parsePilot(readFileSync(paths.pilot, "utf8"));
    if (!pilot) throw new InputError("--pilot file has no ```pilot-design block with assignment_seed and holdout_share");
  }
  return {
    batchText, configText,
    input: {
      batch: parseCsv(batchText),
      ledger: parseCsv(readFileSync(paths.ledger, "utf8")),
      dnc: readList(dncText),
      dncSynced: dncSyncedAt(dncText),
      attempts: parseCsv(readFileSync(paths.attempts, "utf8")),
      testNumbers: paths.testNumbers && existsSync(paths.testNumbers) ? readList(readFileSync(paths.testNumbers, "utf8")) : new Set(),
      pilot,
      config: JSON.parse(configText),
    },
  };
}
export class InputError extends Error {}
export function parsePilot(text) {
  const m = /```pilot-design\s*\n([\s\S]*?)```/.exec(text);
  if (!m) return null;
  const b = Object.fromEntries(m[1].split(/\r?\n/).map((l) => /^\s*([A-Za-z_][\w-]*)\s*:\s*(.*?)\s*$/.exec(l)).filter(Boolean).map((x) => [x[1], x[2]]));
  return b.assignment_seed && Number(b.holdout_share) > 0 ? b : null;
}

function selfTest() {
  const here = dirname(fileURLToPath(import.meta.url));
  const a = (f) => join(here, "..", "assets", f);
  const { input } = loadInputs({ batch: a("call-batch.example.csv"), ledger: a("consent-ledger.example.csv"), dnc: a("dnc.example.txt"), attempts: a("attempts.example.csv"), config: a("voice-config.example.json") });
  const res = checkBatch({ ...input, config: { ...input.config, now: "2026-12-01T12:00:00Z" } });
  const expect = [true, false, false, false, false];
  const ok = res.length === 5 && res.every((r, i) => r.pass === expect[i]) &&
    res[1].fails.some((f) => f.startsWith("attempt limit")) && res[2].fails.some((f) => f.includes("doesn't cover AI voice")) &&
    res[3].fails.includes("consent was revoked") && res[4].fails.includes("on do-not-call list") && res[4].fails.some((f) => f.includes("outside"));
  console.log(ok ? "✓ check-call-batch self-test: 1 PASS, 4 FAIL as expected" : "✗ check-call-batch self-test FAILED");
  process.exit(ok ? 0 : 1);
}

function main() {
  if (flag("self-test")) return selfTest();
  const paths = { batch: arg("batch"), ledger: arg("ledger"), dnc: arg("dnc"), attempts: arg("attempts"), config: arg("config"), testNumbers: arg("test-numbers"), pilot: arg("pilot") };
  for (const k of ["batch", "ledger", "config"]) {
    if (!paths[k] || !existsSync(paths[k])) { console.error(`missing --${k} file`); process.exit(2); }
  }
  let loaded;
  try { loaded = loadInputs(paths); } catch (e) { if (e instanceof InputError) { console.error(`✗ ${e.message}`); process.exit(2); } throw e; }
  const { batchText, configText, input } = loaded;
  delete input.config.now; // a fixed clock is for tests only; on the CLI the real time is used
  const floor = floorProblems(input.config);
  if (floor.length) { console.error("✗ voice-config.json is looser than the kit allows:"); for (const f of floor) console.error(`  - ${f}`); process.exit(2); }
  const res = checkBatch(input);
  const prov = provenanceReport(input.config);
  const unconfirmed = prov.filter((p) => !p.confirmed);
  const provFail = flag("require-confirmed") && unconfirmed.length > 0;
  const failed = res.filter((r) => !r.pass);
  const summary = { batch: paths.batch, sha256: sha256(batchText), config_sha256: sha256(configText), rows: res.length, pass: res.length - failed.length, fail: failed.length, provenance: prov, provenance_ok: !provFail, results: res };
  if (flag("json")) console.log(JSON.stringify(summary, null, 2));
  else {
    console.log(`# Call batch check: ${paths.batch}`);
    console.log(`sha256: ${summary.sha256}`);
    console.log(`config_sha256: ${summary.config_sha256}`);
    console.log(`rows: ${res.length} · pass: ${summary.pass} · fail: ${summary.fail}\n`);
    for (const r of res) {
      console.log(`- row ${r.row} ${r.contact_id ?? ""} ${r.phone ?? ""}: ${r.pass ? "PASS" : "FAIL"}`);
      for (const f of r.fails) console.log(`    ✗ ${f}`);
      for (const w of r.warns) console.log(`    ! ${w}`);
    }
    console.log(`\n## Provenance of each rule in force (only counsel-confirmed counts as confirmed)`);
    for (const p of prov) console.log(`- ${p.confirmed ? "✓" : "!"} ${p.key}: ${p.source}${p.ref ? ` (${p.ref})` : ""}`);
    if (unconfirmed.length) console.log(`${flag("require-confirmed") ? "✗ FAIL" : "! note"}: ${unconfirmed.length} rule(s) in force rest on unconfirmed values. dispatch-batch.mjs refuses until each is counsel-confirmed with a reference.`);
  }
  if (!res.length) { if (!flag("json")) console.log("empty batch"); process.exit(2); }
  process.exit(failed.length || provFail ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
