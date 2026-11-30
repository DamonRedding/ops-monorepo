// check-tool-gates: every dial/send/publish/pay (R2/R3) tool in the gates file is denied in the agent configs.
// Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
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
  for (const f of ["adapters/codex/config.toml.example"]) assert.doesNotThrow(() => parseToml(read(f)), f);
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
  const ok = cli("--gates", "core/gates.template.json", "--claude", "adapters/claude-code/settings.json.example", "--codex", "adapters/codex/config.toml.example");
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /PASS/);
  assert.equal(cli("--gates", "core/gates.template.json").status, 2);
  const bad = cli("--gates", "tests/fixtures/gates.generic.json", "--claude", "adapters/claude-code/settings.json.example");
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /mcp__voice__create_call is not denied/);
});

// ── Fail closed: unlisted servers and dialing-key names (REPO-004 reopened) ──────────────────
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { unlistedServers, dialKeyNames } from "../scripts/check-tool-gates.mjs";

const tmp = mkdtempSync(join(tmpdir(), "tool-gates-"));
const put = (name, text) => { const p = join(tmp, name); writeFileSync(p, text); return p; };
const TPL = "core/gates.template.json";

test("unlisted: a configured server the gates file doesn't name is reported", () => {
  assert.deepEqual(unlistedServers(["retell", "gmail_personal"], gates), ["gmail_personal"]);
});
test("unlisted: read_only: true declares a server; an entry with neither R2/R3 nor read_only does not", () => {
  const g = { servers: { docs: { read_only: true }, notes: { R0: ["search"] }, retell: { R2: [], R3: [] } } };
  assert.deepEqual(unlistedServers(["docs", "notes", "retell"], g), ["notes"]);
});
test("dial keys: names matching DIAL and KEY/TOKEN/SECRET are found in env, env_vars, bearer vars, headers and ${refs}", () => {
  assert.deepEqual(dialKeyNames({ bearer_token_env_var: "RETELL_DIAL_KEY" }), ["RETELL_DIAL_KEY"]);
  assert.deepEqual(dialKeyNames({ env_vars: ["HOME", "voice_dial_token"] }), ["voice_dial_token"]);
  assert.deepEqual(dialKeyNames({ env: { DIALER_SECRET: "s3cr3t-value" } }), ["DIALER_SECRET"]);
  assert.deepEqual(dialKeyNames({ env_http_headers: { Authorization: "RETELL_DIAL_API_KEY" } }), ["RETELL_DIAL_API_KEY"]);
  assert.deepEqual(dialKeyNames({ headers: { Authorization: "Bearer ${RETELL_DIAL_KEY}" } }), ["RETELL_DIAL_KEY"]);
  assert.deepEqual(dialKeyNames({ bearer_token_env_var: "RETELL_READ_KEY", env: { DIAL_TIMEOUT: "5" } }), []);
});
test("dial keys: a secret value is never echoed, only names", () => {
  assert.deepEqual(dialKeyNames({ env: { API: "dial_key_looking_value" } }), []);
});

