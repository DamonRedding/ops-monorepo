/**
 * Synthetic fixtures for previews and AI Studio when RETELL_READ_KEY is unset or voice/ files are not staged.
 * Strictly invented demo identifiers: no real names, phone numbers, emails, or transcripts.
 */
import { SYNTHETIC_AGENTS } from "./agents.ts";

export type AgentDetail = {
  id: string;
  name: string;
  voice: string;
  version: number;
  published: boolean;
  llmId: string;
  updatedAt: string;
};

export type LlmScript = {
  id: string;
  model: string;
  beginMessage: string;
  generalPrompt: string;
};

export type BatchValidationRow = {
  row: number;
  contact_id: string;
  pass: boolean;
  fails: string[];
  warns: string[];
};

export type BatchValidationResult = {
  source: "voice" | "synthetic";
  batchId: string;
  stagedAt: string;
  rows: BatchValidationRow[];
  provenance: Array<{ key: string; source: string; ref: string; confirmed: boolean }>;
  floor: string[];
};

export type AuditFinding = {
  call_id: string;
  at: string | null;
  level: "RED" | "AMBER";
  rule: string;
};

export type AuditSummary = {
  source: "voice" | "synthetic";
  ranAt: string;
  callsChecked: number;
  red: number;
  amber: number;
  optedOutCount: number;
  findings: AuditFinding[];
};

export type GateItem = {
  id: string;
  stage?: number;
  title?: string;
  required: boolean;
  pass: boolean;
  fails: string[];
};

export type GatesOverview = {
  source: "voice" | "synthetic";
  launch: {
    ready: boolean;
    missing: string[];
    results: GateItem[];
    gatesSha256: string;
  };
  killSwitch: {
    source?: "synthetic";
    on: boolean;
    reason: string | null;
  };
};

export const SYNTHETIC_AGENT_DETAILS: AgentDetail[] = [
  {
    ...SYNTHETIC_AGENTS[0],
    version: 4,
    llmId: "llm_demo_reminder",
  },
  {
    ...SYNTHETIC_AGENTS[1],
    version: 2,
    llmId: "llm_demo_survey",
  },
];

export const SYNTHETIC_LLMS: Record<string, LlmScript> = {
  llm_demo_reminder: {
    id: "llm_demo_reminder",
    model: "demo-gpt-4o-mini",
    beginMessage:
      "Hi, this is an automated AI assistant calling on behalf of Example Clinic regarding an upcoming appointment reminder. This call may be transcribed for quality assurance. You can say stop at any time to opt out, or ask to reach a person. Is it OK to continue?",
    generalPrompt: [
      "Role: Automated appointment reminder assistant for Example Clinic.",
      "Scope: Confirm date and arrival window only. Do not collect sensitive medical details.",
      "Opt-out rule: If the callee says stop, do not call, remove me, or asks for a human, acknowledge immediately, confirm they will not receive further automated calls, and end the call politely.",
      "Fallback: Direct schedule changes to the clinic front-desk callback extension during business hours.",
    ].join("\n\n"),
  },
  llm_demo_survey: {
    id: "llm_demo_survey",
    model: "demo-gpt-4o-mini",
    beginMessage:
      "Hello, this is an automated AI assistant calling for Example Clinic with a brief two-question service check-in. Calls are transcribed. Say stop at any time to opt out, or ask for a person. May I continue?",
    generalPrompt: [
      "Role: Brief post-visit service feedback assistant for Example Clinic.",
      "Questions: Ask one rating question (1 to 5) and one optional comment question.",
      "Opt-out rule: Stop immediately on any opt-out phrase and do not ask follow-up questions.",
      "Length guard: Keep the entire conversation under 90 seconds.",
    ].join("\n\n"),
  },
};

