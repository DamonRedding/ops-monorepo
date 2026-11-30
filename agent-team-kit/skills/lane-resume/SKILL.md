---
name: lane-resume
description: Resume a lane in a new session. Rebuild true state from decisions.md, tasks.json, checkpoints, issues, PRs and git before trusting RESUME.md. Use at the start of any session that continues an existing lane, or when asked "where are we" for a lane. Not for starting a brand-new lane (use its launch prompt).
---

# Resume a lane

`RESUME.md` is a pointer, and it goes stale. The real state is in the logs, issues and git. Rebuild it from
those before you act.

## Inputs
- The lane slug and prefix (from the user, or `audit/<lane>/CHARTER.md`).

## Steps
1. **Worktree.** If `.worktrees/<lane>-session` exists and `git status` is clean, enter it and run
   `git fetch && git reset --hard origin/main`. If it isn't clean, show the user the changes and stop:
   they may be unsaved work. If there's no worktree, create one:
   `git worktree add .worktrees/<lane>-session -b <lane>/session origin/main`.
2. **Read** `AGENTS.md`, `audit/<lane>/CHARTER.md`, then `audit/<lane>/RESUME.md`.
3. **Rebuild state** (run these reads in parallel):
   - the highest `<PREFIX>-NNN` in `audit/<lane>/decisions.md` on `origin/main`, and the last 5 entries
   - `audit/<lane>/tasks.json`: what's open and what's blocked
   - the latest section of `checkpoints.md`: open RED and AMBER items
   - `gh issue list --label route:<lane> --state open`: incoming work
   - other lanes' `audit/*/to-<lane>/` notes newer than the last decision
   - `gh pr list` for this lane's branches · `git log --oneline -15 origin/main`
4. **Re-audit tools** if `tools/registry.md` is more than a week old or anything failed last session (use the
   `tool-audit` skill).
5. **Report in 8 lines or fewer:** the true state; where RESUME was wrong; incoming work; open checkpoint items;
   the proposed next action. Then correct `RESUME.md` and `tasks.json`.
6. Continue without waiting, unless the next action is on the charter's "Ask first" list.

## Output
A corrected `RESUME.md` and `tasks.json`, plus the 8-line report.
