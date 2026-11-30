// RED first. The console's API, independent of Express: health, and agents via the read-only Retell gateway when
// the server has RETELL_READ_KEY, synthetic fixtures when it doesn't (AI Studio previews never see real data).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { createApi } from "./api.ts";
import { SYNTHETIC_AGENTS } from "./fixtures/agents.ts";
import {
  SYNTHETIC_AGENT_DETAILS,
  SYNTHETIC_AUDIT,
  SYNTHETIC_BATCH_VALIDATIONS,
  SYNTHETIC_GATES,
} from "./fixtures/console.ts";

test("health reports ok and whether a Retell key is configured, never the key itself", () => {
  const out = createApi({ env: { RETELL_READ_KEY: "key_secret" } }).health();
  assert.deepEqual(out, { ok: true, retell: "configured" });
  assert.ok(!JSON.stringify(out).includes("key_secret"));
  assert.equal(createApi({ env: {} }).health().retell, "synthetic");
});

test("without RETELL_READ_KEY, agents are the synthetic fixtures and Retell is never contacted", async () => {
  let made = 0;
  const out = await createApi({ env: {}, makeReader: () => { made++; throw new Error("should not be called"); } }).agents();
  assert.equal(made, 0);
  assert.equal(out.status, 200);
  assert.equal(out.body.source, "synthetic");
  assert.deepEqual(out.body.agents, SYNTHETIC_AGENTS);
});

test("synthetic fixtures carry no real-looking contact data", () => {
  const text = JSON.stringify([SYNTHETIC_AGENTS, SYNTHETIC_AGENT_DETAILS, SYNTHETIC_BATCH_VALIDATIONS, SYNTHETIC_AUDIT, SYNTHETIC_GATES]);
  assert.ok(!/@|\+?\d{10,}/.test(text), text);
});

test("with RETELL_READ_KEY, agents come from the read gateway, mapped to the console's shape", async () => {
  const seen: string[] = [];
  const api = createApi({
    env: { RETELL_READ_KEY: "key_read" },
    makeReader: (apiKey) => { seen.push(apiKey); return { listAgents: async () => [{ agent_id: "a1", agent_name: "Reminder", voice_id: "v1", is_published: true, last_modification_timestamp: 1700000000000, response_engine: { llm_id: "x" } }] }; },
  });
  const out = await api.agents();
  assert.deepEqual(seen, ["key_read"]);
  assert.equal(out.body.source, "retell");
  assert.deepEqual(out.body.agents, [{ id: "a1", name: "Reminder", voice: "v1", published: true, updatedAt: "2023-11-14T22:13:20.000Z" }]);
});

test("a Retell failure becomes a 502 with a plain message, not a crash", async () => {
  const api = createApi({ env: { RETELL_READ_KEY: "k" }, makeReader: () => ({ listAgents: async () => { throw new Error("Retell 503 on listAgents"); } }) });
  const out = await api.agents();
  assert.equal(out.status, 502);
  assert.match(out.body.error ?? "", /Retell 503/);
});

test("batches come from the injected read-only lister and pass through as-is", async () => {
  const api = createApi({ env: {}, listBatches: async () => ({ source: "voice", batches: [{ id: "B-1", rows: 2 }] }) });
  assert.deepEqual(await api.batches(), { status: 200, body: { source: "voice", batches: [{ id: "B-1", rows: 2 }] } });
});


test("agentsWithScripts returns synthetic details and LLMs when RETELL_READ_KEY is unset", async () => {
  const api = createApi({ env: {} });
  const out = await api.agentsWithScripts();
  assert.equal(out.status, 200);
  assert.equal(out.body.source, "synthetic");
  assert.equal(out.body.agents?.length, SYNTHETIC_AGENT_DETAILS.length);
  assert.ok(out.body.llms?.llm_demo_reminder.beginMessage);
});

