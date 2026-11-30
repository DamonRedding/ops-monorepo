# Running the kit in Claude Code

Same lanes, same skills, same files. Only the plumbing differs. The gates below were tested end to end in
Claude Code against the kit's stub voice server (`tests/e2e/claude-gates.mjs`).

| Kit concept | In Claude Code |
|---|---|
| Repo-wide rules | `CLAUDE.md` containing `@AGENTS.md`, so both tools read one source |
| Skills | `.claude/skills/<name>/SKILL.md` (`install-skills.sh --claude` symlinks them to `.agents/skills/`) |
| Teammates | Subagents (`.claude/agents/<name>.md`), or agent teams where your version supports them |
| Tool gating | `.claude/settings.json` → `permissions.deny` (MCP tools are `mcp__<server>__<tool>`; `mcp__<server>` denies a whole server) |
| Runtime guard | `hooks.PreToolUse` → `<owner zone>/hooks/voice-guard.mjs` (outside the repo; `owner/init.sh` installs it) |
| Owner-only files | `Edit(...)` and `Write(...)` deny rules on the files in `tools/gates.json` → `owner_only_paths`; with the sandbox on these also stop shell writes |
| Sandbox | `sandbox.enabled`, `failIfUnavailable`, `allowUnsandboxedCommands: false` (strict; put it in `~/.claude/settings.json` too), owner zone in `denyRead`/`denyWrite` |
| Test calls | a separate session: `claude --settings .claude/voice-test.settings.json --mcp-config .claude/voice-test.mcp.json` |
| Round tables | `roundtable.mjs --runner claude`, or `workflows/roundtable.workflow.js` with the Workflow tool |

## Setup
1. `CLAUDE.md` with `@AGENTS.md` on the first line, plus anything specific to Claude.
2. `agent-team-kit/scripts/install-skills.sh --claude` and `agent-team-kit/scripts/install-guards.sh`; then, in your
   own terminal, `agent-team-kit/owner/init.sh` (owner zone, signing key, hook).
3. Copy `settings.json.example` to `.claude/settings.json` (replace `{{OWNER_ZONE}}` with the path init.sh printed)
   and `mcp.json.example` to `.mcp.json`. Put the `sandbox` block, or at least `"allowUnsandboxedCommands": false`,
   in `~/.claude/settings.json` too: strict sandbox mode can't be set from project settings alone.
4. Lint: `node agent-team-kit/scripts/check-tool-gates.mjs --gates tools/gates.json --claude .claude/settings.json --claude-user ~/.claude/settings.json --claude-mcp .mcp.json`
5. Optional: turn the Codex agent files into Claude subagents (same `name`/`description`; the
   `developer_instructions` text as the body; read-only `tools:` for the auditor).

## Why it holds
- `permissions.deny` beats `allow` and `ask`, and covers every subagent. In the end-to-end test, the dangerous
  tools were passed in `--allowedTools` explicitly and still never reached the server: a denied MCP tool isn't
  offered to the model at all.
- With the deny list removed, the `voice-guard` hook alone still blocked every dangerous call. With both removed,
  the calls reached the stub, which is how we know the test can fail.
- Set `permissions.disableBypassPermissionsMode` to `"disable"` so a lane can't be started in bypass mode.
- Settings files merge and deny always wins, so `voice-test.settings.json` can only *add* the `ask` rule for the
  separately named `retell_test` server; it can't re-enable anything the project denies.

## Retell
- Retell's `invoke_api_endpoint` can call any endpoint, so it can't be denied by name without losing reads. The
  scoped key (`RETELL_AGENT_API_KEY`, Call = No Access) and voice-guard's endpoint allow-list stop calls; the
  end-to-end test shows the hook blocking `createPhoneCall`, `createBatchCall` and `publishAgent` even when the
  tool itself is pre-approved.

## Limits
- With the sandbox on, `Edit(...)` deny rules also stop the shell from writing those paths. Without it they don't,
  which is why the linter requires the sandbox. Owner signatures are the backstop either way.
- If symlinked skills don't show up in your version, run `install-skills.sh --claude` on its own (it copies).
