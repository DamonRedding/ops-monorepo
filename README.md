# Voice ops

An agent-lane kit, its voice-call workflow, and a read-only web console built with Google AI Studio, in one repo.

## What's here

| Path | What it is |
|---|---|
| `agent-team-kit/` | The lane kit: charters, skills, prompts, Claude Code and Codex adapters, and the voice workflow (batch validator, launch gates, opening lint, post-call audit, your dialer). Start with `agent-team-kit/README.md`. |
| `app/` | The voice-ops console (Vite + React + Express). Read-only: it shows agents, scripts, staged batches, validator results, audits and gate status. It never dials, sends, publishes or pays. AI Studio builds and syncs this folder. |
| `voice/` | Your real call data (consent ledger, DNC list, batches, transcripts). Git-ignored; never committed. |
| `tools/` | The app boundary check (no keys in browser code; no dial/send/publish/pay code) and the export redaction scan. |
| `scripts/build-export.sh` | Builds a clean copy of this repo with a fresh history. |
| `docs/` | `RUNBOOK.md` (dispatch, kill switch, audit, sync, export) and `ai-studio/` (brief and first prompt). |
| `AGENTS.md` | Rules every coding agent follows here, including AI Studio's agent. |

## Safeguards that stay

Only the ones that protect people and money:

- **Dialing.** Agents and the app use a Retell key with Call = No Access. The dialing key lives in your password manager and is injected only for the dispatch command (`RETELL_DIAL_KEY`). The dialer re-checks every row at dial time, honours the kill switch, refuses if a number drops off the DNC list or a consent row changes, and asks a typed y/N (default No).
- **Consent and timing.** The batch validator enforces consent covering AI voice, DNC, the callee's local calling window, attempt limits and revocations. The opening lint checks the AI disclosure.
- **Sending, publishing, paying.** Permission deny rules block those tools for agents. Keep them in your user-level settings (`~/.claude/settings.json`, `~/.codex/config.toml`); the kit ships examples.
- **Repo.** `main` takes changes only by pull request with CI green. CI runs the boundary check, the kit selftest and gitleaks.

## Quick start

```bash
# Checks (Node 24)
node --test tools/tests/*.test.mjs
node --test "app/server/**/*.test.ts"
node tools/check-app-boundary.mjs .
bash agent-team-kit/scripts/selftest.sh

# Console (synthetic data unless the server has RETELL_READ_KEY)
cd app && npm install && npm run dev      # http://localhost:3000

# Clean export
bash scripts/build-export.sh ../voice-ops-export
```

## Working with Google AI Studio

1. Import `app/` from GitHub into AI Studio, then paste the prompt in `docs/ai-studio/FIRST-PROMPT.md`.
2. AI Studio syncs to the `ai-studio` branch (unprotected). Open a pull request from `ai-studio` to `main`; merge when CI is green.
3. Pull in AI Studio before you push. Conflicts resolve one whole file at a time.

See `docs/RUNBOOK.md` for the full loop.
