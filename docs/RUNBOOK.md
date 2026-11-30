# Runbook

One page for the operator. Run every command from the repo root, in your own terminal. Never run the dialer
inside an agent session.

## 1. Dispatch a batch
Prerequisites: launch gates READY, a staged batch in `voice/batches/<B-id>.csv`, and your dialing key in your
password manager. The dialing key is a Retell key with Call = Edit. It never goes in the repo, a shell profile,
AI Studio or the app.

0. Run from an up-to-date `main`: `git checkout main && git pull`. Then run `git log -1 -- agent-team-kit/owner`.
   If it shows a change you did not expect, stop. Do not dispatch.
1. Validate the batch:
   ```sh
   node agent-team-kit/skills/voice-call-staging/scripts/check-call-batch.mjs --batch voice/batches/B-007.csv \
     --ledger voice/consent-ledger.csv --dnc voice/dnc.txt --attempts voice/attempts.csv \
     --config voice/voice-config.json --test-numbers voice/test-numbers.txt --require-confirmed
   ```
   Every row must pass. Remove each failing row and run the validator again. Never edit the consent ledger, the
   DNC list or the config to make a row pass.
2. Do a dry run. It checks every row and dials nobody. It needs no key:
   ```sh
   node agent-team-kit/owner/dispatch-batch.mjs --root . --batch B-007
   ```
3. Dial. The dialer reads the dialing key only from the env var `RETELL_DIAL_KEY`, never from a file. Inject it
   for this one command only:
   ```sh
   op run -- node agent-team-kit/owner/dispatch-batch.mjs --root . --batch B-007 --live
   ```
   Set `RETELL_DIAL_KEY` to an `op://<vault>/<item>/credential` reference, in that command's environment or in an
   env file outside the repo (`op run --env-file=<file> -- ...`). Without the key, a live run refuses.
   Retell settings (agent, version, from number) come from the `retell` block in `voice/voice-config.json`.
4. The dialer asks `Place <N> real call(s) from B-007 now? [y/N]`. The default is No. Type `y` or `yes` to dial.
   Any other answer stops it, and nothing is dialed. Without a terminal, only `DIALER_CONFIRM=yes` confirms.
5. The dialer re-checks every row at dial time. It refuses if a number from its DNC copy is missing from the live
   DNC list. It skips a row that fails, and it checks the kill switch before every call.

The dialer keeps its state outside the repo, in `$VOICE_DIALER_HOME` (default `~/.voice-dialer/`):
- `dnc-seen.txt`: the append-only DNC copy.
- `batches/<id>-<hash>.json`: the batch's consent rows, recorded the first time the dialer sees the batch.
- `dispatch-log.jsonl`: the log that stops a second call to the same contact in a batch.

## 2. Deny rules for agents
The rules that stop agents from dialing, sending, publishing or paying live in your user-level settings:
`~/.claude/settings.json` (Claude Code) and `~/.codex/config.toml` (Codex). The kit ships them as examples only.
Copy them into those files once. An AI Studio sync cannot reach them there. Do not rely on repo settings.

## 3. Kill switch
- **Engage:** `echo "reason" > voice/KILL`. Or create `~/.voice-dialer/KILL` (the state dir). For one command
  only, set `VOICE_KILL=1`. Any one of the three stops the dialer.
- **Check:** `ls voice/KILL ~/.voice-dialer/KILL`. The console's gates view shows `voice/KILL`.
- **Effect:** the dialer checks the switch before every call and stops mid-run.
- **Pause Retell too:** if a batch runs from Retell's dashboard, pause it there. The file does not reach Retell.
- **Release:** review what happened first. Then remove the file you created.

## 4. Post-call audit
Export the placed calls from Retell to `voice/vendor/calls.json`. Then run:
```sh
node agent-team-kit/skills/voice-call-staging/scripts/audit-calls.mjs --calls voice/vendor/calls.json \
  --ledger voice/consent-ledger.csv --dnc voice/dnc.txt --config voice/voice-config.json --kill
```
Exit 0 means no RED finding. Exit 1 means at least one RED finding. With `--kill`, a RED finding also writes
`voice/KILL`. Run the audit after every batch, including batches you start in Retell's dashboard.

## 5. AI Studio sync loop
- AI Studio pushes to the `ai-studio` branch. That branch is not protected.
- `main` is protected. Changes reach `main` only by pull request with green CI.

1. In AI Studio, select **Sync to GitHub**. The push replaces the `ai-studio` branch.
2. On GitHub, open a pull request from `ai-studio` to `main`.
3. Wait for CI. Read the diff for anything near Retell, keys or `process.env`.
4. Merge when CI is green.

If GitHub has changes that AI Studio does not have, AI Studio shows "There are changes in both". Pull first
(Step 1), then push (Step 2). Push stays disabled until you pull.

Conflicts resolve one whole file at a time. You keep AI Studio's version or GitHub's version. There is no line
merge. Before you resolve a conflict, download the project ZIP from AI Studio as a backup.

If a push fails with "Request contains an invalid argument", AI Studio is pushing to a protected branch. Check
that the link targets `ai-studio`.

## 6. Export
```sh
scripts/build-export.sh
```
The script writes a clean copy of the repo without your personal files, call data or maintainer records. Read
its output for the export path. Check the copy with `grep` for your name and email before you share it.
