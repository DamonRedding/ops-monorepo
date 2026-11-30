/**
 * The app's ONE gateway to Retell, and it only reads agents and their LLM settings.
 *
 * Why: the console shows agents and what they say, but must never place a call, start a batch, publish an agent or
 * buy a number. Two things guarantee that, strongest first:
 *   1. The key: RETELL_READ_KEY is a Retell key with "Restrict permissions" on and Call = No Access, so Retell
 *      itself refuses any call made with it, whatever code runs.
 *   2. This module exposes exactly three reads (round table D6): getAgent, getRetellLlm, listAgents. There is no
 *      generic "request" method, and no call or phone-number data (those carry people's numbers).
 * CI (tools/check-app-boundary.mjs) also fails any app code that names a dial, send, publish or pay endpoint.
 * Stability (Release It!): every request has a timeout; reads retry a transient 5xx/network failure at most twice
 * with backoff; a circuit breaker fails fast while Retell is down.
 */

export const RETELL_API = "https://api.retellai.com";

export const READ_ENDPOINTS = {
  getAgent: { method: "GET", path: "/get-agent/:id" },
  listAgents: { method: "GET", path: "/list-agents" },
  getRetellLlm: { method: "GET", path: "/get-retell-llm/:id" },
} as const;

export type ReaderOptions = {
  apiKey: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  retries?: number;
  backoffMs?: number;
  breakerThreshold?: number;
  breakerCooldownMs?: number;
  clock?: () => number;
  env?: Record<string, string | undefined>;
};

const ID = /^[A-Za-z0-9_-]{1,128}$/;

export function createRetellReader(opts: ReaderOptions) {
  if (!opts.apiKey) throw new Error("RETELL_READ_KEY is not set (a Retell key with Call = No Access)");
  const env = opts.env ?? (typeof process !== "undefined" ? process.env : {});
  // The owner's dialing key must never be in the app's environment. Matched by shape, not by name (the same rule
  // as agent-team-kit/scripts/check-tool-gates.mjs): DIAL plus KEY, TOKEN or SECRET.
  const leaked = Object.keys(env).filter((k) => /DIAL/i.test(k) && /KEY|TOKEN|SECRET/i.test(k) && env[k]);
  if (leaked.length) throw new Error(`a dialing key (${leaked.join(", ")}) is in the app's environment; remove it. The app may hold only the read-scoped key`);

  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 8000;
  const retries = opts.retries ?? 2;
  const backoffMs = opts.backoffMs ?? 300;
  const threshold = opts.breakerThreshold ?? 5;
  const cooldown = opts.breakerCooldownMs ?? 30000;
  const clock = opts.clock ?? Date.now;
  let failures = 0;
  let openUntil = 0;

  async function request(name: keyof typeof READ_ENDPOINTS, id?: string, query?: Record<string, string>) {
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
          headers: { Authorization: `Bearer ${opts.apiKey}` },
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
    getAgent: (id: string, version?: number) => request("getAgent", id, version === undefined ? undefined : { version: String(version) }),
    listAgents: () => request("listAgents"),
    getRetellLlm: (id: string) => request("getRetellLlm", id),
  };
}
