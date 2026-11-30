# Running the kit in Codex

Checked against the openai/codex source and docs in November 2026. Codex changes quickly. **[source]** marks
behavior that was read in Codex's code, not observed in a running Codex. Confirm it once in your Codex: for
example, check that `/mcp` shows no send tool. If this file disagrees with your version's docs, the docs win.

## The one rule: gates live in your user-level config
Put every tool gate in `~/.codex/config.toml`. Do not create a `.codex/config.toml` in the repo. A sync or an agent
can change repo files, but neither reaches your home folder.

1. Copy the settings from `config.toml.example` (in this folder) into `~/.codex/config.toml`.
2. For each send tool that you connect (Gmail, a CRM), list its send tools in `disabled_tools`. List the server
   in `tools/gates.json` too.
3. Set the Retell server's `bearer_token_env_var` to `RETELL_READ_KEY`. That key has Agent = Read and
   Call = No Access. Retell refuses every call made with it.
4. Check the file:
   ```sh
   node agent-team-kit/scripts/check-tool-gates.mjs --gates tools/gates.json --codex ~/.codex/config.toml
   ```
   It must print PASS before any agent session starts.

**Keep `RETELL_DIAL_KEY` out of every Codex session.** It lives in your password manager. It reaches only the
dispatch command (`op run -- node agent-team-kit/owner/dispatch-batch.mjs …`). Never put it in a server's
`env_vars`, `env` or headers, or in a shell profile.

## What each gate setting does [source]
Read this before you trust a gate.

| Setting | What it does | Kit rule |
|---|---|---|
| `disabled_tools = [...]` | Removes these tools from the server | List every R2/R3 tool in `tools/gates.json` for that server |
| `enabled_tools = [...]` | An allow-list: only these tools register. `disabled_tools` applies after it | Optional |
| `approval_mode = "prompt"` | Always asks you | Use it for anything that writes |
| `approval_mode = "approve"` | **Never asks** | Only on R0 reads. Never on R1-R3 |
| `approval_mode = "auto"` (default) | Asks or not, based on the vendor's own read-only label. A server that labels a dial tool read-only gets no prompt | Never rely on it for writes |
| `approval_mode = "writes"` | Asks only for tools not labeled read-only (same problem) | Avoid for R2/R3 |
| `default_tools_approval_mode` | The server-wide fallback for the above | `"prompt"`. Never `"approve"` |
| `approval_policy = "never"` | Approves MCP prompts automatically when the sandbox has full disk access | Never. Use `"on-request"` |
| `enabled = false` on a server | Codex does not start the server | Fine for parking a server |

Do not route approvals for R2/R3 actions to automatic review. A person makes those decisions.

## Retell's hosted MCP server
Retell's server has three tools: `list_api_endpoints`, `get_api_endpoint_schema` and `invoke_api_endpoint`. The
third tool can call any endpoint that the key allows. So the key is the gate, not the tool list. Set
`invoke_api_endpoint` to `approval_mode = "prompt"`, or leave the server default at `"prompt"`.

## Test calls
Test calls: place them yourself in Retell's dashboard.

## Skills
- In the export as shipped, the skills are in `agent-team-kit/skills/<name>/SKILL.md`. Point Codex at the file,
  for example: "Use agent-team-kit/skills/voice-call-staging/SKILL.md."
- After bootstrap, or after `agent-team-kit/scripts/install-skills.sh --codex`, they are also in
  `.agents/skills/`. Then invoke a skill with `$skill-name`, and list skills with `/skills`. Restart Codex if a new
  skill does not appear.

## AGENTS.md
Codex reads `~/.codex/AGENTS.md`, then every `AGENTS.md` from the repo root down to your working directory. **The
combined size is capped at 32 KiB by default (`project_doc_max_bytes`). Codex drops anything past the cap without
a warning.** Keep `AGENTS.md` short (`wc -c AGENTS.md`).

## Several lanes (optional)
- Give each lane its own worktree and terminal:
  `git worktree add .worktrees/truth-session -b truth/session origin/main && cd .worktrees/truth-session && codex`
- Paste the lane's launch prompt as the first message.
- Subagents spawn only when asked, and they inherit the parent session's sandbox and approvals. Set permissions on
  the lane session before it delegates. Custom roles: copy `agents/*.toml` to the repo's `.codex/agents/`.
  These files hold roles, not gates. Keep the gates in `~/.codex/config.toml`.
