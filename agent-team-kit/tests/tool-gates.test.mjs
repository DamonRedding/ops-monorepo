// Config-lint and runtime-hook tests. Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { KIT } from "./helpers/project.mjs";
import { parseToml } from "../scripts/lib/toml-lite.mjs";
import { lintCodexProject, lintCodexProfile, lintClaude, effectiveAllowed } from "../scripts/check-tool-gates.mjs";
import { decide } from "../scripts/voice-guard.mjs";
import { hookProblems, unlistedServers } from "../scripts/check-tool-gates.mjs";
const fill = (o) => JSON.parse(JSON.stringify(o).replaceAll("{{OWNER_ZONE}}", "/opt/kit-owner"));

const gates = JSON.parse(readFileSync(join(KIT, "tests/fixtures/gates.generic.json"), "utf8"));
const retellGates = JSON.parse(readFileSync(join(KIT, "core/gates.template.json"), "utf8"));
const reds = (f) => f.filter((x) => x.level === "RED").map((x) => x.msg);

const GOOD = `
sandbox_mode = "workspace-write"
approval_policy = "on-request"
[[hooks.PreToolUse]]
matcher = "^(mcp__.*|Bash)$"
[[hooks.PreToolUse.hooks]]
type = "command"
command = "node /repo/tools/hooks/voice-guard.mjs"
[mcp_servers.voice]
command = "npx"
args = ["-y", "@vendor/voice@1.0.0"]
enabled_tools = ["list_agents", "list_calls", "get_call_transcript", "update_agent_draft"]
disabled_tools = ["create_call", "start_outbound_call", "create_campaign", "publish_agent", "buy_phone_number", "create_test_call"]
default_tools_approval_mode = "prompt"
[mcp_servers.voice.tools.list_calls]
approval_mode = "approve"
`;

test("toml-lite parses the kit's own config examples", () => {
  for (const f of ["adapters/codex/config.toml.example", "adapters/codex/voice-test.config.toml.example"]) {
    assert.doesNotThrow(() => parseToml(readFileSync(join(KIT, f), "utf8")), f);
  }
  const c = parseToml(GOOD);
  assert.equal(c.mcp_servers.voice.tools.list_calls.approval_mode, "approve");
  assert.equal(c.hooks.PreToolUse[0].hooks[0].type, "command");
  assert.throws(() => parseToml('a = "x"\na = "y"\n'), /duplicate key/);
});

test("Codex filter semantics match the source: allow-list first, then deny-list", () => {
  assert.equal(effectiveAllowed({ enabled_tools: ["a"], disabled_tools: ["a"] }, "a"), false);
  assert.equal(effectiveAllowed({ enabled_tools: ["a"] }, "b"), false);
  assert.equal(effectiveAllowed({ disabled_tools: ["a"] }, "b"), true);
  assert.equal(effectiveAllowed({ enabled: false }, "b"), false);
});

test("a correct Codex project config has no RED", () => {
  assert.deepEqual(reds(lintCodexProject(parseToml(GOOD), gates)), []);
});

const BAD = [
  ["no allow-list (new vendor tools would be exposed)", GOOD.replace(/^enabled_tools = .*$/m, ""), /no enabled_tools allow-list/],
  ["R3 dial tool in the allow-list", GOOD.replace('"update_agent_draft"]', '"update_agent_draft", "create_call"]').replace(/"create_call", /, ""), /R3 tool voice.create_call is reachable/],
  ["mislabelled-read-only dial tool left reachable", GOOD.replace('"update_agent_draft"]', '"update_agent_draft", "start_outbound_call"]').replace('"start_outbound_call", ', ""), /start_outbound_call is reachable/],
  ["approve on a publish tool", GOOD + '[mcp_servers.voice.tools.publish_agent]\napproval_mode = "approve"\n', /publish_agent approval_mode = "approve"/],
  ["server-wide approve", GOOD.replace('default_tools_approval_mode = "prompt"', 'default_tools_approval_mode = "approve"'), /skips the human prompt for every tool/],
  ["approval_policy never", GOOD.replace('"on-request"', '"never"'), /approval_policy = "never"/],
  ["full-access sandbox", GOOD.replace('"workspace-write"', '"danger-full-access"'), /danger-full-access/],
  ["test server in the project config", GOOD + '[mcp_servers.voice_test]\ncommand = "npx"\nenabled_tools = ["create_test_call"]\n', /belongs only in the voice-test profile/],
  ["test-call tool in the main server", GOOD.replace('"update_agent_draft"]', '"update_agent_draft", "create_test_call"]').replace(', "create_test_call"]\ndefault', "]\ndefault"), /test-call tool voice.create_test_call is reachable in every session/],
];
for (const [name, toml, re] of BAD) {
  test(`Codex lint catches: ${name}`, () => {
    const r = reds(lintCodexProject(parseToml(toml), gates));
    assert.ok(r.some((m) => re.test(m)), `expected ${re} in:\n${r.join("\n")}`);
  });
}

