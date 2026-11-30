/**
 * The app's ONE gateway to Retell, and it only reads.
 *
 * Why it exists: the GUI shows calls, agents and settings, but must never place a call, start a batch, publish an
 * agent or buy a number. Three things guarantee that, from strongest to weakest:
 *   1. The key: RETELL_READ_API_KEY is a Retell key with "Restrict permissions" on and Call = No Access, so Retell
 *      itself refuses any call made with it, whatever code runs.
 *   2. This module exposes read endpoints only (READ_ENDPOINTS); there is no generic "request" method to misuse.
 *   3. CI (tools/check-app-boundary.mjs) fails any app code that reaches Retell outside this file, or that names a
 *      call/batch/publish endpoint anywhere.
 * Stability (Release It!): every request has a timeout; list results are paged with a hard cap; reads retry a
 * transient 5xx/network failure at most twice with backoff; a circuit breaker fails fast while Retell is down.
 *
 * Paths are from Retell's API reference (Nov 2026). [UNVERIFIED: get-call's version prefix; check once against
 * a real response and fix READ_ENDPOINTS if it differs.]
 */

export const RETELL_API = "https://api.retellai.com";

export const READ_ENDPOINTS = {
  listCalls: { method: "POST", path: "/v3/list-calls" },
  getCall: { method: "GET", path: "/v1/get-call/:id" },
  getAgent: { method: "GET", path: "/get-agent/:id" },
  listAgents: { method: "GET", path: "/list-agents" },
  getRetellLlm: { method: "GET", path: "/get-retell-llm/:id" },
  listPhoneNumbers: { method: "GET", path: "/list-phone-numbers" },
} as const;

export type ReaderOptions = {
  apiKey: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  retries?: number;
  backoffMs?: number;
  maxCalls?: number;
  breakerThreshold?: number;
  breakerCooldownMs?: number;
  clock?: () => number;
  env?: Record<string, string | undefined>;
};

const ID = /^[A-Za-z0-9_-]{1,128}$/;

export function createRetellReader(opts: ReaderOptions) {
  if (!opts.apiKey) throw new Error("RETELL_READ_API_KEY is not set (a Retell key with Call = No Access)");
  const env = opts.env ?? (typeof process !== "undefined" ? process.env : {});
  // The owner's dialing key must never be in the app's environment. Matched by shape, not by name, so this file
  // doesn't contain the name the boundary check forbids.
  const leaked = Object.keys(env).filter((k) => /DIAL/i.test(k) && /KEY/i.test(k) && env[k]);
  if (leaked.length) throw new Error(`a dialing key (${leaked.join(", ")}) is in the app's environment; remove it. The app may hold only the read-scoped key`);

  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 8000;
  const retries = opts.retries ?? 2;
  const backoffMs = opts.backoffMs ?? 300;
  const maxCalls = opts.maxCalls ?? 5000;
  const threshold = opts.breakerThreshold ?? 5;
  const cooldown = opts.breakerCooldownMs ?? 30000;
  const clock = opts.clock ?? Date.now;
  let failures = 0;
  let openUntil = 0;

  async function request(name: keyof typeof READ_ENDPOINTS, id?: string, body?: unknown, query?: Record<string, string>) {
    const ep = READ_ENDPOINTS[name];
    if (ep.path.includes(":id") && !(id && ID.test(id))) throw new Error(`invalid id for ${name}`);
    if (clock() < openUntil) throw new Error("Retell unavailable (circuit open after repeated failures); try again shortly");
    const qs = query ? "?" + new URLSearchParams(query).toString() : "";
    const url = RETELL_API + ep.path.replace(":id", id ?? "") + qs;
    let lastErr: Error = new Error("no attempt");
    for (let attempt = 0; attempt <= retries; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetchImpl(url, {
          method: ep.method,
          headers: { Authorization: `Bearer ${opts.apiKey}`, ...(body ? { "Content-Type": "application/json" } : {}) },
          body: body ? JSON.stringify(body) : undefined,
          signal: ctrl.signal,
        });
        if (res.status >= 500) throw Object.assign(new Error(`Retell ${res.status} on ${name}`), { retryable: true });
        if (!res.ok) throw Object.assign(new Error(`Retell ${res.status} on ${name}`), { retryable: false });
        failures = 0;
        return await res.json();
      } catch (e) {
        const err = e as Error & { retryable?: boolean; name?: string };
        lastErr = ctrl.signal.aborted ? Object.assign(new Error(`Retell ${name} timed out after ${timeoutMs} ms`), { retryable: true }) : err;
        const retryable = ctrl.signal.aborted || err.retryable !== false;
        if (!retryable || attempt === retries) break;
        await new Promise((r) => setTimeout(r, backoffMs * 2 ** attempt + Math.random() * backoffMs));
      } finally {
        clearTimeout(timer);
      }
    }
    failures++;
    if (failures >= threshold) openUntil = clock() + cooldown;
    throw lastErr;
  }

  return {
    /** Calls in a time range, newest first, paged with a hard cap (maxCalls). Transcripts aren't included: use getCall. */
    async listCalls(f: { sinceMs?: number; untilMs?: number; agentId?: string; batchCallId?: string } = {}) {
      const filter: Record<string, unknown> = {};
      if (f.agentId) filter.agent_id = { type: "string", op: "eq", value: f.agentId };
      if (f.batchCallId) filter.batch_call_id = { type: "string", op: "eq", value: f.batchCallId };
      if (f.sinceMs || f.untilMs) filter.start_timestamp = { type: "number", op: "between", value: [f.sinceMs ?? 0, f.untilMs ?? clock()] };
      const out: unknown[] = [];
      let key: string | undefined;
      do {
        const page = await request("listCalls", undefined, { filter_criteria: filter, limit: Math.min(1000, maxCalls - out.length), ...(key ? { pagination_key: key } : {}) });
        out.push(...(page.items ?? []));
        key = page.has_more ? page.pagination_key : undefined;
      } while (key && out.length < maxCalls);
      return out.slice(0, maxCalls) as Array<Record<string, unknown>>;
    },
    getCall: (id: string) => request("getCall", id),
    getAgent: (id: string, version?: number) => request("getAgent", id, undefined, version === undefined ? undefined : { version: String(version) }),
    listAgents: () => request("listAgents"),
    getRetellLlm: (id: string) => request("getRetellLlm", id),
    listPhoneNumbers: () => request("listPhoneNumbers"),
  };
}
