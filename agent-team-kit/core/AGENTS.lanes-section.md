<!-- Paste below your project's own AGENTS.md sections (overview, build/test commands, code style).
Keep this section short. Codex loads AGENTS.md into every session and stops reading once the combined
files reach 32 KiB, so long procedures live in skills (.agents/skills/) and load only when they're needed.
Claude Code reads CLAUDE.md instead; see adapters/claude-code/SETUP.md for the one-line import. -->

## Agent lanes

{{PROJECT_NAME}} is built by {{OWNER}} working with several agent sessions in parallel. Each session is a **lane**
with its own charter at `audit/<lane>/CHARTER.md`. Lanes coordinate only through GitHub issues (routing labels)
and {{OWNER}}. They never edit each other's files.

| Lane | Type | Owns | Writes to | Decision prefix | Route label |
|---|---|---|---|---|---|
| {{TRUTH_NAME}} | Truth | direction, truth files, backlog | `audit/{{truth}}/`, issues | `{{T}}-` | `route:{{truth}}` |
| {{BUILD_NAME}} | Build | implementation | code via PRs, `audit/{{build}}/` | `{{B}}-` | `route:{{build}}` |
| {{VERIFY_NAME}} | Verify | QA / UAT | `audit/{{verify}}/`, issues | `{{V}}-` | `route:{{verify}}` |
| {{…}} | | | | | |

If you're leading a lane, read your charter first. Otherwise you may read any lane's files, but write to none of them.

### Invariants
These hold in every lane and every session. Each one exists because breaking it is costly or can't be undone.
- **People and money stay with {{OWNER}}.** Agents don't send messages, place calls (except to approved test
  numbers), publish, deploy to production, sign, or spend money. Agents prepare and stage; {{OWNER}} acts.
  These actions are also blocked in tool configuration (see `tools/registry.md`), because a written rule only
  guides an agent and can't stop it.
- **Truth files are written only by the Truth lane:** {{TRUTH_FILES}}. Other lanes read them as truth, so that
  every lane works from one version of what's true.
- **No secrets in the repo**, in any form. Credentials live in environment variables or a secrets manager. The
  dialing key exists only in {{OWNER}}'s password manager and reaches only the dispatch command, never any agent
  session's environment.
- **Owner-only files stay owner-only:** {{OWNER_ONLY_FILES}} (e.g. `voice/voice-config.json`, `voice/launch-gates.json`).
  Agents propose changes as drafts under `audit/<lane>/to-owner/`.
- **Simulated experts are never counsel.** Debate seats are models arguing positions; their output never
  fills a counsel review or confirms a threshold.
- **Main changes only by PR with green CI.**
- {{PROJECT_INVARIANT}} <!-- one line per domain rule, each with its reason -->

### How lanes work together
- **Route out what isn't yours.** A finding outside your surface goes in `audit/<your-lane>/to-<owner>/<name>.md`
  plus an issue labelled `route:<owner>`. The owner decides what happens to it, which keeps one author per surface.
- **Outside requests go to the Truth lane first.** Requests from users, prospects or callers are intelligence,
  not tickets. The Truth lane decides whether they become work.
- **Done means it exists.** A deliverable is done when its file is on disk at the stated path, or its issue or PR
  number is live. Check before reporting.
- **Decisions are logged with dissent** in the lane's `decisions.md`, using the lane's prefix.

### Ask or act
- Act without asking: reading files, searching, running tests and linters, editing files inside your lane's
  write surfaces, drafting.
- Ask {{OWNER}} first: anything on the invariants list, changes outside your write surfaces, new dependencies,
  and anything that changes a ratified premise in a charter.

### Concurrent sessions (git)
- Each session works in its own worktree: `git worktree add .worktrees/<lane>-session -b <lane>/session origin/main`.
  The primary checkout stays clean on `main`.
- The lane lead is the only git operator. Subagents edit files and report back; the lead stages, commits and pushes.
- Stage files by name and check `git diff --cached --name-only` before every commit, because `git add .` in a
  shared tree commits other sessions' work.
- Decision ids: allocate the next number right before you append, and re-check `origin/main` before you push.
  CI rejects duplicates, and entries without a recorded dissent or a "Reopen if" line (`check-decisions.mjs`).

### Skills
Lane procedures are skills in `.agents/skills/`: `lane-resume`, `lane-checkpoint-audit`, `lane-debate`,
`lane-handoff`, `issue-authoring`, `tool-audit`, `skill-install`, and the channel skills
(`outreach-staging`, `voice-call-staging`, `voice-agent-prompt`). Use the matching skill whenever a task fits
its description.
