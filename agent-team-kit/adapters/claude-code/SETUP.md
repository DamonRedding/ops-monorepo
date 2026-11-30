# Running the kit in Claude Code

Same lanes, same skills, same files. Only the plumbing differs.

| Kit concept | In Claude Code |
|---|---|
| Repo-wide rules | `CLAUDE.md` containing `@AGENTS.md`, so both tools read one source |
| Skills | `.claude/skills/<name>/SKILL.md` (`install-skills.sh --claude` symlinks them to `.agents/skills/`) |
| Teammates | Subagents (`.claude/agents/<name>.md`), or agent teams where your version supports them |
| Tool gating | `.claude/settings.json` → `permissions.deny` (MCP tools are `mcp__<server>__<tool>`; `mcp__<server>` denies a whole server) |
| Test calls | a separate session: `claude --settings .claude/voice-test.settings.json --mcp-config .claude/voice-test.mcp.json` |

## Setup
1. `CLAUDE.md` with `@AGENTS.md` on the first line, plus anything specific to Claude.
2. `agent-team-kit/scripts/install-skills.sh --claude` and `agent-team-kit/scripts/install-guards.sh`.
3. Copy `settings.json.example` to `.claude/settings.json` and `mcp.json.example` to `.mcp.json`. Add a deny line
   for every send, publish or payment tool you connect, and list it in `tools/gates.json`.
4. Check: `node agent-team-kit/scripts/check-tool-gates.mjs --gates tools/gates.json --claude .claude/settings.json` → PASS.
5. Optional: turn the Codex agent files into Claude subagents (same `name`/`description`; the
   `developer_instructions` text as the body; read-only `tools:` for the auditor).

## Why it holds
- `permissions.deny` beats `allow` and `ask`, and covers every subagent; a denied MCP tool isn't offered to the
  model at all. That keeps Gmail and Twenty sends with you: agents draft, you send.
- Settings files merge and deny always wins, so `voice-test.settings.json` can only *add* the `ask` rule for the
  separately named `retell_test` server; it can't re-enable anything the project denies.

## Retell
- Retell's `invoke_api_endpoint` can call any endpoint, so it can't be denied by name without losing reads. The
  scoped key (`RETELL_AGENT_API_KEY`, Call = No Access) is what stops calls: Retell refuses them.
- In the test session, every `retell_test` call asks you first. Approve only calls to numbers in
  `voice/test-numbers.txt`.

## Limits
- If symlinked skills don't show up in your version, run `install-skills.sh --claude` on its own (it copies).
