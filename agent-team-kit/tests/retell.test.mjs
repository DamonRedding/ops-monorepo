// Retell: the post-call audit and the dialing adapter. Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { auditCalls } from "../skills/voice-call-staging/scripts/audit-calls.mjs";
import { buildRequest, dial, KEY_ENV } from "../skills/voice-call-staging/assets/retell-adapter.mjs";

const tn = new Set(["+15125550199"]);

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

// ── the Retell adapter ────────────────────────────────────────────────────────────────────────
const settings = { from_number: "+15125550100", agent_id: "a1", agent_version: 7 };
test("adapter: request pins the approved version, honours Retell's DNC, and is idempotent", () => {
  const r = buildRequest({ phone: "+15125550101", contact_id: "C-001", correlation_id: "abc123def4567890" }, settings);
  assert.equal(r.override_agent_version, 7);
  assert.equal(r.honor_internal_dnc, true);
  assert.equal(r.idempotency_key, "kit-abc123def4567890");
  assert.equal(r.metadata.correlation_id, "abc123def4567890");
});
test("adapter: the dialing key comes only from RETELL_DIAL_KEY in the environment", async () => {
  assert.equal(KEY_ENV, "RETELL_DIAL_KEY");
  let seen;
  const fetchImpl = async (u, i) => { seen = { u, i }; return { ok: true, json: async () => ({ call_id: "c1", call_status: "registered", agent_version: 7 }) }; };
  const args = { phone: "+15125550101", correlation_id: "x".repeat(16), settings };
  await assert.rejects(dial({ ...args, env: {} }, { fetchImpl }), /RETELL_DIAL_KEY is not set/);
  assert.equal(seen, undefined, "nothing sent without a key");
  const out = await dial({ ...args, env: { RETELL_DIAL_KEY: "key_test" } }, { fetchImpl });
  assert.equal(out.call_id, "c1");
  assert.equal(seen.u, "https://api.retellai.com/v2/create-phone-call");
  assert.equal(seen.i.headers.Authorization, "Bearer key_test");
});
test("adapter: refuses missing settings and 'latest'", async () => {
  const fetchImpl = async () => { throw new Error("must not be called"); };
  const env = { RETELL_DIAL_KEY: "k" };
  await assert.rejects(dial({ phone: "+15125550101", correlation_id: "y".repeat(16), env, settings: { ...settings, from_number: "" } }, { fetchImpl }), /retell\.from_number/);
  await assert.rejects(dial({ phone: "+15125550101", correlation_id: "y".repeat(16), env, settings: { ...settings, agent_version: "latest_published" } }, { fetchImpl }), /pin agent_version/);
});
