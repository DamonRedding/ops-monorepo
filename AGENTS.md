# AGENTS.md

Instructions for coding agents working in this repository (Codex, Claude Code). Google AI Studio does not read this
file; its rules are in `docs/ai-studio/SYSTEM_INSTRUCTIONS.md`, pasted into its system-instructions panel.

## What's here
| Path | What it is | Who changes it |
|---|---|---|
| repo root: `src/`, `server/`, `package.json`, `index.html`, `metadata.json`, … | **The app**: the GUI and its server, built mostly in Google AI Studio | AI Studio on the `ai-studio` branch; agents and the owner via PRs |
| `contracts/` | The app server's API contract (`api.yaml`) and the data shapes it may read | the owner; agents propose by PR |
| `docs/` | Decisions (`docs/decisions.md`), the AI Studio brief and system instructions, research | the owner; agents propose by PR |
| `agent-team-kit/` | The lane kit: skills, gates, the owner's dialer, tests. Upstream copy, don't edit in place | the owner, when re-syncing the kit |
| `voice/` | Voice-lane files: scripts, launch gates, config (owner-signed), personal data (git-ignored) | the Voice lane and the owner, per the `voice-call-staging` skill |
| `tools/` | Repo guards: `check-app-boundary.mjs`, `check-protected-paths.mjs`, `gates.json` | the owner |
| `audit/` | Lane state, decisions logs, round tables | each lane, its own folder only |

## Invariants (each has a reason and a mechanism)
- **The app never dials, sends, publishes or pays.** Why: those reach people or money and can't be undone; the
  owner does them, from the owner zone, behind a signature. Enforced by: the app's server holds only a Retell key with
  Call = No Access; `tools/check-app-boundary.mjs` fails CI on any such code path; `agent-team-kit/owner/` is outside
  the app and needs the owner's passphrase.
- **No keys in browser code; no secrets or personal data in the repo.** Why: the repo syncs to AI Studio and GitHub.
  Enforced by: the boundary check (`no-client-secrets`), `.gitignore`, and keys living in AI Studio's Secrets panel,
  Cloud Run secrets, or the owner zone.
- **The `ai-studio` branch changes app files only.** Why: AI Studio syncs the whole repo and can force-push.
  Enforced by: `tools/check-protected-paths.mjs` in CI, and `main` accepting changes only by PR.
- **Main changes only by PR with green CI** (`.github/workflows/guards.yml`).

## Working on the app
- Read `docs/ai-studio/BRIEF.md` and `contracts/api.yaml` first. The browser talks only to the app's own server;
  the server talks to Retell only through `server/integrations/retell-read.*` (read endpoints only) and to the kit's
  gate scripts through `server/integrations/gates.*`.
- Run before every PR: `node --test tools/tests/*.test.mjs && node tools/check-app-boundary.mjs .`

## Lanes
<!-- The kit's bootstrap prompt (agent-team-kit/prompts/01-bootstrap-repo.md) appends the lanes section here from
kit-config.md. Until then, there are no lanes. -->
