# Running the kit in Claude Code

The kit is Codex-first. If you use Claude Code instead, the files and skills are the same. Only the setup differs.

| Kit concept | In Claude Code |
|---|---|
| Repo-wide rules | `CLAUDE.md` that contains `@AGENTS.md`, so both tools read one source |
| Skills | `agent-team-kit/skills/<name>/SKILL.md` as shipped. After `install-skills.sh --claude`, also in `.claude/skills/` |
| Tool gates | `permissions.deny` in your user-level `~/.claude/settings.json`. MCP tools are named `mcp__<server>__<tool>`. `mcp__<server>` denies a whole server |

## Setup
1. Create `CLAUDE.md` with `@AGENTS.md` on the first line.
2. Run `agent-team-kit/scripts/install-skills.sh --claude` and `agent-team-kit/scripts/install-guards.sh`.
3. Copy the deny rules from `settings.json.example` into `~/.claude/settings.json`. Add a deny line for every
   send, publish or payment tool that you connect, and list it in `tools/gates.json`. Do not put the gates in the
   repo's `.claude/settings.json`: a sync or an agent can change repo files.
4. Copy `mcp.json.example` to `.mcp.json`. The Retell server must use `RETELL_READ_KEY` (Agent = Read,
   Call = No Access). Retell refuses every call made with it.
5. Check the file:
   `node agent-team-kit/scripts/check-tool-gates.mjs --gates tools/gates.json --claude ~/.claude/settings.json`
   It must print PASS.

## Why it holds
- `permissions.deny` wins over `allow` and `ask`, and it covers every subagent. Claude Code does not offer a
  denied MCP tool to the model at all. So agents draft in Gmail and the CRM, and you send.
- Retell's `invoke_api_endpoint` can call any endpoint, so you cannot deny it by name without losing reads. The
  key stops calls: `RETELL_READ_KEY` has Call = No Access.
- `RETELL_DIAL_KEY` never enters a Claude Code session. It reaches only the dispatch command.

## Test calls
Test calls: place them yourself in Retell's dashboard.

## Limits
- If symlinked skills do not show up in your version, run `install-skills.sh --claude` on its own. It copies them.
