# Prompt 01 — Bootstrap the repo (run in Codex or Claude Code at the repo root)

Before running: copy this kit into the repo as `agent-team-kit/`, save your config as `kit-config.md` at the repo
root, and **commit both to `main`** (the bootstrap works in a worktree made from `origin/main`). The result is one
PR that sets up every lane. Afterwards the owner runs `agent-team-kit/owner/init.sh` in their own terminal.

---

<goal>
Set up this repo for the lane structure in `kit-config.md`, using the files in `agent-team-kit/`. The result is
one PR that {{OWNER}} reviews and merges.
</goal>

<rules>
- `kit-config.md` holds the owner's decisions and wins over the templates. Where the config is silent, follow the
  template's guidance and mark the line `[ASSUMPTION]`. Where it contradicts itself, ask; don't choose.
- Don't invent invariants, premises or safety rules. You may suggest some in the PR description.
- No secrets and no status in any file.
</rules>

<deliverables>
1. Work in a worktree: `git worktree add .worktrees/bootstrap -b chore/agent-lanes origin/main`. Add `.worktrees/`
   to `.gitignore`.
2. **AGENTS.md:** append `core/AGENTS.lanes-section.md`, filled in from the config. Create `AGENTS.md` if it's
   missing, with a short project header and the build/test commands. Check the result with `wc -c AGENTS.md`:
   keep it well under 32 KiB, because Codex drops instructions past that without warning. If the config says
   Claude Code is used too, create `CLAUDE.md` containing `@AGENTS.md`.
3. **Per lane**, create `audit/<slug>/` with `CHARTER.md` (from `core/CHARTER.template.md`; keep the optional
   blocks that apply, remove the guidance comments, and leave no `{{` placeholders, writing `[GAP: …]` for
   unknowns), `RESUME.md`, `tasks.json`, `decisions.md` (with `<PREFIX>-001` as a roster stub),
   `checkpoints.md`, `phase-goals.md`, and empty `to-<owner>/` folders (with `.gitkeep`). For the Truth lane,
   also add stub truth files headed `[GAP]: write from evidence in P0/P2; don't invent`, plus `issue-log.md`
   and `issues/`.
4. **Skills and guards:** run `agent-team-kit/scripts/install-skills.sh` with `--codex` and/or `--claude` as the
   config says, then `agent-team-kit/scripts/install-guards.sh` (writes `tools/gates.json` and
   `tools/hooks/voice-guard.mjs`). Run `node agent-team-kit/scripts/validate-skills.mjs .agents/skills` and
   `agent-team-kit/scripts/selftest.sh` (offline; it must print SELFTEST PASSED).
5. **Tool registry:** create `tools/registry.md` from `core/tool-registry.template.md`, using the config's draft
   registry. Then run the `tool-audit` skill to confirm what's actually installed, and copy the **exact** tool
   names per tier into `tools/gates.json`.
6. **Tool config:** Codex: `.codex/config.toml` from `adapters/codex/config.toml.example`, with an
   `enabled_tools` allow-list on every server that has R2/R3 tools, every R2/R3 tool absent, and the hook
   command's `{{REPO_ROOT}}` filled in; the custom agents in `.codex/agents/`. Leave the hook command's `{{OWNER_ZONE}}` for the owner to fill from
   `owner/init.sh`'s output (list it in the PR body). If Voice is in scope, put
   `adapters/codex/voice-test.config.toml.example` in the PR description for the owner to save as
   `~/.codex/voice-test.config.toml` (it lives outside the repo). Claude Code: `.claude/settings.json`,
   `.mcp.json`, `.claude/voice-test.settings.json` and `.claude/voice-test.mcp.json` from
   `adapters/claude-code/`. Leave tool names that aren't known yet as `[GAP]`. Then run
   `node agent-team-kit/scripts/check-tool-gates.mjs --gates tools/gates.json --codex .codex/config.toml`
   (and/or `--claude .claude/settings.json --claude-mcp .mcp.json`): no RED.
7. **Voice** (only if in scope): create `voice/` from `.agents/skills/voice-call-staging/assets/` (drop the
   `.example` suffix): a consent ledger with headers only; `dnc.txt` with a `# synced:` line for the owner to
   fill; `attempts.csv` with its header; `voice-config.json` from `kit-config.md` (every threshold tagged
   `pilot-default` until counsel confirms); `launch-gates.json` from `launch-gates.template.json` (all
   `pending`); `pilot-design.md`, `counsel/review.md` and `approvals/` from their templates, unfilled;
   `test-numbers.txt` left for the owner; the `.gitignore` lines from the `voice-call-staging` skill (personal data
   stays out of git). The vendor adapter is installed by `owner/init.sh` into the owner zone, not the repo.
   Run the validator's `--self-test` and `check-launch-gates.mjs` (expect NOT READY; list what's missing in the PR).
8. **Labels:** `gh label create … --force` for every label in the config.
9. **CI:** `scripts/ci-snippet.yml` → `.github/workflows/lanes.yml`, with the lanes' decision prefixes. Run
   `node agent-team-kit/scripts/check-decisions.mjs audit --prefixes …` locally.
10. **Checks before the PR:** `grep -rn "{{" audit/ AGENTS.md tools/ voice/` returns nothing except the owner's
    unfilled templates; every decision prefix appears exactly once; the skill validator, the selftest and the
    tool-gate lint pass; `tools/gates.json` lists every tool the voice server exposes.
11. Stage by filename, commit, push, and open the PR `chore: agent lane scaffolding`. The body lists: the
    lanes, the files created, every `[ASSUMPTION]` and `[GAP]`, any gating problems, and suggested rules.
</deliverables>

<stop_rules>
Done when the PR exists with CI green and the step-10 checks are clean. Send me the PR link and the list of
`[GAP]`s. Don't merge.
</stop_rules>
