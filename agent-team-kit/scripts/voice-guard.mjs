#!/usr/bin/env node
/**
 * voice-guard: a PreToolUse hook for Codex and Claude Code. It's the SECOND line of defence; the first is tool
 * configuration (dangerous tools removed or denied) plus sandboxing and keeping the dialing key away from agents.
 *
 * Install: owner/init.sh copies it to <owner zone>/hooks/voice-guard.mjs, OUTSIDE the repo, and the agent
 * configs point at that absolute path, so a sandboxed agent can't edit the hook or its trust anchor.
 *
 * It reads the hook payload on stdin ({ tool_name, tool_input, cwd, ... }) and the gate manifest
 * (tools/gates.json). It BLOCKS (exit 2, reason on stderr) when:
 *   - the owner's dialing credential (gates.json `dial_credential_env`) is present in this session's
 *     environment: the agent could dial with it, so every tool is blocked until the session is restarted without it;
 *   - the manifest is missing, unreadable, or (once the owner zone exists) not validly signed by the owner;
 *   - the tool is on an MCP server the manifest doesn't list (default-deny; servers the owner declared safe go in
 *     `ungated_servers`), or is an R2/R3 tool, or isn't listed in any tier on a listed server;
 *   - it's the test-call tool on the test server and the number isn't in voice/test-numbers.txt;
 *   - a shell command matches a `shell_block_patterns` entry (the owner's tools, writes to owner-only files, force pushes).
 * Otherwise it exits 0 and the normal approval flow continues.
 *
 * Codex treats a hook that times out or exits with anything but 2 as failed and runs the tool anyway, so this
 * file avoids throwing: every unexpected state becomes an explicit block. Zero dependencies (Node 18+, ssh-keygen).
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve, basename } from "node:path";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";

export const DEFAULT_DIAL_ENV = ["VOICE_DIAL_API_KEY"];

export function findUp(start, rel) {
  let dir = resolve(start);
  for (;;) {
    const p = join(dir, rel);
    if (existsSync(p)) return p;
    const up = dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}
function readLines(path) {
  if (!path || !existsSync(path)) return new Set();
  return new Set(readFileSync(path, "utf8").split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith("#")));
}
/** The main checkout's root (not a worktree's), so the owner zone name is the same from every worktree. */
function repoRoot(cwd) {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd, encoding: "utf8" });
  if (r.status === 0 && r.stdout.trim()) return dirname(r.stdout.trim());
  const g = findUp(cwd, ".git");
  return g ? dirname(g) : null;
}

