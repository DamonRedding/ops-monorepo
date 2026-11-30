# Runbook

The operator's commands. Run every command from the repo root, in your own terminal. Never run the dialer inside
a Codex session. What must be true before the first real call is in the root `README.md`, step 6.

## 1. Dispatch a batch
You need three things first: a staged batch in `voice/batches/<B-id>.csv`, launch gates READY, and
`RETELL_DIAL_KEY` in your password manager. `RETELL_DIAL_KEY` is a Retell key with Call = Edit. Never put it in
the repo, a shell profile, AI Studio or the app.

0. Update `main`: `git checkout main && git pull`. Then run `git log -1 -- agent-team-kit/owner`. If it shows a
   change that you did not expect, stop. Do not dispatch.
1. Check the launch gates:
   ```sh
   node agent-team-kit/skills/voice-call-staging/scripts/check-launch-gates.mjs --gates voice/launch-gates.json
   ```
   It must print READY. If it does not, it lists each open gate. The gate's `evidence` and `counsel_review`
   paths in `voice/launch-gates.json` name the files that the gate needs.
2. Validate the batch:
   ```sh
   node agent-team-kit/skills/voice-call-staging/scripts/check-call-batch.mjs --batch voice/batches/B-007.csv \
     --ledger voice/consent-ledger.csv --dnc voice/dnc.txt --attempts voice/attempts.csv \
     --config voice/voice-config.json --test-numbers voice/test-numbers.txt --require-confirmed
   ```
   Every row must pass. Remove each failing row and run the validator again. Never edit the consent ledger, the
   do-not-call list or the config to make a row pass. With `--require-confirmed`, the validator also fails while
   any rule has no lawyer confirmation.

   The example files fail on purpose. 4 of the 5 rows fail, and no example rule has a lawyer confirmation. A
   FAIL on the examples is not your mistake.
3. Do a dry run. It checks every row and dials nobody. It needs no key:
   ```sh
   node agent-team-kit/owner/dispatch-batch.mjs --root . --batch B-007
   ```
4. Dial. The dialer reads `RETELL_DIAL_KEY` only from the environment, never from a file. Give it the key for
   this one command only:
   ```sh
   op run -- node agent-team-kit/owner/dispatch-batch.mjs --root . --batch B-007 --live
   ```
   Set `RETELL_DIAL_KEY` to an `op://<vault>/<item>/credential` reference. Put it in that command's environment
   or in an env file outside the repo (`op run --env-file=<file> -- ...`). Without the key, a live run refuses.
   The agent, its version and the from number come from the `retell` block in `voice/voice-config.json`.
5. The dialer asks `Place <N> real call(s) from B-007 now? [y/N]`. The default is No. Type `y` or `yes` to dial.
   Any other answer stops it, and nothing is dialed.
6. The dialer checks every row again at dial time. It refuses if a number that it saw on the do-not-call list is
   now missing from the list. It skips a row that fails. It checks the kill switch before every call.

The dialer keeps its state outside the repo, in `$VOICE_DIALER_HOME` (default `~/.voice-dialer/`):
- `dnc-seen.txt`: its append-only copy of the do-not-call list.
- `batches/<id>-<hash>.json`: the batch's consent rows, recorded the first time the dialer sees the batch.
- `dispatch-log.jsonl`: the log that stops a second call to the same contact in a batch.

## 2. Block send and dial tools for agents
The rules that stop Codex from dialing, sending, publishing or paying live in one file: your user-level
`~/.codex/config.toml`. Copy them from `agent-team-kit/adapters/codex/config.toml.example`. Do not use a repo
`.codex/config.toml`: a sync or an agent can change files in the repo. Check the file:
```sh
node agent-team-kit/scripts/check-tool-gates.mjs --gates tools/gates.json --codex ~/.codex/config.toml
```
It must print PASS. If you also use Claude Code, the same rules go in `~/.claude/settings.json`
(`agent-team-kit/adapters/claude-code/SETUP.md`).

## 3. Kill switch
- **Engage:** `echo "reason" > voice/KILL`. Two other switches do the same: the file `~/.voice-dialer/KILL`, or
  `VOICE_KILL=1` for one command.
- **Check:** `ls voice/KILL ~/.voice-dialer/KILL`. The console's gates view also shows `voice/KILL`.
- **Effect:** the dialer checks the switch before every call and stops in the middle of a run.
- **Retell's dashboard is not covered.** The switch cannot reach a batch that you start in Retell's dashboard.
  Pause or cancel that batch in Retell.
- **Release:** find out what happened first (§4). Then delete the file that you created.

## 4. Post-call audit
Export the placed calls from Retell to `voice/vendor/calls.json`. Then run:
```sh
node agent-team-kit/skills/voice-call-staging/scripts/audit-calls.mjs --calls voice/vendor/calls.json \
  --ledger voice/consent-ledger.csv --dnc voice/dnc.txt --config voice/voice-config.json --kill
```
Exit 0 means no RED finding. Exit 1 means at least one RED finding. With `--kill`, a RED finding also writes
`voice/KILL`. When that happens, pause anything that is still running in Retell. Run the audit after every batch,
also after batches that you start in Retell's dashboard.

## 5. AI Studio sync loop (maintainers)
- AI Studio pushes to the `ai-studio` branch. That branch is not protected.
- `main` is protected. Changes reach `main` only by pull request with green CI.

1. In AI Studio, select **Sync to GitHub**. The push replaces the `ai-studio` branch.
2. On GitHub, open a pull request from `ai-studio` to `main`.
3. Wait for CI. Read the diff for anything near Retell, keys or `process.env`.
4. Merge when CI is green.

If GitHub has changes that AI Studio does not have, AI Studio shows "There are changes in both". Pull first,
then push. Push stays disabled until you pull.

Conflicts resolve one whole file at a time. You keep AI Studio's version or GitHub's version. There is no line
merge. Before you resolve a conflict, download the project ZIP from AI Studio as a backup.

If a push fails with "Request contains an invalid argument", AI Studio is pushing to a protected branch. Check
that the link targets `ai-studio`.

## 6. Export (maintainers)
```sh
scripts/build-export.sh
```
The script writes a clean copy of the repo without personal files, call data or maintainer records. Read its
output for the export path. Search the copy with `grep` for your name and email before you share it.
