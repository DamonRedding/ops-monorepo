/**
 * Vendor adapter for dispatch-batch.mjs → copy to voice/adapter.mjs and fill in for your voice platform.
 * [GAP] The kit doesn't ship a real vendor adapter: APIs differ (Vapi, Retell, ElevenLabs, Bland, Twilio + a
 * realtime model, ...) and change often. Write this against your vendor's current docs.
 *
 * Rules for this file:
 *  - Read the API key from an environment variable that exists ONLY in the owner's shell (for example
 *    VOICE_DIAL_API_KEY). Never put it in .env files inside the repo, in .codex/config.toml, in .mcp.json, or in
 *    any environment an agent session inherits. That separation is what actually stops an agent from dialing.
 *  - Place exactly one call per dial() invocation. No retries here: dispatch-batch.mjs has already reserved the
 *    attempt, and a retry is a second call to a person.
 *  - Pass correlation_id to the vendor as call metadata so every webhook and transcript can be traced back.
 *  - Use the published agent version the owner approved, not "latest".
 */
export async function dial({ phone, contact_id, script_id, purpose, correlation_id }) {
  const key = process.env.VOICE_DIAL_API_KEY;
  if (!key) throw new Error("VOICE_DIAL_API_KEY is not set in this shell (it should exist only in the owner's shell)");
  // const res = await fetch("https://api.your-voice-vendor.example/v1/calls", {
  //   method: "POST",
  //   headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  //   body: JSON.stringify({ to: phone, agent_version: "{{APPROVED_AGENT_VERSION}}", metadata: { correlation_id, contact_id, script_id, purpose } }),
  // });
  // if (!res.ok) throw new Error(`vendor returned ${res.status}`);
  // const body = await res.json();
  // return { vendor_call_id: body.id, status: body.status };
  throw new Error("vendor adapter not implemented: fill in voice/adapter.mjs");
}
