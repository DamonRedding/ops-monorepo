#!/usr/bin/env node
/**
 * check-tool-gates: lint the agent-tool configs against tools/gates.json, so that a gate that exists only
 * in prose is caught before a session starts. Exit 0 = no RED findings; 1 = at least one RED; 2 = bad input.
 *
 *   node scripts/check-tool-gates.mjs --gates tools/gates.json \
 *     [--codex .codex/config.toml] [--codex-profile ~/.codex/voice-test.config.toml] \
 *     [--codex-user ~/.codex/config.toml] [--claude .claude/settings.json] [--claude-user ~/.claude/settings.json]
 *     [--claude-test .claude/voice-test.settings.json] [--claude-mcp .mcp.json]
 *
 * Codex semantics this linter relies on (read from the openai/codex source, Nov 2026; re-check on upgrade):
 *  - enabled_tools is an allow-list; disabled_tools is removed after it (codex-mcp/src/tools.rs ToolFilter).
 *  - approval_mode per tool, else default_tools_approval_mode, else "auto". "prompt" always asks a person;
 *    "approve" never asks; "auto" asks or not based on the server's own tool annotations, so a vendor that
 *    marks a dial tool read-only gets no prompt (core/src/mcp_tool_call.rs).
 *  - approval_policy = "never" auto-approves MCP permission prompts under full-access sandboxes
 *    (codex-mcp/src/mcp/mod.rs).
 *  - `--profile NAME` layers $CODEX_HOME/NAME.config.toml over the user config, and the project's
 *    .codex/config.toml outranks it (config/src/loader). So the test server must have its own name and
 *    live only in the profile file; the project config can't be loosened by a profile.
 * Claude Code semantics: permissions.deny beats allow and ask, and applies to subagents; MCP tools are
 * named mcp__<server>__<tool>; "mcp__<server>" denies the whole server.
 *
 * Zero dependencies. Node 18+.
 */
import { readFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseToml } from "./lib/toml-lite.mjs";

const RED = "RED", AMBER = "AMBER", GREEN = "GREEN";

export function effectiveAllowed(server, tool) {
  if (server.enabled === false) return false;
  if (Array.isArray(server.enabled_tools) && !server.enabled_tools.includes(tool)) return false;
  if (Array.isArray(server.disabled_tools) && server.disabled_tools.includes(tool)) return false;
  return true;
}
export function approvalMode(server, tool) {
  return server?.tools?.[tool]?.approval_mode ?? server?.default_tools_approval_mode ?? "auto";
}

/** RED findings for any MCP server whose environment carries the owner's dialing credential. */
export function credentialLeaks(servers, gates) {
  const names = gates.dial_credential_env ?? [];
  const out = [];
  for (const [name, s] of Object.entries(servers ?? {})) {
    const text = JSON.stringify({ env_vars: s.env_vars, env: s.env, headers: s.env_http_headers, bearer: s.bearer_token_env_var });
    for (const n of names) if (text.includes(n)) out.push(`MCP server "${name}" receives ${n}, the owner's dialing credential; agent sessions must never hold it`);
  }
  return out;
}

/** Servers configured but not governed by the manifest. A renamed or extra voice server must not slip past. */
export function unlistedServers(servers, gates) {
  const known = new Set(Object.keys(gates.servers ?? {}));
  for (const g of Object.values(gates.servers ?? {})) if (g.test_server_name) known.add(g.test_server_name);
  for (const u of gates.ungated_servers ?? []) known.add(typeof u === "string" ? u : u.name);
  return Object.entries(servers ?? {}).filter(([n, s]) => !known.has(n) && s?.enabled !== false).map(([n]) => n);
}

