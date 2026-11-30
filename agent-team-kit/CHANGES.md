# What changed, and why

## v3.1 re-scope: trust the agents, guard people and money

v3.0 fenced the agents in: signatures, a hidden owner zone, a runtime hook, a strict sandbox. v3.1 keeps only the
safeguards that stand between a mistake and a real person or money (dialing, sending, publishing, paying), and
drops what existed mainly to contain the agents.

- **Cut:** ssh signatures and `owner/sign.sh`, signed batch approvals (`owner/approve-batch.mjs`) and their hash
  binding, `allowed_signers`, the hidden owner zone and `owner/init.sh`, the `voice-guard` hook, and the linter
  rules that policed agents (strict sandbox, hidden owner zone, Codex network off, unlisted servers, hook paths).
  The Retell settings parity check is cut.
- **Kept in your dialer** (`owner/dispatch-batch.mjs`): the re-check of every row at the moment of dialing, the kill
  switch, idempotency, and reserving the attempt before dialing. **Added:** the DNC list may only grow (the dialer
  unions `voice/dnc.txt` into an append-only copy outside the repo, `~/.voice-dialer/dnc-seen.txt` or
  `$VOICE_DIALER_HOME`, and refuses if a number goes missing); the batch's consent rows may not change after the
  dialer first sees the batch, except to gain revocations; and a typed y/N before a live run (default No; without
  a terminal only `DIALER_CONFIRM=yes` confirms).
- **The dialing key** (Retell, Call = Edit) is read only from `RETELL_DIAL_KEY` in the environment of the one
  dispatch command, e.g. `op run -- node owner/dispatch-batch.mjs …`, never from a file. Or launch the validated
  batch from Retell's batch UI.
- **Deny rules instead of a hook:** `adapters/claude-code/settings.json.example` denies the Gmail send/reply/forward
  and Twenty send_email/send_campaign/send_campaign_test tools; `adapters/codex/config.toml.example` turns them off
  with per-server `disabled_tools`. `scripts/check-tool-gates.mjs` now does one job: every R2/R3 tool in
  `tools/gates.json` is denied in the configs you pass (`--claude`, `--codex`).
- **Voice workflow:** the batch validator and the AI-disclosure opening lint are unchanged in what they protect
  (the pilot holdout check is gone from the validator). Launch gates are trimmed to the consent, disclosure and
  opt-out ones. `audit-calls.mjs` stays, without a launch gate.
- **Parked** (kept for the maintainer, not exported): the pilot design with its holdout and the claims guard, the
  round-table runner (`lane-roundtable`, `roundtable.mjs`, the Claude Workflow), the mutation check, the
  end-to-end tests and the stub voice MCP server, the voice blueprint reference, and the v3 merge record.
- **Tests:** the dialer, validator, launch-gate, audit, adapter and tool-gate tests remain; `scripts/selftest.sh`
  runs skills frontmatter, the tests, config deny-coverage and the validator self-test.

## v3.0 (still true unless the entry above says otherwise)

- **Retell AI.** Retell's hosted MCP server has one tool, `invoke_api_endpoint`, that can call any endpoint, so tool
  names can't gate it. The gate is a **scoped Retell key** for agent sessions (Call = No Access: Retell refuses
  every call), plus a **post-call audit** (`audit-calls.mjs`) of every call Retell actually placed, however it was
  placed, wired to the kill switch. Your dialer places calls through `create-phone-call` with the pinned agent
  version, Retell's `honor_internal_dnc`, an idempotency key and correlation metadata (`assets/retell-adapter.mjs`).
  Automated Retell flows that dial without per-batch approval stay off (`references/standing-dialer-spec.md`).
- **Codex details corrected from source.** `codex --profile voice-test` layers `$CODEX_HOME/voice-test.config.toml`
  over the user config; the project's `.codex/config.toml` outranks that profile, so the test server is a
  separately named server that exists only in the profile file. Approval modes: `prompt` always asks, `approve`
  never asks, and the default `auto` follows the vendor's own annotations. Marked **[source]** in
  `adapters/codex/SETUP.md`.
- **v2's validator matched to v2's rules (all tightenings).** One revocation blocks a number even if another
  consent row exists (unless re-consented later); consent must match the `contact_id` and carry source, evidence
  and timestamp; a backdated `scheduled_at` no longer hides recent attempts; a missing DNC file is an error, and
  the list must record its sync date; `config.now` is ignored on the CLI. v2's numbers are a floor (looser needs
  counsel) and nothing widens the window past 08:00-21:00; test numbers can't be in a real batch. v2's self-test
  result is unchanged.
- **Provenance on every threshold** (`references/thresholds.md`): `law` (a pointer), `counsel-confirmed`,
  `pilot-default`, `table-addition`. Only counsel-confirmed counts, and the dialer refuses until every rule in
  force is counsel-confirmed. Counsel reviews must name a licensed person and cover the current config hash;
  simulated seats, agents and models are refused as signers.
- **The opening** is a fixed block, linted: v2's elements in v2's order, plus how to stop and reach a person, a
  question to continue that names the processing, an approved non-sensitive purpose phrase, a callback number on
  every ending, and a silent hang-up on voicemail. Other orders ship disabled (`references/opening-profiles.md`).
- **Decisions: dissent enforced.** `check-decisions.mjs`: unique ids, a recorded dissent on every entry, a
  "Reopen if" on every final one, and no simulated input presented as counsel.

## Carried over from v2 unchanged
The lane model and charters · recorded dissent · author by owner · verified on disk · two-axis prioritization ·
honest tags · start gates · held roles · one worktree per session with the lead as sole git operator · the
compliance stance in `references/compliance.md` (v3 only adds tightenings and questions for counsel).

## Sources
v2's sources (OpenAI Codex docs and GPT-5.5/5.6 prompting guidance; Anthropic prompting and multi-agent
engineering posts; the Agent Skills spec; FCC rulings; EU AI Act Art. 50; state surveys), plus the openai/codex
source (config loader, MCP tool filter, MCP approval modes, `exec` CLI), read November 2026.