test("agentsWithScripts reads agents and LLMs via the Retell gateway when key is set", async () => {
  const api = createApi({
    env: { RETELL_READ_KEY: "key_read" },
    makeReader: () => ({
      listAgents: async () => [
        { agent_id: "a1", agent_name: "Clinic", voice_id: "v1", version: 3, is_published: true, last_modification_timestamp: 1700000000000, response_engine: { llm_id: "llm1" } },
      ],
      getRetellLlm: async (id: string) => ({ llm_id: id, model: "gpt-4o-mini", begin_message: "Hello AI", general_prompt: "Prompt text" }),
    }),
  });
  const out = await api.agentsWithScripts();
  assert.equal(out.status, 200);
  assert.equal(out.body.source, "retell");
  assert.equal(out.body.agents?.[0].version, 3);
  assert.equal(out.body.llms?.llm1.beginMessage, "Hello AI");
});

test("agentDetail validates ids and returns 400 on invalid path characters", async () => {
  const api = createApi({ env: {} });
  const bad = await api.agentDetail("../secret");
  assert.equal(bad.status, 400);
  const missing = await api.agentDetail("unknown_agent");
  assert.equal(missing.status, 404);
});

test("validateBatch strips phone numbers from bridge output and serves synthetic fixtures without voice/ files", async () => {
  const emptyRoot = mkdtempSync(tmpdir() + "/api-test-");
  const syntheticApi = createApi({ env: {}, repoRoot: emptyRoot });
  const bad = await syntheticApi.validateBatch("../../etc/passwd");
  assert.equal(bad.status, 400);

  const demo = await syntheticApi.validateBatch("demo-batch-1");
  assert.equal(demo.status, 200);
  assert.equal(demo.body.source, "synthetic");
  assert.ok((demo.body.rows?.length ?? 0) > 0);

  const emptyDemo = await syntheticApi.validateBatch("demo-batch-2");
  assert.equal(emptyDemo.status, 200);
  assert.deepEqual(emptyDemo.body.rows, []);

  const realApi = createApi({
    env: {},
    repoRoot: emptyRoot,
    validateBatchBridge: async () => ({
      rows: [{ row: 2, contact_id: "C-101", phone: "+15125550199", pass: false, fails: ["on do-not-call list"], warns: [] } as never],
      provenance: [],
      floor: [],
    }),
  });
  const out = await realApi.validateBatch("B-1");
  assert.equal(out.status, 200);
  assert.equal(out.body.source, "voice");
  assert.equal(out.body.rows?.[0].contact_id, "C-101");
  assert.ok(!JSON.stringify(out.body).includes("5550199"), "phone numbers must never be returned");
});

test("audit strips to_number and opted_out phone numbers from bridge output", async () => {
  const emptyRoot = mkdtempSync(tmpdir() + "/api-test-");
  const api = createApi({
    env: {},
    repoRoot: emptyRoot,
    auditCallsBridge: async () => ({
      calls: [{ call_id: "call_1", to_number: "+15125550101", at: "2026-11-28T20:00:00Z", findings: [{ level: "RED", msg: "no consent" }] }],
      red: 1,
      opted_out: ["+15125550101"],
    }),
  });
  const out = await api.audit();
  assert.equal(out.status, 200);
  assert.equal(out.body.source, "voice");
  assert.equal(out.body.red, 1);
  assert.equal(out.body.optedOutCount, 1);
  assert.ok(!JSON.stringify(out.body).includes("5550101"), "phone numbers must never be returned");
});

