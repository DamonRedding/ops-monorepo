import { useMemo, useState } from "react";
import type { AuditResponse } from "../../types.ts";
import { EmptyState, ErrorState, LoadingState } from "../StatePanels.tsx";

type LevelFilter = "ALL" | "RED" | "AMBER";

export function AuditView({
  loading,
  error,
  audit,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  audit: AuditResponse | null;
  onRetry: () => void;
}) {
  const [level, setLevel] = useState<LevelFilter>("ALL");

  const findings = audit?.findings ?? [];
  const filtered = useMemo(
    () => (level === "ALL" ? findings : findings.filter((f) => f.level === level)),
    [findings, level],
  );

  return (
    <section aria-labelledby="audit-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 id="audit-heading" className="text-xl font-semibold tracking-tight text-slate-900">
            Post-Call Audit
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Summary of the latest post-call rule audit across placed calls. Call IDs only; no phone numbers or transcripts.
          </p>
        </div>
        {audit && (
          <p className="text-xs font-mono tabular-nums text-slate-500">
            Last audit: {audit.ranAt ? audit.ranAt.slice(0, 16).replace("T", " ") + " UTC" : "—"}
          </p>
        )}
      </div>

      {loading && <LoadingState rows={4} label="Loading post-call audit summary" />}

      {!loading && error && (
        <ErrorState
          title="Could not load post-call audit"
          message={error}
          onRetry={onRetry}
        />
      )}

      {!loading && !error && !audit && (
        <EmptyState
          title="No post-call audit available"
          description="No audit run output has been recorded yet."
          actionLabel="Reload audit"
          onAction={onRetry}
        />
      )}

      {!loading && !error && audit && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">Calls Checked</div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {audit.callsChecked}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">Red Findings</div>
              <div className={`mt-1 text-2xl font-semibold font-mono tabular-nums ${audit.red > 0 ? "text-red-700" : "text-slate-900"}`}>
                {audit.red}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">Amber Findings</div>
              <div className={`mt-1 text-2xl font-semibold font-mono tabular-nums ${audit.amber > 0 ? "text-amber-700" : "text-slate-900"}`}>
                {audit.amber}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">Opt-Outs Detected</div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {audit.optedOutCount}
              </div>
            </div>
          </div>

          {audit.callsChecked === 0 && findings.length === 0 ? (
            <EmptyState
              title="No outbound calls audited"
              description="The audit export has 0 calls checked. Place or export calls in the owner workflow before reviewing audit findings."
            />
          ) : findings.length === 0 ? (
            <EmptyState
              title="No audit findings"
              description={`Checked ${audit.callsChecked} calls with zero red or amber rule violations.`}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900">Audit findings</h3>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md" role="group" aria-label="Filter findings by severity">
                  {(
                    [
                      ["ALL", `All (${findings.length})`],
                      ["RED", `Red (${findings.filter((f) => f.level === "RED").length})`],
                      ["AMBER", `Amber (${findings.filter((f) => f.level === "AMBER").length})`],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={level === value}
                      onClick={() => setLevel(value)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 whitespace-nowrap shrink-0 cursor-pointer ${
                        level === value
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
                    title={`No ${level.toLowerCase()} findings`}
                    description="No audit findings match the selected severity filter."
                    actionLabel="Show all findings"
                    onAction={() => setLevel("ALL")}
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                        <th className="py-2.5 px-4 w-24">Level</th>
                        <th className="py-2.5 px-4">Call ID</th>
                        <th className="py-2.5 px-4">Rule / Finding</th>
                        <th className="py-2.5 px-4 text-right">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filtered.map((f, idx) => (
                        <tr key={`${f.call_id}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <span
                              className={`inline-block font-mono text-xs font-semibold px-2 py-0.5 rounded border ${
                                f.level === "RED"
                                  ? "text-red-800 bg-red-50 border-red-200"
                                  : "text-amber-800 bg-amber-50 border-amber-200"
                              }`}
                            >
                              {f.level}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900">
                            {f.call_id}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">
                            {f.rule}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                            {f.at ? f.at.slice(0, 16).replace("T", " ") + " UTC" : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
