/**
 * The app's bridge to the kit's gate checks (agent-team-kit/skills/voice-call-staging/scripts/).
 *
 * The GUI shows whether calls may go out; it must never decide that itself, and it must never act on it. So this
 * module only RUNS the kit's own checks and returns their verdicts (clean architecture: the gates are the inner
 * core, the app depends on them and never re-implements a rule). It has no approve, sign or dispatch function:
 * those happen only in the owner's terminal, in the owner zone, behind the owner's passphrase.
 *
 * It writes nothing (round table D2): the kill switch (voice/KILL) is read-only here; the owner sets and clears it
 * in the terminal.
 */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
// @ts-ignore: plain ESM from the kit
import { checkGates } from "../../../../agent-team-kit/skills/voice-call-staging/scripts/check-launch-gates.mjs";
// @ts-ignore
import { checkBatch, loadInputs, provenanceReport, floorProblems } from "../../../../agent-team-kit/skills/voice-call-staging/scripts/check-call-batch.mjs";
// @ts-ignore
import { auditCalls as kitAudit } from "../../../../agent-team-kit/skills/voice-call-staging/scripts/audit-calls.mjs";
// @ts-ignore
import { parseCsv, readList } from "../../../../agent-team-kit/skills/voice-call-staging/scripts/check-call-batch.mjs";

const BATCH_ID = /^[A-Za-z0-9_-]{1,64}$/;
/** Shown when no batches are staged (always the case in AI Studio: voice/batches/ is git-ignored). */
export const SYNTHETIC_BATCHES = [{ id: "demo-batch-1", rows: 12 }, { id: "demo-batch-2", rows: 0 }];

export function createGatesBridge({ root }: { root: string }) {
  const r = (rel: string) => join(resolve(root), rel);
  const read = (rel: string) => (existsSync(r(rel)) ? readFileSync(r(rel), "utf8") : "");
  const json = (rel: string) => JSON.parse(read(rel) || "{}");

  return {
    /** Launch readiness, exactly as check-launch-gates.mjs reports it. */
    async launchGates() {
      return checkGates(json("voice/launch-gates.json"), { root: resolve(root) });
    },
    /** Validate a staged batch with the kit's validator. Read-only; the result is advice for the owner. */
    async validateBatch(id: string) {
      if (!BATCH_ID.test(id)) throw new Error("invalid batch id");
      const paths = {
        batch: r(`voice/batches/${id}.csv`), ledger: r("voice/consent-ledger.csv"), dnc: r("voice/dnc.txt"),
        attempts: r("voice/attempts.csv"), config: r("voice/voice-config.json"), testNumbers: r("voice/test-numbers.txt"),
        pilot: existsSync(r("voice/pilot-design.md")) ? r("voice/pilot-design.md") : undefined,
      };
      const { input } = loadInputs(paths);
      return { rows: checkBatch(input), provenance: provenanceReport(input.config), floor: floorProblems(input.config) };
    },
    /** The post-call audit over the latest export of Retell calls (voice/vendor/calls.json). */
    async auditCalls() {
      const raw = json("voice/vendor/calls.json");
      return kitAudit({
        calls: Array.isArray(raw) ? raw : raw.items ?? [], ledger: parseCsv(read("voice/consent-ledger.csv")),
        dnc: readList(read("voice/dnc.txt")), config: json("voice/voice-config.json"), testNumbers: readList(read("voice/test-numbers.txt")),
      });
    },
    /** Staged batch ids and row counts from voice/batches/*.csv. Never returns rows: they hold phone numbers. */
    async listBatches() {
      const dir = r("voice/batches");
      const ids = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith(".csv")).map((n) => n.slice(0, -4)).filter((id) => BATCH_ID.test(id)).sort() : [];
      if (!ids.length) return { source: "synthetic" as const, batches: SYNTHETIC_BATCHES };
      const rows = (id: string) => Math.max(0, read(`voice/batches/${id}.csv`).split(/\r?\n/).filter((l) => l.trim()).length - 1);
      return { source: "voice" as const, batches: ids.map((id) => ({ id, rows: rows(id) })) };
    },
    killSwitch: {
      async status() {
        return { on: existsSync(r("voice/KILL")), reason: read("voice/KILL").trim() || null };
      },
    },
  };
}
