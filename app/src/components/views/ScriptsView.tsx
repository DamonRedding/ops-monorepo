import type { AgentDetail, LlmScript } from "../../types.ts";
import { EmptyState, ErrorState, LoadingState } from "../StatePanels.tsx";

export function ScriptsView({
  loading,
  error,
  agents,
  llms,
  selectedAgentId,
  onSelectAgent,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  agents: AgentDetail[];
  llms: Record<string, LlmScript>;
  selectedAgentId: string;
  onSelectAgent: (id: string) => void;
  onRetry: () => void;
}) {
  const current = agents.find((a) => a.id === selectedAgentId) ?? agents[0] ?? null;
  const llm = current?.llmId ? llms[current.llmId] ?? null : null;

  return (
    <section aria-labelledby="scripts-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 id="scripts-heading" className="text-xl font-semibold tracking-tight text-slate-900">
            Scripts
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Read-only inspection of the selected agent&apos;s begin message and LLM general prompt.
          </p>
        </div>
      </div>

      {loading && <LoadingState rows={4} label="Loading agent scripts" />}

      {!loading && error && (
        <ErrorState
          title="Could not load agent scripts"
          message={error}
          onRetry={onRetry}
        />
      )}

      {!loading && !error && agents.length === 0 && (
        <EmptyState
          title="No agents available"
          description="There are no agents to inspect scripts for yet."
          actionLabel="Reload scripts"
          onAction={onRetry}
        />
      )}

      {!loading && !error && current && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="p-4 sm:px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3">
              <label htmlFor="script-agent-select" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                Selected agent
              </label>
              <select
                id="script-agent-select"
                value={current.id}
                onChange={(e) => onSelectAgent(e.target.value)}
                className="text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 focus:bg-white focus:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} (v{a.version})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
              <span>{current.id}</span>
              <span aria-hidden="true">·</span>
              <span>v{current.version}</span>
              <span aria-hidden="true">·</span>
              <span>{current.published ? "Published" : "Draft"}</span>
              {llm && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{llm.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{llm.model}</span>
                </>
              )}
            </div>
          </div>

          {!llm ? (
            <div className="p-6">
              <EmptyState
                title="No LLM script attached"
                description={`Agent "${current.name}" does not reference a Retell LLM prompt record.`}
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              <div className="p-6 space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-sm font-semibold text-slate-900">Begin message</h3>
                  <span className="text-xs text-slate-500">Played verbatim on answer</span>
                </div>
                {llm.beginMessage ? (
                  <p className="text-sm leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-md p-4 whitespace-pre-wrap">
                    {llm.beginMessage}
                  </p>
                ) : (
                  <p className="text-sm text-slate-500 italic">No begin message configured for this LLM.</p>
                )}
              </div>

              <div className="p-6 space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-sm font-semibold text-slate-900">General prompt</h3>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {llm.generalPrompt.length} chars
                  </span>
                </div>
                {llm.generalPrompt ? (
                  <pre className="text-xs sm:text-sm font-mono leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-md p-4 whitespace-pre-wrap overflow-x-auto">
                    {llm.generalPrompt}
                  </pre>
                ) : (
                  <p className="text-sm text-slate-500 italic">No general prompt text configured for this LLM.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
