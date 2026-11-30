// Retell-specific gates (MERGE-020): the hosted MCP server's invoke_api_endpoint, the agent settings parity check,
// the post-call audit, and the owner adapter's request. Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, chmodSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { KIT, makeProject } from "./helpers/project.mjs";
import { decide } from "../scripts/voice-guard.mjs";
import { retellParity } from "../skills/voice-call-staging/scripts/check-retell-parity.mjs";
import { auditCalls } from "../skills/voice-call-staging/scripts/audit-calls.mjs";
import { buildRequest, dial } from "../skills/voice-call-staging/assets/retell-adapter.mjs";
import { checkGates } from "../skills/voice-call-staging/scripts/check-launch-gates.mjs";

const gates = JSON.parse(readFileSync(join(KIT, "core/gates.template.json"), "utf8"));
const tn = new Set(["+15125550199"]);
const inv = (server, endpoint, args = {}) => ({ tool_name: `mcp__${server}__invoke_api_endpoint`, tool_input: { endpoint_name: endpoint, args } });

// ── voice-guard on Retell's invoke_api_endpoint ─────────────────────────────────────────────
for (const ep of ["listCalls", "getCall", "getAgent", "listAgents", "getRetellLlm", "listPhoneNumbers"]) {
  test(`voice-guard allows read endpoint ${ep}`, () => assert.equal(decide(inv("retell", ep), gates), null));
}
for (const ep of ["createPhoneCall", "createBatchCall", "createWebCall", "publishAgent", "updateAgent", "createPhoneNumber", "importPhoneNumber", "deleteAgent", "registerPhoneCall"]) {
  test(`voice-guard blocks ${ep} in agent sessions`, () => assert.match(decide(inv("retell", ep, { to_number: "+15125550101" }), gates) ?? "(allowed)", /read-only allow-list/));
}
test("voice-guard: endpoint given as a path, or nested, is still recognised", () => {
  assert.match(decide({ tool_name: "mcp__retell__invoke_api_endpoint", tool_input: { request: { endpoint: "/v2/createPhoneCall" } } }, gates) ?? "(allowed)", /allow-list/);
  assert.equal(decide({ tool_name: "mcp__retell__invoke_api_endpoint", tool_input: { request: { name: "listCalls" } } }, gates), null);
});
test("voice-guard: invoke with no recognisable endpoint is blocked", () => {
  assert.match(decide({ tool_name: "mcp__retell__invoke_api_endpoint", tool_input: { foo: 1 } }, gates), /couldn't tell which endpoint/);
});
test("voice-guard: in the test session, createPhoneCall only to listed test numbers", () => {
  assert.equal(decide(inv("retell_test", "createPhoneCall", { from_number: "+15125550100", to_number: "+15125550199" }), gates, { testNumbers: tn }), null);
  assert.match(decide(inv("retell_test", "createPhoneCall", { from_number: "+15125550100", to_number: "+15125550101" }), gates, { testNumbers: tn }), /not in voice\/test-numbers/);
  assert.match(decide(inv("retell_test", "createBatchCall", { tasks: [{ to_number: "+15125550199" }] }), gates, { testNumbers: tn }), /allow-list/);
  assert.match(decide(inv("retell", "createPhoneCall", { to_number: "+15125550199" }), gates, { testNumbers: tn }), /allow-list/, "the main server never places test calls");
});
test("voice-guard: read-only Retell tools need no endpoint check", () => {
  assert.equal(decide({ tool_name: "mcp__retell__list_api_endpoints" }, gates), null);
  assert.equal(decide({ tool_name: "mcp__retell__get_api_endpoint_schema", tool_input: { endpoint: "createPhoneCall" } }, gates), null);
});

// ── settings parity ─────────────────────────────────────────────────────────────────────────
const opening = "Hi, this is Robin, an AI assistant calling for Tidewater about the discovery call you asked for.\nThis call is transcribed.\nYou can say stop at any time, or ask for a person.\nIs it OK to continue, with this call being transcribed?";
const cfg = { approved_scripts: ["S"], opening: { business_name: "Tidewater", recording_mode: "transcribed" }, retell: { agent_id: "a1", agent_version: 7 } };
const agent = { agent_id: "a1", version: 7, is_published: true, voicemail_option: { action: { type: "hangup" } }, max_call_duration_ms: 300000, end_call_after_silence_ms: 20000, data_storage_setting: "basic_attributes_only" };
const llm = { begin_message: opening.replace(/\n/g, " "), start_speaker: "user" };
const P = (a = {}, l = {}, c = {}) => retellParity({ agent: { ...agent, ...a }, llm: { ...llm, ...l }, config: { ...cfg, ...c }, readScript: () => "```opening\n" + opening + "\n```" });
test("parity: a correctly configured agent passes", () => assert.deepEqual(P().fails, []));
const bad = [
  [{ version: 8 }, {}, /not the approved 7/],
  [{ is_published: false }, {}, /isn't published/],
  [{}, { begin_message: "Hey there! Got a minute?" }, /begin_message isn't the approved opening/],
  [{}, { start_speaker: "agent" }, /start_speaker/],
  [{ voicemail_option: { action: { type: "static_text", text: "Call us back" } } }, {}, /voicemail_option leaves/],
  [{ max_call_duration_ms: 3600000 }, {}, /max_call_duration_ms/],
  [{ data_storage_setting: "everything" }, {}, /stores recordings/],
  [{ handbook_config: { ai_disclosure: false } }, {}, /ai_disclosure/],
];
for (const [a, l, re] of bad) test(`parity catches ${re}`, () => assert.ok(P(a, l).fails.some((f) => re.test(f)), JSON.stringify(P(a, l).fails)));

// ── post-call audit ─────────────────────────────────────────────────────────────────────────
const ledger = [{ phone: "+15125550101", contact_id: "C-001", consent_type: "written", covers_ai_voice: "yes", purposes: "discovery-call", captured_at: "2026-11-20T00:00:00Z", source: "form", evidence: "f", revoked_at: "" }];
const acfg = { window: { start: "09:00", end: "20:00" }, default_purpose: "discovery-call", opening: { business_name: "Tidewater" }, retell: { agent_id: "a1", agent_version: 7 } };
const call = (o = {}) => ({ call_id: `c${Math.random()}`, direction: "outbound", to_number: "+15125550101", start_timestamp: Date.parse("2026-12-01T16:00:00Z"), agent_id: "a1", agent_version: 7, metadata: { correlation_id: "x", contact_id: "C-001", purpose: "discovery-call", timezone: "America/Chicago" },
  transcript_object: [{ role: "agent", content: "Hi, this is Robin, an AI assistant calling for Tidewater." }, { role: "user", content: "Sure." }], ...o });
const A = (calls, extra = {}) => auditCalls({ calls, ledger, dnc: new Set(), config: acfg, ...extra });
test("audit: a clean call passes", () => assert.equal(A([call()]).red, 0));
const findings = (r) => r.calls.flatMap((c) => c.findings.map((f) => `${f.level} ${f.msg}`)).join(" | ");
test("audit catches calls Retell placed that break the rules", () => {
  assert.match(findings(A([call({ to_number: "+15125550177", metadata: { timezone: "America/Chicago" } })])), /RED no consent/);
  assert.match(findings(A([call()], { ledger: [{ ...ledger[0], revoked_at: "2026-11-25T00:00:00Z" }] })), /RED consent had been revoked/);
  assert.match(findings(A([call()], { dnc: new Set(["+15125550101"]) })), /RED number is on the DNC list/);
  assert.match(findings(A([call({ start_timestamp: Date.parse("2026-12-02T03:30:00Z") })])), /RED placed at 21:30/);
  assert.match(findings(A([call({ agent_version: 9 })])), /RED agent version 9/);
  assert.match(findings(A([call({ transcript_object: [{ role: "agent", content: "Hi, it's Robin from Tidewater!" }] })])), /RED .*AI assistant/);
  assert.match(findings(A([call({ metadata: { timezone: "America/Chicago", purpose: "discovery-call" } })])), /AMBER no correlation_id/);
});
test("audit: attempt limits and calls after an opt-out", () => {
  const t0 = Date.parse("2026-12-01T16:00:00Z");
  assert.match(findings(A([call({ start_timestamp: t0 }), call({ start_timestamp: t0 + 3600e3 })])), /RED attempt limit: 1 earlier call/);
  const optOut = call({ start_timestamp: t0 - 5 * 864e5, transcript_object: [{ role: "agent", content: "Hi, an AI assistant for Tidewater." }, { role: "user", content: "Stop calling me." }] });
  const r = A([optOut, call({ start_timestamp: t0 })]);
  assert.match(findings(r), /RED called after the person opted out/);
  assert.deepEqual(r.opted_out, ["+15125550101"]);
});
test("audit: test calls to listed numbers skip consent checks", () => {
  assert.equal(A([call({ to_number: "+15125550199", metadata: {} })], { testNumbers: tn }).red, 0);
});

// ── owner adapter ─────────────────────────────────────────────────────────────────────────────
test("adapter: request pins the approved version, honours Retell's DNC, and is idempotent", () => {
  const r = buildRequest({ phone: "+15125550101", contact_id: "C-001", correlation_id: "abc123def4567890" }, { from_number: "+15125550100", agent_id: "a1", agent_version: 7 });
  assert.equal(r.override_agent_version, 7);
  assert.equal(r.honor_internal_dnc, true);
  assert.equal(r.idempotency_key, "kit-abc123def4567890");
  assert.equal(r.metadata.correlation_id, "abc123def4567890");
});
test("adapter: reads the key from the owner zone (0600) and refuses 'latest'", async () => {
  const o = mkdtempSync(join(tmpdir(), "kit-retell-"));
  writeFileSync(join(o, "dial_key"), "key_test\n"); chmodSync(join(o, "dial_key"), 0o644);
  writeFileSync(join(o, "retell.json"), JSON.stringify({ from_number: "+15125550100", agent_id: "a1", agent_version: 7 }));
  const fetchImpl = async (url, init) => ({ ok: true, json: async () => ({ call_id: "c1", call_status: "registered", agent_version: 7, url, init }) });
  await assert.rejects(dial({ phone: "+15125550101", owner_dir: o, correlation_id: "x".repeat(16) }, { fetchImpl }), /chmod 600/);
  chmodSync(join(o, "dial_key"), 0o600);
  let seen;
  const out = await dial({ phone: "+15125550101", owner_dir: o, correlation_id: "x".repeat(16) }, { fetchImpl: async (u, i) => { seen = { u, i }; return fetchImpl(u, i); } });
  assert.equal(out.call_id, "c1");
  assert.equal(seen.u, "https://api.retellai.com/v2/create-phone-call");
  assert.equal(seen.i.headers.Authorization, "Bearer key_test");
  writeFileSync(join(o, "retell.json"), JSON.stringify({ from_number: "+15125550100", agent_id: "a1", agent_version: "latest_published" }));
  await assert.rejects(dial({ phone: "+15125550101", owner_dir: o, correlation_id: "y".repeat(16) }, { fetchImpl }), /pin agent_version/);
});

// ── the Retell launch gates in a real project ──────────────────────────────────────────────────
test("launch gates: a Retell agent that leaves voicemails or says something else first is NOT READY", () => {
  const p = makeProject("retell-gates", { approve: false, mutate: (c) => { c.llmJson = { begin_message: "Hey! Quick question for you.", start_speaker: "agent" }; } });
  const doc = JSON.parse(readFileSync(join(p.root, "voice/launch-gates.json"), "utf8"));
  const r = checkGates(doc, { root: p.root, home: p.home }).results.find((x) => x.id === "G2-retell-parity");
  assert.equal(r.pass, false);
  assert.match(r.fails.join(" "), /begin_message/);
});
test("launch gates: a bad call in the latest export is NOT READY", () => {
  const p = makeProject("retell-audit-gate", { approve: false, mutate: (c) => { c.callsJson = { items: [{ call_id: "x", direction: "outbound", to_number: "+15125550177", start_timestamp: Date.parse("2026-11-28T16:00:00Z"), metadata: { timezone: "America/Chicago" } }] }; } });
  const doc = JSON.parse(readFileSync(join(p.root, "voice/launch-gates.json"), "utf8"));
  const r = checkGates(doc, { root: p.root, home: p.home }).results.find((x) => x.id === "G8-call-audit");
  assert.equal(r.pass, false);
});
