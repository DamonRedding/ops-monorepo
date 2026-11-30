---
name: voice-call-staging
description: Prepare and check outbound AI voice calls placed through Retell AI (or another voice platform): the consent ledger, call scripts with a fixed opening, launch gates, batches validated by check-call-batch.mjs, and the post-call audit of what Retell actually dialed. Use whenever work involves an AI voice agent calling real people, call lists, Retell configuration, launch readiness or call outcomes. Agents never dial contacts; the owner dispatches.
---

# Voice call staging (Retell)

A phone call to a real person cannot be unsent. In the US, every AI-voice call has consent and disclosure duties,
and penalties count per call. So you (the agent) prepare and check everything. The owner places every call.

Read `references/compliance.md` once per session before you work on scripts or batches. The calling policies,
their floors and what each one causes are in `agent-team-kit/policies/POLICIES.md`. Read it before you propose a
change to `voice/voice-config.json`. Do not repeat its rules in other files: link to it.

**Paths.** In the export as shipped, this skill is in `agent-team-kit/skills/voice-call-staging/`. Every command
below uses that path. After bootstrap, the same files are also in `.agents/skills/voice-call-staging/`.

## How Retell is gated (read this first)
Retell's hosted MCP server has three tools: `list_api_endpoints`, `get_api_endpoint_schema` and
`invoke_api_endpoint`. The third tool can call **any** Retell endpoint that the key allows: place a call, start a
batch, publish an agent, buy a number. So the tool list cannot stop a dial. Two things do:
1. **The key.** Agent sessions use `RETELL_READ_KEY`: *Restrict permissions* on, Agent = Read, Call = No Access.
   Retell refuses every phone, batch and web call made with it. `RETELL_DIAL_KEY` (Call = Edit) is the owner's,
   in the password manager. It never enters an agent session.
2. **The audit.** `audit-calls.mjs` checks every call that Retell placed, however it was placed.

If you can ever place a call, publish an agent or buy a number from this session, **stop and tell the owner: a
gate is broken.**

## Purpose, call type and written consent
Each batch row has two separate fields. Together they decide which consent the ledger must show.

| Field | Allowed values | What it decides |
|---|---|---|
| `purpose` | a value in `allowed_purposes` (for example `appointment-reminder`, `discovery-call`) | Why you call. The ledger row must list this purpose, and the opening must use this purpose's approved phrase. |
| `call_type` | `informational` or `marketing` | Whether written consent is needed. If the `call_type` is in `written_consent_required_for` (default: `marketing`), the ledger row needs `consent_type = written`. |
| consent (ledger) | `covers_ai_voice = yes`, the purpose, and written consent when the `call_type` needs it | The validator fails the row when any one of these is missing. |

`call_type`, not `purpose`, triggers the written-consent rule. When you are unsure, use `marketing`. A
call-back that someone asked for on a form is probably `marketing`. The owner's lawyer decides; you do not.

