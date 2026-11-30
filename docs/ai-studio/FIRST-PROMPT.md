# First prompt for Google AI Studio

Use this after you import the repo (the `app/` folder) into AI Studio.

1. Select **Plan** mode. Plan mode shows the plan before AI Studio changes files.
2. Paste the prompt below.
3. Read the plan. Check that it changes only files under `app/` and adds no dial, send, publish or pay code.
4. Approve the plan. For later, small changes, Default mode is fine.

## The prompt

```text
Build a read-only voice-ops console in this app.

Read these files first:
- AGENTS.md (the rules for this repo; follow every rule)
- docs/ai-studio/BRIEF.md (what the console shows, and the data shapes)

Scope:
- Change only files under app/.
- Do not change any file outside app/.
- Keep app/server/integrations/retell-read and app/server/integrations/gates.
- Do not change the exports of those two modules. Build server routes that call them.

Build these six views:
1. Agents: list the Retell agents, with name, version and published state.
2. Scripts: show the begin message and the prompt of the selected agent's LLM.
3. Staged batches: list the batches and their row counts.
4. Validator results: show each row of a batch as pass, or show the rule that failed.
5. Post-call audit: show the last audit summary and its findings.
6. Gates and kill switch: show launch readiness and whether the kill switch is on.

Data:
- Use the synthetic fixtures the server returns when RETELL_READ_KEY is not set.
- Use synthetic data only. Do not add real names, phone numbers, emails or transcripts.
- Show contact IDs, not phone numbers.

Hard rules:
- Do not add code that places a call.
- Do not add code that sends email or SMS.
- Do not add code that publishes or pays.
- Do not add buttons for those actions.
- Do not put keys or process.env in browser code (app/src/).
- Call Retell only through app/server/integrations/retell-read.

Design:
- One page with a sidebar for the six views.
- Show a clear empty state and a clear error state in each view.
- Show a banner when the app runs on synthetic fixtures.

When you finish, list the files you changed.
```