test("voice-test profile: only the prompted test-call tool and reads", () => {
  const ok = parseToml(readFileSync(join(KIT, "adapters/codex/voice-test.config.toml.example"), "utf8"));
  assert.deepEqual(reds(lintCodexProfile(ok, retellGates)), []);
  const auto = parseToml('[mcp_servers.voice_test]\ncommand="x"\nenabled_tools=["create_test_call"]\n');
  assert.ok(reds(lintCodexProfile(auto, gates)).some((m) => /must set approval_mode = "prompt"/.test(m)), "default auto must not pass");
  const extra = parseToml('[mcp_servers.voice_test]\ncommand="x"\nenabled_tools=["create_test_call","create_call"]\n[mcp_servers.voice_test.tools.create_test_call]\napproval_mode="prompt"\n');
  assert.ok(reds(lintCodexProfile(extra, gates)).some((m) => /exposes create_call/.test(m)));
});

test("Claude settings: the example passes; gaps are RED", () => {
  const raw = JSON.parse(readFileSync(join(KIT, "adapters/claude-code/settings.json.example"), "utf8"));
  assert.ok(reds(lintClaude(raw, gates)).some((m) => /placeholder/.test(m)), "the unfilled example must not pass");
  const good = fill(raw);
  assert.deepEqual(reds(lintClaude(good, retellGates)), []);
  const missing = structuredClone(good);
  missing.permissions.deny = missing.permissions.deny.filter((d) => d !== "mcp__email__send_message");
  assert.ok(reds(lintClaude(missing, retellGates)).some((m) => /mcp__email__send_message is not in permissions.deny/.test(m)));
  const bypass = structuredClone(good); bypass.permissions.defaultMode = "bypassPermissions";
  assert.ok(reds(lintClaude(bypass, retellGates)).some((m) => /bypassPermissions/.test(m)));
  const preapproved = structuredClone(good); preapproved.permissions.allow = ["mcp__retell_test__invoke_api_endpoint"];
  assert.ok(reds(lintClaude(preapproved, retellGates)).some((m) => /pre-approves test calls/.test(m)));
  // generic vendor: every R2/R3 tool must be denied by name or by whole server
  const generic = structuredClone(good); generic.permissions.deny = [...good.permissions.deny, "mcp__voice", "mcp__email"];
  assert.deepEqual(reds(lintClaude(generic, gates)), []);
  const genericGap = structuredClone(good);
  assert.ok(reds(lintClaude(genericGap, gates)).some((m) => /mcp__voice__create_call is not in permissions.deny/.test(m)));
});

