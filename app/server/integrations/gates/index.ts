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
 *
 * The kit is an integration point the app may not have (Release It!: graceful degradation). Google AI Studio can
 * run the imported app/ folder alone, so the kit is loaded lazily, from the root the bridge is given, the first time
 * a check needs it. If it can't be loaded, each read returns `source: "synthetic"` fixtures instead of crashing,
 * and synthetic gates never report ready.
 */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const BATCH_ID = /^[A-Za-z0-9_-]{1,64}$/;
const KIT_SCRIPTS = "agent-team-kit/skills/voice-call-staging/scripts";
/** Shown when no batches are staged (always the case in AI Studio: voice/batches/ is git-ignored). */
export const SYNTHETIC_BATCHES = [{ id: "demo-batch-1", rows: 12 }, { id: "demo-batch-2", rows: 0 }];

const SYNTHETIC_NOTE = "synthetic: the kit's gate checks aren't available here, so nothing is checked";
const syntheticGates = (): GateReport => ({
  source: "synthetic" as const,
  ready: false,
  results: [
    { id: "demo-gate-validator", stage: 2, title: "validator run on the batch (demo)", required: true, pass: false, fails: [SYNTHETIC_NOTE] },
    { id: "demo-gate-kill-switch", stage: 2, title: "kill switch tested (demo)", required: true, pass: false, fails: [SYNTHETIC_NOTE] },
  ],
  gates_sha256: "",
});
const syntheticBatch = (): BatchReport => ({
  source: "synthetic" as const,
  rows: [{ row: 2, contact_id: "demo-contact-1", pass: false, fails: [SYNTHETIC_NOTE], warns: [] }],
  provenance: [],
  floor: [],
});
const syntheticAudit = (): AuditReport => ({ source: "synthetic" as const, calls: [], red: 0, opted_out: [] });

/** What the kit's checkers return (they're plain .mjs); `source` is set only on synthetic fixtures. */
export type GateReport = { source?: "synthetic"; ready: boolean; results: Array<{ id: string; stage?: number; title?: string; required: boolean; pass: boolean; fails: string[] }>; gates_sha256: string };
export type BatchReport = { source?: "synthetic"; rows: Array<{ row: number; contact_id?: string; pass: boolean; fails: string[]; warns: string[] }>; provenance: unknown[]; floor: unknown[] };
export type AuditReport = { source?: "synthetic"; calls: unknown[]; red: number; opted_out: string[] };

type Kit = {
  checkGates: (doc: unknown, opts: { root: string }) => GateReport;
  checkBatch: (input: unknown) => BatchReport["rows"];
  loadInputs: (paths: Record<string, string | undefined>) => { input: { config: unknown } };
  provenanceReport: (config: unknown) => unknown[];
  floorProblems: (config: unknown) => unknown[];
  auditCalls: (args: Record<string, unknown>) => AuditReport;
  parseCsv: (text: string) => unknown;
  readList: (text: string) => unknown;
};

/** Loads the kit's three scripts from `root`, or resolves to null if any is missing or fails to load. */
async function loadKit(root: string): Promise<Kit | null> {
  const mod = (name: string) => import(pathToFileURL(join(root, KIT_SCRIPTS, name)).href);
  try {
    const [gates, batch, audit] = await Promise.all([mod("check-launch-gates.mjs"), mod("check-call-batch.mjs"), mod("audit-calls.mjs")]);
    return {
      checkGates: gates.checkGates, checkBatch: batch.checkBatch, loadInputs: batch.loadInputs,
      provenanceReport: batch.provenanceReport, floorProblems: batch.floorProblems, auditCalls: audit.auditCalls,
      parseCsv: batch.parseCsv, readList: batch.readList,
    };
  } catch {
    return null;
  }
}

export function createGatesBridge({ root }: { root: string }) {
  const base = resolve(root);
  const r = (rel: string) => join(base, rel);
  const read = (rel: string) => (existsSync(r(rel)) ? readFileSync(r(rel), "utf8") : "");
  const json = (rel: string) => JSON.parse(read(rel) || "{}");
  let kitPromise: Promise<Kit | null> | undefined;
  const kit = () => (kitPromise ??= loadKit(base));

  return {
    /** Launch readiness, exactly as check-launch-gates.mjs reports it; synthetic (never ready) without the kit. */
    async launchGates(): Promise<GateReport> {
      const k = await kit();
      if (!k) return syntheticGates();
      return k.checkGates(json("voice/launch-gates.json"), { root: base });
    },
    /** Validate a staged batch with the kit's validator. Read-only; the result is advice for the owner. */
    async validateBatch(id: string): Promise<BatchReport> {
      if (!BATCH_ID.test(id)) throw new Error("invalid batch id");
      const k = await kit();
      if (!k) return syntheticBatch();
      const paths = {
        batch: r(`voice/batches/${id}.csv`), ledger: r("voice/consent-ledger.csv"), dnc: r("voice/dnc.txt"),
        attempts: r("voice/attempts.csv"), config: r("voice/voice-config.json"), testNumbers: r("voice/test-numbers.txt"),
        pilot: existsSync(r("voice/pilot-design.md")) ? r("voice/pilot-design.md") : undefined,
      };
      const { input } = k.loadInputs(paths);
      return { rows: k.checkBatch(input), provenance: k.provenanceReport(input.config), floor: k.floorProblems(input.config) };
    },
    /** The post-call audit over the latest export of Retell calls (voice/vendor/calls.json). */
    async auditCalls(): Promise<AuditReport> {
      const k = await kit();
      if (!k) return syntheticAudit();
      const raw = json("voice/vendor/calls.json");
      return k.auditCalls({
        calls: Array.isArray(raw) ? raw : raw.items ?? [], ledger: k.parseCsv(read("voice/consent-ledger.csv")),
        dnc: k.readList(read("voice/dnc.txt")), config: json("voice/voice-config.json"), testNumbers: k.readList(read("voice/test-numbers.txt")),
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
      /**
       * Reads voice/KILL. It doesn't need the kit, so a real KILL file is always reported. Only when there is no
       * voice/ directory at all (app/ running alone) is the answer synthetic.
       */
      async status() {
        if (!existsSync(r("voice"))) return { source: "synthetic" as const, on: false, reason: null };
        return { on: existsSync(r("voice/KILL")), reason: read("voice/KILL").trim() || null };
      },
    },
  };
}
