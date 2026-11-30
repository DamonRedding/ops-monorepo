/**
 * The console's API as plain functions (no Express here), so it is testable and AI Studio can rewire the HTTP
 * layer freely. The browser calls these through server/index.ts; keys stay in the server's environment.
 *
 * Agents and LLM scripts come from the read-only Retell gateway when RETELL_READ_KEY is set, otherwise from
 * synthetic fixtures. Batch validation, post-call audits, and launch gates come from the read-only gates bridge
 * when local voice/ data is staged, otherwise from synthetic fixtures. Phone numbers are never returned to the UI.
 */
import { createRetellReader } from "./integrations/retell-read/index.ts";
import { SYNTHETIC_AGENTS } from "./fixtures/agents.ts";
import {
  SYNTHETIC_AGENT_DETAILS,
  SYNTHETIC_AUDIT,
  SYNTHETIC_BATCH_VALIDATIONS,
  SYNTHETIC_GATES,
  SYNTHETIC_LLMS,
  type AgentDetail,
  type AuditFinding,
  type AuditSummary,
  type BatchValidationResult,
  type GatesOverview,
  type LlmScript,
} from "./fixtures/console.ts";
import {
  createGatesBridge,
  type AuditReport,
  type BatchReport,
  type GateReport,
} from "./integrations/gates/index.ts";
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

export type AgentView = { id: string; name: string; voice: string; published: boolean; updatedAt: string };
type AgentReader = {
  listAgents: () => Promise<unknown>;
  getAgent?: (id: string, version?: number) => Promise<unknown>;
  getRetellLlm?: (id: string) => Promise<unknown>;
};
type Env = Record<string, string | undefined>;
export type BatchList = { source: "voice" | "synthetic"; batches: Array<{ id: string; rows: number }> };

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const AGENT_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const BATCH_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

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

function extractLlmId(a: Record<string, unknown>): string {
  const engine = a.response_engine as Record<string, unknown> | undefined;
  return String(engine?.llm_id ?? a.llm_id ?? "");
}

function toAgentDetail(a: Record<string, unknown>): AgentDetail {
  const base = toAgentView(a);
  const ver = Number(a.version);
  return {
    ...base,
    version: Number.isFinite(ver) ? ver : 0,
    llmId: extractLlmId(a),
  };
}

function toLlmScript(raw: Record<string, unknown>, fallbackId: string): LlmScript {
  return {
    id: String(raw.llm_id ?? fallbackId),
    model: String(raw.model ?? "unknown"),
    beginMessage: String(raw.begin_message ?? ""),
    generalPrompt: String(raw.general_prompt ?? ""),
  };
}

function sanitizeBatchReport(batchId: string, report: BatchReport): BatchValidationResult {
  return {
    source: report.source === "synthetic" ? "synthetic" : "voice",
    batchId,
    stagedAt: "",
    // Explicitly strip `phone` from every row so full phone numbers never leave the server.
    rows: (report.rows ?? []).map((r) => ({
      row: r.row,
      contact_id: r.contact_id ? String(r.contact_id) : `row-${r.row}`,
      pass: Boolean(r.pass),
      fails: Array.isArray(r.fails) ? r.fails.map(String) : [],
      warns: Array.isArray(r.warns) ? r.warns.map(String) : [],
    })),
    provenance: Array.isArray(report.provenance)
      ? (report.provenance as BatchValidationResult["provenance"])
      : [],
    floor: Array.isArray(report.floor) ? report.floor.map(String) : [],
  };
}

