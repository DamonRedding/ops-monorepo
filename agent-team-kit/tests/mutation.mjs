#!/usr/bin/env node
/**
 * Mutation check: proves the test suite would notice if a safety gate were removed.
 *
 * For each mutation below, it copies the kit to a temp folder, disables one gate in the copy, runs the
 * offline suite there, and expects at least one test to FAIL. A mutation the suite doesn't catch is a gate
 * with no real test behind it. The original files are never modified.
 *
 *   node tests/mutation.mjs        exit 0 = every mutation caught
 */
import { cpSync, readFileSync, writeFileSync, rmSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { KIT } from "./helpers/project.mjs";

const S = "skills/voice-call-staging/scripts";
const D = "owner/dispatch-batch.mjs";
const MUTATIONS = [
  // owner dispatcher (MERGE-005, MERGE-018)
  ["dispatch: skip the approval signature", D, "const sigApproval = verifySignature(paths.approval, paths.owner);", "const sigApproval = null;"],
  ["dispatch: skip signatures on owner-only repo files", D, "for (const rel of SIGNED_REPO_FILES) { const why = verifySignature(join(root, rel), paths.owner); if (why) refuse.push(why); }", ""],
  ["dispatch: run from inside the repo", D, "if (inside(self, root)) refuse.push", "if (false) refuse.push"],
  ["dispatch: accept an owner zone inside the repo", "scripts/lib/owner.mjs", "else if (inside(owner, repoRoot)) out.push", "else if (false) out.push"],
  ["dispatch: skip the batch hash", D, '["batch", ap.sha256, sha256(batchText)],', ""],
  ["dispatch: skip the config hash", D, '["voice-config.json", ap.config_sha256, sha256(configText)],', ""],
  ["dispatch: skip the scripts hash", D, '["scripts", ap.scripts_sha256, sc.hash],', ""],
  ["dispatch: skip the adapter hash", D, '["vendor adapter", ap.adapter_sha256, sha256(readFileSync(paths.adapter, "utf8"))],', ""],
  ["dispatch: allow the DNC list to shrink", D, "if (shrunk.length) refuse.push", "if (false) refuse.push"],
  ["dispatch: allow consent added after approval", D, "if (!e.revoked_at) out.push(`consent row", "if (false) out.push(`consent row"],
  ["dispatch: allow a revocation to be removed", D, "if (s.revoked_at && s.revoked_at !== e.revoked_at) out.push", "if (false) out.push"],
  // (No mutation for "run launch gates before signatures": removing that early return is an equivalent mutant,
  //  because the return after the hash checks still stops the gates from running. Covered by the test
  //  "refuses before any built-in check runs when a signature fails".)
  ["dispatch: ignore agent-session markers", D, "if (markers.length) refuse.push", "if (false) refuse.push"],
  ["dispatch: ignore the kill switch mid-run", D, "if (killSwitchOn(root, paths.owner, env)) { skipped", "if (false) { skipped"],
  ["dispatch: skip the per-row recheck at dial time", D, "if (!r.pass) { skipped", "if (false) { skipped"],
  ["dispatch: accept unconfirmed thresholds", D, "if (unconfirmed.length) refuse.push", "if (false) refuse.push"],
  ["dispatch: no accident guard", D, "if (String(typed ?? \"\").trim() !== String(pre.input.batch.length))", "if (false)"],
  ["approve: allow windows over 24h", "owner/approve-batch.mjs", "if (!(hours > 0 && hours <= 24))", "if (false)"],
  // validator
  ["validator: skip DNC", `${S}/check-call-batch.mjs`, 'if (dnc.has(p)) fails.push("on do-not-call list");', ""],
  ["validator: ignore revocations", `${S}/check-call-batch.mjs`, "(!lastRevoked || new Date(e.captured_at) > lastRevoked));", "true);"],
  ["validator: ignore other consent rows for the same contact", `${S}/check-call-batch.mjs`, "...(r.contact_id ? ledgerById.get(r.contact_id) ?? [] : [])", ""],
  ["validator: let a backdated scheduled_at hide attempts", `${S}/check-call-batch.mjs`, "const upTo = Math.max(ref, now);", "const upTo = ref;"],
  ["validator: accept a DNC list with no sync date", `${S}/check-call-batch.mjs`, "if (dncSynced === null) fails.push", "if (false) fails.push"],
  ["validator: let a holdout contact into an AI batch", `${S}/check-call-batch.mjs`, 'if (pilotArm(r.contact_id, pilot) === "holdout")', "if (false)"],
  ["validator: no v2 floor", `${S}/check-call-batch.mjs`, "if ((config[k] ?? V2_FLOOR[k]) > V2_FLOOR[k] && !ok(k))", "if (false)"],
  ["validator: ignore the calling window", `${S}/check-call-batch.mjs`, "if (hm < win.start || hm >= win.end)", "if (false)"],
  ["validator: count a 'law' tag as confirmed", `${S}/check-call-batch.mjs`, 'new Set(["counsel-confirmed"])', 'new Set(["counsel-confirmed", "law"])'],
  // launch gates
  ["launch gates: accept any signer", `${S}/check-launch-gates.mjs`, "export const NOT_A_PERSON = { test: (s) =>", "export const NOT_A_PERSON = { test: (s) => false && "],
  ["launch gates: skip counsel config-hash check", `${S}/check-launch-gates.mjs`, "if (configHash && b.voice_config_sha256 !== configHash)", "if (false)"],
  ["launch gates: no holdout required", `${S}/check-launch-gates.mjs`, "if (!(h > 0 && h < 1))", "if (false)"],
  ["launch gates: allow evidence outside the repo", `${S}/check-launch-gates.mjs`, "return real === r || real.startsWith(r + sep) ? p : null;", "return p;"],
  ["launch gates: opening lint never fails", `${S}/check-launch-gates.mjs`, 'if (!/\\bai assistant\\b|\\bautomated (ai )?assistant\\b/.test(first))', "if (false)"],
  ["claims guard: allow causal claims while DESCRIPTIVE", `${S}/check-claims.mjs`, 'if (CAUSAL.test(line) && !(fm.sample_reached === "true" && label.label === "POWERED"))', "if (false)"],
  // config lint
  ["lint: ignore the allow-list", "scripts/check-tool-gates.mjs", "if (Array.isArray(server.enabled_tools) && !server.enabled_tools.includes(tool)) return false;", ""],
  ["lint: accept approve on R2", "scripts/check-tool-gates.mjs", 'if (tc?.approval_mode === "approve" && tier !== "R0")', "if (false)"],
  ["lint: allow the test server in the project config", "scripts/check-tool-gates.mjs", 'if (g.test_server_name && servers[g.test_server_name] && where === "codex project") {', "if (false) {"],
  ["lint: allow the dialing key in an agent session", "scripts/check-tool-gates.mjs", "for (const n of names) if (text.includes(n)) out.push", "for (const n of names) if (false) out.push"],
  ["lint: ignore unlisted servers", "scripts/check-tool-gates.mjs", "return Object.entries(servers ?? {}).filter(([n, s]) => !known.has(n) && s?.enabled !== false).map(([n]) => n);", "return [];"],
  ["lint: accept a placeholder hook path", "scripts/check-tool-gates.mjs", 'if (/\\{\\{/.test(c)) { out.push([RED', 'if (false) { out.push([RED'],
  ["lint: no Claude sandbox required", "scripts/check-tool-gates.mjs", 'if (sb.enabled !== true) add(RED', 'if (false) add(RED'],
  ["lint: allow Codex network", "scripts/check-tool-gates.mjs", "if (cfg.sandbox_workspace_write?.network_access === true) add(RED", "if (false) add(RED"],
  // runtime hook
  ["voice-guard: let R3 through", "scripts/voice-guard.mjs", 'if (tier === "R3") return', 'if (false) return'],
  ["voice-guard: let unknown tools through", "scripts/voice-guard.mjs", "if (!tier) return", "if (false) return"],
  ["voice-guard: let unlisted servers through", "scripts/voice-guard.mjs", 'return `voice-guard: MCP server "${server}" isn', 'return null; `'],
  ["voice-guard: ignore the dialing key in the session", "scripts/voice-guard.mjs", "if (leaked.length) return", "if (false) return"],
  ["voice-guard: any number is a test number", "scripts/voice-guard.mjs", "if (!testNumbers.has(phone)) return", "if (false) return"],
  // Retell (MERGE-020)
  ["voice-guard: allow every Retell endpoint", "scripts/voice-guard.mjs", "if ((inv.allow_patterns ?? []).some((p) => new RegExp(p).test(ep))) return null;", "return null;"],
  ["voice-guard: allow test calls to any number", "scripts/voice-guard.mjs", "if (!testNumbers.has(to)) return `voice-guard: ${to}", "if (false) return `voice-guard: ${to}"],
  ["parity: accept any first message", `${S}/check-retell-parity.mjs`, "else if (norm(llm.begin_message) !== norm(opening)) fails.push", "else if (false) fails.push"],
  ["parity: accept voicemail drops", `${S}/check-retell-parity.mjs`, 'if (vm && vm.action && vm.action.type !== "hangup" && config.allow_voicemail_message !== true) fails.push', "if (false) fails.push"],
  ["audit: ignore missing consent", `${S}/audit-calls.mjs`, "if (!covering.length) red(", "if (false) red("],
  ["audit: ignore calls after an opt-out", `${S}/audit-calls.mjs`, "if (optedOutAt.has(to) && optedOutAt.get(to) < at) red(", "if (false) red("],
  ["adapter: drop Retell's DNC check", "skills/voice-call-staging/assets/retell-adapter.mjs", "honor_internal_dnc: true,", "honor_internal_dnc: false,"],
  // decisions and round table
  ["decisions: dissent not required", "scripts/check-decisions.mjs", 'if (!d) problems.push("no **Dissent:**', 'if (false) problems.push("no **Dissent:**'],
  ["decisions: allow simulated counsel", "scripts/check-decisions.mjs", "if (!negated && SIMULATED.test(window)) problems.push", "if (false) problems.push"],
  ["roundtable: don't check for missing resolutions", "scripts/roundtable.mjs", "const missing = mustResolve.filter((m) => !have.has(m.id)).map((m) => m.id);", "const missing = [];"],
];

const dest = join(tmpdir(), `agent-team-kit-mutant-${process.pid}`); // per run, so concurrent runs can't clobber each other
let uncaught = 0;
for (const [name, file, find, replace] of MUTATIONS) {
  rmSync(dest, { recursive: true, force: true });
  cpSync(KIT, dest, { recursive: true, filter: (src) => {
    const rel = relative(KIT, src);
    return !/^(\.git|dist|\.private|node_modules)([\\/]|$)/.test(rel) && !rel.startsWith(join("tests", ".tmp"));
  } });
  const p = join(dest, file);
  const text = readFileSync(p, "utf8");
  if (!text.includes(find)) { console.log(`✗ ${name}: mutation target not found (update tests/mutation.mjs)`); uncaught++; continue; }
  writeFileSync(p, text.replace(find, replace));
  const tests = readdirSync(join(dest, "tests")).filter((f) => f.endsWith(".test.mjs")).map((f) => join(dest, "tests", f));
  const r = spawnSync(process.execPath, ["--test", ...tests], { cwd: dest, encoding: "utf8" });
  const failed = /ℹ fail [1-9]/.test(r.stdout);
  console.log(`${failed ? "✓ caught" : "✗ NOT CAUGHT"}  ${name}`);
  if (!failed) uncaught++;
}
rmSync(dest, { recursive: true, force: true });
console.log(`\n${MUTATIONS.length - uncaught}/${MUTATIONS.length} mutations caught`);
process.exit(uncaught ? 1 : 0);
