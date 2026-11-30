/**
 * Vendor adapter for owner/dispatch-batch.mjs, for a platform other than Retell. Copy it, fill it in, and pass
 * `--adapter <path>` to the dialer.
 * [GAP] The kit doesn't ship adapters for other vendors: APIs differ (Vapi, ElevenLabs, Bland, Twilio + a
 * realtime model, ...) and change often. Write this against your vendor's current docs.
 *
 * Rules for this file:
 *  - Read the API key only from the environment variable named in KEY_ENV, set for the one dispatch command
 *    (e.g. `op run -- node owner/dispatch-batch.mjs ...`). Never from a file, a .env in the repo, an MCP config or
 *    a shell profile. The dialer refuses a live run when it isn't set.
 *  - Place exactly one call per dial() invocation. No retries here: the dialer has already reserved the attempt,
 *    and a retry is a second call to a person.
 *  - Pass correlation_id to the vendor as call metadata so every webhook and transcript can be traced back.
 *  - Use the published agent version you approved, not "latest".
 */
export const KEY_ENV = "VOICE_DIAL_API_KEY";

export async function dial({ phone, contact_id, script_id, purpose, correlation_id, settings, env = process.env }) {
  const key = env[KEY_ENV];
  if (!key) throw new Error(`${KEY_ENV} is not set`);
  // const res = await fetch("https://api.your-voice-vendor.example/v1/calls", {
  //   method: "POST",
  //   headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  //   body: JSON.stringify({ to: phone, agent_version: settings.agent_version, metadata: { correlation_id, contact_id, script_id, purpose } }),
  // });
  // if (!res.ok) throw new Error(`vendor returned ${res.status}`);
  // const body = await res.json();
  // return { vendor_call_id: body.id, status: body.status };
  throw new Error("vendor adapter not implemented: fill it in");
}