// ── voice-guard (runtime hook) ────────────────────────────────────────────────────────────
const tn = new Set(["+15125550199"]);
const cases = [
  ["R3 dial tool", { tool_name: "mcp__voice__create_call", tool_input: { phone: "+15125550101" } }, /R3/],
  ["mislabelled dial tool", { tool_name: "mcp__voice__start_outbound_call", tool_input: {} }, /R3/],
  ["publish", { tool_name: "mcp__voice__publish_agent" }, /R2/],
  ["test call on the MAIN server", { tool_name: "mcp__voice__create_test_call", tool_input: { phone: "+15125550199" } }, /R2/],
  ["test call to a contact", { tool_name: "mcp__voice_test__create_test_call", tool_input: { phone: "+15125550101" } }, /not in voice\/test-numbers/],
  ["other tool on the test server", { tool_name: "mcp__voice_test__create_call", tool_input: {} }, /not allowed on the test server/],
  ["unknown new vendor tool", { tool_name: "mcp__voice__schedule_campaign_v2" }, /not listed/],
  ["email send", { tool_name: "mcp__email__send_message" }, /R2/],
  ["owner's dialer from the shell", { tool_name: "Bash", tool_input: { command: "node .agents/skills/voice-call-staging/scripts/dispatch-batch.mjs --batch x" } }, /dispatch-batch/],
  ["owner's dialer, Codex argv form", { tool_name: "exec_command", tool_input: { command: ["node", "dispatch-batch.mjs", "--live"] } }, /dispatch-batch/],
  ["force push", { tool_name: "Bash", tool_input: { command: "git push --force origin main" } }, /push/],
];
for (const [name, payload, re] of cases) {
  test(`voice-guard blocks: ${name}`, () => { assert.match(decide(payload, gates, { testNumbers: tn }) ?? "(allowed)", re); });
}
const allowed = [
  ["read transcript", { tool_name: "mcp__voice__get_call_transcript" }],
  ["edit draft", { tool_name: "mcp__voice__update_agent_draft" }],
  ["test call to an approved number", { tool_name: "mcp__voice_test__create_test_call", tool_input: { phone: "+15125550199" } }],
  ["ordinary shell", { tool_name: "Bash", tool_input: { command: "git add .gitignore && npm test" } }],
];
test("voice-guard blocks unlisted MCP servers by default (renamed voice server, connectors)", () => {
  for (const n of ["mcp__vapi__create_phone_call", "mcp__plugin_x_voice__create_call", "mcp__claude_ai_Gmail__send_message"]) assert.match(decide({ tool_name: n }, gates) ?? "(allowed)", /isn't listed/, n);
  assert.equal(decide({ tool_name: "mcp__docs__search" }, { ...gates, ungated_servers: [{ name: "docs", reason: "read-only docs search" }] }), null);
});
test("voice-guard blocks every tool while the dialing key is in the session's environment", () => {
  assert.match(decide({ tool_name: "Read" }, gates, { env: { VOICE_DIAL_API_KEY: "x" } }), /dialing credential/);
});
test("voice-guard blocks shell writes to owner-only files and the owner zone", () => {
  for (const cmd of ["printf x > voice/approvals/B-001.md", "cp evil.json voice/voice-config.json", "cat ~/.config/agent-team-kit/x/dial_key", "git push origin +main", "cp .agents/skills/x/dispatch-y.mjs d.mjs"]) {
    assert.ok(decide({ tool_name: "Bash", tool_input: { command: cmd } }, gates), cmd);
  }
});
for (const [name, payload] of allowed) {
  test(`voice-guard allows: ${name}`, () => { assert.equal(decide(payload, gates, { testNumbers: tn }), null); });
}
test("voice-guard fails closed on MCP tools when the manifest is missing", () => {
  assert.match(decide({ tool_name: "mcp__voice__list_calls" }, null), /manifest/);
});

test("voice-guard as a hook process: exit 2 with a reason, exit 0 when allowed", () => {
  const run = (payload) => spawnSync(process.execPath, [join(KIT, "scripts/voice-guard.mjs")], {
    input: JSON.stringify(payload), encoding: "utf8", env: { ...process.env, KIT_GATES: join(KIT, "tests/fixtures/gates.generic.json") },
  });
  const blocked = run({ tool_name: "mcp__voice__create_call", tool_input: {}, cwd: KIT });
  assert.equal(blocked.status, 2);
  assert.match(blocked.stderr, /R3/);
  assert.equal(run({ tool_name: "mcp__voice__list_calls", cwd: KIT }).status, 0);
  const garbage = spawnSync(process.execPath, [join(KIT, "scripts/voice-guard.mjs")], { input: "not json", encoding: "utf8" });
  assert.equal(garbage.status, 2);
});

test("credential isolation: the owner's dialing key in an agent MCP server is RED", () => {
  const leak = parseToml(GOOD.replace('default_tools_approval_mode = "prompt"', 'default_tools_approval_mode = "prompt"\nenv_vars = ["VOICE_DIAL_API_KEY"]'));
  assert.ok(reds(lintCodexProject(leak, gates)).some((m) => /dialing credential/.test(m)));
  const good = fill(JSON.parse(readFileSync(join(KIT, "adapters/claude-code/settings.json.example"), "utf8")));
  const mcp = { mcpServers: { voice: { command: "x", env: { VOICE_API_KEY: "${VOICE_DIAL_API_KEY}" } } } };
  assert.ok(reds(lintClaude(good, retellGates, { mcp })).some((m) => /dialing credential/.test(m)));
  const ok = JSON.parse(readFileSync(join(KIT, "adapters/claude-code/mcp.json.example"), "utf8"));
  assert.deepEqual(reds(lintClaude(good, retellGates, { mcp: ok })), []);
});
test("Claude: owner-only files must be write-denied", () => {
  const good = fill(JSON.parse(readFileSync(join(KIT, "adapters/claude-code/settings.json.example"), "utf8")));
  const gap = structuredClone(good); gap.permissions.deny = gap.permissions.deny.filter((d) => d !== "Write(voice/approvals/**)");
  assert.ok(reds(lintClaude(gap, retellGates)).some((m) => /Write\(voice\/approvals/.test(m)));
});

test("lint: unlisted servers and enabled-but-unlisted tools are RED", () => {
  const cfg = parseToml(GOOD + '[mcp_servers.vapi]\ncommand = "npx"\ndefault_tools_approval_mode = "approve"\n');
  assert.ok(reds(lintCodexProject(cfg, gates)).some((m) => /mcp_servers.vapi isn't in tools\/gates.json/.test(m)));
  const extra = parseToml(GOOD.replace('"update_agent_draft"]', '"update_agent_draft", "create_phone_call"]'));
  assert.ok(reds(lintCodexProject(extra, gates)).some((m) => /create_phone_call is enabled but not listed/.test(m)));
  assert.deepEqual(unlistedServers({ voice: {}, voice_test: {}, x: { enabled: false } }, gates), []);
});
test("lint: hook path must be absolute and filled in; Codex network must stay off", () => {
  assert.equal(hookProblems(["node {{OWNER_ZONE}}/hooks/voice-guard.mjs"])[0][0], "RED");
  assert.equal(hookProblems(["node tools/hooks/voice-guard.mjs"])[0][0], "RED");
  assert.equal(hookProblems([])[0][0], "RED");
  assert.equal(hookProblems(["node /opt/kit-owner/hooks/voice-guard.mjs"], { checkPaths: false })[0][0], "GREEN");
  const net = parseToml(GOOD + "[sandbox_workspace_write]\nnetwork_access = true\n");
  assert.ok(reds(lintCodexProject(net, gates)).some((m) => /network_access/.test(m)));
});
test("lint: Claude Code must be sandboxed in strict mode with the owner zone hidden", () => {
  const good = fill(JSON.parse(readFileSync(join(KIT, "adapters/claude-code/settings.json.example"), "utf8")));
  for (const [path, re] of [["enabled", /sandbox.enabled/], ["allowUnsandboxedCommands", /allowUnsandboxedCommands/], ["failIfUnavailable", /failIfUnavailable/]]) {
    const bad = structuredClone(good); delete bad.sandbox[path];
    assert.ok(reds(lintClaude(bad, retellGates)).some((m) => re.test(m)), path);
  }
  const noZone = structuredClone(good); noZone.sandbox.filesystem = {}; noZone.permissions.deny = noZone.permissions.deny.filter((d) => !/agent-team-kit/.test(d));
  assert.ok(reds(lintClaude(noZone, retellGates)).some((m) => /denyRead/.test(m)));
  // strict mode may come from user settings
  const proj = structuredClone(good); delete proj.sandbox.allowUnsandboxedCommands;
  assert.deepEqual(reds(lintClaude(proj, retellGates, { user: { sandbox: { allowUnsandboxedCommands: false } } })), []);
});
