// RED first. The one gateway from the app to Retell: read endpoints only, bounded, with timeouts and a breaker.
// Run: node --test server/integrations/*.test.ts   (Node 24 runs TypeScript directly)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRetellReader, READ_ENDPOINTS } from "./retell-read.ts";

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

test("only read endpoints exist on the reader", () => {
  const r = reader(fakeFetch([]));
  for (const name of Object.keys(r)) assert.match(name, /^(get|list)/, name);
  assert.ok(!("createPhoneCall" in r) && !("createBatchCall" in r) && !("publishAgent" in r));
  for (const e of Object.values(READ_ENDPOINTS)) assert.ok(!/create|update|delete|publish|import|register/i.test(e.path), e.path);
});

test("listCalls pages through Retell's /v3/list-calls with the key and a bounded limit", async () => {
  const f = fakeFetch([{ body: { items: [{ call_id: "a" }], has_more: true, pagination_key: "p2" } }, { body: { items: [{ call_id: "b" }], has_more: false } }]);
  const out = await reader(f).listCalls({ sinceMs: 1 });
  assert.deepEqual(out.map((c: { call_id: string }) => c.call_id), ["a", "b"]);
  assert.equal(f.calls[0].url, "https://api.retellai.com/v3/list-calls");
  assert.equal((f.calls[0].init.headers as Record<string, string>).Authorization, "Bearer key_read");
  const body = JSON.parse(String(f.calls[0].init.body));
  assert.ok(body.limit <= 1000);
  assert.equal(JSON.parse(String(f.calls[1].init.body)).pagination_key, "p2");
});

test("listCalls stops at maxCalls even if Retell says there is more", async () => {
  const many = Array.from({ length: 50 }, () => ({ body: { items: Array.from({ length: 100 }, (_, i) => ({ call_id: String(i) })), has_more: true, pagination_key: "k" } }));
  const out = await reader(fakeFetch(many), { maxCalls: 250 }).listCalls({});
  assert.equal(out.length, 250);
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
  assert.throws(() => createRetellReader({ apiKey: "" }), /RETELL_READ_API_KEY/);
  assert.throws(() => createRetellReader({ apiKey: "k", env: { RETELL_DIAL_API_KEY: "x" } }), /dialing key/);
});
