---
name: tool-audit
description: Inventory the skills, MCP servers, apps and CLIs actually available in this session, confirm each by listing or calling it, assign risk tiers, check that R2/R3 tools are gated in config, and update tools/registry.md. Use at lane start (Phase 0), at the start of a resumed session when the registry is stale, after installing or connecting anything, and whenever a tool call fails unexpectedly.
---

# Tool audit

Plans built on tools that aren't actually installed fail late and in confusing ways. This audit
records what's really available.

## Steps
1. **List what's really there** (run these in parallel where you can):
   - Skills: Codex `/skills`, or list `.agents/skills/` and `~/.agents/skills/`. Claude Code: list
     `.claude/skills/` and `~/.claude/skills/`.
   - MCP servers and their tools: Codex `/mcp` or `codex mcp list`. Claude Code `/mcp`. Record each server's
     **exact tool names**, because gating depends on them.
   - CLIs the lanes rely on: `gh auth status`, `node -v`, plus any vendor CLIs.
2. **Confirm.** A capability is CONFIRMED only after you've listed it or made a harmless read call (R0). Mark
   everything else ASSUMED or MISSING. Never test an R2/R3 tool by calling it.
3. **Assign a tier** to each tool, using the tier table in `tools/registry.md`. When unsure, pick the higher tier.
4. **Check the gates.** For every R2/R3 tool, confirm the config blocks it for agent sessions: it's absent from
   `enabled_tools` or present in `disabled_tools` (Codex `.codex/config.toml`), or in `permissions.deny`
   (Claude Code `.claude/settings.json`). If a gate is missing, treat it as RED: report it to the owner now,
   and leave the tool unused until it's fixed.
5. **Map capabilities.** Update the Capabilities table so each lane capability points at a confirmed tool, or
   is listed under "Missing, with substitutes".
6. **Propose installs** only for gaps that block the lane's current phase. Hand each one to the `skill-install`
   skill (for skills) or to the owner (for MCP servers or accounts, which need credentials).

## Output
An updated `tools/registry.md` (with the date), and a summary of 8 lines or fewer: confirmed count, missing
capabilities, any gate problems (lead with these), and proposed installs.
