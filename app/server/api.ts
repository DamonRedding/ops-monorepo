/**
 * The console's API as plain functions (no Express here), so it is testable and AI Studio can rewire the HTTP
 * layer freely. The browser calls these through server/index.ts; keys stay in the server's environment.
 *
 * Agents come from the read-only Retell gateway when RETELL_READ_KEY is set, otherwise from synthetic fixtures.
 * The app has no way to dial, send, publish or pay: the gateway exposes three reads only.
 */
import { createRetellReader } from "./integrations/retell-read/index.ts";
import { SYNTHETIC_AGENTS } from "./fixtures/agents.ts";
import { createGatesBridge } from "./integrations/gates/index.ts";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

export type AgentView = { id: string; name: string; voice: string; published: boolean; updatedAt: string };
type AgentReader = { listAgents: () => Promise<unknown> };
type Env = Record<string, string | undefined>;
export type BatchList = { source: "voice" | "synthetic"; batches: Array<{ id: string; rows: number }> };
const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export function toAgentView(a: Record<string, unknown>): AgentView {
  const ts = Number(a.last_modification_timestamp);
  return {
    id: String(a.agent_id ?? ""),
    name: String(a.agent_name ?? "(unnamed agent)"),
    voice: String(a.voice_id ?? ""),
    published: Boolean(a.is_published),
    updatedAt: Number.isFinite(ts) && ts > 0 ? new Date(ts).toISOString() : "",
  };
}

export function createApi({
  env,
  makeReader = (apiKey: string) => createRetellReader({ apiKey, env }),
  listBatches = () => createGatesBridge({ root: REPO_ROOT }).listBatches(),
}: { env: Env; makeReader?: (apiKey: string) => AgentReader; listBatches?: () => Promise<BatchList> }) {
  const key = env.RETELL_READ_KEY;
  return {
    health() {
      return { ok: true, retell: key ? "configured" : "synthetic" };
    },
    async agents(): Promise<{ status: number; body: { source?: "retell" | "synthetic"; agents?: AgentView[]; error?: string } }> {
      if (!key) return { status: 200, body: { source: "synthetic", agents: SYNTHETIC_AGENTS } };
      try {
        const raw = await makeReader(key).listAgents();
        const list = Array.isArray(raw) ? raw : [];
        return { status: 200, body: { source: "retell", agents: list.map((a) => toAgentView(a as Record<string, unknown>)) } };
      } catch (e) {
        return { status: 502, body: { error: (e as Error).message } };
      }
    },
    /** Staged batches (ids and row counts only), or synthetic fixtures when none are staged. Read-only. */
    async batches(): Promise<{ status: number; body: Partial<BatchList> & { error?: string } }> {
      try {
        return { status: 200, body: await listBatches() };
      } catch (e) {
        return { status: 500, body: { error: (e as Error).message } };
      }
    },
  };
}
