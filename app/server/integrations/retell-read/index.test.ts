// RED first. The one gateway from the app to Retell: read endpoints only, bounded, with timeouts and a breaker.
// Run: node --test "app/server/integrations/**/*.test.ts"   (Node 24 runs TypeScript directly)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRetellReader, READ_ENDPOINTS } from "./index.ts";

type Call = { url: string; init: RequestInit };
function fakeFetch(responses: Array<{ status?: number; body?: unknown; delayMs?: number } | Error>) {
  const calls: Call[] = [];
  const impl = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const r = responses.shift() ?? { body: {} };
    if (r instanceof Error) throw r;
    if (r.delayMs) await new Promise((res, rej) => { const t = setTimeout(res, r.delayMs); init.signal?.addEventListener("abort", () => { clearTimeout(t); rej(new Error("aborted")); }); });
    return new Response(JSON.stringify(r.body ?? {}), { status: r.status ?? 200 });
  };
  return { calls, impl };
}
const reader = (f: ReturnType<typeof fakeFetch>, o = {}) => createRetellReader({ apiKey: "key_read", fetchImpl: f.impl as typeof fetch, timeoutMs: 200, ...o });

test("the reader exposes exactly getAgent, getRetellLlm and listAgents (round table D6)", () => {
  const r = reader(fakeFetch([]));
  assert.deepEqual(Object.keys(r).sort(), ["getAgent", "getRetellLlm", "listAgents"]);
  assert.deepEqual(Object.keys(READ_ENDPOINTS).sort(), ["getAgent", "getRetellLlm", "listAgents"]);
  for (const e of Object.values(READ_ENDPOINTS)) assert.ok(!/create|update|delete|publish|import|register|call/i.test(e.path), e.path);
});

test("listAgents and getAgent send the key to Retell's read paths", async () => {
  const f = fakeFetch([{ body: [{ agent_id: "a1" }] }, { body: { agent_id: "a1" } }]);
  const r = reader(f);
  assert.deepEqual(await r.listAgents(), [{ agent_id: "a1" }]);
  await r.getAgent("a1", 3);
  assert.equal(f.calls[0].url, "https://api.retellai.com/list-agents");
  assert.equal(f.calls[0].init.method, "GET");
  assert.equal((f.calls[0].init.headers as Record<string, string>).Authorization, "Bearer key_read");
  assert.equal(f.calls[1].url, "https://api.retellai.com/get-agent/a1?version=3");
});

test("a slow Retell response times out instead of hanging the app", async () => {
  await assert.rejects(reader(fakeFetch([{ delayMs: 1000 }]), { retries: 0 }).getAgent("a1"), /timed out/);
  // with retries, every attempt is bounded too: three slow responses still end in a timeout, not a hang
  await assert.rejects(reader(fakeFetch([{ delayMs: 1000 }, { delayMs: 1000 }, { delayMs: 1000 }]), { backoffMs: 1 }).getAgent("a1"), /timed out/);
});

test("reads retry a transient failure, at most twice", async () => {
  const f = fakeFetch([{ status: 503 }, { status: 503 }, { body: { agent_id: "a1" } }]);
  assert.equal((await reader(f, { backoffMs: 1 }).getAgent("a1")).agent_id, "a1");
  const g = fakeFetch([{ status: 503 }, { status: 503 }, { status: 503 }, { body: {} }]);
  await assert.rejects(reader(g, { backoffMs: 1 }).getAgent("a1"), /503/);
  assert.equal(g.calls.length, 3);
});

test("a 4xx is not retried", async () => {
  const f = fakeFetch([{ status: 401 }, { body: {} }]);
  await assert.rejects(reader(f, { backoffMs: 1 }).getAgent("a1"), /401/);
  assert.equal(f.calls.length, 1);
});

test("after repeated failures the breaker opens and fails fast, then recovers", async () => {
  let now = 0;
  const f = fakeFetch(Array.from({ length: 20 }, () => ({ status: 500 })));
  const r = reader(f, { backoffMs: 0, retries: 0, breakerThreshold: 3, breakerCooldownMs: 1000, clock: () => now });
  for (let i = 0; i < 3; i++) await assert.rejects(r.getAgent("a1"));
  const before = f.calls.length;
  await assert.rejects(r.getAgent("a1"), /Retell unavailable/);
  assert.equal(f.calls.length, before, "no request while open");
  now = 2000;
  const ok = fakeFetch([{ body: { agent_id: "a1" } }]);
  const r2 = reader(ok, { breakerThreshold: 3, breakerCooldownMs: 1000, clock: () => now });
  assert.equal((await r2.getAgent("a1")).agent_id, "a1");
});

test("ids are validated so a caller can't steer the path", async () => {
  await assert.rejects(reader(fakeFetch([])).getAgent("../create-phone-call"), /invalid id/);
});

test("refuses to start without a key, or with the dialing key's name in the environment", () => {
  assert.throws(() => createRetellReader({ apiKey: "" }), /RETELL_READ_KEY/);
  assert.throws(() => createRetellReader({ apiKey: "k", env: { RETELL_DIAL_KEY: "x" } }), /dialing key/);
  // Same shape rule as check-tool-gates: DIAL plus KEY, TOKEN or SECRET.
  assert.throws(() => createRetellReader({ apiKey: "k", env: { VOICE_DIAL_TOKEN: "x" } }), /dialing key/);
  assert.throws(() => createRetellReader({ apiKey: "k", env: { dialer_secret: "x" } }), /dialing key/);
  assert.doesNotThrow(() => createRetellReader({ apiKey: "k", env: { DIAL_TIMEOUT: "5" } }));
});
