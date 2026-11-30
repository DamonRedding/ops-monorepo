#!/usr/bin/env node
/**
 * check-retell-parity: does the Retell agent that will actually take the calls match the house rules?
 *
 * Retell, not this repo, decides what is said and how long a call runs, so its settings are part of the gate.
 * Export the agent and its response engine (read-only, with the scoped key: getAgent and getRetellLlm, or the
 * dashboard's JSON view) to voice/vendor/agent.json and voice/vendor/llm.json, then run this. Checks:
 *   - the agent and version are the ones pinned in voice-config.json (retell.agent_id, retell.agent_version),
 *     and that version is published;
 *   - the LLM's begin_message is the approved script's ```opening block, verbatim (a static first message,
 *     so no model generates the disclosure);
 *   - start_speaker is "user": the agent waits for the callee's greeting (house rule: voicemail/greeting first);
 *   - voicemail: voicemail_option is unset/null or hangs up, never a message, unless consent covers prerecorded
 *     messages (config.allow_voicemail_message === true);
 *   - max_call_duration_ms and end_call_after_silence_ms are set and within config.retell caps;
 *   - data_storage_setting matches opening.recording_mode ("everything" stores recordings: only if "recorded");
 *   - DNC detection and Retell's AI-disclosure handbook option are on where the export has those fields.
 * Field names are from Retell's API reference (Nov 2026); unknown or missing fields are reported, not guessed.
 *
 *   node check-retell-parity.mjs --agent voice/vendor/agent.json --llm voice/vendor/llm.json --config voice/voice-config.json [--scripts voice/scripts]
 * Exit 0 = matches; 1 = mismatch; 2 = bad input. Zero dependencies. Node 18+.
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { pathToFileURL } from "node:url";

export function openingText(scriptText) {
  const m = /```opening\s*\n([\s\S]*?)```/.exec(scriptText ?? "");
  return m ? m[1].split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join(" ") : null;
}
const norm = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

export function retellParity({ agent, llm, config, readScript }) {
  const fails = [], warns = [];
  const r = config.retell ?? {};
  if (!r.agent_id || r.agent_version === undefined) fails.push("voice-config.json needs retell.agent_id and retell.agent_version (the pinned, approved version)");
  if (r.agent_id && agent.agent_id !== r.agent_id) fails.push(`agent.json is agent ${agent.agent_id}, not the approved ${r.agent_id}`);
  if (r.agent_version !== undefined && String(agent.version) !== String(r.agent_version)) fails.push(`agent.json is version ${agent.version}, not the approved ${r.agent_version}`);
  if (agent.is_published !== true) fails.push("the approved agent version isn't published; calls would use something else");

  const scripts = config.approved_scripts ?? [];
  if (scripts.length !== 1) warns.push(`expected exactly one approved script for this agent, found ${scripts.length}; checking the first`);
  const opening = scripts.length ? openingText(readScript(scripts[0])) : null;
  if (!opening) fails.push("couldn't read the approved script's ```opening block");
  else if (norm(llm.begin_message) !== norm(opening)) fails.push("the LLM's begin_message isn't the approved opening, word for word");
  if (llm.start_speaker !== "user") fails.push(`start_speaker is "${llm.start_speaker}"; set "user" so the agent waits for the callee's greeting`);

  const vm = agent.voicemail_option;
  if (vm && vm.action && vm.action.type !== "hangup" && config.allow_voicemail_message !== true) fails.push(`voicemail_option leaves a ${vm.action.type} message; set it to hang up (no voicemail drops unless consent covers prerecorded messages)`);
  if (vm === undefined) warns.push("voicemail_option missing from the export; confirm voicemail detection hangs up");

  const maxDur = r.max_call_duration_ms ?? 600000, maxSilence = r.max_silence_ms ?? 30000;
  if (!(agent.max_call_duration_ms > 0) || agent.max_call_duration_ms > maxDur) fails.push(`max_call_duration_ms is ${agent.max_call_duration_ms}; set it at or below ${maxDur}`);
  if (!(agent.end_call_after_silence_ms > 0) || agent.end_call_after_silence_ms > maxSilence) fails.push(`end_call_after_silence_ms is ${agent.end_call_after_silence_ms}; set it at or below ${maxSilence}`);

  const mode = config.opening?.recording_mode;
  if (agent.data_storage_setting === undefined) warns.push("data_storage_setting missing from the export");
  else if (agent.data_storage_setting === "everything" && mode !== "recorded") fails.push(`data_storage_setting is "everything" (stores recordings) but the opening says recording_mode "${mode}"`);
  if (agent.enable_dnc_detection === false) warns.push("enable_dnc_detection is off; consider turning on Retell's do-not-call detection");
  if (agent.handbook_config && agent.handbook_config.ai_disclosure === false) fails.push("handbook_config.ai_disclosure is off");
  return { pass: fails.length === 0, fails, warns };
}

function arg(n) { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; }

function main() {
  for (const k of ["agent", "llm", "config"]) if (!arg(k) || !existsSync(arg(k))) { console.error(`missing --${k}`); process.exit(2); }
  const scriptsDir = arg("scripts") ?? join(dirname(arg("config")), "scripts");
  const out = retellParity({
    agent: JSON.parse(readFileSync(arg("agent"), "utf8")), llm: JSON.parse(readFileSync(arg("llm"), "utf8")), config: JSON.parse(readFileSync(arg("config"), "utf8")),
    readScript: (id) => (existsSync(join(scriptsDir, `${id}.md`)) ? readFileSync(join(scriptsDir, `${id}.md`), "utf8") : null),
  });
  for (const f of out.fails) console.log(`✗ ${f}`);
  for (const w of out.warns) console.log(`! ${w}`);
  console.log(out.pass ? "✓ Retell agent matches the house rules" : `FAIL: ${out.fails.length} mismatch(es)`);
  process.exit(out.pass ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
