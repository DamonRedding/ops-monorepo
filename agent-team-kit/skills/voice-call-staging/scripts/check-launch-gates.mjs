#!/usr/bin/env node
/**
 * check-launch-gates: is this project ready to dial real people? Exit 0 = ready, 1 = not ready, 2 = bad input.
 *
 *   node check-launch-gates.mjs --gates voice/launch-gates.json [--root .] [--json]
 *
 * voice/launch-gates.json lists go/no-go gates (start from assets/launch-gates.template.json). Each gate is:
 *   - "auto": checked here by a BUILT-IN check named in `auto` (never an arbitrary command, because the
 *     gates file sits in the Voice lane's write surface and must not become a way to run code); or
 *   - "attest": a person signs it (`signed_by`, `signed_at`) and points at an evidence file that exists.
 * A gate with requires_counsel also needs `counsel_review` → a file with a ```counsel-review block whose
 * reviewer is a named person (not a simulated seat, agent or model) and whose voice_config_sha256 matches
 * the current voice/voice-config.json, so any change to the rules needs a fresh review.
 *
 * This checks that the paperwork exists and is current. It cannot check that the person who signed is who
 * they say they are, or that counsel is right; and because the gates file sits in the repo, an agent could
 * write all of it. What makes it the owner's is the owner's signature on voice/launch-gates.json and
 * voice/counsel/review.md, which owner/dispatch-batch.mjs verifies before it trusts any of this (MERGE-018).
 * Zero dependencies. Node 18+.
 */
