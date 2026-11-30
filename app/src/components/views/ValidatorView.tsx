import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { BatchSummary, BatchValidationResponse } from "../../types.ts";
import { EmptyState, ErrorState, LoadingState } from "../StatePanels.tsx";

type VerdictFilter = "all" | "pass" | "fail";

export function ValidatorView({
  loading,
  error,
  batches,
  selectedBatchId,
  validation,
  onSelectBatch,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  batches: BatchSummary[];
  selectedBatchId: string;
  validation: BatchValidationResponse | null;
  onSelectBatch: (id: string) => void;
  onRetry: () => void;
}) {
  const [filter, setFilter] = useState<VerdictFilter>("all");
  const [query, setQuery] = useState("");

  const rows = validation?.rows ?? [];
  const passCount = rows.filter((r) => r.pass).length;
  const failCount = rows.length - passCount;

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "pass" && !r.pass) return false;
      if (filter === "fail" && r.pass) return false;
      if (!q) return true;
      return (
        r.contact_id.toLowerCase().includes(q) ||
        r.fails.some((f) => f.toLowerCase().includes(q)) ||
        r.warns.some((w) => w.toLowerCase().includes(q))
      );
    });
  }, [rows, filter, query]);

  return (
    <section aria-labelledby="validator-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 id="validator-heading" className="text-xl font-semibold tracking-tight text-slate-900">
            Validator Results
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Per-row batch validator verdicts by contact ID. Full phone numbers are never shown.
          </p>
        </div>
        {validation && (
          <p className="text-xs font-mono tabular-nums text-slate-500">
            {rows.length} rows · {passCount} pass · {failCount} fail
          </p>
        )}
      </div>

      {batches.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <label htmlFor="validator-batch-select" className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Batch
            </label>
            <select
              id="validator-batch-select"
              value={selectedBatchId}
              onChange={(e) => onSelectBatch(e.target.value)}
              className="text-sm font-mono font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 focus:outline-none focus:bg-white focus:border-slate-400"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.id} ({b.rows} rows)
                </option>
              ))}
            </select>
          </div>

          {validation?.stagedAt && (
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Staged {validation.stagedAt.slice(0, 16).replace("T", " ")} UTC
            </span>
          )}
        </div>
      )}

      {loading && <LoadingState rows={5} label="Loading batch validator results" />}

      {!loading && error && (
        <ErrorState
          title="Could not load batch validator results"
          message={error}
          onRetry={onRetry}
        />
      )}

      {!loading && !error && batches.length === 0 && (
        <EmptyState
          title="No batches available to validate"
          description="There are no staged batches in this workspace yet."
          actionLabel="Reload batches"
          onAction={onRetry}
        />
      )}

      {!loading && !error && validation && rows.length === 0 && (
        <EmptyState
          title={`No rows in ${validation.batchId}`}
          description="This batch contains a header row only, so there are no contact entries to validate."
        />
      )}

      {!loading && !error && validation && rows.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by contact ID or rule"
                aria-label="Filter validator rows"
                className="w-full pl-9 pr-3 py-1.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-md placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-400"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md self-start sm:self-auto" role="group" aria-label="Filter by verdict">
              {(
                [
                  ["all", `All (${rows.length})`],
                  ["pass", `Pass (${passCount})`],
                  ["fail", `Fail (${failCount})`],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

          {filteredRows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No matching validator rows"
                description="No rows match the selected verdict filter or contact search query."
                actionLabel="Clear filters"
                onAction={() => {
                  setFilter("all");
                  setQuery("");
                }}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4 w-16">Row</th>
                    <th className="py-2.5 px-4">Contact ID</th>
                    <th className="py-2.5 px-4 w-28">Result</th>
                    <th className="py-2.5 px-4">Rule Failures & Warnings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredRows.map((item) => (
                    <tr key={`${item.row}-${item.contact_id}`} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500">
                        {item.row}
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-slate-900">
                        {item.contact_id}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block font-mono text-xs font-semibold px-2 py-0.5 rounded border ${
                            item.pass
                              ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                              : "text-red-800 bg-red-50 border-red-200"
                          }`}
                        >
                          {item.pass ? "PASS" : "FAIL"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {item.fails.length > 0 ? (
                          <ul className="space-y-1 text-red-800">
                            {item.fails.map((rule, idx) => (
                              <li key={idx}>{rule}</li>
                            ))}
                          </ul>
                        ) : item.warns.length > 0 ? (
                          <ul className="space-y-1 text-amber-800">
                            {item.warns.map((warn, idx) => (
                              <li key={idx}>Warning: {warn}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-slate-500">All validator checks passed</span>
                        )}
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
