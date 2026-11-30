# AGENTS.md

Rules for every coding agent in this repository. Read this file before you change anything.

## For Google AI Studio's agent

You build the app in `app/`. The app is a read-only voice-ops console. Read `docs/ai-studio/BRIEF.md` first.

### Where you may edit
- Edit only files under `app/`.
- Do not edit `agent-team-kit/`, `voice/`, `tools/`, `scripts/`, `.github/`, `docs/`, `audit/` or `AGENTS.md`.
- If a task needs a change outside `app/`, stop. Tell the user which file must change and why.

### What the app must never do
- Never add code that places a phone call.
- Never add code that sends email or SMS. Gmail is allowed for drafts and reading only.
- Never add code that publishes anything, such as a Retell agent, a post or a page.
- Never add code that makes or starts a payment.
- Never add a button that pretends to do one of these things.

### Keys and data
- Never put a key, a token or `process.env` in browser code (`app/src/`).
- Keys live only on the server, in AI Studio's Secrets panel.
- Call Retell only through `app/server/integrations/retell-read`. Do not call the Retell API from any other file.
- Read gate and kill-switch status only through `app/server/integrations/gates`.
- Do not change the exports of these two modules. You may add UI and routes that use them.
- Use synthetic data only. Do not add real names, phone numbers, emails or call transcripts.
- When `RETELL_READ_KEY` is not set, the server serves synthetic fixtures. Keep that behavior.

### Before you finish a change
- Keep the app building and running. Keep the existing server tests passing.
- CI runs `tools/check-app-boundary.mjs` on every pull request. It fails on keys in browser code and on
  dial, send, publish or pay code paths.

## For lane-kit agents (Claude Code, Codex)

- The lane kit lives in `agent-team-kit/`. Read `agent-team-kit/README.md` before you start a lane.
- The lanes section of this file comes from `agent-team-kit/core/AGENTS.lanes-section.md`. The kit's bootstrap
  prompt appends it below.
- You may edit any folder your lane charter allows. The rules above about dialing, sending, publishing, paying
  and keys apply to you too.
- Agents never dial. Only the owner runs `agent-team-kit/owner/dispatch-batch.mjs`, in their own terminal.
- Real call data lives in `voice/` and is git-ignored. Do not commit it and do not copy it into `app/`.
- `main` takes changes only by pull request with green CI. Log decisions in `docs/decisions.md`.
- Run before every pull request: `node --test tools/tests/*.test.mjs && node tools/check-app-boundary.mjs .`

## Lanes
<!-- The kit's bootstrap prompt (agent-team-kit/prompts/01-bootstrap-repo.md) appends the lanes section here from
kit-config.md. Until then, there are no lanes. -->
