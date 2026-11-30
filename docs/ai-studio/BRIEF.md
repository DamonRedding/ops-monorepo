# App brief: voice-ops console

This brief is for Google AI Studio's agent and for anyone who builds the app. The rules in `AGENTS.md` apply to
every line of it.

## What the app is
The app is a console for one operator who runs AI voice-call batches. It shows the state of the voice workflow.
It does not run the workflow.

The console shows:
1. **Agents**: the Retell voice agents, their published version and their LLM settings.
2. **Scripts**: the opening and the script text each agent uses.
3. **Staged batches**: the batches waiting for the operator, with their row counts.
4. **Validator results**: the result of the batch validator for each row (pass or the rule that failed).
5. **Post-call audit**: a summary of the last audit over the calls Retell placed.
6. **Gates and kill switch**: launch-gate readiness and whether the kill switch is on.

All views are read-only. The app may create drafts (for example, a Gmail draft) in a later version. The app never
dials, sends, publishes or pays. The operator does those things outside the app.

## Integrations
Both integrations live in `app/server/integrations/`. The browser talks only to the app's own server.

| Module | What it does | Key |
|---|---|---|
| `retell-read` | Reads from Retell. It has exactly three functions: `listAgents`, `getAgent`, `getRetellLlm`. | `RETELL_READ_KEY` (server only) |
| `gates` | Reads the lane kit's gate results: launch gates, batch validation, post-call audit and kill-switch status. It writes nothing. | none |
| Gmail (later) | Creates drafts and reads threads. It never sends. | added later |

`RETELL_READ_KEY` is a Retell key with Agent = Read and Call = No Access. Retell refuses any call made with it.
When the key is not set, the server returns synthetic fixtures. Build and test the UI against the fixtures.

Read the exports of each module before you use it. Do not change those exports.

## Data contract (synthetic examples)
These are the shapes the UI shows. All values below are invented.

Agent:
```json
{ "agent_id": "agent_demo_01", "agent_name": "Demo reminder agent", "version": 4, "is_published": true,
  "voice_id": "demo-voice", "llm_id": "llm_demo_01", "last_modified": "2026-11-20T15:04:00Z" }
```

Retell LLM (script):
```json
{ "llm_id": "llm_demo_01", "model": "demo-model",
  "begin_message": "Hi, this is an automated assistant calling for Example Clinic.",
  "general_prompt": "You remind the caller of an appointment. If they ask to stop, end the call." }
```

Staged batch with validator results:
```json
{ "batch_id": "B-007", "rows": 3, "staged_at": "2026-11-28T18:00:00Z",
  "results": [
    { "contact_id": "C-001", "ok": true, "problems": [] },
    { "contact_id": "C-002", "ok": false, "problems": ["outside the callee's local calling window"] },
    { "contact_id": "C-003", "ok": false, "problems": ["number is on the do-not-call list"] } ] }
```

Post-call audit summary:
```json
{ "ran_at": "2026-11-28T22:00:00Z", "calls_checked": 12, "red": 0, "amber": 1,
  "findings": [ { "level": "amber", "call_id": "call_demo_09", "rule": "call longer than the configured limit" } ] }
```

Gates and kill switch:
```json
{ "launch": { "ready": false, "missing": ["G3-opt-out"] },
  "kill_switch": { "on": false, "reason": null } }
```

The UI never shows a phone number in full. Show contact IDs instead.

## Constraints
These come from `AGENTS.md`. They are not optional.
- Edit only files under `app/`.
- No code that dials, sends email or SMS, publishes or pays. Gmail: drafts and reading only.
- No keys and no `process.env` in browser code (`app/src/`).
- Call Retell only through `app/server/integrations/retell-read`.
- Synthetic data only: no real names, phone numbers, emails or transcripts.
- The kill switch is shown, not changed. The operator engages it in the terminal.

## Repo structure
| Path | What it is | Who edits it |
|---|---|---|
| `app/` | This app: Vite, React and Express, in TypeScript | AI Studio and agents |
| `app/server/integrations/` | The Retell read gateway and the gates bridge | agents, by pull request |
| `agent-team-kit/` | The lane kit and the voice workflow (validator, dialer, audit) | the operator |
| `voice/` | Real call data. Git-ignored, never in the app | the operator |
| `tools/` | CI checks, including the app boundary check | the operator |
| `docs/` | This brief, the runbook and decisions | the operator |

AI Studio syncs to the `ai-studio` branch. Changes reach `main` only by pull request with green CI.
