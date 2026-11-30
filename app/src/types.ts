export type NavSection =
  | "agents"
  | "scripts"
  | "batches"
  | "validator"
  | "audit"
  | "gates";

export type HealthStatus = {
  ok: boolean;
  retell: "configured" | "synthetic";
};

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

export type AgentsWithScriptsResponse = {
  source: "retell" | "synthetic";
  agents: AgentDetail[];
  llms: Record<string, LlmScript>;
  error?: string;
};

export type BatchSummary = {
  id: string;
  rows: number;
};

export type BatchesResponse = {
  source: "voice" | "synthetic";
  batches: BatchSummary[];
  error?: string;
};

export type BatchValidationRow = {
  row: number;
  contact_id: string;
  pass: boolean;
  fails: string[];
  warns: string[];
};

export type BatchValidationResponse = {
  source: "voice" | "synthetic";
  batchId: string;
  stagedAt: string;
  rows: BatchValidationRow[];
  provenance: Array<{ key: string; source: string; ref: string; confirmed: boolean }>;
  floor: string[];
  error?: string;
};

export type AuditFinding = {
  call_id: string;
  at: string | null;
  level: "RED" | "AMBER";
  rule: string;
};

export type AuditResponse = {
  source: "voice" | "synthetic";
  ranAt: string;
  callsChecked: number;
  red: number;
  amber: number;
  optedOutCount: number;
  findings: AuditFinding[];
  error?: string;
};

export type GateItem = {
  id: string;
  stage?: number;
  title?: string;
  required: boolean;
  pass: boolean;
  fails: string[];
};

export type GatesResponse = {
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
  error?: string;
};