/** Check the voice-guard hook command: present, filled in, and (where it can be checked) pointing at a real file. */
export function hookProblems(commands, { checkPaths = true } = {}) {
  const guard = commands.filter((c) => /voice-guard/.test(c));
  if (!guard.length) return [[RED, "no voice-guard PreToolUse hook; add it (it's the second line of defence, and the only allow-list for MCP tools in Claude Code)"]];
  const out = [];
  for (const c of guard) {
    if (/\{\{/.test(c)) { out.push([RED, `hook command still has a placeholder: ${c}`]); continue; }
    const m = /([~\w./$"{}-]*voice-guard\.mjs)/.exec(c);
    const path = m ? m[1].replace(/"/g, "").replace(/^~/, process.env.HOME ?? "~").replace(/\$CLAUDE_PROJECT_DIR|\$\{CLAUDE_PROJECT_DIR\}/, process.cwd()) : null;
    if (!path || !path.startsWith("/")) out.push([RED, `hook command must use an absolute path to voice-guard.mjs in the owner zone (a relative path breaks in worktrees): ${c}`]);
    else if (checkPaths && !existsSync(path)) out.push([AMBER, `hook script not found here: ${path} (fine in CI; on the owner's machine it must exist, or the hook fails open in Codex)`]);
    else out.push([GREEN, `voice-guard hook: ${path}`]);
  }
  return out;
}

export function lintCodexProject(cfg, gates, where = "codex project") {
  const out = [];
  const add = (level, msg) => out.push({ level, where, msg });
  if (cfg.approval_policy === "never") add(RED, 'approval_policy = "never" removes every human prompt; use "on-request"');
  if (cfg.sandbox_mode === "danger-full-access") add(RED, 'sandbox_mode = "danger-full-access" in a lane session; use "workspace-write"');
  for (const [k, v] of Object.entries(cfg)) {
    if (/reviewer/i.test(k) && /auto/i.test(String(v))) add(RED, `${k} = "${v}" routes approvals to automatic review; R2/R3 approvals must be a person's`);
  }
  if (cfg.sandbox_workspace_write?.network_access === true) add(RED, "sandbox_workspace_write.network_access = true: a Codex session can read files outside the repo, so with network on it could read a dialing key and call the vendor. Keep it false for lane sessions");
  const servers = cfg.mcp_servers ?? {};
  for (const f of credentialLeaks(servers, gates)) add(RED, f);
  for (const n of unlistedServers(servers, gates)) add(RED, `mcp_servers.${n} isn't in tools/gates.json. Every server must be listed with tiers (or under ungated_servers with a reason), or a renamed voice server escapes every gate`);
  for (const [name, g] of Object.entries(gates.servers ?? {})) {
    if (g.test_server_name && servers[g.test_server_name] && where === "codex project") {
      add(RED, `mcp_servers.${g.test_server_name} is defined in the project config. The test server belongs only in the voice-test profile file, or every session can place test calls`);
    }
    const s = servers[name];
    if (!s) { add(GREEN, `mcp_servers.${name} not configured (nothing to gate)`); continue; }
    if (s.enabled === false) { add(GREEN, `mcp_servers.${name} is disabled`); continue; }
    if (g.invoke && effectiveAllowed(s, g.invoke.tool)) {
      add(AMBER, `${name}.${g.invoke.tool} can call any vendor endpoint. Safety rests on (1) a vendor API key with calling disabled (record it in launch gate G2-retell-key-scoped) and (2) the voice-guard hook's endpoint allow-list`);
      if (approvalMode(s, g.invoke.tool) === "approve") add(RED, `${name}.${g.invoke.tool} approval_mode = "approve" lets it call endpoints without a prompt`);
    }
    const dangerous = [...(g.R2 ?? []), ...(g.R3 ?? [])];
    if (dangerous.length && !Array.isArray(s.enabled_tools)) {
      add(RED, `mcp_servers.${name} has no enabled_tools allow-list, so any tool the vendor adds later is exposed. List the tools this lane may use`);
    }
    for (const t of g.R3 ?? []) if (effectiveAllowed(s, t)) add(RED, `R3 tool ${name}.${t} is reachable in agent sessions; remove it from enabled_tools or add it to disabled_tools`);
    for (const t of g.R2 ?? []) {
      if (!effectiveAllowed(s, t)) continue;
      if (t === g.test_call_tool) add(RED, `test-call tool ${name}.${t} is reachable in every session; expose it only on ${g.test_server_name ?? "a separate test server"} in the voice-test profile`);
      else add(RED, `R2 tool ${name}.${t} is reachable; the kit keeps sending and publishing with the owner. Remove it`);
    }
    if (s.default_tools_approval_mode === "approve") add(RED, `mcp_servers.${name}.default_tools_approval_mode = "approve" skips the human prompt for every tool`);
    for (const [t, tc] of Object.entries(s.tools ?? {})) {
      const tier = ["R0", "R1", "R2", "R3"].find((x) => (g[x] ?? []).includes(t));
      if (tc?.approval_mode === "approve" && tier !== "R0") add(RED, `${name}.${t} approval_mode = "approve" on a ${tier ?? "non-R0 (unlisted)"} tool skips the human prompt`);
    }
    for (const t of s.enabled_tools ?? []) {
      const tier = ["R0", "R1", "R2", "R3"].find((x) => (g[x] ?? []).includes(t));
      if (!tier && t === g.invoke?.tool) continue; // gated by endpoint, see the AMBER above
      if (!tier) add(RED, `${name}.${t} is enabled but not listed in tools/gates.json; an unlisted tool could dial. Assign it a tier`);
      else if (tier === "R1" && approvalMode(s, t) === "auto") add(AMBER, `${name}.${t} (R1) uses approval_mode "auto", which depends on the vendor's annotations; set "prompt" or "writes" explicitly`);
    }
    if (!out.some((f) => f.level === RED && f.msg.includes(name))) add(GREEN, `mcp_servers.${name}: no R2/R3 tool reachable`);
  }
  if (where === "codex project") {
    if ((gates.owner_only_paths ?? []).length) add(AMBER, `Codex can write the owner-only files in the repo; the owner's signatures (owner/sign.sh) are the control there, checked by the owner-zone dispatcher`);
    const cmds = (cfg.hooks?.PreToolUse ?? []).flatMap((m) => (m.hooks ?? []).map((h) => h.command ?? ""));
    for (const [lvl, msg] of hookProblems(cmds, { checkPaths: !process.env.CI })) add(lvl, msg);
  }
  return out;
}

export function lintCodexProfile(cfg, gates) {
  const out = [];
  const add = (level, msg) => out.push({ level, where: "codex voice-test profile", msg });
  if (cfg.approval_policy === "never") add(RED, 'approval_policy = "never" in the test profile removes the per-call prompt');
  const servers = cfg.mcp_servers ?? {};
  for (const f of credentialLeaks(servers, gates)) add(RED, f);
  for (const n of unlistedServers(servers, gates)) add(RED, `profile defines mcp_servers.${n}, which isn't in tools/gates.json`);
  for (const [name, g] of Object.entries(gates.servers ?? {})) {
    if (!g.test_server_name) continue;
    const main = servers[name];
    if (main) for (const t of [...(g.R2 ?? []), ...(g.R3 ?? [])]) {
      if (effectiveAllowed(main, t) && main.enabled !== false) add(RED, `profile re-enables ${name}.${t}`);
    }
    const s = servers[g.test_server_name];
    if (!s) { add(AMBER, `profile has no mcp_servers.${g.test_server_name}; test calls aren't set up yet`); continue; }
    if (!Array.isArray(s.enabled_tools)) { add(RED, `mcp_servers.${g.test_server_name} needs an enabled_tools allow-list`); continue; }
    for (const t of s.enabled_tools) {
      if (t === g.test_call_tool || (g.R0 ?? []).includes(t)) continue;
      add(RED, `test server exposes ${t}; only ${g.test_call_tool} and R0 reads are allowed there`);
    }
    if (s.enabled_tools.includes(g.test_call_tool) && approvalMode(s, g.test_call_tool) !== "prompt") {
      add(RED, `${g.test_server_name}.${g.test_call_tool} must set approval_mode = "prompt" so a person approves every test call (it is "${approvalMode(s, g.test_call_tool)}")`);
    }
    if (!out.some((f) => f.level === RED)) add(GREEN, `${g.test_server_name}: only ${g.test_call_tool} (prompted) and reads`);
  }
  return out;
}

export function lintClaude(settings, gates, { testSettings = null, mcp = null, user = null } = {}) {
  const out = [];
  const add = (level, msg) => out.push({ level, where: "claude settings", msg });
  // Project and user settings both apply; deny lists and sandbox settings merge.
  if (user) settings = { ...user, ...settings, permissions: { ...(user.permissions ?? {}), ...(settings.permissions ?? {}), deny: [...(user.permissions?.deny ?? []), ...(settings.permissions?.deny ?? [])] }, sandbox: { ...(user.sandbox ?? {}), ...(settings.sandbox ?? {}) }, hooks: settings.hooks ?? user.hooks };
  const p = settings.permissions ?? {};
  const sb = settings.sandbox ?? {};
  if (sb.enabled !== true) add(RED, "sandbox.enabled must be true: without the sandbox, deny rules on Edit/Write don't stop the shell from writing owner-only files");
  if (sb.failIfUnavailable !== true) add(RED, "sandbox.failIfUnavailable must be true, or a session silently runs unsandboxed where the sandbox can't start");
  if (sb.allowUnsandboxedCommands !== false) add(RED, "sandbox.allowUnsandboxedCommands must be false (strict mode; set it in user or managed settings), or Claude can retry a blocked command outside the sandbox");
  const zone = gates.owner_zone ?? "~/.config/agent-team-kit";
  const denyRead = [...(sb.filesystem?.denyRead ?? []), ...(p.deny ?? []).filter((d) => /^Read\(/.test(d)).map((d) => d.slice(5, -1))];
  const denyWrite = [...(sb.filesystem?.denyWrite ?? []), ...(p.deny ?? []).filter((d) => /^Edit\(/.test(d)).map((d) => d.slice(5, -1))];
  if (!denyRead.some((d) => d.startsWith(zone))) add(RED, `the owner zone (${zone}) must be in sandbox.filesystem.denyRead (or a Read(...) deny), so agents can't read the dialing or signing key`);
  if (!denyWrite.some((d) => d.startsWith(zone))) add(RED, `the owner zone (${zone}) must be in sandbox.filesystem.denyWrite (or an Edit(...) deny), so agents can't edit the dispatcher, hook or allowed_signers`);
  const deny = new Set(p.deny ?? []), allow = p.allow ?? [], ask = p.ask ?? [];
  if (p.defaultMode === "bypassPermissions") add(RED, 'permissions.defaultMode = "bypassPermissions" in a lane session');
  if (p.disableBypassPermissionsMode !== "disable") add(AMBER, 'set permissions.disableBypassPermissionsMode = "disable" so a session can\'t be started in bypass mode');
  const covered = (server, tool) => deny.has(`mcp__${server}__${tool}`) || deny.has(`mcp__${server}`) || deny.has(`mcp__${server}__*`);
  for (const [name, g] of Object.entries(gates.servers ?? {})) {
    for (const t of [...(g.R2 ?? []), ...(g.R3 ?? [])]) {
      if (!covered(name, t)) add(RED, `mcp__${name}__${t} is not in permissions.deny`);
    }
    for (const rule of allow) {
      const m = /^mcp__([^_].*?)(?:__(.+))?$/.exec(rule);
      if (!m) continue;
      const [, srv, tool] = m;
      if (srv === name && (!tool || tool === "*" || [...(g.R2 ?? []), ...(g.R3 ?? [])].includes(tool))) add(RED, `permissions.allow contains ${rule}, which covers an R2/R3 tool (deny still wins, but remove it)`);
      if (g.test_server_name && srv === g.test_server_name && (!tool || tool === "*" || tool === g.test_call_tool)) add(RED, `permissions.allow pre-approves test calls (${rule}); they must ask every time`);
    }
    if (g.test_server_name && testSettings) {
      const tAsk = testSettings.permissions?.ask ?? [];
      if (!tAsk.includes(`mcp__${g.test_server_name}__${g.test_call_tool}`)) add(RED, `voice-test settings must list mcp__${g.test_server_name}__${g.test_call_tool} under permissions.ask`);
    }
  }
  const cmds = (settings.hooks?.PreToolUse ?? []).flatMap((m) => (m.hooks ?? []).map((h) => h.command ?? ""));
  for (const [lvl, msg] of hookProblems(cmds, { checkPaths: !process.env.CI })) add(lvl, msg);
  if (![...deny].some((d) => /dispatch-batch/.test(d))) add(AMBER, "add Bash(*dispatch-batch*) to permissions.deny so agents can't run the owner's dialer");
  for (const p of gates.owner_only_paths ?? []) {
    for (const verb of ["Edit", "Write"]) if (!deny.has(`${verb}(${p})`)) add(RED, `permissions.deny is missing ${verb}(${p}); only the owner writes that`);
  }
  if (mcp) {
    for (const f of credentialLeaks(mcp.mcpServers, gates)) add(RED, f);
    for (const n of unlistedServers(mcp.mcpServers, gates)) add(RED, `.mcp.json server "${n}" isn't in tools/gates.json; list it with tiers (or under ungated_servers), or a renamed voice server escapes every gate`);
  }
  if (!out.some((f) => f.level === RED)) add(GREEN, "every R2/R3 tool in tools/gates.json is denied");
  return out;
}

function arg(name) { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : undefined; }
function load(path, kind) {
  if (!existsSync(path)) { console.error(`✗ ${kind} file not found: ${path}`); process.exit(2); }
  const text = readFileSync(path, "utf8");
  try { return kind === "toml" ? parseToml(text) : JSON.parse(text); }
  catch (e) { console.error(`✗ can't parse ${path}: ${e.message}`); process.exit(2); }
}

function main() {
  const gatesPath = arg("gates") ?? "tools/gates.json";
  const gates = load(gatesPath, "json");
  const findings = [];
  if (arg("codex")) findings.push(...lintCodexProject(load(arg("codex"), "toml"), gates));
  if (arg("codex-user")) findings.push(...lintCodexProject(load(arg("codex-user"), "toml"), gates, "codex user config"));
  if (arg("codex-profile")) findings.push(...lintCodexProfile(load(arg("codex-profile"), "toml"), gates));
  if (arg("claude")) findings.push(...lintClaude(load(arg("claude"), "json"), gates, { testSettings: arg("claude-test") ? load(arg("claude-test"), "json") : null, mcp: arg("claude-mcp") ? load(arg("claude-mcp"), "json") : null, user: arg("claude-user") ? load(arg("claude-user"), "json") : null }));
  if (!findings.length) { console.error("nothing to check: pass --codex, --codex-profile and/or --claude"); process.exit(2); }
  const icon = { RED: "✗", AMBER: "!", GREEN: "✓" };
  for (const f of findings.sort((a, b) => [RED, AMBER, GREEN].indexOf(a.level) - [RED, AMBER, GREEN].indexOf(b.level))) {
    console.log(`${icon[f.level]} ${f.level.padEnd(5)} [${f.where}] ${f.msg}`);
  }
  const reds = findings.filter((f) => f.level === RED).length;
  console.log(`\n${reds ? "FAIL" : "PASS"}: ${reds} RED, ${findings.filter((f) => f.level === AMBER).length} AMBER`);
  process.exit(reds ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
