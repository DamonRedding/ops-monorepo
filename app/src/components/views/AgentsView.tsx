import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import type { AgentDetail } from "../../types.ts";
import { EmptyState, ErrorState, LoadingState } from "../StatePanels.tsx";

type FilterState = "all" | "published" | "draft";

export function AgentsView({
  loading,
  error,
  agents,
  source,
  onRetry,
  onInspectScript,
}: {
  loading: boolean;
  error: string | null;
  agents: AgentDetail[];
  source: "retell" | "synthetic" | null;
  onRetry: () => void;
  onInspectScript: (agentId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterState>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return agents.filter((a) => {
      if (filter === "published" && !a.published) return false;
      if (filter === "draft" && a.published) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.voice.toLowerCase().includes(q)
      );
    });
  }, [agents, filter, query]);

  return (
    <section aria-labelledby="agents-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 id="agents-heading" className="text-xl font-semibold tracking-tight text-slate-900">
            Agents
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Read-only Retell agent inventory, active version numbers, and published state.
          </p>
        </div>
        {source && (
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            Source: {source === "retell" ? "Retell (read-only)" : "Synthetic demo fixtures"} · {agents.length} total
          </p>
        )}
      </div>

      {loading && <LoadingState rows={3} label="Loading Retell agents" />}

      {!loading && error && (
        <ErrorState
          title="Could not load Retell agents"
          message={error}
          onRetry={onRetry}
        />
      )}

      {!loading && !error && agents.length === 0 && (
        <EmptyState
          title="No agents returned"
          description="No Retell voice agents are available for this workspace yet. Check the server configuration or reload to inspect demo fixtures."
          actionLabel="Reload agents"
          onAction={onRetry}
        />
      )}

      {!loading && !error && agents.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by name, ID, or voice"
                aria-label="Filter agents"
                className="w-full pl-9 pr-3 py-1.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-md placeholder:text-slate-400 focus:bg-white focus:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md self-start sm:self-auto" role="group" aria-label="Filter by published state">
              {(
                [
                  ["all", "All"],
                  ["published", "Published"],
                  ["draft", "Draft"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === value
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No matching agents"
                description="No agents match the current search text or published filter."
                actionLabel="Clear filters"
                onAction={() => {
                  setQuery("");
                  setFilter("all");
                }}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Agent</th>
                    <th className="py-2.5 px-4">Version</th>
                    <th className="py-2.5 px-4">Voice</th>
                    <th className="py-2.5 px-4">Published State</th>
                    <th className="py-2.5 px-4">Last Modified</th>
                    <th className="py-2.5 px-4 text-right">Script</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filtered.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{row.name}</div>
                        <div className="text-xs font-mono text-slate-500 mt-0.5">{row.id}</div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                        v{row.version}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">
                        {row.voice || "—"}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block font-mono text-xs font-semibold px-2 py-0.5 rounded border ${
                            row.published
                              ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                              : "text-amber-800 bg-amber-50 border-amber-200"
                          }`}
                        >
                          {row.published ? "PUBLISHED" : "DRAFT"}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {row.updatedAt ? row.updatedAt.slice(0, 10) : "—"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onInspectScript(row.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Inspect script
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
