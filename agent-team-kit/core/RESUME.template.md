# {{LANE_NAME}} — RESUME (refreshed {{DATE}}, current to {{PREFIX}}-{{NNN}})

> ⚠️ **THIS FILE ROTS.** Treat it as a POINTER, never a source of truth. Before acting, check every state claim
> against **`decisions.md` (highest `{{PREFIX}}-NNN` = truth)**, `tasks.json`, live `gh issue list` / `gh pr list`, and
> `git log`. If they disagree with this file, they win. Fix this file.

## Operating model (one paragraph)
{{LANE_NAME}} is the {{LANE_TYPE}} lane. It reads {{TRUTH_FILES}} as truth, writes only to {{WRITE_SURFACES}},
and routes out-of-surface findings with `route:<owner>`. See `CHARTER.md`.

## Session infra
- Worktree: `.worktrees/{{LANE_SLUG}}-session`, branch `{{LANE_SLUG}}/session`.
- PR pattern: push to a throwaway `{{LANE_SLUG}}/{{prefix}}NNN-<slug>` branch, open a PR, squash-merge with
  `--delete-branch`, then `git reset --hard origin/main` in the worktree. Never force-push the worktree branch.

## Roster
- **{{SEAT_1}}**: {{ROLE}}. ACTIVE / IDLE.
- **{{SEAT_2}}**: {{ROLE}}. ACTIVE / IDLE.
- HELD: **{{HELD_SEAT}}** (trigger: {{TRIGGER}}).

## Where we are
- ✅ {{DONE_ITEM}} ({{PREFIX}}-NNN; #issue / PR #)
- ▶ {{IN_FLIGHT}}
- ⏸ Waiting on {{OWNER}}: {{DECISION_NEEDED}}

## ▶ Next (lead)
1. {{NEXT_1}}
2. {{NEXT_2}}

## How to reconvene
Re-create the team, re-spawn the roster above, and resume from this file + `decisions.md`.
**Reconvene triggers:** {{TRIGGERS}} <!-- e.g. "a route:<this-lane> issue arrives", "a held-seat trigger fires", "{{OWNER}} asks". -->

## Dedupe watchlist (open issues near our surface; don't duplicate)
{{ISSUE_LIST}}