import { readFileSync, existsSync, statSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve, dirname, isAbsolute, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { keysInForce, parseCsv, readList } from "./check-call-batch.mjs";
import { retellParity } from "./check-retell-parity.mjs";
import { auditCalls } from "./audit-calls.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const sha = (s) => createHash("sha256").update(s).digest("hex");

/** Names that must never appear as a signer or reviewer: simulated seats, agents, models. */
const NOT_A_PERSON_CI = /\b(simulated|simulation|seat|round[- ]?table|agent|assistant|claude|codex|gpt|llm|language model|bot|chair|n\/a|tbd|todo)\b|\{\{/i;
const NOT_A_PERSON_CS = /\bAI\b/; // case-sensitive, so a person named "Ai" isn't rejected
export const NOT_A_PERSON = { test: (s) => NOT_A_PERSON_CI.test(s) || NOT_A_PERSON_CS.test(s) };

/** Parse a fenced ```<tag> block of `key: value` lines. */
export function fencedBlock(text, tag) {
  const m = new RegExp("```" + tag + "\\s*\\n([\\s\\S]*?)```").exec(text);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^\s*([A-Za-z_][\w-]*)\s*:\s*(.*?)\s*$/.exec(line);
    if (kv) out[kv[1]] = kv[2];
  }
  return out;
}

const nonEmptyFile = (p) => existsSync(p) && statSync(p).isFile() && readFileSync(p, "utf8").trim().length > 0;
/** An evidence or review path must be relative and stay inside the repo, after resolving symlinks. */
function insideRoot(root, rel) {
  if (!rel || isAbsolute(rel)) return null;
  const p = resolve(root, rel);
  let real; try { real = realpathSync(p); } catch { real = p; }
  let r; try { r = realpathSync(resolve(root)); } catch { return null; }
  return real === r || real.startsWith(r + sep) ? p : null;
}

/** Built-in automatic checks. Each returns null (pass) or a reason string. */
export const AUTO = {
  "validator-self-test": () => {
    const r = spawnSync(process.execPath, [join(HERE, "check-call-batch.mjs"), "--self-test"], { encoding: "utf8" });
    return r.status === 0 ? null : `validator self-test failed: ${(r.stdout + r.stderr).trim()}`;
  },
  "voice-config-provenance": (root, gate, ctx) => {
    const cfg = JSON.parse(readFileSync(join(root, ctx.configPath), "utf8"));
    const keys = keysInForce(cfg);
    const bad = keys.filter((k) => { const p = cfg.provenance?.[k]; return !p || p.source !== "counsel-confirmed" || !p.ref; });
    return bad.length ? `thresholds not confirmed (need source counsel-confirmed, with ref): ${bad.join(", ")}` : null;
  },
  "pilot-design-filed": (root, gate) => {
    const p = join(root, gate.evidence ?? "voice/pilot-design.md");
    if (!nonEmptyFile(p)) return `${gate.evidence ?? "voice/pilot-design.md"} missing`;
    const b = fencedBlock(readFileSync(p, "utf8"), "pilot-design");
    if (!b) return "no ```pilot-design block";
    const need = ["primary_outcome", "outcome_window_days", "holdout_share", "min_outcomes_per_arm", "causal_claims_allowed_when", "decision_owner"];
    const missing = need.filter((k) => !b[k] || /\{\{|tbd|todo/i.test(b[k]));
    if (missing.length) return `pilot-design missing: ${missing.join(", ")}`;
    const h = Number(b.holdout_share);
    if (!(h > 0 && h < 1)) return "holdout_share must be a number between 0 and 1 (a holdout arm is required)";
    if (h < 0.1) return "holdout_share below 0.1 leaves a holdout too small to compare against (pilot-default floor)";
    if (!b.assignment_seed || /\{\{/.test(b.assignment_seed)) return "assignment_seed is required (it assigns each contact to an arm)";
    if (!(Number(b.min_outcomes_per_arm) >= 1)) return "min_outcomes_per_arm must be a positive number fixed before launch";
    return null;
  },
  "opening-lint": (root, gate, ctx) => {
    const cfg = JSON.parse(readFileSync(join(root, ctx.configPath), "utf8"));
    const problems = lintOpenings(cfg, (id) => { const p = join(root, "voice", "scripts", `${id}.md`); return existsSync(p) ? readFileSync(p, "utf8") : null; });
    return problems.length ? problems.join("\n") : null;
  },
  "retell-parity": (root, gate, ctx) => {
    const cfg = JSON.parse(readFileSync(join(root, ctx.configPath), "utf8"));
    const a = join(root, "voice/vendor/agent.json"), l = join(root, "voice/vendor/llm.json");
    if (!existsSync(a) || !existsSync(l)) return "export the Retell agent and LLM (read-only) to voice/vendor/agent.json and voice/vendor/llm.json";
    const out = retellParity({ agent: JSON.parse(readFileSync(a, "utf8")), llm: JSON.parse(readFileSync(l, "utf8")), config: cfg,
      readScript: (id) => { const p = join(root, "voice/scripts", `${id}.md`); return existsSync(p) ? readFileSync(p, "utf8") : null; } });
    return out.pass ? null : out.fails.join("\n");
  },
  "call-audit": (root, gate, ctx) => {
    const f = join(root, "voice/vendor/calls.json");
    if (!existsSync(f)) return "export recent calls (read-only, POST /v3/list-calls with transcripts) to voice/vendor/calls.json";
    const raw = JSON.parse(readFileSync(f, "utf8"));
    const rd = (rel) => (existsSync(join(root, rel)) ? readFileSync(join(root, rel), "utf8") : "");
    const out = auditCalls({ calls: Array.isArray(raw) ? raw : raw.items ?? [], ledger: parseCsv(rd("voice/consent-ledger.csv")), dnc: readList(rd("voice/dnc.txt")),
      config: JSON.parse(readFileSync(join(root, ctx.configPath), "utf8")), testNumbers: readList(rd("voice/test-numbers.txt")) });
    return out.red ? `${out.red} RED finding(s) in voice/vendor/calls.json (run audit-calls.mjs for details)` : null;
  },
  "test-numbers-listed": (root) => {
    const p = join(root, "voice/test-numbers.txt");
    if (!existsSync(p)) return "voice/test-numbers.txt missing";
    const n = readFileSync(p, "utf8").split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith("#"));
    return n.length ? null : "no approved test numbers listed";
  },
  "tool-gates-lint": (root, gate, ctx) => {
    // Fixed paths only: nothing in the (agent-writable) gates file decides what runs. The linter is the copy
    // next to this checker (the owner-zone copy when the owner's tools run it).
    const script = join(HERE, "..", "..", "..", "scripts", "check-tool-gates.mjs");
    if (!existsSync(script)) return `check-tool-gates.mjs not found next to the checker (${script})`;
    const args = [script, "--gates", join(root, "tools/gates.json")];
    const home = ctx.home ?? process.env.HOME ?? "";
    const candidates = [["codex", join(root, ".codex/config.toml")], ["codex-user", join(home, ".codex/config.toml")], ["codex-profile", join(home, ".codex/voice-test.config.toml")],
      ["claude", join(root, ".claude/settings.json")], ["claude-user", join(home, ".claude/settings.json")], ["claude-mcp", join(root, ".mcp.json")], ["claude-test", join(root, ".claude/voice-test.settings.json")]];
    const found = candidates.filter(([, p]) => existsSync(p));
    if (!found.some(([f]) => f === "codex" || f === "claude")) return "no agent config found to lint (.codex/config.toml or .claude/settings.json)";
    for (const [flag, p] of found) {
      if ((flag === "claude-user" || flag === "claude-mcp" || flag === "claude-test") && !found.some(([f]) => f === "claude")) continue;
      if (flag === "codex-user" && !found.some(([f]) => f === "codex")) continue;
      args.push(`--${flag}`, p);
    }
    const r = spawnSync(process.execPath, args, { encoding: "utf8" });
    return r.status === 0 ? null : `tool-gate lint has RED findings:\n${r.stdout.trim()}`;
  },
};

/**
 * Lint the fixed opening of every approved script against v2's house rule 2 plus v3's additions (MERGE-011):
 * business name, "AI assistant", an approved non-sensitive purpose phrase, a processing notice that matches
 * recording_mode, a way to opt out and to reach a person, and a question asking to continue that names the
 * processing. The opening lives in a ```opening block in voice/scripts/<id>.md and is played verbatim.
 * It checks wording is present, not that it's sufficient: counsel reviews the wording (gate G3-script-approved).
 */
export function lintOpenings(cfg, readScript) {
  const o = cfg.opening;
  if (!o) return ['voice-config.json has no "opening" section (business_name, purpose_phrases, recording_mode, callback_number)'];
  const out = [];
  for (const id of cfg.approved_scripts ?? []) {
    const text = readScript(id);
    if (text === null) { out.push(`${id}: voice/scripts/${id}.md not found`); continue; }
    const b = /```opening\s*\n([\s\S]*?)```/.exec(text);
    if (!b) { out.push(`${id}: no \`\`\`opening block (the fixed first message, played verbatim)`); continue; }
    const lines = b[1].split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const all = lines.join(" ").toLowerCase();
    const first = (lines[0] ?? "").toLowerCase();
    if (!o.business_name || !first.includes(o.business_name.toLowerCase())) out.push(`${id}: first sentence must name the business (${o.business_name ?? "set opening.business_name"})`);
    if (!/\bai assistant\b|\bautomated (ai )?assistant\b/.test(first)) out.push(`${id}: first sentence must say it's an AI assistant`);
    if (!(o.purpose_phrases ?? []).some((p) => first.includes(p.toLowerCase()))) out.push(`${id}: first sentence must use one of opening.purpose_phrases (approved, non-sensitive purposes)`);
    const mode = o.recording_mode;
    if (!["off", "transcribed", "recorded"].includes(mode)) out.push(`opening.recording_mode must be off, transcribed or recorded`);
    if (mode === "transcribed" && !/transcrib/.test(all)) out.push(`${id}: recording_mode is transcribed but the opening doesn't say the call is transcribed`);
    if (mode === "recorded" && !/record/.test(all)) out.push(`${id}: recording_mode is recorded but the opening doesn't say the call is recorded`);
    if (!/\bstop\b/.test(all) || !/\b(person|human)\b/.test(all)) out.push(`${id}: the opening must say how to stop and how to reach a person`);
    const last = lines[lines.length - 1] ?? "";
    if (!last.endsWith("?") || !/continue/i.test(last)) out.push(`${id}: the opening must end by asking whether it's OK to continue`);
    if (mode !== "off" && !/(record|transcrib)/i.test(last)) out.push(`${id}: the question to continue must name the processing (recorded/transcribed)`);
    if (o.callback_number && !text.includes(o.callback_number)) out.push(`${id}: the script never gives the callback number ${o.callback_number}`);
  }
  return out;
}

export function checkGates(doc, { root = ".", configPath = "voice/voice-config.json", now = new Date(), home } = {}) {
  const results = [];
  const cfgFile = join(root, configPath);
  const configHash = existsSync(cfgFile) ? sha(readFileSync(cfgFile, "utf8")) : null;
  for (const g of doc.gates ?? []) {
    const fails = [];
    const required = g.required !== false;
    if (g.status === "n/a") {
      if (!g.na_reason) fails.push("status n/a needs na_reason");
      if (!g.signed_by || NOT_A_PERSON.test(g.signed_by)) fails.push("status n/a must be signed by a named person");
    } else if (g.kind === "auto") {
      const fn = AUTO[g.auto];
      if (!fn) fails.push(`unknown built-in check "${g.auto}"`);
      else { try { const why = fn(root, g, { configPath, home }); if (why) fails.push(why); } catch (e) { fails.push(`check errored: ${e.message}`); } }
    } else if (g.kind === "attest") {
      if (g.status !== "pass") fails.push(`status is "${g.status ?? "pending"}"`);
      if (!g.signed_by) fails.push("not signed");
      else if (NOT_A_PERSON.test(g.signed_by)) fails.push(`signed_by "${g.signed_by}" is not a named person`);
      if (!g.signed_at || isNaN(new Date(g.signed_at))) fails.push("signed_at missing or not a date");
      else if (new Date(g.signed_at) > now) fails.push("signed_at is in the future");
      if (!g.evidence) fails.push("no evidence path");
      else if (!insideRoot(root, g.evidence)) fails.push(`evidence path must be relative and inside the repo: ${g.evidence}`);
      else if (!nonEmptyFile(insideRoot(root, g.evidence))) fails.push(`evidence file missing or empty: ${g.evidence}`);
    } else fails.push(`kind must be "auto" or "attest"`);

    if (g.requires_counsel && g.status !== "n/a") {
      const p = g.counsel_review && insideRoot(root, g.counsel_review);
      if (!p || !nonEmptyFile(p)) fails.push("requires counsel: counsel_review file missing");
      else {
        const b = fencedBlock(readFileSync(p, "utf8"), "counsel-review");
        if (!b) fails.push("counsel_review has no ```counsel-review block");
        else {
          if (!b.reviewer || NOT_A_PERSON.test(b.reviewer)) fails.push(`counsel reviewer "${b.reviewer ?? ""}" must be a named, licensed person, never a simulated seat or a model`);
          if (!b.bar_admission || /\{\{|tbd|todo|n\/a/i.test(b.bar_admission)) fails.push("counsel review needs bar_admission (jurisdiction and number)");
          if (!b.reviewed_at || isNaN(new Date(b.reviewed_at))) fails.push("counsel review needs reviewed_at");
          if (configHash && b.voice_config_sha256 !== configHash) fails.push("counsel reviewed a different voice-config.json (hash mismatch): re-review after any rule change");
        }
      }
    }
    results.push({ id: g.id, stage: g.stage, title: g.title, required, pass: fails.length === 0, fails });
  }
  const ready = results.length > 0 && results.filter((r) => r.required).every((r) => r.pass);
  return { ready, results, gates_sha256: sha(JSON.stringify(doc)) };
}

function arg(name) { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : undefined; }

function main() {
  const gatesPath = arg("gates") ?? "voice/launch-gates.json";
  const root = resolve(arg("root") ?? ".");
  const full = resolve(root, gatesPath);
  if (!existsSync(full)) { console.error(`missing ${gatesPath}`); process.exit(2); }
  let doc;
  try { doc = JSON.parse(readFileSync(full, "utf8")); } catch (e) { console.error(`can't parse ${gatesPath}: ${e.message}`); process.exit(2); }
  const out = checkGates(doc, { root, configPath: arg("config") ?? "voice/voice-config.json" });
  out.file_sha256 = sha(readFileSync(full, "utf8"));
  if (process.argv.includes("--json")) console.log(JSON.stringify(out, null, 2));
  else {
    console.log(`# Launch gates: ${gatesPath}`);
    console.log(`launch_gates_sha256: ${out.file_sha256}\n`);
    let stage;
    for (const r of out.results) {
      if (r.stage !== stage) { stage = r.stage; console.log(`\n## Stage ${stage}`); }
      console.log(`- ${r.pass ? "✓" : r.required ? "✗" : "!"} ${r.id}: ${r.title}`);
      for (const f of r.fails) console.log(`    ${f.split("\n").join("\n    ")}`);
    }
    const open = out.results.filter((r) => r.required && !r.pass).length;
    console.log(`\n${out.ready ? "READY" : "NOT READY"}: ${out.results.length - open}/${out.results.length} required gates pass`);
  }
  process.exit(out.ready ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
