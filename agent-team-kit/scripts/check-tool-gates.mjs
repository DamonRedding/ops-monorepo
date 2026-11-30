#!/usr/bin/env node
/**
 * check-tool-gates: agent configs can't dial, send, publish or pay. It fails closed on three things:
 *   1. an R2/R3 tool in tools/gates.json that the config doesn't deny;
 *   2. an MCP server the config defines that tools/gates.json doesn't list. List it under "servers" with its R2/R3
 *      tools (empty lists if it has none) or with "read_only": true. That listing is how you declare it safe;
 *   3. a dialing credential: any env var name containing DIAL and KEY, TOKEN or SECRET, anywhere in an agent's MCP
 *      server config (env, env_vars, bearer_token_env_var, env_http_headers, ${VAR} in headers/args/url).
 *      The dialing key (RETELL_DIAL_KEY) belongs only to the owner's dispatch command.
 * Exit 0 = no gaps; 1 = at least one gap; 2 = bad input. Only names are printed, never values.
 *
 *   node scripts/check-tool-gates.mjs --gates tools/gates.json [--claude .claude/settings.json] [--claude .mcp.json]... [--codex .codex/config.toml]...
 * Both flags may be repeated (e.g. settings.json and .mcp.json). A --claude file with
 * "mcpServers" (.mcp.json) gets checks 2 and 3; one with "permissions" (or neither key) gets check 1.
 *
 * Claude Code: permissions.deny beats allow and ask and applies to subagents; MCP tools are named
 * mcp__<server>__<tool>; "mcp__<server>" (or "mcp__<server>__*") denies the whole server.
 * Codex (openai/codex, codex-rs/config/src/mcp_types.rs): per server, enabled_tools is an allow-list and
 * disabled_tools is removed after it; `enabled = false` turns the server off. A server that isn't configured
 * exposes nothing.
 * Zero dependencies. Node 18+.
 */
import { readFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseToml } from "./lib/toml-lite.mjs";

const gated = (gates) => Object.entries(gates.servers ?? {}).flatMap(([server, g]) => [...(g.R2 ?? []), ...(g.R3 ?? [])].map((tool) => [server, tool]));

export function effectiveAllowed(server, tool) {
  if (server.enabled === false) return false;
  if (Array.isArray(server.enabled_tools) && !server.enabled_tools.includes(tool)) return false;
  if (Array.isArray(server.disabled_tools) && server.disabled_tools.includes(tool)) return false;
  return true;
}

/** R2/R3 tools not in permissions.deny, as mcp__server__tool names. */
export function claudeGaps(settings, gates) {
  const deny = new Set(settings.permissions?.deny ?? []);
  return gated(gates).filter(([s, t]) => !deny.has(`mcp__${s}__${t}`) && !deny.has(`mcp__${s}`) && !deny.has(`mcp__${s}__*`)).map(([s, t]) => `mcp__${s}__${t}`);
}

/** R2/R3 tools reachable on a configured Codex MCP server, as server.tool names. */
export function codexGaps(cfg, gates) {
  const servers = cfg.mcp_servers ?? {};
  return gated(gates).filter(([s, t]) => servers[s] && effectiveAllowed(servers[s], t)).map(([s, t]) => `${s}.${t}`);
}

/** Servers named in tools/gates.json with R2/R3 lists or read_only: true. Anything else is undeclared. */
const declared = (gates, name) => { const g = gates.servers?.[name]; return !!g && (g.read_only === true || Array.isArray(g.R2) || Array.isArray(g.R3)); };

/** Configured server names that the gates file doesn't declare. */
export function unlistedServers(names, gates) {
  return names.filter((n) => !declared(gates, n));
}

const DIAL = (name) => /DIAL/i.test(name) && /KEY|TOKEN|SECRET/i.test(name);
const NAME_FIELDS = new Set(["bearer_token_env_var", "env_vars", "env_http_headers"]);
/** Dialing-credential env var names in one MCP server's config. Values are never returned, only names. */
export function dialKeyNames(server) {
  const found = new Set();
  const refs = (str) => { for (const m of str.matchAll(/\$\{?([A-Za-z_][A-Za-z0-9_]*)/g)) if (DIAL(m[1])) found.add(m[1]); };
  const walk = (v, nameField) => {
    if (typeof v === "string") { if (nameField && DIAL(v)) found.add(v); refs(v); }
    else if (Array.isArray(v)) v.forEach((x) => walk(x, nameField));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (DIAL(k)) found.add(k); walk(x, nameField || NAME_FIELDS.has(k)); }
  };
  walk(server, false);
  return [...found];
}

/** Gaps 2 and 3 for a map of configured servers. */
function serverGaps(servers, gates, gatesPath = "tools/gates.json") {
  const out = unlistedServers(Object.keys(servers), gates).map((n) =>
    `server "${n}" isn't listed in ${gatesPath}, so this check can't tell what it can do.\n` +
    `    Fix: list it under "servers" with its R2 (gated) and R3 (blocked) tool names, or "read_only": true if it can't send, dial, publish or pay.\n` +
    `    To see its tools: run \`codex mcp list\`, or ask the agent to run the tool-audit skill.`);
  for (const [n, cfg] of Object.entries(servers)) for (const k of dialKeyNames(cfg)) out.push(`server "${n}" references ${k}, a dialing credential; agent sessions use RETELL_READ_KEY, the dialing key stays with the owner`);
  return out;
}

const args = (name) => process.argv.flatMap((a, i) => (a === `--${name}` ? [process.argv[i + 1]] : []));
function load(path, toml) {
  if (!path || !existsSync(path)) { console.error(`✗ file not found: ${path}`); process.exit(2); }
  try { const text = readFileSync(path, "utf8"); return toml ? parseToml(text) : JSON.parse(text); }
  catch (e) { console.error(`✗ can't parse ${path}: ${e.message}`); process.exit(2); }
}

function main() {
  const gatesPath = args("gates")[0] ?? "tools/gates.json";
  const gates = load(gatesPath);
  const claude = (p) => {
    const c = load(p);
    const deny = c.permissions || !c.mcpServers ? claudeGaps(c, gates).map((n) => `${n} is not denied (add it to permissions.deny)`) : [];
    return [...deny, ...serverGaps(c.mcpServers ?? {}, gates, gatesPath)];
  };
  const codex = (p) => {
    const c = load(p, true);
    return [...codexGaps(c, gates).map((n) => `${n} is reachable (add it to that server's disabled_tools)`), ...serverGaps(c.mcp_servers ?? {}, gates, gatesPath)];
  };
  const checks = [...args("claude").map((p) => [p, claude(p)]), ...args("codex").map((p) => [p, codex(p)])];
  if (!checks.length) { console.error("nothing to check: pass --claude and/or --codex"); process.exit(2); }
  let gaps = 0;
  for (const [p, found] of checks) { gaps += found.length; for (const f of found) console.log(`✗ [${p}] ${f}`); if (!found.length) console.log(`✓ [${p}] every R2/R3 tool denied, every server listed, no dialing key`); }
  console.log(`\n${gaps ? "FAIL" : "PASS"}: ${gaps} gap(s)`);
  process.exit(gaps ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