function sanitizeAuditReport(report: AuditReport, ranAt: string): AuditSummary {
  const calls = Array.isArray(report.calls) ? (report.calls as Array<Record<string, unknown>>) : [];
  const findings: AuditFinding[] = [];
  let amber = 0;

  for (const c of calls) {
    const callId = String(c.call_id ?? "unknown-call");
    const at = typeof c.at === "string" ? c.at : null;
    const rawFindings = Array.isArray(c.findings) ? (c.findings as Array<Record<string, unknown>>) : [];
    for (const f of rawFindings) {
      const level = String(f.level ?? "").toUpperCase() === "RED" ? "RED" : "AMBER";
      if (level === "AMBER") amber++;
      findings.push({
        call_id: callId,
        at,
        level,
        rule: String(f.msg ?? f.rule ?? ""),
      });
    }
  }

  // Never forward `to_number` or raw phone numbers in `opted_out`.
  return {
    source: report.source === "synthetic" ? "synthetic" : "voice",
    ranAt,
    callsChecked: calls.length,
    red: Number(report.red ?? 0),
    amber,
    optedOutCount: Array.isArray(report.opted_out) ? report.opted_out.length : 0,
    findings,
  };
}

export function createApi({
  env,
  repoRoot = REPO_ROOT,
  makeReader = (apiKey: string) => createRetellReader({ apiKey, env }),
  listBatches = () => createGatesBridge({ root: repoRoot }).listBatches(),
  validateBatchBridge,
  auditCallsBridge,
  launchGatesBridge,
  killSwitchBridge,
}: {
  env: Env;
  repoRoot?: string;
  makeReader?: (apiKey: string) => AgentReader;
  listBatches?: () => Promise<BatchList>;
  validateBatchBridge?: (id: string) => Promise<BatchReport>;
  auditCallsBridge?: () => Promise<AuditReport>;
  launchGatesBridge?: () => Promise<GateReport>;
  killSwitchBridge?: () => Promise<{ source?: "synthetic"; on: boolean; reason: string | null }>;
}) {
  const key = env.RETELL_READ_KEY;
  const bridge = createGatesBridge({ root: repoRoot });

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

    async agentsWithScripts(): Promise<{
      status: number;
      body: { source?: "retell" | "synthetic"; agents?: AgentDetail[]; llms?: Record<string, LlmScript>; error?: string };
    }> {
      if (!key) {
        return { status: 200, body: { source: "synthetic", agents: SYNTHETIC_AGENT_DETAILS, llms: SYNTHETIC_LLMS } };
      }
      try {
        const reader = makeReader(key);
        const raw = await reader.listAgents();
        const list = Array.isArray(raw) ? raw : [];
        const agents = list.map((a) => toAgentDetail(a as Record<string, unknown>));
        const llmIds = [...new Set(agents.map((a) => a.llmId).filter((id) => id && AGENT_ID_RE.test(id)))];
        const llms: Record<string, LlmScript> = {};
        if (reader.getRetellLlm) {
          const settled = await Promise.allSettled(
            llmIds.map(async (llmId) => {
              const llmRaw = (await reader.getRetellLlm!(llmId)) as Record<string, unknown>;
              return toLlmScript(llmRaw, llmId);
            }),
          );
          for (const res of settled) {
            if (res.status === "fulfilled") llms[res.value.id] = res.value;
          }
        }
        return { status: 200, body: { source: "retell", agents, llms } };
      } catch (e) {
        return { status: 502, body: { error: (e as Error).message } };
      }
    },

    async agentDetail(id: string): Promise<{
      status: number;
      body: { source?: "retell" | "synthetic"; agent?: AgentDetail; llm?: LlmScript | null; error?: string };
    }> {
      if (!AGENT_ID_RE.test(id)) return { status: 400, body: { error: "Invalid agent id" } };
      if (!key) {
        const agent = SYNTHETIC_AGENT_DETAILS.find((a) => a.id === id);
        if (!agent) return { status: 404, body: { error: "Agent not found" } };
        return { status: 200, body: { source: "synthetic", agent, llm: SYNTHETIC_LLMS[agent.llmId] ?? null } };
      }
      try {
        const reader = makeReader(key);
        if (!reader.getAgent) return { status: 502, body: { error: "Retell reader does not support getAgent" } };
        const rawAgent = (await reader.getAgent(id)) as Record<string, unknown>;
        const agent = toAgentDetail(rawAgent);
        let llm: LlmScript | null = null;
        if (agent.llmId && AGENT_ID_RE.test(agent.llmId) && reader.getRetellLlm) {
          const rawLlm = (await reader.getRetellLlm(agent.llmId)) as Record<string, unknown>;
          llm = toLlmScript(rawLlm, agent.llmId);
        }
        return { status: 200, body: { source: "retell", agent, llm } };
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

    /** Batch validator verdicts by contact_id (phone numbers stripped). */
    async validateBatch(id: string): Promise<{ status: number; body: Partial<BatchValidationResult> & { error?: string } }> {
      if (!BATCH_ID_RE.test(id)) return { status: 400, body: { error: "Invalid batch id" } };
      const realBatchPath = join(repoRoot, "voice", "batches", `${id}.csv`);
      const hasRealBatch = existsSync(realBatchPath);

      if (validateBatchBridge || hasRealBatch) {
        try {
          const fn = validateBatchBridge ?? ((batchId: string) => bridge.validateBatch(batchId));
          const report = await fn(id);
          const sanitized = sanitizeBatchReport(id, report);
          if (hasRealBatch) {
            try {
              sanitized.stagedAt = statSync(realBatchPath).mtime.toISOString();
            } catch {
              sanitized.stagedAt = "";
            }
          }
          return { status: 200, body: sanitized };
        } catch (e) {
          return { status: 500, body: { error: (e as Error).message } };
        }
      }

      const synthetic = SYNTHETIC_BATCH_VALIDATIONS[id];
      if (!synthetic) return { status: 404, body: { error: "Batch not found" } };
      return { status: 200, body: synthetic };
    },

    /** Post-call audit summary and findings (phone numbers stripped). */
    async audit(): Promise<{ status: number; body: Partial<AuditSummary> & { error?: string } }> {
      const callsPath = join(repoRoot, "voice", "vendor", "calls.json");
      const hasRealCalls = existsSync(callsPath);

      if (auditCallsBridge || hasRealCalls) {
        try {
          const fn = auditCallsBridge ?? (() => bridge.auditCalls());
          const report = await fn();
          if (report.source === "synthetic" && !auditCallsBridge) {
            return { status: 200, body: SYNTHETIC_AUDIT };
          }
          let ranAt = new Date().toISOString();
          if (hasRealCalls) {
            try {
              ranAt = statSync(callsPath).mtime.toISOString();
            } catch {
              // keep current timestamp fallback
            }
          }
          return { status: 200, body: sanitizeAuditReport(report, ranAt) };
        } catch (e) {
          return { status: 500, body: { error: (e as Error).message } };
        }
      }

      return { status: 200, body: SYNTHETIC_AUDIT };
    },

    /** Launch-gate readiness and read-only kill switch status. */
    async gates(): Promise<{ status: number; body: Partial<GatesOverview> & { error?: string } }> {
      const gatesPath = join(repoRoot, "voice", "launch-gates.json");
      const hasRealGates = existsSync(gatesPath);

      try {
        const killFn = killSwitchBridge ?? (() => bridge.killSwitch.status());
        const killSwitch = await killFn();

        if (launchGatesBridge || hasRealGates) {
          const gatesFn = launchGatesBridge ?? (() => bridge.launchGates());
          const report = await gatesFn();
          if (report.source === "synthetic") {
            return {
              status: 200,
              body: {
                ...SYNTHETIC_GATES,
                killSwitch,
              },
            };
          }
          const results = Array.isArray(report.results) ? report.results : [];
          return {
            status: 200,
            body: {
              source: "voice",
              launch: {
                ready: Boolean(report.ready),
                missing: results.filter((g) => g.required && !g.pass).map((g) => g.id),
                results,
                gatesSha256: String(report.gates_sha256 ?? ""),
              },
              killSwitch,
            },
          };
        }

        // No voice/launch-gates.json staged: serve synthetic gate fixtures (never ready), while still
        // surfacing a real voice/KILL file if present on disk.
        return {
          status: 200,
          body: {
            ...SYNTHETIC_GATES,
            killSwitch: killSwitch.on ? killSwitch : SYNTHETIC_GATES.killSwitch,
          },
        };
      } catch (e) {
        return { status: 500, body: { error: (e as Error).message } };
      }
    },
  };
}
