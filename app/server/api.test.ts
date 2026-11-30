// RED first. The console's API, independent of Express: health, and agents via the read-only Retell gateway when
// the server has RETELL_READ_KEY, synthetic fixtures when it doesn't (AI Studio previews never see real data).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createApi } from "./api.ts";
import { SYNTHETIC_AGENTS } from "./fixtures/agents.ts";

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
  const text = JSON.stringify(SYNTHETIC_AGENTS);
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

test("a batch-listing failure becomes a 500 with a plain message", async () => {
  const api = createApi({ env: {}, listBatches: async () => { throw new Error("EACCES voice/batches"); } });
  const out = await api.batches();
  assert.equal(out.status, 500);
  assert.match(out.body.error ?? "", /EACCES/);
});
