#!/usr/bin/env node
/**
 * audit-calls: check every outbound call Retell actually placed against the house rules, after the fact.
 *
 * This is the safety net that works however a call was placed: by the owner's dispatcher, by a batch launched in
 * Retell's dashboard, or by an automated Retell flow. Anything the pre-dial gates missed shows up here.
 * It's read-only, so an agent session may run it with the scoped key (History = Read).
 *
 * For each outbound call it checks, against the files as they are now:
 *   RED   to a number with no consent on file covering AI voice + the call's purpose at the time of the call
 *   RED   to a number whose consent was revoked before the call
 *   RED   to a number on the DNC list (review: the list has no dates, so this may be a later opt-out)
 *   RED   outside the calling window in the callee's local time
 *   RED   over the attempt limits (counted from the calls themselves)
 *   RED   placed by an agent or agent version that isn't the approved one
 *   RED   a call after the person said stop / don't call / remove me on an earlier call
 *   RED   the agent's first turn doesn't carry the disclosure (business name and "AI"), when a transcript is present
 *   AMBER no correlation_id in metadata: not placed by dispatch-batch.mjs (a dashboard batch or an automated flow)
 *   AMBER no timezone known for the callee
 * Exit 0 = no RED; 1 = at least one RED (with --kill it also writes voice/KILL, which stops dispatch-batch.mjs and
 * is the signal for the owner to pause the Retell campaign); 2 = bad input.
 *
 *   node audit-calls.mjs --calls voice/vendor/calls.json --ledger voice/consent-ledger.csv --dnc voice/dnc.txt \
 *     --config voice/voice-config.json [--test-numbers voice/test-numbers.txt] [--timezones voice/batches/B-1.csv ...] [--kill]
 * Calls to approved test numbers are listed but skip the consent/DNC/attempt checks.
 * calls.json: the `items` array from Retell's POST /v3/list-calls (or {items: [...]}), each optionally enriched
 * with `transcript_object` from GET /v1/get-call/{call_id}. Zero dependencies. Node 18+.
 */
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseCsv, readList } from "./check-call-batch.mjs";

const OPT_OUT = /\b(stop calling|don'?t call|do not call|remove me|take me off|unsubscribe|stop)\b/i;
const yes = (v) => /^(y|yes|true|1)$/i.test(v ?? "");

function localHM(date, tz) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  return `${parts.find((p) => p.type === "hour").value}:${parts.find((p) => p.type === "minute").value}`;
}

