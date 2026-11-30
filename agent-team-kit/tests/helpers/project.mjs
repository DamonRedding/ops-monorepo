/**
 * Builds a throwaway project under tests/.tmp/<name>/ plus an owner zone in the OS temp dir, fully "ready to
 * dial": every launch gate passes, every owner-only file is signed with a test key, and the batch is approved
 * and signed through owner/approve-batch.mjs. Each test then breaks exactly one thing and checks the gate
 * refuses. All phone numbers are in the fictional 555-01xx range. The test key has no passphrase (tests can't
 * type one); owner/init.sh refuses such a key for real use.
 */
import { mkdirSync, writeFileSync, readFileSync, rmSync, copyFileSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { prepareApproval } from "../../owner/approve-batch.mjs";
import { defaultPaths, SIGNED_REPO_FILES } from "../../owner/dispatch-batch.mjs";
import { SIG_NAMESPACE } from "../../scripts/lib/owner.mjs";

export const KIT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const SCRIPTS = join(KIT, "skills", "voice-call-staging", "scripts");
const sha = (s) => createHash("sha256").update(s).digest("hex");

// A fixed clock: Tue 2026-12-01 16:00Z = 10:00 in America/Chicago (inside 09:00-20:00).
export const NOW = new Date("2026-12-01T16:00:00Z");
export const APPROVED_AT = new Date("2026-12-01T09:00:00Z");

/** Make an owner zone with a passphrase-less TEST key. */
export function makeOwnerZone() {
  const owner = mkdtempSync(join(tmpdir(), "kit-owner-"));
  const key = join(owner, "signing_key");
  const g = spawnSync("ssh-keygen", ["-t", "ed25519", "-N", "", "-q", "-f", key, "-C", "test-owner"], { encoding: "utf8" });
  if (g.status !== 0) throw new Error(`ssh-keygen failed: ${g.stderr}`);
  writeFileSync(join(owner, "allowed_signers"), `owner namespaces="${SIG_NAMESPACE}" ${readFileSync(`${key}.pub`, "utf8")}`);
  mkdirSync(join(owner, "hooks"), { recursive: true });
  copyFileSync(join(KIT, "scripts", "voice-guard.mjs"), join(owner, "hooks", "voice-guard.mjs"));
  writeFileSync(join(owner, "adapter.mjs"), "export async function dial(a) { return { status: 'stub' }; }\n");
  mkdirSync(join(owner, "home"), { recursive: true }); // an empty HOME, so the tester's own configs don't leak in
  return owner;
}
export function sign(owner, file, key = join(owner, "signing_key")) {
  rmSync(`${file}.sig`, { force: true });
  const r = spawnSync("ssh-keygen", ["-Y", "sign", "-f", key, "-n", SIG_NAMESPACE, file], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`sign failed: ${r.stderr}`);
}

export function makeProject(name, { mutate = () => {}, approve = true } = {}) {
  const root = join(KIT, "tests", ".tmp", name);
  rmSync(root, { recursive: true, force: true });
  const owner = makeOwnerZone();
  const w = (rel, text) => { const p = join(root, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); return p; };

  const files = {
    "voice/consent-ledger.csv":
      "phone,contact_id,consent_type,covers_ai_voice,purposes,captured_at,source,evidence,revoked_at\n" +
      "+15125550101,C-001,written,yes,discovery-call,2026-11-20T15:04:00Z,web form v3,forms/C001.json,\n" +
      "+15125550102,C-002,written,yes,discovery-call,2026-11-21T15:04:00Z,web form v3,forms/C002.json,\n" +
      "+15125550103,C-003,written,yes,discovery-call,2026-11-22T15:04:00Z,web form v3,forms/C003.json,\n",
    "voice/dnc.txt": "# synced: 2026-11-30\n",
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
    retell: { agent_id: "agent_tidewater", agent_version: 7, max_call_duration_ms: 600000, max_silence_ms: 30000 },
    provenance: {
      window: confirmed("counsel letter 2026-11-25 §2"), max_attempts_24h: confirmed("counsel letter §3"),
      max_attempts_30d: confirmed("counsel letter §3"), written_consent_required_for: confirmed("counsel letter §1"),
      dnc_max_age_days: confirmed("counsel letter §4"),
    },
  };
  const ctx = { files, config, pilotSeed: "seed-0", holdout: "0.3", gatesPatch: (g) => g, root, owner };
  mutate(ctx);
  for (const [rel, text] of Object.entries(ctx.files)) w(rel, text);
  const configText = JSON.stringify(ctx.config, null, 2);
  w("voice/voice-config.json", configText);

  w("tools/gates.json", readFileSync(join(KIT, "core", "gates.template.json"), "utf8"));
  w(".codex/config.toml", [
    'sandbox_mode = "workspace-write"', 'approval_policy = "on-request"',
    "[sandbox_workspace_write]", "network_access = false",
    "[[hooks.PreToolUse]]", 'matcher = "^(mcp__.*|Bash)$"', "[[hooks.PreToolUse.hooks]]", 'type = "command"', `command = "node ${join(owner, "hooks", "voice-guard.mjs")}"`,
    "[mcp_servers.retell]", 'url = "https://mcp.retellai.com"', 'bearer_token_env_var = "RETELL_AGENT_API_KEY"',
    'enabled_tools = ["list_api_endpoints", "get_api_endpoint_schema", "invoke_api_endpoint"]',
    'default_tools_approval_mode = "prompt"', "",
  ].join("\n"));

  const evidence = (rel) => w(rel, "Tested 2026-11-20 by the owner. Steps and results recorded here.\n");
  const opening = "Hi, this is Robin, an AI assistant calling for Tidewater about the discovery call you asked for. This call is transcribed by an automated system. You can say stop at any time, or ask for a person. Is it OK to continue, with this call being transcribed?";
  w("voice/vendor/agent.json", JSON.stringify(ctx.agentJson ?? { agent_id: "agent_tidewater", version: 7, is_published: true, voicemail_option: { action: { type: "hangup" } }, max_call_duration_ms: 300000, end_call_after_silence_ms: 20000, data_storage_setting: "basic_attributes_only", enable_dnc_detection: true }));
  w("voice/vendor/llm.json", JSON.stringify(ctx.llmJson ?? { begin_message: opening, start_speaker: "user" }));
  w("voice/vendor/calls.json", JSON.stringify(ctx.callsJson ?? { items: [] }));
  w("voice/counsel/review.md", "# Counsel review\n\n```counsel-review\nreviewer: Jordan Example\nbar_admission: TX 00000000\nreviewed_at: 2026-11-25\nvoice_config_sha256: " + sha(configText) + "\nscope: discovery-call, US-TX, no recording\n```\n");
  w("voice/pilot-design.md", `\`\`\`pilot-design\nprimary_outcome: attended discovery call\noutcome_window_days: 14\nholdout_share: ${ctx.holdout}\nassignment_seed: ${ctx.pilotSeed}\nmin_outcomes_per_arm: 30\ncausal_claims_allowed_when: both arms reach min_outcomes_per_arm\ndecision_owner: Sam Owner\n\`\`\`\n`);
  const tpl = JSON.parse(readFileSync(join(KIT, "skills", "voice-call-staging", "assets", "launch-gates.template.json"), "utf8"));
  tpl.gates = tpl.gates.map((g) => {
    const out = { ...g };
    if (g.kind === "attest") { evidence(g.evidence); Object.assign(out, { status: "pass", signed_by: "Sam Owner", signed_at: "2026-11-20T12:00:00Z" }); }
    return out;
  });
  w("voice/launch-gates.json", JSON.stringify(ctx.gatesPatch(tpl), null, 2));
  for (const rel of SIGNED_REPO_FILES) sign(owner, join(root, rel));

  const home = join(owner, "home");
  const paths = defaultPaths(root, "B-001", owner);
  let approval = null;
  if (approve) {
    approval = prepareApproval({ root, batchId: "B-001", owner, approvedBy: "Sam Owner", hours: 24, now: APPROVED_AT, env: ownerEnv(), home });
    if (approval.refuse) throw new Error(`fixture approval refused: ${approval.refuse.join(" | ")}`);
    sign(owner, paths.approval);
  }
  return { root, owner, paths, w, sha, home, approval, resign: (rel) => sign(owner, join(root, rel)) };
}

/** An environment with no agent-session markers (tests run inside agent sessions, so strip them). */
export function ownerEnv(extra = {}) {
  const env = { ...process.env };
  for (const k of ["CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", "CODEX_SANDBOX", "CODEX_SANDBOX_NETWORK_DISABLED", "CODEX_THREAD_ID", "CODEX_CI", "VOICE_KILL"]) delete env[k];
  return { ...env, ...extra };
}
