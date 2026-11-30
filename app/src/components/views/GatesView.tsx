import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { GatesResponse } from "../../types.ts";
import { EmptyState, ErrorState, LoadingState } from "../StatePanels.tsx";

export function GatesView({
  loading,
  error,
  gates,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  gates: GatesResponse | null;
  onRetry: () => void;
}) {
  const results = gates?.launch.results ?? [];

  return (
    <section aria-labelledby="gates-heading" className="space-y-6">
      <div>
        <h2 id="gates-heading" className="text-xl font-semibold tracking-tight text-slate-900">
          Gates &amp; Kill Switch
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Read-only launch-gate readiness and kill-switch state. Both controls are changed only in the owner terminal.
        </p>
      </div>

      {loading && <LoadingState rows={4} label="Loading launch gates and kill switch status" />}

      {!loading && error && (
        <ErrorState
          title="Could not load gates and kill switch"
          message={error}
          onRetry={onRetry}
        />
      )}

      {!loading && !error && !gates && (
        <EmptyState
          title="No gate data available"
          description="Could not retrieve launch gate or kill switch information."
          actionLabel="Reload gates"
          onAction={onRetry}
        />
      )}

      {!loading && !error && gates && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">Launch Readiness</div>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    {gates.launch.ready ? (
                      <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="w-5 h-5 text-red-700 shrink-0" aria-hidden="true" />
                    )}
                    <span
                      className={`font-mono text-base font-semibold ${
                        gates.launch.ready ? "text-emerald-800" : "text-red-800"
                      }`}
                    >
                      {gates.launch.ready ? "READY" : "NOT READY"}
                    </span>
                  </div>
                </div>
                <span className="text-xs text-slate-500">Tool check, not legal review</span>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
                {results.length === 0 ? (
                  <span>No launch gates are set up yet, so calling is not ready.</span>
                ) : gates.launch.missing.length > 0 ? (
                  <span>
                    Missing required gates:{" "}
                    <span className="font-mono text-slate-900">{gates.launch.missing.join(", ")}</span>
                  </span>
                ) : (
                  <span>All required launch gates currently report pass.</span>
                )}
              </div>
            </div>

            <div
              className={`bg-white border rounded-lg p-5 ${
                gates.killSwitch.on ? "border-red-300" : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">Kill Switch (voice/KILL)</div>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <span
                      className={`font-mono text-base font-semibold ${
                        gates.killSwitch.on ? "text-red-800" : "text-slate-900"
                      }`}
                    >
                      {gates.killSwitch.on ? "ON — STOPPED" : "OFF"}
                    </span>
                  </div>
                </div>
                <span className="text-xs text-slate-500 font-mono">
                  {gates.killSwitch.source === "synthetic" ? "Synthetic fixture" : "Read-only status"}
                </span>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                {gates.killSwitch.reason && (
                  <p className="font-medium text-red-800">Reason: {gates.killSwitch.reason}</p>
                )}
                <p>
                  Stops the owner dispatcher only. Pause Retell batches and flows yourself; set or clear in the owner terminal.
                </p>
              </div>
            </div>
          </div>

          {results.length === 0 ? (
            <EmptyState
              title="No launch gates configured"
              description="No gate entries were returned from voice/launch-gates.json."
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-4">
                <h3 className="text-sm font-semibold text-slate-900">Gate checklist</h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {results.filter((g) => g.pass).length} / {results.length} passing
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4">Gate ID</th>
                      <th className="py-2.5 px-4 w-20">Stage</th>
                      <th className="py-2.5 px-4">Requirement</th>
                      <th className="py-2.5 px-4 w-24">Required</th>
                      <th className="py-2.5 px-4 w-24">Status</th>
                      <th className="py-2.5 px-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {results.map((gate) => (
                      <tr key={gate.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                          {gate.id}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                          {gate.stage ?? "—"}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-800">
                          {gate.title ?? "—"}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {gate.required ? "Yes" : "Optional"}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block font-mono text-xs font-semibold px-2 py-0.5 rounded border ${
                              gate.pass
                                ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                                : "text-red-800 bg-red-50 border-red-200"
                            }`}
                          >
                            {gate.pass ? "PASS" : "FAIL"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {gate.fails.length > 0 ? (
                            <ul className="space-y-1 text-red-800">
                              {gate.fails.map((f, idx) => (
                                <li key={idx}>{f}</li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-slate-500">Check passed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