export function auditCalls({ calls, ledger, dnc, config, timezones = new Map(), testNumbers = new Set() }) {
  const win = config.window ?? { start: "09:00", end: "20:00" };
  const max24 = config.max_attempts_24h ?? 1, max30 = config.max_attempts_30d ?? 3;
  const retell = config.retell ?? {};
  const approvedVersions = new Set((retell.approved_agent_versions ?? [retell.agent_version]).filter((v) => v !== undefined).map(String));
  const writtenFor = new Set(config.written_consent_required_for ?? ["marketing"]);
  const out = [];
  const outbound = calls.filter((c) => (c.direction ?? "outbound") === "outbound" && c.call_type !== "web_call")
    .sort((a, b) => (a.start_timestamp ?? 0) - (b.start_timestamp ?? 0));
  const optedOutAt = new Map();

  for (const c of outbound) {
    const findings = [];
    const red = (m) => findings.push({ level: "RED", msg: m }), amber = (m) => findings.push({ level: "AMBER", msg: m });
    const to = c.to_number, at = new Date(c.start_timestamp ?? c.end_timestamp ?? 0);
    const md = c.metadata ?? {};
    const purpose = md.purpose ?? config.default_purpose;
    const callType = md.call_type ?? "marketing";

    if (testNumbers.has(to)) { out.push({ call_id: c.call_id, to_number: to, at: isNaN(at) ? null : at.toISOString(), findings, test: true }); continue; }
    // Same rule as the validator: any revocation (for this phone or contact) before the call blocks it, unless
    // consent was captured again after that revocation and before the call.
    const rows = ledger.filter((e) => e.phone === to || (md.contact_id && e.contact_id === md.contact_id));
    const revs = rows.map((e) => e.revoked_at && new Date(e.revoked_at)).filter((d) => d && !isNaN(d) && d <= at);
    const lastRev = revs.length ? Math.max(...revs) : null;
    const covering = rows.filter((e) => e.phone === to && yes(e.covers_ai_voice) && (!purpose || (e.purposes ?? "").split(";").map((s) => s.trim()).includes(purpose))
      && (!writtenFor.has(callType) || e.consent_type === "written") && e.captured_at && new Date(e.captured_at) <= at
      && !(e.revoked_at && new Date(e.revoked_at) <= at) && (!lastRev || new Date(e.captured_at) > lastRev));
    if (!covering.length) red(lastRev ? "consent had been revoked before this call" : `no consent on file covering AI voice${purpose ? ` + ${purpose}` : ""} at the time of the call`);
    if (dnc.has(to)) red("number is on the DNC list (review: may be an opt-out recorded after this call)");

    const tz = timezones.get(to) ?? md.timezone;
    if (!tz) amber("no timezone known for the callee; calling window not checked");
    else {
      const hm = localHM(at, tz);
      if (hm < win.start || hm >= win.end) red(`placed at ${hm} callee-local, outside ${win.start}-${win.end}`);
    }

    const prior = outbound.filter((p) => p !== c && p.to_number === to && (p.start_timestamp ?? 0) < (c.start_timestamp ?? 0));
    const in24 = prior.filter((p) => at - new Date(p.start_timestamp) < 864e5).length;
    const in30 = prior.filter((p) => at - new Date(p.start_timestamp) < 30 * 864e5).length;
    if (in24 >= max24) red(`attempt limit: ${in24} earlier call(s) in 24h (max ${max24})`);
    if (in30 >= max30) red(`attempt limit: ${in30} earlier call(s) in 30 days (max ${max30})`);

    if (retell.agent_id && c.agent_id && c.agent_id !== retell.agent_id) red(`placed by agent ${c.agent_id}, not the approved ${retell.agent_id}`);
    if (approvedVersions.size && c.agent_version !== undefined && !approvedVersions.has(String(c.agent_version))) red(`agent version ${c.agent_version} isn't an approved version (${[...approvedVersions].join(", ")})`);

    if (optedOutAt.has(to) && optedOutAt.get(to) < at) red(`called after the person opted out on an earlier call (${optedOutAt.get(to).toISOString()})`);
    const turns = c.transcript_object ?? [];
    if (turns.length) {
      const firstAgent = turns.find((t) => t.role === "agent")?.content ?? "";
      const biz = config.opening?.business_name;
      if (biz && !firstAgent.toLowerCase().includes(biz.toLowerCase())) red("the agent's first turn doesn't name the business");
      if (!/\bAI\b|\bautomated\b/i.test(firstAgent)) red("the agent's first turn doesn't say it's an AI assistant");
      if (turns.some((t) => t.role === "user" && OPT_OUT.test(t.content ?? ""))) optedOutAt.set(to, at);
    }
    if (!md.correlation_id) amber("no correlation_id: this call wasn't placed by dispatch-batch.mjs (dashboard batch or automated flow)");
    out.push({ call_id: c.call_id, to_number: to, at: isNaN(at) ? null : at.toISOString(), findings });
  }
  return { calls: out, red: out.reduce((n, c) => n + c.findings.filter((f) => f.level === "RED").length, 0), opted_out: [...optedOutAt.keys()] };
}

function args(name) { const r = []; process.argv.forEach((a, i) => { if (a === `--${name}`) r.push(process.argv[i + 1]); }); return r; }
const arg = (n) => args(n)[0];

function main() {
  for (const k of ["calls", "ledger", "dnc", "config"]) if (!arg(k) || !existsSync(arg(k))) { console.error(`missing --${k}`); process.exit(2); }
  const raw = JSON.parse(readFileSync(arg("calls"), "utf8"));
  const calls = Array.isArray(raw) ? raw : raw.items ?? [];
  const timezones = new Map();
  for (const f of args("timezones")) if (existsSync(f)) for (const r of parseCsv(readFileSync(f, "utf8"))) if (r.phone && r.timezone) timezones.set(r.phone, r.timezone);
  const testNumbers = arg("test-numbers") && existsSync(arg("test-numbers")) ? readList(readFileSync(arg("test-numbers"), "utf8")) : new Set();
  const out = auditCalls({ calls, ledger: parseCsv(readFileSync(arg("ledger"), "utf8")), dnc: readList(readFileSync(arg("dnc"), "utf8")), config: JSON.parse(readFileSync(arg("config"), "utf8")), timezones, testNumbers });
  for (const c of out.calls) {
    if (!c.findings.length) continue;
    console.log(`- ${c.call_id} → ${c.to_number} at ${c.at}`);
    for (const f of c.findings) console.log(`    ${f.level === "RED" ? "✗" : "!"} ${f.msg}`);
  }
  if (out.opted_out.length) console.log(`\nOpt-outs heard on calls (add to voice/dnc.txt and revoke in the source system today): ${out.opted_out.join(", ")}`);
  console.log(`\n${out.red ? "FAIL" : "PASS"}: ${out.calls.length} outbound call(s), ${out.red} RED finding(s)`);
  if (out.red && process.argv.includes("--kill")) {
    const kill = join(resolve(dirname(arg("config")), ".."), "voice", "KILL");
    writeFileSync(kill, `audit-calls ${new Date().toISOString()}: ${out.red} RED finding(s). Pause the Retell campaign and review before resuming.\n`);
    console.log(`wrote ${kill}`);
  }
  process.exit(out.red ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
