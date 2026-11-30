/**
 * Retell adapter for owner/dispatch-batch.mjs. owner/init.sh copies it to <owner zone>/adapter.mjs when you run
 * init with RETELL=1 (or copy it yourself). The dispatcher's approval binds this file's hash, so editing it
 * after approving a batch stops dispatch.
 *
 * One call per dial(), via POST https://api.retellai.com/v2/create-phone-call (Retell API reference, Nov 2026):
 *  - idempotency_key = the dispatcher's correlation id, so a retry within an hour can't place a second call;
 *  - honor_internal_dnc = true, so Retell also refuses numbers on its own do-not-call list;
 *  - override_agent_id / override_agent_version pin the agent version you approved (never "latest");
 *  - metadata carries correlation_id, contact_id and batch, so audit-calls.mjs can match every call to an approval.
 *
 * The key is the OWNER's dialing key (a Retell key with Call = Edit). It's read from <owner zone>/dial_key
 * (chmod 600), not from the environment, so agent sessions started from your shell never inherit it.
 * Settings come from <owner zone>/retell.json: { "from_number": "+1…", "agent_id": "…", "agent_version": 7 }.
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export const RETELL_API = "https://api.retellai.com";

export function loadSettings(ownerDir) {
  const keyPath = join(ownerDir, "dial_key");
  const mode = statSync(keyPath).mode & 0o077;
  if (mode) throw new Error(`${keyPath} is readable by other users; chmod 600 it`);
  const key = readFileSync(keyPath, "utf8").trim();
  const s = JSON.parse(readFileSync(join(ownerDir, "retell.json"), "utf8"));
  for (const k of ["from_number", "agent_id", "agent_version"]) if (s[k] === undefined || s[k] === "") throw new Error(`retell.json needs ${k}`);
  if (typeof s.agent_version === "string" && /latest/.test(s.agent_version)) throw new Error("pin agent_version to the number you approved, not latest");
  return { key, ...s };
}

export function buildRequest({ phone, contact_id, purpose, script_id, correlation_id }, s) {
  return {
    from_number: s.from_number,
    to_number: phone,
    override_agent_id: s.agent_id,
    override_agent_version: s.agent_version,
    idempotency_key: `kit-${correlation_id}`,
    honor_internal_dnc: true,
    metadata: { correlation_id, contact_id, purpose, script_id, source: "agent-team-kit/dispatch-batch" },
  };
}

export async function dial(args, { fetchImpl = fetch } = {}) {
  const s = loadSettings(args.owner_dir);
  const res = await fetchImpl(`${RETELL_API}/v2/create-phone-call`, {
    method: "POST",
    headers: { Authorization: `Bearer ${s.key}`, "Content-Type": "application/json" },
    body: JSON.stringify(buildRequest(args, s)),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) return { error: `Retell ${res.status}: ${body.message ?? "error"}` };
  return { call_id: body.call_id, call_status: body.call_status, agent_version: body.agent_version };
}