export const SYNTHETIC_BATCH_VALIDATIONS: Record<string, BatchValidationResult> = {
  "demo-batch-1": {
    source: "synthetic",
    batchId: "demo-batch-1",
    stagedAt: "2026-11-28T18:00:00.000Z",
    rows: [
      { row: 2, contact_id: "C-001", pass: true, fails: [], warns: [] },
      { row: 3, contact_id: "C-002", pass: false, fails: ["scheduled 20:45 callee-local is outside 09:00-20:00"], warns: [] },
      { row: 4, contact_id: "C-003", pass: false, fails: ["on do-not-call list"], warns: [] },
      { row: 5, contact_id: "C-004", pass: true, fails: [], warns: ["no scheduled_at: the dispatcher must enforce the calling window"] },
      { row: 6, contact_id: "C-005", pass: true, fails: [], warns: [] },
      { row: 7, contact_id: "C-006", pass: false, fails: ["consent was revoked"], warns: [] },
      { row: 8, contact_id: "C-007", pass: true, fails: [], warns: [] },
      { row: 9, contact_id: "C-008", pass: false, fails: ["attempt limit: 1 call(s) in prior 24h (max 1)"], warns: [] },
      { row: 10, contact_id: "C-009", pass: true, fails: [], warns: [] },
      { row: 11, contact_id: "C-010", pass: true, fails: [], warns: [] },
      { row: 12, contact_id: "C-011", pass: false, fails: ["no consent record in ledger"], warns: [] },
      { row: 13, contact_id: "C-012", pass: true, fails: [], warns: [] },
    ],
    provenance: [
      { key: "window", source: "counsel-confirmed", ref: "demo-policy-v2", confirmed: true },
      { key: "max_attempts_24h", source: "counsel-confirmed", ref: "demo-policy-v2", confirmed: true },
      { key: "max_attempts_30d", source: "counsel-confirmed", ref: "demo-policy-v2", confirmed: true },
      { key: "written_consent_required_for", source: "unrecorded", ref: "", confirmed: false },
      { key: "dnc_max_age_days", source: "counsel-confirmed", ref: "demo-policy-v2", confirmed: true },
    ],
    floor: [],
  },
  "demo-batch-2": {
    source: "synthetic",
    batchId: "demo-batch-2",
    stagedAt: "2026-11-29T09:15:00.000Z",
    rows: [],
    provenance: [],
    floor: [],
  },
};

export const SYNTHETIC_AUDIT: AuditSummary = {
  source: "synthetic",
  ranAt: "2026-11-28T22:00:00.000Z",
  callsChecked: 12,
  red: 1,
  amber: 2,
  optedOutCount: 1,
  findings: [
    {
      call_id: "call_demo_04",
      at: "2026-11-28T19:42:00.000Z",
      level: "RED",
      rule: "placed at 20:12 callee-local, outside 09:00-20:00",
    },
    {
      call_id: "call_demo_09",
      at: "2026-11-28T16:15:00.000Z",
      level: "AMBER",
      rule: "no correlation_id: this call wasn't placed by dispatch-batch.mjs (dashboard batch or automated flow)",
    },
    {
      call_id: "call_demo_11",
      at: "2026-11-28T17:05:00.000Z",
      level: "AMBER",
      rule: "no timezone known for the callee; calling window not checked",
    },
  ],
};

export const SYNTHETIC_GATES: GatesOverview = {
  source: "synthetic",
  launch: {
    ready: false,
    missing: ["G3-opt-out", "G4-kill-switch"],
    gatesSha256: "",
    results: [
      {
        id: "G1-consent-ledger",
        stage: 1,
        title: "Consent ledger schema and source fields checked (demo)",
        required: true,
        pass: true,
        fails: [],
      },
      {
        id: "G2-validator",
        stage: 2,
        title: "Batch validator run on staged batch (demo)",
        required: true,
        pass: true,
        fails: [],
      },
      {
        id: "G3-opt-out",
        stage: 3,
        title: "Opening disclosure & opt-out wording linted (demo)",
        required: true,
        pass: false,
        fails: ["synthetic: the kit's gate checks are running on demo fixtures, so nothing is verified"],
      },
      {
        id: "G4-kill-switch",
        stage: 3,
        title: "Kill switch tested and verified in owner terminal (demo)",
        required: true,
        pass: false,
        fails: ["evidence file missing or pending owner attestation"],
      },
    ],
  },
  killSwitch: {
    source: "synthetic",
    on: false,
    reason: null,
  },
};
