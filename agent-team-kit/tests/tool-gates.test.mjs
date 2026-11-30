// check-tool-gates: every dial/send/publish/pay (R2/R3) tool in the gates file is denied in the agent configs.
// Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { KIT } from "./helpers/project.mjs";
import { parseToml } from "../scripts/lib/toml-lite.mjs";
import { claudeGaps, codexGaps, effectiveAllowed } from "../scripts/check-tool-gates.mjs";

const read = (rel) => readFileSync(join(KIT, rel), "utf8");
const gates = JSON.parse(read("core/gates.template.json"));
const generic = JSON.parse(read("tests/fixtures/gates.generic.json"));
const claude = JSON.parse(read("adapters/claude-code/settings.json.example"));
const codexText = read("adapters/codex/config.toml.example");
const codex = parseToml(codexText);
const codexWithSends = parseToml(codexText.replace(/^# (?=\[mcp_servers\.(gmail|twenty)\]|(url|bearer_token_env_var|disabled_tools|default_tools_approval_mode) =)/gm, ""));

test("toml-lite parses the kit's own Codex examples", () => {
  for (const f of ["adapters/codex/config.toml.example", "adapters/codex/voice-test.config.toml.example"]) assert.doesNotThrow(() => parseToml(read(f)), f);
  assert.throws(() => parseToml('a = "x"\na = "y"\n'), /duplicate key/);
});

test("the gates file names the send tools that are really loaded (Gmail, Twenty)", () => {
  const r2 = Object.entries(gates.servers).flatMap(([s, g]) => (g.R2 ?? []).map((t) => `${s}.${t}`));
  for (const t of ["claude_ai_Gmail.send_message", "claude_ai_Gmail.reply", "claude_ai_Gmail.forward",
    "claude_ai_Twenty.send_email", "claude_ai_Twenty.send_campaign", "claude_ai_Twenty.send_campaign_test"]) assert.ok(r2.includes(t), t);
});

// ── Claude Code: permissions.deny ────────────────────────────────────────────────────────────
test("Claude: the shipped settings deny every R2/R3 tool", () => {
  assert.deepEqual(claudeGaps(claude, gates), []);
});
test("Claude: a missing deny rule is a gap", () => {
  const gap = structuredClone(claude);
  gap.permissions.deny = gap.permissions.deny.filter((d) => d !== "mcp__claude_ai_Gmail__send_message");
  assert.deepEqual(claudeGaps(gap, gates), ["mcp__claude_ai_Gmail__send_message"]);
});
test("Claude: denying a whole server covers its tools; allow or ask does not", () => {
  assert.deepEqual(claudeGaps({ permissions: { deny: ["mcp__voice", "mcp__email__*"] } }, generic), []);
  const gaps = claudeGaps({ permissions: { allow: ["mcp__voice__create_call"], ask: ["mcp__email__send_message"] } }, generic);
  assert.ok(gaps.includes("mcp__voice__create_call") && gaps.includes("mcp__email__send_message"));
});
test("Claude: no hook and no sandbox are needed", () => {
  assert.equal(claude.hooks, undefined);
  assert.equal(claude.sandbox, undefined);
});

// ── Codex: per-server disabled_tools ─────────────────────────────────────────────────────────
test("Codex filter semantics: allow-list first, then deny-list", () => {
  assert.equal(effectiveAllowed({ enabled_tools: ["a"], disabled_tools: ["a"] }, "a"), false);
  assert.equal(effectiveAllowed({ enabled_tools: ["a"] }, "b"), false);
  assert.equal(effectiveAllowed({ disabled_tools: ["a"] }, "b"), true);
  assert.equal(effectiveAllowed({ enabled: false }, "b"), false);
});
test("Codex: the shipped config leaves no R2/R3 tool reachable, with the email and CRM servers commented or not", () => {
  assert.deepEqual(codexGaps(codex, gates), []);
  assert.ok(codexWithSends.mcp_servers.gmail && codexWithSends.mcp_servers.twenty);
  assert.deepEqual(codexGaps(codexWithSends, gates), []);
});
test("Codex: a configured server without disabled_tools is a gap; unconfigured or disabled servers are not", () => {
  const cfg = { mcp_servers: { voice: { command: "x" }, email: { command: "y", disabled_tools: ["send_message"] } } };
  assert.deepEqual(codexGaps(cfg, generic).sort(), ["voice.buy_phone_number", "voice.create_call", "voice.create_campaign", "voice.create_test_call", "voice.publish_agent", "voice.start_outbound_call"]);
  assert.deepEqual(codexGaps({ mcp_servers: { voice: { enabled: false } } }, generic), []);
  assert.deepEqual(codexGaps({}, generic), []);
});
test("Codex: removing one entry from disabled_tools is a gap", () => {
  const cfg = structuredClone(codexWithSends);
  cfg.mcp_servers.gmail.disabled_tools = cfg.mcp_servers.gmail.disabled_tools.filter((t) => t !== "reply");
  assert.deepEqual(codexGaps(cfg, gates), ["gmail.reply"]);
});

// ── CLI ──────────────────────────────────────────────────────────────────────────────────────
const cli = (...args) => spawnSync(process.execPath, [join(KIT, "scripts/check-tool-gates.mjs"), ...args], { encoding: "utf8", cwd: KIT });
test("CLI: shipped configs pass; nothing to check is exit 2; a gap is exit 1", () => {
  const ok = cli("--gates", "core/gates.template.json", "--claude", "adapters/claude-code/settings.json.example", "--codex", "adapters/codex/config.toml.example", "--codex", "adapters/codex/voice-test.config.toml.example");
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /PASS/);
  assert.equal(cli("--gates", "core/gates.template.json").status, 2);
  const bad = cli("--gates", "tests/fixtures/gates.generic.json", "--claude", "adapters/claude-code/settings.json.example");
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /mcp__voice__create_call is not denied/);
});
