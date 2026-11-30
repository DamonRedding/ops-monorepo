---
name: voice-call-staging
description: Prepare and check outbound AI voice calls placed through Retell AI (or another voice platform): the consent ledger, call scripts with a fixed opening, Retell agent settings, test calls to approved numbers, launch gates, batches validated by check-call-batch.mjs, the pilot design with a holdout, and the post-call audit of what Retell actually dialed. Use whenever work involves an AI voice agent calling real people, call lists, Retell configuration, launch readiness or call outcomes. Agents never dial contacts; the owner dispatches.
---

# Voice call staging (Retell)

A phone call to a real person can't be unsent, and in the US every AI-voice call carries consent and disclosure
duties, with penalties assessed per call. So this lane prepares and checks everything, and the owner dispatches.
Read `references/compliance.md` once per session before working on scripts or batches, and
`references/thresholds.md` before touching any number in `voice/voice-config.json`.

## How Retell is gated (read this first)
Retell's hosted MCP server has three tools: `list_api_endpoints`, `get_api_endpoint_schema`, and
`invoke_api_endpoint`, which can call **any** Retell endpoint the key allows: place a call, start a batch, publish
an agent, buy a number. So "which tools are enabled" can't keep an agent from dialing. Three things do:
1. **The key.** This lane's sessions use `RETELL_AGENT_API_KEY`, a Retell key with *Restrict permissions* on and
   **Call = No Access** (Phone, Agent, History = Read; Export, Testing = No Access). Retell itself refuses every
   phone, batch and web call made with it. Launch gate `G2-retell-key-scoped` records this.
2. **voice-guard** reads which endpoint `invoke_api_endpoint` is calling and allows only `get…`/`list…`.
3. **The audit.** `audit-calls.mjs` checks every call Retell actually placed, however it was placed.
If you can ever place a call, publish an agent or buy a number from this session, **stop and tell the owner: a gate
is broken.**

