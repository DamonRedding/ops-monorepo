#!/usr/bin/env node
/**
 * dispatch-batch: the OWNER's dialer. It runs only from the owner zone (a pinned copy installed by
 * owner/init.sh outside the repo), never from the repo, and never inside an agent session.
 *
 * Why it's built this way (MERGE-018): an agent that can write the repo can write any file a check reads. So
 * this dispatcher trusts nothing in the repo that the owner hasn't signed with a passphrase-protected key:
 *   - the approval lives in the owner zone and is signed;
 *   - every owner-only file in the repo (voice-config, launch gates, pilot design, test numbers, counsel review,
 *     tools/gates.json) must carry a valid owner signature;
 *   - the approval binds the hashes of the batch, config, launch gates, scripts, the vendor adapter (which also
 *     lives in the owner zone), and snapshots of the DNC list and the consent ledger taken at approval;
 *   - at dial time the DNC list may only have GROWN since the snapshot, and the batch's consent rows may only
 *     have gained revocations; anything else refuses;
 *   - it refuses before running any check that executes code if a signature or hash fails;
 *   - and it re-checks every row against fresh files at the moment of dialing (window, attempts, DNC,
 *     revocation, holdout), honours the kill switch mid-run, reserves the attempt before dialing, and is
 *     idempotent on batch + contact.
 * What it can't do: stop an unsandboxed agent running as the owner's user from tampering with the owner zone
 * itself. That's why lane sessions must be sandboxed (Codex workspace-write; Claude Code sandbox with the owner
 * zone in denyRead/denyWrite) — see adapters/codex/SETUP.md and adapters/claude-code/SETUP.md.
 *
 *   node <owner-zone>/kit/owner/dispatch-batch.mjs --root <repo> --batch B-007 [--live]
 * Exit 0 = finished (dry run or live); 1 = refused; 2 = bad input. Zero dependencies (Node 18+, ssh-keygen).
 */
