# Running the kit in Codex

Checked against the openai/codex source and docs in November 2026. Codex changes quickly. Where this file says
**[source]**, the behaviour was read in Codex's code, not observed in a running Codex: run
`tests/e2e/codex-gates.md` once after setup to confirm it in yours. If anything here disagrees with your
version's docs, the docs win; fix this file.

## What maps to what

| Kit concept | In Codex |
|---|---|
| Repo-wide rules | `AGENTS.md` at the repo root (paste `core/AGENTS.lanes-section.md` into it) |
| Lane | One Codex session (CLI, IDE or app) in its own git worktree, started with that lane's launch prompt |
| Lane charter | `audit/<lane>/CHARTER.md` (the launch prompt tells Codex to read it) |
| Procedures | Skills in `.agents/skills/<name>/SKILL.md` |
| Teammates | Subagents, spawned only when asked; custom roles in `.codex/agents/*.toml` |
| Tool gating | `.codex/config.toml` → `[mcp_servers.<name>]` with an `enabled_tools` allow-list, `disabled_tools`, per-tool `approval_mode` · lint with `scripts/check-tool-gates.mjs` |
| Runtime guard | `[[hooks.PreToolUse]]` → `tools/hooks/voice-guard.mjs` |
| Test calls | `codex --profile voice-test` → `$CODEX_HOME/voice-test.config.toml` |
| Task tracking | `audit/<lane>/tasks.json` |

## 1. Instructions: AGENTS.md
- Codex reads `~/.codex/AGENTS.md`, then every `AGENTS.md` from the repo root down to your working directory.
- **The combined size is capped at 32 KiB by default (`project_doc_max_bytes`), and anything past the cap is
  dropped without a warning.** Keep `AGENTS.md` short (check with `wc -c AGENTS.md`); procedures go in skills.

## 2. Skills
- Repo skills: `.agents/skills/<skill-name>/SKILL.md`. Codex registers a `.agents/skills` folder in every
  directory between the project root and your working directory **[source]**. Personal: `~/.agents/skills/`.
- Codex sees only each skill's name and description until it uses one. Invoke explicitly with `$skill-name`;
  list with `/skills`. Restart Codex if a new skill doesn't appear.
- Install the kit's skills: `agent-team-kit/scripts/install-skills.sh --codex`.

## 3. Subagents and custom roles
- Subagents spawn **only when asked** (in your prompt, AGENTS.md or a skill), and inherit the parent session's
  sandbox and approvals. A custom agent file can't create a separate read-only sandbox, so **set permissions on
  the lane session before it delegates.**
- Copy `adapters/codex/agents/*.toml` to `.codex/agents/`. Cap concurrency: `[agents] max_concurrent_threads_per_session = 4`.

## 4. Tool gating: what each setting really does [source]
Read this before trusting any gate. It's why the kit's config looks the way it does.

| Setting | Behaviour | Kit rule |
|---|---|---|
| `enabled_tools = [...]` | An **allow-list**: when set, only these tools are registered. | Always set it on any server that has R2/R3 tools, so a tool the vendor adds later stays hidden. |
| `disabled_tools = [...]` | Removed **after** the allow-list. | List the known-dangerous tools here too (belt and braces). |
| `approval_mode = "prompt"` | Always asks a person. | Required on the test-call tool. |
| `approval_mode = "approve"` | **Never asks.** | Only on R0 reads. Never on R1-R3. |
| `approval_mode = "auto"` (the default) | Asks or not depending on the **vendor server's own** read-only annotation. A server that marks a dial tool read-only gets no prompt. | Never rely on it for anything that writes. |
| `approval_mode = "writes"` | Asks only for tools not annotated read-only (same caveat). | Avoid for R2/R3. |
| `default_tools_approval_mode` | Server-wide fallback for the above. | `"prompt"`. Never `"approve"`. |
| `approval_policy = "never"` | Auto-approves MCP permission prompts when the sandbox has full disk access. | Never in a lane session. Use `"on-request"`. |
| `enabled = false` on a server | Codex doesn't start it. | Fine for parking a server. |

`node agent-team-kit/scripts/check-tool-gates.mjs --gates tools/gates.json --codex .codex/config.toml` checks
all of this, using the same filter logic as Codex's code. It must report no RED before a Voice lane starts.

