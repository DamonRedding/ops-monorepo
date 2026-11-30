# Tool registry — {{PROJECT_NAME}}

> Lives at `tools/registry.md`, shared by every lane. Lanes refer to **capabilities** ("place a test call",
> "create a CRM note"), and this file maps each capability to whatever tool is installed today. When a tool
> changes, edit this file, not the charters. The `tool-audit` skill refreshes it, and only CONFIRMED entries
> may be relied on.

## Risk tiers (how much gating each tier gets)

| Tier | Meaning | Examples | Gate |
|---|---|---|---|
| **R0 read** | Reads data, changes nothing | search, fetch, list records, read transcripts | none |
| **R1 internal write** | Changes things only we see, reversible | edit repo files, CRM notes, drafts, unpublished voice-agent config | inside lane write surfaces only |
| **R2 external write** | Something a person outside the project could see | send email, post, publish an agent, open a public PR comment | **{{OWNER}} only**: disabled for agents, or set to require approval |
| **R3 irreversible / regulated** | Can't be undone, or carries legal or financial exposure | **place a call to a real person**, payments, deleting data, production deploys | **{{OWNER}} only**: the tool is removed from agent sessions entirely |

Gates are enforced in tool configuration (Codex `.codex/config.toml`: an `enabled_tools` allow-list, plus
`disabled_tools` and per-tool `approval_mode = "prompt"`; Claude Code `.claude/settings.json`:
`permissions.deny`), not only in prompts. The exact tool names per tier live in `tools/gates.json`
(from `core/gates.template.json`), which `scripts/check-tool-gates.mjs` lints the configs against and the
`voice-guard` hook enforces at runtime. Keep the two files in step.

## Capabilities

| Capability | Tool (server · tool name, or CLI) | Access | Tier | Lanes allowed | Status | Confirmed how / date |
|---|---|---|---|---|---|---|
| Issue tracking | `gh` CLI | CLI | R1 (R2 for comments on others' PRs) | all | CONFIRMED / ASSUMED / MISSING | `gh auth status` · {{DATE}} |
| Web research | {{tool}} | | R0 | all | | |
| CRM: read | {{tool}} | MCP | R0 | Outward, Voice, Truth | | |
| CRM: write notes / tasks | {{tool}} | MCP | R1 | Outward, Voice | | |
| Email: create draft | {{tool}} | MCP | R1 | Outward | | |
| Email: send | {{tool}} | — | **R2** | none (owner) | disabled | |
| Voice: create/edit agent (unpublished) | {{tool}} | MCP/API | R1 | Voice | | |
| Voice: publish agent | {{tool}} | | **R2** | none (owner) | disabled | |
| Voice: test call to approved number | {{tool}} | | R2 (gated) | Voice, `voice-test` profile only | approval required | |
| Voice: outbound call to a contact | {{tool}} | | **R3** | none (owner dispatches) | removed | |
| Voice: read call logs / transcripts | {{tool}} | | R0 | Voice, Truth | | |
| Browser automation / E2E | {{tool}} | | R0/R1 | Build, Verify, Edge | | |

## Installed skills

| Skill | Source (repo + commit, or "kit") | Scope (repo / user) | Reviewed by | Notes |
|---|---|---|---|---|
| lane-resume … voice-agent-prompt | kit | repo `.agents/skills/` | {{OWNER}} | the kit's own skills |
| {{third-party skill}} | {{github.com/org/repo@sha}} | | | scripts reviewed? Y/N |

## Missing, with substitutes
| Needed capability | Why | Substitute until installed |
|---|---|---|