/** For a tool that can call any vendor endpoint: allow only endpoints matching the manifest's patterns. */
export function decideInvoke(name, input, inv, { isTest = false, testNumbers = new Set() } = {}) {
  const fields = inv.name_fields ?? ["endpoint", "name"];
  let endpoint = null;
  const visit = (o, depth = 0) => {
    if (!o || typeof o !== "object" || depth > 2 || endpoint) return;
    for (const f of fields) if (typeof o[f] === "string" && o[f]) { endpoint = o[f]; return; }
    for (const v of Object.values(o)) visit(v, depth + 1);
  };
  visit(input);
  if (!endpoint) return `voice-guard: couldn't tell which endpoint ${name} is calling (looked for ${fields.join(", ")}); blocked to fail closed`;
  const ep = endpoint.replace(/^.*\//, "");
  if ((inv.allow_patterns ?? []).some((p) => new RegExp(p).test(ep))) return null;
  if (isTest && (inv.test_call_patterns ?? []).some((p) => new RegExp(p).test(ep))) {
    const text = JSON.stringify(input);
    const numbers = [...text.matchAll(/\+[1-9]\d{7,14}/g)].map((m) => m[0]);
    const to = input?.to_number ?? input?.arguments?.to_number ?? input?.args?.to_number ?? input?.body?.to_number ?? input?.params?.to_number;
    if (!to) return `voice-guard: test call with no to_number; blocked`;
    if (!testNumbers.has(to)) return `voice-guard: ${to} is not in voice/test-numbers.txt; test calls go only to approved numbers`;
    const others = numbers.filter((n) => n !== to && !testNumbers.has(n));
    if (others.length > 1) return `voice-guard: test call carries other numbers (${others.join(", ")}); blocked`;
    return null;
  }
  return `voice-guard: ${name} → ${ep} isn't on the read-only allow-list in tools/gates.json. Agents may read Retell; placing calls, batches, publishing agents and buying numbers stay with the owner`;
}

/** Returns null to allow, or a string reason to block. Pure, for tests. */
export function decide(payload, manifest, { testNumbers = new Set(), env = {}, manifestProblem = null } = {}) {
  const name = payload?.tool_name ?? payload?.toolName ?? "";
  const input = payload?.tool_input ?? payload?.toolInput ?? {};
  const dialEnv = manifest?.dial_credential_env ?? DEFAULT_DIAL_ENV;
  const leaked = dialEnv.filter((k) => env[k]);
  if (leaked.length) return `voice-guard: ${leaked.join(", ")} (the owner's dialing credential) is in this agent session's environment. Restart the session from a shell without it; every tool is blocked until then`;
  if (typeof name !== "string" || !name) return null;

  if (name.startsWith("mcp__")) {
    if (manifestProblem) return `voice-guard: ${manifestProblem}; MCP tools are blocked until it's fixed`;
    if (!manifest) return "voice-guard: gate manifest (tools/gates.json) not found; MCP tools are blocked until it exists";
    const rest = name.slice(5);
    const cut = rest.indexOf("__");
    const server = cut === -1 ? rest : rest.slice(0, cut);
    const tool = cut === -1 ? "" : rest.slice(cut + 2);
    for (const [key, s] of Object.entries(manifest.servers ?? {})) {
      const testServer = s.test_server_name;
      if (server !== key && server !== testServer) continue;
      // Generic "invoke any endpoint" tools (Retell's invoke_api_endpoint): gate by the endpoint being called.
      if (s.invoke && tool === s.invoke.tool) return decideInvoke(name, input, s.invoke, { isTest: server === testServer, testNumbers });
      const tier = ["R0", "R1", "R2", "R3"].find((t) => (s[t] ?? []).includes(tool));
      if (server === testServer) {
        if (tool === s.test_call_tool) {
          const phone = input?.phone ?? input?.to ?? input?.phone_number ?? input?.number ?? input?.customer?.number;
          if (!testNumbers.has(phone)) return `voice-guard: ${phone ?? "(no number)"} is not in voice/test-numbers.txt; test calls go only to approved numbers`;
          return null; // still subject to the per-call human approval prompt in config
        }
        if (tier === "R0") return null;
        return `voice-guard: ${name} is not allowed on the test server; it exposes only the test-call tool and reads`;
      }
      if (!tier) return `voice-guard: ${name} is not listed in tools/gates.json; unknown tools on a gated server are blocked until the owner assigns a tier`;
      if (tier === "R3") return `voice-guard: ${name} is R3 (irreversible or regulated). Only the owner does this, outside agent sessions`;
      if (tier === "R2") return `voice-guard: ${name} is R2 (reaches people outside the project). Only the owner does this`;
      return null;
    }
    if ((manifest.ungated_servers ?? []).some((u) => (typeof u === "string" ? u : u.name) === server)) return null;
    return `voice-guard: MCP server "${server}" isn't listed in tools/gates.json. Unlisted servers are blocked by default: add it under servers (with tiers) or, if it can't reach people or money, under ungated_servers with a reason`;
  }

  if (/^(Bash|shell|exec_command|local_shell|container\.exec)$/i.test(name)) {
    const cmd = Array.isArray(input?.command) ? input.command.join(" ") : String(input?.command ?? input?.cmd ?? "");
    for (const pat of manifest?.shell_block_patterns ?? []) {
      let re; try { re = new RegExp(pat, "i"); } catch { return `voice-guard: invalid shell pattern in tools/gates.json: ${pat}`; }
      if (re.test(cmd)) return `voice-guard: shell command blocked by pattern /${pat}/ in tools/gates.json`;
    }
  }
  return null;
}

/** Signature check of the manifest against the owner zone (only once the owner zone exists). */
export function manifestSignatureProblem(manifestPath, root, env = process.env) {
  if (!root) return null;
  const owner = resolve(env.KIT_OWNER_DIR || join(homedir(), ".config", "agent-team-kit", basename(root)));
  const signers = join(owner, "allowed_signers");
  if (!existsSync(signers)) return null; // owner zone not set up yet: config gates still apply
  const sig = `${manifestPath}.sig`;
  const rel = basename(manifestPath);
  if (!existsSync(sig)) return `${rel} is not signed by the owner (run owner/sign.sh on it)`;
  const r = spawnSync("ssh-keygen", ["-Y", "verify", "-f", signers, "-I", "owner", "-n", "agent-team-kit-owner", "-s", sig], { input: readFileSync(manifestPath), encoding: "utf8" });
  return r.status === 0 ? null : `${rel} was changed after the owner signed it`;
}

async function main() {
  try {
    let raw = "";
    for await (const chunk of process.stdin) raw += chunk;
    let payload;
    try { payload = JSON.parse(raw); } catch { process.stderr.write("voice-guard: unreadable hook payload; blocking to fail closed\n"); process.exit(2); }
    const cwd = payload?.cwd || process.cwd();
    const root = repoRoot(cwd);
    const manifestPath = process.env.KIT_GATES || (root && existsSync(join(root, "tools/gates.json")) ? join(root, "tools/gates.json") : findUp(cwd, "tools/gates.json"));
    let manifest = null, manifestProblem = null;
    if (manifestPath) {
      try { manifest = JSON.parse(readFileSync(manifestPath, "utf8")); } catch { manifestProblem = "tools/gates.json is not valid JSON"; }
      if (manifest && !process.env.KIT_GATES) manifestProblem = manifestSignatureProblem(manifestPath, root);
    }
    const testPath = process.env.KIT_TEST_NUMBERS || (root ? join(root, "voice/test-numbers.txt") : findUp(cwd, "voice/test-numbers.txt"));
    // The test-number list is owner-only too: once the owner zone exists, an unsigned or edited list counts as empty.
    const testOk = !testPath || process.env.KIT_TEST_NUMBERS || !existsSync(testPath) || !manifestSignatureProblem(testPath, root);
    const reason = decide(payload, manifest, { testNumbers: testOk ? readLines(testPath) : new Set(), env: process.env, manifestProblem });
    if (reason) { process.stderr.write(reason + "\n"); process.exit(2); }
    process.exit(0);
  } catch (e) {
    process.stderr.write(`voice-guard: internal error (${e.message}); blocking to fail closed\n`);
    process.exit(2);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