- Don't route approvals for R2/R3 actions to automatic review. Those decisions are a person's.
- **Keep the owner's dialing key out of every agent session.** It must not appear in any server's `env_vars`,
  `env` or headers (the linter checks the names listed in `tools/gates.json` → `dial_credential_env`). Use a
  read-only or no-dial key for the voice server agents use, if your vendor has one.
- **Codex has no per-path write deny** that the kit could find, so agents in workspace-write can write the
  owner-only files under `voice/`. The control there is the owner's signature: each owner-only file carries a
  `.sig` made with the owner's passphrase-protected key, and the owner-zone dispatcher refuses an unsigned or
  edited file. `workspace-write` keeps agents from writing the owner zone (outside the repo).
- **Keep network off** (`sandbox_workspace_write.network_access = false`, the linter checks it). A Codex sandbox
  restricts writes, not reads, so a session with network could read a key file and call Retell's API directly.
  MCP servers (like Retell's) still work with network off: Codex connects to them, not the sandboxed shell.
  [UNVERIFIED for the hosted http MCP transport; confirm in tests/e2e/codex-gates.md.]

## 4a. Retell's hosted MCP server
- Retell exposes three tools (`list_api_endpoints`, `get_api_endpoint_schema`, `invoke_api_endpoint`), and the
  third can call any endpoint the key allows. So the gate is the **key**: agent sessions use a Retell key with
  *Restrict permissions* on and **Call = No Access**; Retell then refuses every call with it, whatever code runs.
- `voice-guard` adds an endpoint allow-list (`get…`/`list…` only) on `invoke_api_endpoint`. Set the tool's
  `approval_mode = "prompt"` or leave the server default at `"prompt"`; never `"approve"`.
- The first time, run `list_api_endpoints` and check the endpoint names match the allow-list in `tools/gates.json`.

## 5. The voice-test profile (the only place an agent may place a call)
- `--profile voice-test` layers `$CODEX_HOME/voice-test.config.toml` (default `~/.codex/`) over your user config
  for that session **[source]**. v2's nested `[profiles.voice-test.mcp_servers…]` example was the wrong shape.
- **The project's `.codex/config.toml` outranks the profile [source]**, so a profile can't loosen it. That's
  why the test server has its own name, `voice_test`, defined only in the profile file, and the project config's
  `voice` server exposes no test-call tool. Copy `voice-test.config.toml.example` there and lint it with
  `--codex-profile ~/.codex/voice-test.config.toml`.
- The test server uses a separate Retell key with Call = Edit. `voice-guard` allows only `createPhoneCall` to a
  number in `voice/test-numbers.txt` (which the owner signs), and Codex prompts a person for every call
  (`approval_mode = "prompt"`). Unset the test key in your shell when you finish testing.

## 6. Hooks (second line of defence)
- `[[hooks.PreToolUse]]` with a `matcher` regex and `[[hooks.PreToolUse.hooks]]` handlers, in `.codex/config.toml`
  (or `hooks.json`) **[source]**. MCP tools reach the hook as `mcp__<server>__<tool>`.
- **Hooks fail open [source]:** a hook that times out, or exits with any code other than 2, is marked failed
  and the tool runs anyway. Only exit 2 with a reason on stderr (or a JSON `block` decision) blocks. Codex may
  also ask you to trust a hook before it runs (`/hooks`). So hooks are never the only gate; the tool lists are.
- Point `command` at the absolute path `owner/init.sh` printed (`<owner zone>/hooks/voice-guard.mjs`). The hook
  lives outside the repo, so a sandboxed agent can't edit it, and the path survives worktrees being removed. The
  linter fails on a relative path or an unfilled `{{OWNER_ZONE}}`.

## 7. Running several lanes
- Each lane gets its own worktree and terminal:
  `git worktree add .worktrees/truth-session -b truth/session origin/main && cd .worktrees/truth-session && codex`
- Paste the lane's launch prompt as the first message.

## 8. Round tables from Codex
`node .agents/skills/lane-roundtable/scripts/roundtable.mjs --spec <spec.json> --runner codex` runs each seat
with `codex exec --sandbox read-only --skip-git-repo-check --ephemeral --output-schema <schema> -o <file>`
(flags from Codex's `exec` CLI source; the end-to-end run is [UNVERIFIED] in this kit's own testing).

## 9. Prompting Codex well
Outcome-first and short: role, goal, success criteria, constraints, output, stop rules. State each approval rule
once. Name the checks that prove the work; if one can't run, say so and run the next-best one.