## Where things live
| File | Who writes it |
|---|---|
| `voice/consent-ledger.csv` · `voice/attempts.csv` · `voice/dnc.txt` (with `# synced: YYYY-MM-DD`) | the source system / sync job; this lane appends outcomes and opt-outs |
| `voice/scripts/<S-id>.md` (with a fixed ```` ```opening ```` block) · `voice/batches/<B-id>.csv` · `voice/tests/*.md` · `voice/evidence/*.md` · `voice/results/*.md` · `voice/vendor/{agent,llm,calls}.json` (read-only exports) | this lane |
| `voice/voice-config.json` · `voice/launch-gates.json` · `voice/pilot-design.md` · `voice/test-numbers.txt` · `voice/counsel/review.md` · `tools/gates.json` | **the owner only**, each signed (`<file>.sig`) with the owner's key; an edit invalidates the signature |
| the owner zone (`~/.config/agent-team-kit/<repo>/`): dispatcher, Retell adapter, dialing key, approvals | **the owner only**, outside the repo; sandboxed agent sessions can't read or write it |

**Personal data stays out of git.** The ledger, attempts, DNC list, batches, `voice/vendor/calls.json` and
`voice/results/` contain phone numbers. Add them to `.gitignore` (template lines below), keep them in the main
checkout's `voice/` (lane worktrees read them through a symlink: `ln -s ../../voice/data voice/data` or similar),
and refer to people by `contact_id` in issues, PRs and other lanes' notes.
```gitignore
voice/consent-ledger.csv
voice/attempts.csv
voice/dnc.txt
voice/batches/
voice/vendor/calls.json
voice/results/
```

## What this lane may and may not do
- **May:** read the ledger and call history; draft scripts and voice-agent prompts (`voice-agent-prompt` skill);
  read Retell agents, LLMs, calls and phone numbers through the MCP server; export them to `voice/vendor/`; build
  batches; run `check-call-batch.mjs`, `check-retell-parity.mjs`, `audit-calls.mjs`, `check-launch-gates.mjs` and
  `check-claims.mjs`; draft evidence files for launch gates; place **test calls only to numbers in
  `voice/test-numbers.txt`**, only in the test session (Codex `--profile voice-test`; Claude Code with the
  voice-test settings), with a person approving each call.
- **May not:** place a call or batch to anyone else; publish or change the live Retell agent (draft the change in
  `voice/scripts/` and send it to the owner); buy or import numbers; run anything in `owner/`; add consent to the
  ledger; remove a DNC entry; edit the owner-only files or their signatures; or treat a round-table seat as counsel.

## Workflow
1. **Script.** Write `voice/scripts/<S-id>.md` with the `voice-agent-prompt` skill. The fixed opening goes in a
   ```` ```opening ```` block: business name, "AI assistant", an approved purpose phrase from
   `opening.purpose_phrases`, the processing notice for `opening.recording_mode`, how to stop and reach a person,
   then "Is it OK to continue, with this call being transcribed?". In Retell it becomes the LLM's `begin_message`,
   with `start_speaker = "user"` so the agent waits for a greeting. Send the owner the proposed Retell changes; the
   owner applies and publishes them.
2. **Check Retell matches.** Export the published agent and its LLM (`getAgent`, `getRetellLlm`, read-only) to
   `voice/vendor/agent.json` and `voice/vendor/llm.json`, then run
   `node .agents/skills/voice-call-staging/scripts/check-retell-parity.mjs --agent voice/vendor/agent.json --llm voice/vendor/llm.json --config voice/voice-config.json`.
   It checks the approved agent and version, the opening word for word, waiting for the greeting, voicemail
   hang-up, call and silence caps, and data storage against the recording mode.
3. **Test.** At least 3 test calls per agent version, to approved numbers, covering: the happy path, "are you a
   real person?", "stop calling me" (also said *during* the opening), a request for a human, unclear audio, and a
   wrong person answering. Review transcripts against the checklist below; save `voice/tests/<version>.md`.
4. **Launch readiness.** Draft the evidence each `attest` gate in `voice/launch-gates.json` points at, export recent
   calls to `voice/vendor/calls.json`, and run `check-launch-gates.mjs --gates voice/launch-gates.json`. Send the
   owner the NOT READY list. The owner signs gates and records counsel's review (a named, licensed person).
5. **Batch.** Build `voice/batches/<B-id>.csv` (`contact_id, phone, timezone, purpose, call_type, scheduled_at,
   script_id`; plus `state, state_source, reason_id` if the config uses those rules). When unsure, `marketing`.
6. **Validate.** `node .agents/skills/voice-call-staging/scripts/check-call-batch.mjs --batch voice/batches/<B-id>.csv
   --ledger voice/consent-ledger.csv --dnc voice/dnc.txt --attempts voice/attempts.csv --config voice/voice-config.json
   --test-numbers voice/test-numbers.txt --pilot voice/pilot-design.md --require-confirmed`. **Remove every failing
   row and re-run.** Never edit the ledger, DNC list or config to make a row pass. Holdout-arm contacts fail by design.
7. **Hand over.** Send the owner one message: batch id, row count, file path. **Stop there.** The owner approves
   (`owner/approve-batch.mjs`, signed with their passphrase) and dispatches (`owner/dispatch-batch.mjs`, which
   places each call through Retell's `create-phone-call` with the pinned agent version, Retell's own DNC check and
   an idempotency key, re-checking every row at the moment of dialing).
8. **After the calls.** Export the calls (`listCalls` with the batch's time range, plus `getCall` for transcripts) to
   `voice/vendor/calls.json` and run
   `node .agents/skills/voice-call-staging/scripts/audit-calls.mjs --calls voice/vendor/calls.json --ledger voice/consent-ledger.csv --dnc voice/dnc.txt --config voice/voice-config.json --test-numbers voice/test-numbers.txt --timezones voice/batches/<B-id>.csv --kill`.
   A RED finding writes `voice/KILL` (which stops the dispatcher) and goes to the owner the same hour, to pause
   anything running in Retell. Log the opt-outs it lists as revocations in the source system and add them to
   `voice/dnc.txt` the same day. Results go to `voice/results/` as descriptive counts; `check-claims.mjs` fails
   causal or ROI claims until the holdout reaches its sample. Signal goes to the Truth lane by `contact_id`.

## Two ways a call gets placed, and what guards each
| | Owner dispatcher (default) | Batch or flow launched in Retell |
|---|---|---|
| Who starts it | the owner, `owner/dispatch-batch.mjs` | the owner in Retell's dashboard, or an automated Retell flow |
| Before each dial | signed approval, launch gates, every row re-checked against fresh files | Retell's own settings only (calling window, `honor_internal_dnc`) |
| After | `audit-calls.mjs` | `audit-calls.mjs`, run on a schedule; it's the main check |
| Status in v3 | enabled | a dashboard batch the owner launches is allowed (v2 did too), but use the validated batch file and run the audit after. **Automated flows that dial without the owner approving each batch are off until the owner decides (`references/standing-dialer-spec.md`).** |

## Transcript review checklist (test and live calls)
- The fixed opening played in full before anything else, or the call ended on a stop / person / wrong-party line.
- The agent never claimed or implied it's human, and answered "are you a bot?" truthfully.
- An opt-out (spoken or keypad) ended the call politely at any point, including during the opening, and was logged.
- A request for a human was honored (transfer, or a callback the caller was told about).
- No claim went beyond the approved script and the Truth files.
- Numbers, names, dates and times were read back and confirmed before any write.
- The callback number was given on every ending. Voicemail: hung up without speaking.

## Self-tests
`node scripts/check-call-batch.mjs --self-test` → 1 PASS, 4 FAIL. The whole kit: `agent-team-kit/scripts/selftest.sh`.