## Where things live
| File | Who writes it |
|---|---|
| `voice/consent-ledger.csv` · `voice/attempts.csv` · `voice/dnc.txt` (with `# synced: YYYY-MM-DD`) | the source system or sync job. You append outcomes and opt-outs |
| `voice/scripts/<S-id>.md` (with a fixed ```` ```opening ```` block) · `voice/batches/<B-id>.csv` · `voice/tests/*.md` · `voice/evidence/*.md` · `voice/results/*.md` · `voice/vendor/{agent,llm,calls}.json` (read-only exports) | you |
| `voice/voice-config.json` (written by `agent-team-kit/scripts/setup.mjs`) · `voice/launch-gates.json` (status, signer, date) · `voice/test-numbers.txt` · `voice/counsel/review.md` · `tools/gates.json` | **the owner**. You propose changes. You never make them |
| `~/.voice-dialer/` (or `$VOICE_DIALER_HOME`): the dialer's do-not-call copy, batch consent records and dispatch log | the dialer, outside the repo |

**Personal data stays out of git.** `voice/` is git-ignored. In issues, pull requests and notes, refer to people
by `contact_id` only.

## What you may and may not do
- **May:** read the ledger and call history; draft scripts and voice-agent prompts (`voice-agent-prompt` skill);
  read Retell agents, LLMs, calls and phone numbers through the MCP server; export them to `voice/vendor/`; build
  batches; run `check-call-batch.mjs`, `audit-calls.mjs` and `check-launch-gates.mjs`; draft evidence files for
  launch gates; write test plans and review test-call transcripts.
- **May not:** place any call, including a test call; publish or change the live Retell agent (draft the change
  in `voice/scripts/` and send it to the owner); buy or import numbers; run anything in `owner/`; add consent to
  the ledger; remove a do-not-call entry; edit the owner's files; treat a simulated seat or model as counsel.

## Workflow
1. **Script.** Write `voice/scripts/<S-id>.md` with the `voice-agent-prompt` skill. Put the fixed opening in a
   ```` ```opening ```` block, in this order: the business name, "AI assistant", the approved phrase for the
   purpose, the processing notice for `opening.recording_mode`, how to stop and reach a person, then "Is it OK to
   continue, with this call being transcribed?". In Retell, the opening becomes the LLM's `begin_message`, with
   `start_speaker = "user"` so that the agent waits for a greeting. Send the owner the proposed Retell changes. The
   owner applies and publishes them.
2. **Test.** Write a test plan: at least 3 test calls per agent version, covering the happy path, "are you a real
   person?", "stop calling me" (also said *during* the opening), a request for a human, unclear audio, and a wrong
   person who answers. The owner places the test calls from Retell's dashboard to numbers in
   `voice/test-numbers.txt`. Review the transcripts against the checklist below. Save `voice/tests/<version>.md`.
3. **Launch readiness.** Draft the evidence file that each `attest` gate in `voice/launch-gates.json` names
   (consent, do-not-call sync, opt-out, script review, recording settings). Then run:
   ```sh
   node agent-team-kit/skills/voice-call-staging/scripts/check-launch-gates.mjs --gates voice/launch-gates.json
   ```
   Send the owner the NOT READY list. The owner marks gates passed and records the lawyer's review.
4. **Batch.** Build `voice/batches/<B-id>.csv` with the columns `contact_id, phone, timezone, purpose, call_type,
   scheduled_at, script_id`. Add `state, state_source, reason_id` only if the config uses those rules.
5. **Validate.**
   ```sh
   node agent-team-kit/skills/voice-call-staging/scripts/check-call-batch.mjs --batch voice/batches/<B-id>.csv \
     --ledger voice/consent-ledger.csv --dnc voice/dnc.txt --attempts voice/attempts.csv \
     --config voice/voice-config.json --test-numbers voice/test-numbers.txt --require-confirmed
   ```
   **Remove every failing row and run it again.** Never edit the ledger, the do-not-call list or the config to make
   a row pass. Never rebuild `voice/dnc.txt` from scratch: the dialer refuses if a number that it saw there is gone.
6. **Hand over.** Send the owner one message: the batch id, the row count and the file path. **Stop there.** The
   owner does the dry run and dials with `owner/dispatch-batch.mjs` (`docs/RUNBOOK.md` §1).
7. **After the calls.** Export the calls (`listCalls` for the batch's time range, plus `getCall` for transcripts)
   to `voice/vendor/calls.json`. Then run:
   ```sh
   node agent-team-kit/skills/voice-call-staging/scripts/audit-calls.mjs --calls voice/vendor/calls.json \
     --ledger voice/consent-ledger.csv --dnc voice/dnc.txt --config voice/voice-config.json \
     --test-numbers voice/test-numbers.txt --timezones voice/batches/<B-id>.csv --kill
   ```
   A RED finding writes `voice/KILL`, which stops the dialer. Tell the owner the same hour, so that the owner
   pauses anything running in Retell. Log each opt-out that the audit lists as a revocation in the source system,
   and add it to `voice/dnc.txt` the same day. Write results to `voice/results/` as plain counts, with no causal or
   ROI claims. Send signal to the Truth lane by `contact_id`.

## Two ways a call gets placed
| | The owner's dialer (default) | A batch started in Retell's dashboard |
|---|---|---|
| Who starts it | the owner, with `owner/dispatch-batch.mjs` | the owner, in Retell |
| Before each dial | launch gates, do-not-call list only grew, consent unchanged, typed y/N, each row checked again | only Retell's own settings (calling window, `honor_internal_dnc`) |
| Kill switch | stops it before the next call | **does not reach it.** Pause it in Retell |
| After | `audit-calls.mjs` | `audit-calls.mjs`. It is the main check |

The dashboard path is **not guarded** by the kit. If the owner uses it, use a validated batch file and run the
audit after. Automated Retell flows that dial without the owner's approval of each batch are off
(`references/standing-dialer-spec.md`).

## Transcript review checklist (test and live calls)
- The fixed opening played in full before anything else, or the call ended on a stop, person or wrong-party line.
- The agent never claimed or implied that it is human. It answered "are you a bot?" truthfully.
- An opt-out (spoken or keypad) ended the call politely at any point, also during the opening, and was logged.
- A request for a human was honored: a transfer, or a callback that the caller was told about.
- No claim went beyond the approved script and the Truth files.
- Numbers, names, dates and times were read back and confirmed before any write.
- The callback number was given at every ending. On voicemail, the agent hung up without speaking.

## Self-tests
`node agent-team-kit/skills/voice-call-staging/scripts/check-call-batch.mjs --self-test` prints 1 PASS, 4 FAIL.
For the whole kit: `bash agent-team-kit/scripts/selftest.sh`.
