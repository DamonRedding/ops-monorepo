# Voice ops

## Start here

1. **What this is.** Your coding agent (Codex) prepares appointment reminders and call-backs for Retell AI.
   Only you place a real call, from your own terminal, after you type `y`.

2. **Run the checks.** You need Node 24. This folder already is your repo, so you copy nothing. Run these
   commands from this folder:
   ```bash
   node --test tools/tests/*.test.mjs
   node --test "app/server/**/*.test.ts"
   node tools/check-app-boundary.mjs .
   bash agent-team-kit/scripts/selftest.sh
   ```
   No command may report a failure. The last command prints `SELFTEST PASSED`.

3. **Set your policies.** Run `node agent-team-kit/scripts/setup.mjs`. It asks about calling hours, attempt
   limits, call purposes and consent. It explains each choice and what it causes. It refuses any value that is
   looser than the safety floor. It also asks for your Retell agent. Nothing is saved until you review it and
   type `y`. Then it writes `voice/voice-config.json`, creates empty data files for your own consent records and
   do-not-call list, and creates your launch gates and lawyer-review template. It ends with your next steps to
   READY. To change a policy later, run it again. Each policy is explained once, in
   [`agent-team-kit/policies/POLICIES.md`](agent-team-kit/policies/POLICIES.md).

4. **Block send and dial tools for Codex.** Make two Retell keys (Retell → Settings → API Keys → Restrict
   permissions):
   - `RETELL_READ_KEY`: Agent = Read, Call = No Access. Codex and the console use it. Retell refuses every
     call made with it.
   - `RETELL_DIAL_KEY`: Call = Edit. Keep it in your password manager only. Only the dispatch command gets it.

   Copy the settings from `agent-team-kit/adapters/codex/config.toml.example` into your user-level file
   `~/.codex/config.toml`. Do not create a `.codex/config.toml` in this repo. Then check the file:
   ```bash
   node agent-team-kit/scripts/check-tool-gates.mjs --gates tools/gates.json --codex ~/.codex/config.toml
   ```
   It must print PASS. The details are in
   [`agent-team-kit/adapters/codex/SETUP.md`](agent-team-kit/adapters/codex/SETUP.md).

5. **Stage and check a batch.** Ask Codex to build a batch with the `voice-call-staging` skill
   ([`SKILL.md`](agent-team-kit/skills/voice-call-staging/SKILL.md)). Then check it yourself with the validator
   ([`docs/RUNBOOK.md` §1](docs/RUNBOOK.md#1-dispatch-a-batch)). Every row must pass. Remove each failing row.
   Never edit the consent ledger, the do-not-call list or the config to make a row pass.

6. **What needs your approval before a real call.** The dialer refuses until all four are done:
   - **A lawyer confirms each rule in writing.** A licensed lawyer confirms every rule in
     `voice/voice-config.json` and signs `voice/counsel/review.md`. Any rule change voids that review, so the
     lawyer confirms again after each change.
   - **Launch gates.** You mark each gate passed. `check-launch-gates.mjs` must print READY.
   - **The dry run.** It checks every row and dials nobody.
   - **The typed y/N.** The default is No. Only `y` or `yes` places the calls.

   The commands for each step are in [`docs/RUNBOOK.md`](docs/RUNBOOK.md).

## Stop everything

```bash
echo "reason" > voice/KILL
```

The dialer checks this file before every call and stops. **It does not stop a batch that you start in Retell's
dashboard.** Pause or cancel that batch in Retell. Then run the post-call audit
([`docs/RUNBOOK.md` §4](docs/RUNBOOK.md#4-post-call-audit)). To release the switch, read the audit first, then
delete `voice/KILL`.

## What's here

| Path | What it is |
|---|---|
| `agent-team-kit/` | The kit: policies, the call-staging skill, the validator, launch gates, the post-call audit and your dialer |
| `voice/` | Your real call data and policies. Git-ignored, never committed |
| `app/` | A read-only console: `cd app && npm install && npm run dev`, then open http://localhost:3000. It shows demo data until the server has `RETELL_READ_KEY`. It never dials, sends, publishes or pays |
| `docs/RUNBOOK.md` | Every operator command: dispatch, kill switch, audit |
| `AGENTS.md` | The rules every coding agent follows in this repo |

Maintainers: the Google AI Studio sync loop and the clean export are in `docs/RUNBOOK.md` §5 and §6.