test("gates always calls launchGates, uses synthetic gates only when bridge reports synthetic, and keeps real kill-switch status unchanged", async () => {
  const emptyRoot = mkdtempSync(tmpdir() + "/api-test-");
  let launchCalled = 0;
  const syntheticBridgeApi = createApi({
    env: {},
    repoRoot: emptyRoot,
    launchGatesBridge: async () => {
      launchCalled++;
      return { source: "synthetic", ready: false, results: [{ id: "demo", required: true, pass: false, fails: ["demo"] }], gates_sha256: "" };
    },
    killSwitchBridge: async () => ({ on: true, reason: "operator paused" }),
  });
  const synOut = await syntheticBridgeApi.gates();
  assert.equal(launchCalled, 1);
  assert.equal(synOut.status, 200);
  assert.equal(synOut.body.source, "synthetic");
  assert.deepEqual(synOut.body.launch, SYNTHETIC_GATES.launch);
  assert.deepEqual(synOut.body.killSwitch, { on: true, reason: "operator paused" });

  // When the bridge returns a real reading (not source: "synthetic"), never relabel it as synthetic.
  const realRoot = mkdtempSync(tmpdir() + "/api-real-gates-");
  mkdirSync(join(realRoot, "voice"), { recursive: true });
  const realBridgeApi = createApi({
    env: {},
    repoRoot: realRoot,
    launchGatesBridge: async () => ({
      ready: false,
      results: [{ id: "G1-real", stage: 1, title: "Real gate", required: true, pass: false, fails: ["missing evidence"] }],
      gates_sha256: "deadbeef",
    }),
  });
  const realOut = await realBridgeApi.gates();
  assert.equal(realOut.status, 200);
  assert.equal(realOut.body.source, "voice");
  assert.equal(realOut.body.launch?.results[0]?.id, "G1-real");
  assert.deepEqual(realOut.body.killSwitch, { on: false, reason: null });
});

test("a malformed local file must not leak its contents in gate, audit, or batch validation errors", async () => {
  const root = mkdtempSync(tmpdir() + "/api-malformed-");
  mkdirSync(join(root, "voice", "batches"), { recursive: true });
  mkdirSync(join(root, "voice", "vendor"), { recursive: true });
  const secretFragment = "MALFORMED_PRIVATE_LINE_XYZ";
  writeFileSync(join(root, "voice", "launch-gates.json"), `{ bad json ${secretFragment}`);
  writeFileSync(join(root, "voice", "vendor", "calls.json"), `{ bad json ${secretFragment}`);
  writeFileSync(join(root, "voice", "batches", "B-bad.csv"), "phone,contact_id\n+15125550101,C-1\n");
  writeFileSync(join(root, "voice", "voice-config.json"), `{ bad json ${secretFragment}`);
  writeFileSync(join(root, "voice", "consent-ledger.csv"), "phone,contact_id\n");
  writeFileSync(join(root, "voice", "dnc.txt"), "# synced: 2026-11-01\n");
  writeFileSync(join(root, "voice", "attempts.csv"), "phone,called_at\n");

  // Exercise the real bridge with malformed local files when agent-team-kit is present.
  const repoRootWithKit = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  if (existsSync(join(repoRootWithKit, "agent-team-kit"))) {
    cpSync(join(repoRootWithKit, "agent-team-kit"), join(root, "agent-team-kit"), {
      recursive: true,
      filter: (s) => !s.includes("/tests/.tmp"),
    });
    const realApi = createApi({ env: {}, repoRoot: root });
    for (const out of [await realApi.gates(), await realApi.audit(), await realApi.validateBatch("B-bad")]) {
      assert.equal(out.status, 500);
      assert.equal(out.body.error, "gate check failed; see server log");
      assert.ok(!JSON.stringify(out.body).includes(secretFragment));
    }
  }

  // Also ensure any thrown bridge error with sensitive text is never forwarded to the browser.
  const api = createApi({
    env: {},
    repoRoot: root,
    launchGatesBridge: async () => {
      throw new SyntaxError(`Unexpected token '${secretFragment}' in JSON`);
    },
    auditCallsBridge: async () => {
      throw new SyntaxError(`Unexpected token '${secretFragment}' in JSON`);
    },
    validateBatchBridge: async () => {
      throw new SyntaxError(`Unexpected token '${secretFragment}' in JSON`);
    },
  });

  for (const out of [await api.gates(), await api.audit(), await api.validateBatch("B-bad")]) {
    assert.equal(out.status, 500);
    assert.equal(out.body.error, "gate check failed; see server log");
    assert.ok(!JSON.stringify(out.body).includes(secretFragment));
  }
});

test("a failing batch listing returns a fixed message, not the raw error (which can carry a local path)", async () => {
  const err = console.error; console.error = () => {};
  try {
    const out = await createApi({ env: {}, listBatches: async () => { throw new Error("EACCES: permission denied, scandir '/private/voice/batches'"); } }).batches();
    assert.equal(out.status, 500);
    assert.equal(out.body.error, "batch listing failed; see server log");
  } finally { console.error = err; }
});
