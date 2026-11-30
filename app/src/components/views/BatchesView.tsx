import { ArrowRight } from "lucide-react";
import type { BatchSummary } from "../../types.ts";
import { EmptyState, ErrorState, LoadingState } from "../StatePanels.tsx";

export function BatchesView({
  loading,
  error,
  batches,
  source,
  onRetry,
  onInspectValidation,
}: {
  loading: boolean;
  error: string | null;
  batches: BatchSummary[];
  source: "voice" | "synthetic" | null;
  onRetry: () => void;
  onInspectValidation: (batchId: string) => void;
}) {
  const totalRows = batches.reduce((sum, b) => sum + b.rows, 0);

  return (
    <section aria-labelledby="batches-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 id="batches-heading" className="text-xl font-semibold tracking-tight text-slate-900">
            Staged Batches
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Batches waiting for operator validation and dispatch outside this console. Row counts only; phone numbers are never displayed.
          </p>
        </div>
        {source && (
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            Source: {source === "voice" ? "Local voice/batches/" : "Synthetic demo fixtures"} · {batches.length} batches · {totalRows} rows
          </p>
        )}
      </div>

      {loading && <LoadingState rows={3} label="Loading staged batches" />}

      {!loading && error && (
        <ErrorState
          title="Could not load staged batches"
          message={error}
          onRetry={onRetry}
        />
      )}

      {!loading && !error && batches.length === 0 && (
        <EmptyState
          title="No staged batches"
          description="No CSV batch files are currently staged under voice/batches/. Stage a batch in the owner workspace to inspect it here."
          actionLabel="Reload batches"
          onAction={onRetry}
        />
      )}

      {!loading && !error && batches.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Batch ID</th>
                  <th className="py-2.5 px-4 text-right">Row Count</th>
                  <th className="py-2.5 px-4">Readiness Note</th>
                  <th className="py-2.5 px-4 text-right">Validator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {batches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">
                      {batch.id}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {batch.rows}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {batch.rows === 0 ? "Empty batch file (header only)" : "Awaiting validator review and owner terminal approval"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onInspectValidation(batch.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        View validator results
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
