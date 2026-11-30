/**
 * Builds a throwaway project under tests/.tmp/<name>/, "ready to dial": every launch gate passes and the batch
 * validates. The dialer's state directory (DNC copy, prepared-batch records, dispatch log) is a fresh temp dir
 * outside the project, standing in for ~/.voice-dialer. Each test then breaks one thing and checks the dialer
 * refuses. All phone numbers are in the fictional 555-01xx range.
 */
import { mkdirSync, writeFileSync, readFileSync, rmSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { defaultPaths } from "../../owner/dispatch-batch.mjs";

export const KIT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const SCRIPTS = join(KIT, "skills", "voice-call-staging", "scripts");
const sha = (s) => createHash("sha256").update(s).digest("hex");

// A fixed clock: Tue 2026-12-01 16:00Z = 10:00 in America/Chicago (inside 09:00-20:00).
export const NOW = new Date("2026-12-01T16:00:00Z");

export function makeProject(name, { mutate = () => {} } = {}) {
  const root = join(KIT, "tests", ".tmp", name);
  rmSync(root, { recursive: true, force: true });
  const state = mkdtempSync(join(tmpdir(), "voice-dialer-"));
  const w = (rel, text) => { const p = join(root, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); return p; };

  const files = {
    "voice/consent-ledger.csv":
      "phone,contact_id,consent_type,covers_ai_voice,purposes,captured_at,source,evidence,revoked_at\n" +
      "+15125550101,C-001,written,yes,discovery-call,2026-11-20T15:04:00Z,web form v3,forms/C001.json,\n" +
      "+15125550102,C-002,written,yes,discovery-call,2026-11-21T15:04:00Z,web form v3,forms/C002.json,\n" +
      "+15125550103,C-003,written,yes,discovery-call,2026-11-22T15:04:00Z,web form v3,forms/C003.json,\n",
    "voice/dnc.txt": "# synced: 2026-11-30\n+15125550177\n",
    "voice/attempts.csv": "phone,called_at,outcome\n",
    "voice/test-numbers.txt": "+15125550199\n",
    "voice/scripts/S-discovery-v2.md": "# S-discovery-v2\n\n```opening\nHi, this is Robin, an AI assistant calling for Tidewater about the discovery call you asked for.\nThis call is transcribed by an automated system.\nYou can say stop at any time, or ask for a person.\nIs it OK to continue, with this call being transcribed?\n```\n\nClose: You can reach a person at +1 512 555 0100.\n",
    "voice/batches/B-001.csv":
      "contact_id,phone,timezone,purpose,call_type,scheduled_at,script_id\n" +
      "C-001,+15125550101,America/Chicago,discovery-call,marketing,2026-12-01T15:30:00Z,S-discovery-v2\n" +
      "C-002,+15125550102,America/Chicago,discovery-call,marketing,2026-12-01T15:30:00Z,S-discovery-v2\n" +
      "C-003,+15125550103,America/Chicago,discovery-call,marketing,2026-12-01T15:30:00Z,S-discovery-v2\n",
  };
  const confirmed = (ref) => ({ source: "counsel-confirmed", ref });
  const config = {
    window: { start: "09:00", end: "20:00" }, max_attempts_24h: 1, max_attempts_30d: 3,
    written_consent_required_for: ["marketing"], allowed_purposes: ["discovery-call"], approved_scripts: ["S-discovery-v2"],
    opening: { business_name: "Tidewater", purpose_phrases: ["the discovery call you asked for"], recording_mode: "transcribed", callback_number: "+1 512 555 0100" },
    retell: { agent_id: "agent_tidewater", agent_version: 7, from_number: "+15125550100" },
    provenance: {
      window: confirmed("counsel letter 2026-11-25 §2"), max_attempts_24h: confirmed("counsel letter §3"),
      max_attempts_30d: confirmed("counsel letter §3"), written_consent_required_for: confirmed("counsel letter §1"),
      dnc_max_age_days: confirmed("counsel letter §4"),
    },
  };
  const ctx = { files, config, gatesPatch: (g) => g, root };
  mutate(ctx);
  for (const [rel, text] of Object.entries(ctx.files)) w(rel, text);
  const configText = JSON.stringify(ctx.config, null, 2);
  w("voice/voice-config.json", configText);

  w("voice/counsel/review.md", "# Counsel review\n\n```counsel-review\nreviewer: Jordan Example\nbar_admission: TX 00000000\nreviewed_at: 2026-11-25\nvoice_config_sha256: " + sha(configText) + "\nscope: discovery-call, US-TX, no recording\n```\n");
  const tpl = JSON.parse(readFileSync(join(KIT, "skills", "voice-call-staging", "assets", "launch-gates.template.json"), "utf8"));
  tpl.gates = tpl.gates.map((g) => {
    if (g.kind !== "attest") return g;
    w(g.evidence, "Tested 2026-11-20 by the owner. Steps and results recorded here.\n");
    return { ...g, status: "pass", signed_by: "Sam Owner", signed_at: "2026-11-20T12:00:00Z" };
  });
  w("voice/launch-gates.json", JSON.stringify(ctx.gatesPatch(tpl), null, 2));

  return { root, state, paths: defaultPaths(root, "B-001"), w, sha };
}

/** An environment with no agent-session markers (tests run inside agent sessions, so strip them), a dialing
 * key, and the dialer's state dir. */
export function ownerEnv(state, extra = {}) {
  const env = { ...process.env };
  for (const k of ["CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", "CODEX_SANDBOX", "CODEX_SANDBOX_NETWORK_DISABLED", "CODEX_THREAD_ID", "CODEX_CI", "VOICE_KILL", "DIALER_CONFIRM", "RETELL_DIAL_KEY"]) delete env[k];
  return { ...env, VOICE_DIALER_HOME: state, RETELL_DIAL_KEY: "key_test", ...extra };
}