test("CLI Codex: an unlisted server FAILS and names the server", () => {
  const p = put("unlisted.toml", '[mcp_servers.retell]\nurl = "https://mcp.retellai.com"\nbearer_token_env_var = "RETELL_READ_KEY"\n[mcp_servers.gmail_personal]\ncommand = "gmail-mcp"\n');
  const r = cli("--gates", TPL, "--codex", p);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /gmail_personal/);
  assert.match(r.stdout, /FAIL/);
});
test("CLI Codex: the dialing key on the agent's Retell server FAILS", () => {
  const p = put("dialkey.toml", '[mcp_servers.retell]\nurl = "https://mcp.retellai.com"\nbearer_token_env_var = "RETELL_DIAL_KEY"\n');
  const r = cli("--gates", TPL, "--codex", p);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /retell.*RETELL_DIAL_KEY|RETELL_DIAL_KEY.*retell/);
});
test("CLI Claude: an unlisted server or a dialing key in .mcp.json FAILS; the shipped .mcp.json examples pass", () => {
  const unlisted = put("unlisted.mcp.json", JSON.stringify({ mcpServers: { stripe: { type: "http", url: "https://x" } } }));
  const r1 = cli("--gates", TPL, "--claude", unlisted);
  assert.equal(r1.status, 1, r1.stdout);
  assert.match(r1.stdout, /stripe/);
  const dial = put("dial.mcp.json", JSON.stringify({ mcpServers: { retell: { type: "http", url: "https://mcp.retellai.com", headers: { Authorization: "Bearer ${RETELL_DIAL_KEY}" } } } }));
  const r2 = cli("--gates", TPL, "--claude", dial);
  assert.equal(r2.status, 1, r2.stdout);
  assert.match(r2.stdout, /RETELL_DIAL_KEY/);
  const ok = cli("--gates", TPL, "--claude", "adapters/claude-code/settings.json.example", "--claude", "adapters/claude-code/mcp.json.example");
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
});
test("CLI: the repo's own tools/gates.json passes the shipped examples too", () => {
  const ok = cli("--gates", "../tools/gates.json", "--claude", "adapters/claude-code/settings.json.example", "--claude", "adapters/claude-code/mcp.json.example", "--codex", "adapters/codex/config.toml.example");
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
});

// ── Key names and stale text ─────────────────────────────────────────────────────────────────
const owned = ["core/gates.template.json", "../tools/gates.json", "adapters/codex/config.toml.example",
  "adapters/claude-code/mcp.json.example", "adapters/claude-code/settings.json.example", "scripts/selftest.sh", "scripts/check-tool-gates.mjs"];
test("key names: only RETELL_READ_KEY for agent servers; no old variants", () => {
  for (const f of owned) assert.doesNotMatch(read(f), /RETELL_DIAL_API_KEY|RETELL_AGENT_API_KEY|VOICE_DIAL_API_KEY|RETELL_READ_API_KEY|RETELL_TEST_API_KEY/, f);
  assert.equal(codex.mcp_servers.retell.bearer_token_env_var, "RETELL_READ_KEY");
  assert.match(JSON.parse(read("adapters/claude-code/mcp.json.example")).mcpServers.retell.headers.Authorization, /\$\{RETELL_READ_KEY\}/);
});
test("gates files: no references to cut tools (voice-guard, sign.sh)", () => {
  for (const f of ["core/gates.template.json", "../tools/gates.json"]) assert.doesNotMatch(read(f), /voice-guard|sign\.sh/, f);
});

test("agents place no test calls (J5): no test-call profile, no retell_test server, no test key", () => {
  for (const f of ["adapters/codex/voice-test.config.toml.example", "adapters/claude-code/voice-test.settings.json.example", "adapters/claude-code/voice-test.mcp.json.example"])
    assert.equal(existsSync(join(KIT, f)), false, `${f} should be removed`);
  for (const f of owned) assert.doesNotMatch(read(f), /retell_test|voice-test/, f);
  assert.match(read("scripts/selftest.sh"), /--claude adapters\/claude-code\/mcp\.json\.example/);
});
test("Codex example is a user-level config (~/.codex/config.toml)", () => {
  assert.match(codexText.split("\n")[0], /~\/\.codex\/config\.toml/);
  assert.doesNotMatch(codexText, /save as \.codex\/config\.toml/);
});
test("CLI: an unlisted server's failure says how to fix it and how to find its tools", () => {
  const p = put("unlisted-msg.toml", '[mcp_servers.gmail_personal]\ncommand = "gmail-mcp"\n');
  const r = cli("--gates", TPL, "--codex", p);
  assert.equal(r.status, 1, r.stdout);
  const msg = r.stdout.split("\n").filter((l) => /gmail_personal/.test(l) || /^\s{2,}\S/.test(l)).join("\n");
  assert.match(msg, /server "gmail_personal" isn't listed in core\/gates\.template\.json/);
  assert.match(msg, /under "servers" with its R2 \(gated\) and R3 \(blocked\) tool names/);
  assert.match(msg, /"read_only": true if it can't send, dial, publish or pay/);
  assert.match(msg, /`codex mcp list`/);
  assert.match(msg, /tool-audit skill/);
});