import { readFileSync, existsSync, appendFileSync, writeFileSync } from "node:fs";
import { resolve, join, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { checkBatch, loadInputs, provenanceReport, floorProblems, sha256, InputError, parseCsv, readList } from "../skills/voice-call-staging/scripts/check-call-batch.mjs";
import { checkGates, fencedBlock } from "../skills/voice-call-staging/scripts/check-launch-gates.mjs";
import { ownerDir, verifySignature, ownerZoneProblems, inside } from "../scripts/lib/owner.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

/** Environment variables that indicate an agent session. A backstop: signatures and sandboxing are the control.
 * [UNVERIFIED for Codex: check `env` inside a Codex session and add what you see.] */
export const AGENT_ENV_MARKERS = ["CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", "CODEX_SANDBOX", "CODEX_SANDBOX_NETWORK_DISABLED", "CODEX_THREAD_ID", "CODEX_CI"];
export const agentSession = (env = process.env) => AGENT_ENV_MARKERS.filter((k) => env[k] !== undefined && env[k] !== "");

/** Files in the repo only the owner may change; each needs `<file>.sig`. */
export const SIGNED_REPO_FILES = ["voice/voice-config.json", "voice/launch-gates.json", "voice/pilot-design.md", "voice/test-numbers.txt", "voice/counsel/review.md", "tools/gates.json"];
const MAX_APPROVAL_HOURS = 24; // pilot-default (MERGE-010)

export function defaultPaths(root, batchId, owner) {
  const v = (p) => join(root, "voice", p);
  return {
    batchId, owner,
    batch: v(`batches/${batchId}.csv`), ledger: v("consent-ledger.csv"), dnc: v("dnc.txt"), attempts: v("attempts.csv"),
    config: v("voice-config.json"), gates: v("launch-gates.json"), pilot: v("pilot-design.md"), testNumbers: v("test-numbers.txt"),
    scriptsDir: v("scripts"),
    approval: join(owner, "approvals", `${batchId}.md`),
    dncSnapshot: join(owner, "approvals", batchId, "dnc.snapshot.txt"),
    ledgerSnapshot: join(owner, "approvals", batchId, "ledger.snapshot.csv"),
    adapter: join(owner, "adapter.mjs"),
  };
}

export const killSwitchOn = (root, owner, env = process.env) => !!env.VOICE_KILL || existsSync(join(root, "voice", "KILL")) || existsSync(join(owner, "KILL"));

export function scriptsHash(batchRows, scriptsDir) {
  const ids = [...new Set(batchRows.map((r) => r.script_id))].sort();
  return { ids, missing: ids.filter((id) => !existsSync(join(scriptsDir, `${id}.md`))), hash: sha256(ids.map((id) => existsSync(join(scriptsDir, `${id}.md`)) ? `${id}\n${readFileSync(join(scriptsDir, `${id}.md`), "utf8")}` : "").join("\n---\n")) };
}

/** Current DNC must contain every number in the approval-time snapshot. */
export function dncShrunk(current, snapshot) { return [...snapshot].filter((n) => !current.has(n)); }
/** For the batch's phones and contact_ids, ledger rows may only have gained a revoked_at since the snapshot. */
export function ledgerTampered(current, snapshot, batch) {
  const key = (e) => JSON.stringify([e.phone, e.contact_id, e.consent_type, e.covers_ai_voice, e.purposes, e.captured_at, e.source, e.evidence]);
  const relevant = (rows) => rows.filter((e) => batch.some((r) => r.phone === e.phone || (r.contact_id && r.contact_id === e.contact_id)));
  const snap = relevant(snapshot), cur = relevant(current);
  const out = [];
  const snapKeys = new Map(snap.map((e) => [key(e), e]));
  for (const e of cur) {
    const s = snapKeys.get(key(e));
    if (!s) { if (!e.revoked_at) out.push(`consent row for ${e.contact_id || e.phone} was added or changed after approval`); continue; }
    if (s.revoked_at && s.revoked_at !== e.revoked_at) out.push(`a revocation for ${e.contact_id || e.phone} was removed or changed after approval`);
  }
  for (const s of snap) if (!cur.some((e) => key(e) === key(s))) out.push(`consent row for ${s.contact_id || s.phone} was removed after approval`);
  return out;
}

export function preflight({ paths, root, env = process.env, now = new Date(), self = fileURLToPath(import.meta.url), home }) {
  const refuse = [];
  const markers = agentSession(env);
  if (markers.length) refuse.push(`agent session detected (${markers.join(", ")}): only the owner dispatches, from their own terminal`);
  if (inside(self, root)) refuse.push("this dispatcher is running from inside the repo, where agents can edit it; run the pinned copy in the owner zone (owner/init.sh installs it)");
  refuse.push(...ownerZoneProblems(paths.owner, root));
  if (killSwitchOn(root, paths.owner, env)) refuse.push("kill switch is on (voice/KILL, <owner zone>/KILL or VOICE_KILL)");
  for (const k of ["batch", "approval", "ledger", "dnc", "attempts", "config", "gates", "dncSnapshot", "ledgerSnapshot", "adapter"]) if (!existsSync(paths[k])) refuse.push(`missing ${k}: ${paths[k]}`);
  if (refuse.length) return { refuse };

  // 1. Signatures first. Nothing that reads, let alone executes, a repo file runs until these hold.
  const sigApproval = verifySignature(paths.approval, paths.owner);
  if (sigApproval) refuse.push(`approval: ${sigApproval}`);
  for (const rel of SIGNED_REPO_FILES) { const why = verifySignature(join(root, rel), paths.owner); if (why) refuse.push(why); }
  if (refuse.length) return { refuse };

  // 2. Hashes bound by the signed approval.
  let loaded;
  try { loaded = loadInputs(paths); } catch (e) { if (e instanceof InputError) return { refuse: [e.message] }; throw e; }
  const { batchText, configText, input } = loaded;
  const ap = fencedBlock(readFileSync(paths.approval, "utf8"), "approval");
  if (!ap) return { refuse: ["approval has no ```approval block"] };
  const sc = scriptsHash(input.batch, paths.scriptsDir);
  if (sc.missing.length) refuse.push(`script file(s) not found: ${sc.missing.join(", ")}`);
  const checks = [
    ["batch", ap.sha256, sha256(batchText)],
    ["voice-config.json", ap.config_sha256, sha256(configText)],
    ["launch-gates.json", ap.launch_gates_sha256, sha256(readFileSync(paths.gates, "utf8"))],
    ["scripts", ap.scripts_sha256, sc.hash],
    ["vendor adapter", ap.adapter_sha256, sha256(readFileSync(paths.adapter, "utf8"))],
    ["DNC snapshot", ap.dnc_snapshot_sha256, sha256(readFileSync(paths.dncSnapshot, "utf8"))],
    ["ledger snapshot", ap.ledger_snapshot_sha256, sha256(readFileSync(paths.ledgerSnapshot, "utf8"))],
  ];
  for (const [what, want, got] of checks) if (want !== got) refuse.push(`${what} differs from what the owner signed`);
  const at = new Date(ap.approved_at), exp = new Date(ap.expires_at);
  if (isNaN(at) || isNaN(exp)) refuse.push("approved_at / expires_at missing or invalid");
  else {
    if (now < at) refuse.push("approved_at is in the future");
    if (now >= exp) refuse.push(`approval expired at ${ap.expires_at}`);
    if ((exp - at) / 36e5 > MAX_APPROVAL_HOURS) refuse.push(`approval window longer than ${MAX_APPROVAL_HOURS} hours`);
  }
  if (refuse.length) return { refuse };

  // 3. The DNC list and consent ledger may only have become stricter since approval.
  const dncSnap = readList(readFileSync(paths.dncSnapshot, "utf8"));
  const shrunk = dncShrunk(input.dnc, dncSnap);
  if (shrunk.length) refuse.push(`${shrunk.length} number(s) were removed from the DNC list after approval`);
  refuse.push(...ledgerTampered(input.ledger, parseCsv(readFileSync(paths.ledgerSnapshot, "utf8")), input.batch));
  if (refuse.length) return { refuse };

  // 4. Only now: launch gates (which run built-in checks), provenance, floor, and the batch itself.
  const g = checkGates(JSON.parse(readFileSync(paths.gates, "utf8")), { root, configPath: "voice/voice-config.json", now, home });
  if (!g.ready) refuse.push(`launch gates not ready: ${g.results.filter((r) => r.required && !r.pass).map((r) => r.id).join(", ")}`);
  for (const f of floorProblems(input.config)) refuse.push(`config floor: ${f}`);
  const unconfirmed = provenanceReport(input.config).filter((p) => !p.confirmed);
  if (unconfirmed.length) refuse.push(`unconfirmed thresholds in force: ${unconfirmed.map((p) => p.key).join(", ")}`);
  const failing = checkBatch({ ...input, config: { ...input.config, now: now.toISOString() } }).filter((r) => !r.pass);
  if (failing.length) refuse.push(`${failing.length} row(s) fail validation now (rows ${failing.map((r) => r.row).join(", ")}); the batch must pass in full`);
  return { refuse, input, batchHash: sha256(batchText), dncSnap, approval: ap };
}

function alreadyDispatched(logPath) {
  if (!existsSync(logPath)) return new Set();
  return new Set(readFileSync(logPath, "utf8").split(/\r?\n/).filter(Boolean).map((l) => { try { const j = JSON.parse(l); return `${j.batch_sha256}:${j.contact_id}`; } catch { return null; } }).filter(Boolean));
}

/**
 * @param confirm async (pre) => string — an ACCIDENT guard, not a security control: the owner types the number
 *   of calls about to be placed. The security control is the signed approval.
 * @param loadAdapter async (path) => module — tests inject a stub; the CLI imports the owner-zone adapter, whose
 *   hash the approval binds.
 */
export async function dispatch({ paths, root, env = process.env, live = false, clock = () => new Date(), log = console.log, confirm = null, loadAdapter = (p) => import(pathToFileURL(p).href), self, home }) {
  const pre = preflight({ paths, root, env, now: clock(), self, home });
  if (pre.refuse.length) return { refused: pre.refuse, dialed: [], skipped: [] };
  let adapter = null;
  if (live) {
    const typed = confirm ? await confirm(pre) : null;
    if (String(typed ?? "").trim() !== String(pre.input.batch.length)) return { refused: [`live dispatch not confirmed: type the number of calls (${pre.input.batch.length})`], dialed: [], skipped: [] };
    adapter = await loadAdapter(paths.adapter);
    if (typeof adapter?.dial !== "function") return { refused: ["owner-zone adapter.mjs must export async function dial()"], dialed: [], skipped: [] };
  }
  const maxDials = pre.input.config.dispatch?.max_dials_per_run ?? 25;
  const logPath = join(paths.owner, "dispatch-log.jsonl");
  const done = alreadyDispatched(logPath);
  const dialed = [], skipped = [];

  for (const row of pre.input.batch) {
    const now = clock();
    if (killSwitchOn(root, paths.owner, env)) { skipped.push({ contact_id: row.contact_id, why: "kill switch turned on mid-run; stopping" }); break; }
    if (dialed.length >= maxDials) { skipped.push({ contact_id: row.contact_id, why: `max_dials_per_run (${maxDials}) reached` }); continue; }
    if (done.has(`${pre.batchHash}:${row.contact_id}`)) { skipped.push({ contact_id: row.contact_id, why: "already dispatched from this batch" }); continue; }
    if (row.scheduled_at && new Date(row.scheduled_at) > now) { skipped.push({ contact_id: row.contact_id, why: "not due yet" }); continue; }
    let fresh;
    try { fresh = loadInputs(paths).input; } catch (e) { skipped.push({ contact_id: row.contact_id, why: `inputs unreadable mid-run (${e.message}); stopping` }); break; }
    const shrunk = dncShrunk(fresh.dnc, pre.dncSnap);
    const tampered = ledgerTampered(fresh.ledger, parseCsv(readFileSync(paths.ledgerSnapshot, "utf8")), [row]);
    if (shrunk.length || tampered.length) { skipped.push({ contact_id: row.contact_id, why: `DNC or consent ledger loosened mid-run; stopping` }); break; }
    // Re-check the row with the dial moment as "now", under the SIGNED config (not a re-read one).
    const [r] = checkBatch({ ...fresh, config: { ...pre.input.config, now: now.toISOString() }, batch: [{ ...row, scheduled_at: now.toISOString() }] });
    if (!r.pass) { skipped.push({ contact_id: row.contact_id, why: r.fails.join("; ") }); continue; }
    const correlation_id = createHash("sha256").update(`${pre.batchHash}:${row.contact_id}:${now.toISOString()}`).digest("hex").slice(0, 16);
    if (!live) { dialed.push({ contact_id: row.contact_id, correlation_id, dry_run: true }); log(`DRY RUN would dial ${row.contact_id} (${correlation_id})`); continue; }
    if (!existsSync(paths.attempts)) writeFileSync(paths.attempts, "phone,called_at,outcome\n");
    appendFileSync(paths.attempts, `${row.phone},${now.toISOString()},dispatched\n`); // reserve before dialing
    appendFileSync(logPath, JSON.stringify({ at: now.toISOString(), batch_sha256: pre.batchHash, contact_id: row.contact_id, correlation_id }) + "\n");
    let outcome;
    try { outcome = await adapter.dial({ phone: row.phone, contact_id: row.contact_id, script_id: row.script_id, purpose: row.purpose, correlation_id, owner_dir: paths.owner }); }
    catch (e) { outcome = { error: e.message }; }
    dialed.push({ contact_id: row.contact_id, correlation_id, outcome });
    log(`dialed ${row.contact_id} (${correlation_id}): ${JSON.stringify(outcome)}`);
  }
  return { refused: [], dialed, skipped };
}

function arg(name) { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : undefined; }

async function main() {
  const root = resolve(arg("root") ?? ".");
  const batchId = arg("batch");
  if (!batchId) { console.error("usage: dispatch-batch.mjs --root <repo> --batch <B-id> [--live]"); process.exit(2); }
  const paths = defaultPaths(root, batchId, ownerDir(root));
  const live = process.argv.includes("--live");
  const confirm = async (pre) => {
    if (!process.stdin.isTTY) return null;
    const { createInterface } = await import("node:readline/promises");
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const a = await rl.question(`About to place real calls from ${batchId}. Type how many rows the batch has to continue: `);
    rl.close();
    return a;
  };
  const out = await dispatch({ paths, root, live, confirm });
  if (out.refused.length) { console.error("REFUSED, nothing was dialed:"); for (const r of out.refused) console.error(`  ✗ ${r}`); process.exit(1); }
  for (const s of out.skipped) console.log(`skipped ${s.contact_id}: ${s.why}`);
  console.log(`${live ? "LIVE" : "DRY RUN"}: ${out.dialed.length} dialed, ${out.skipped.length} skipped`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
