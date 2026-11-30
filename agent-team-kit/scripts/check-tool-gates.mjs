#!/usr/bin/env node
/**
 * check-tool-gates: every tool that can dial, send, publish or pay (R2/R3 in tools/gates.json) is denied in the
 * agent configs. Exit 0 = all denied; 1 = at least one gap; 2 = bad input.
 *
 *   node scripts/check-tool-gates.mjs --gates tools/gates.json [--claude .claude/settings.json]... [--codex .codex/config.toml]...
 * Both flags may be repeated (e.g. a voice-test settings or profile file).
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

const args = (name) => process.argv.flatMap((a, i) => (a === `--${name}` ? [process.argv[i + 1]] : []));
function load(path, toml) {
  if (!path || !existsSync(path)) { console.error(`✗ file not found: ${path}`); process.exit(2); }
  try { const text = readFileSync(path, "utf8"); return toml ? parseToml(text) : JSON.parse(text); }
  catch (e) { console.error(`✗ can't parse ${path}: ${e.message}`); process.exit(2); }
}

function main() {
  const gates = load(args("gates")[0] ?? "tools/gates.json");
  const checks = [...args("claude").map((p) => [p, claudeGaps(load(p), gates).map((n) => `${n} is not denied (add it to permissions.deny)`)]),
    ...args("codex").map((p) => [p, codexGaps(load(p, true), gates).map((n) => `${n} is reachable (add it to that server's disabled_tools)`)])];
  if (!checks.length) { console.error("nothing to check: pass --claude and/or --codex"); process.exit(2); }
  let gaps = 0;
  for (const [p, found] of checks) { gaps += found.length; for (const f of found) console.log(`✗ [${p}] ${f}`); if (!found.length) console.log(`✓ [${p}] every R2/R3 tool is denied`); }
  console.log(`\n${gaps ? "FAIL" : "PASS"}: ${gaps} gap(s)`);
  process.exit(gaps ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
