# What changed from v2, and why

v2 rebuilt the kit for Codex, added the Voice lane, and moved enforcement out of prose. v3 merges v2 with a
simulated expert round table on outbound AI voice agents (`reference/voice-blueprint/`), and: **targets Retell AI**
(its hosted MCP server), **puts the owner's trust anchor out of agents' reach** (an owner zone and signatures),
**proves the gates work** (tests, a mutation check, a red-team review, an end-to-end run), **closes the gaps where
v2's code was looser than v2's own rules**, and turns the round table into a **reusable heavyweight debate mode**.
Each decision, its reasoning and the dissent are in `merge/decisions.md` (MERGE-001 … MERGE-021).

## 0. Retell AI (MERGE-020)
- Retell's hosted MCP server has one tool, `invoke_api_endpoint`, that can call any endpoint, so tool names can't
  gate it. The gates are: a **scoped Retell key** for agent sessions (Call = No Access: Retell refuses every call),
  an **endpoint allow-list** in voice-guard (`get…`/`list…` only; test calls only to listed numbers in the test
  session), a **settings parity check** (`check-retell-parity.mjs`: approved published agent version, opening as
  `begin_message`, `start_speaker = user`, voicemail hang-up, caps, data storage), and a **post-call audit**
  (`audit-calls.mjs`) of every call Retell actually placed, however it was placed, wired to the kill switch.
- The owner's dispatcher places calls through `create-phone-call` with the pinned agent version, Retell's
  `honor_internal_dnc`, an idempotency key and correlation metadata (`assets/retell-adapter.mjs`).
- Automated Retell flows that dial without per-batch approval stay off pending the maintainer's decision (MERGE-021).

## 0a. The owner zone and signatures (MERGE-018, after a red-team review)
- The dispatcher, approver, adapter, hook and keys live outside the repo (`owner/init.sh`); every owner-only file in
  the repo is signed with the owner's passphrase-protected ssh key; approvals bind the adapter and snapshots of the
  DNC list and the ledger. Lane sessions must be sandboxed (Codex `workspace-write`, network off; Claude Code sandbox
  in strict mode with the owner zone hidden), and the linter enforces it.

## 1. The gates are tested, not just configured
- **Machine-readable gate manifest** (`core/gates.template.json` → `tools/gates.json`): exact tool names per
  MCP server and risk tier, the dialing-credential variable names, owner-only paths, and shell patterns to block.
- **Config linter** (`scripts/check-tool-gates.mjs`) for Codex project and profile configs and Claude Code
  settings. It applies Codex's real filter and approval semantics (read from the openai/codex source): an
  `enabled_tools` allow-list is required on any server with dangerous tools; `approval_mode = "approve"` on
  anything but reads is RED; `approval_policy = "never"` is RED; the test server may not appear in the project
  config; the owner's dialing key may not appear in any agent session's environment.
- **Runtime hook** (`scripts/voice-guard.mjs`) for both tools: blocks R2/R3 tools, unknown tools on a gated
  server, test calls to unlisted numbers, and the owner's dialer in the shell; fails closed when it can't read
  its manifest. It's the second line: Codex hooks fail open on timeouts and errors.
- **Proof:** 137 offline tests (`node --test tests/*.test.mjs`); a mutation check (`tests/mutation.mjs`) that
  removes each of 55 gates and confirms a test fails; an end-to-end run in real Claude Code against a
  Retell-shaped stub MCP server (`tests/e2e/claude-gates.mjs`, result in `merge/evidence/`), with a control run
  showing the test can fail; two independent reviews (a red team and an adopter walkthrough) whose findings are now
  regression tests; and step-by-step Codex instructions (`tests/e2e/codex-gates.md`) for the run this kit couldn't do itself.
- **`scripts/selftest.sh`** runs all of the offline checks in one command.

## 2. Codex details corrected from source
- Profiles: `codex --profile voice-test` layers `$CODEX_HOME/voice-test.config.toml` over the user config. v2's
  nested `[profiles.voice-test.mcp_servers…]` example was the wrong shape.
- Precedence: the project's `.codex/config.toml` outranks that profile, so the test server is a separately named
  `voice_test` server that exists only in the profile file.
- Approval modes: `prompt` always asks, `approve` never asks, and the default `auto` follows the vendor's own
  read-only annotations. The stub server mislabels a dial tool as read-only to test exactly this.
- Hooks fail open except on exit 2, and may need to be trusted. Skills: `.agents/skills` between the project root
  and the working directory. All marked **[source]** in `adapters/codex/SETUP.md`.

## 3. Dialing: still only the owner, now through one hardened command
- `owner/dispatch-batch.mjs`, run from the owner zone, refuses in an agent session or from inside the repo; honours
  a kill switch, including mid-run; verifies owner signatures, then the signed approval's hashes of the batch,
  config, launch gates, scripts, adapter and DNC/ledger snapshots; requires READY launch gates and
  counsel-confirmed thresholds; re-checks every row against fresh files at the moment of each dial; reserves the
  attempt first; is idempotent; and defaults to a dry run. Approvals come from `owner/approve-batch.mjs`.
- A standing-approval production dialer (for speed-to-lead) was considered and **not built**: it would weaken
  v2's per-batch approval. Its spec ships disabled (`references/standing-dialer-spec.md`) as an owner decision.

## 4. v2's validator matched to v2's rules (all tightenings)
Found by the merge round table, fixed with regression tests: one revocation now blocks a number even if another
consent row exists (unless re-consented later); consent must match the `contact_id` and carry source, evidence
and timestamp; a backdated `scheduled_at` no longer hides recent attempts; a missing DNC file is an error, and
the list must record its sync date; `config.now` is ignored on the CLI. New: v2's numbers are a floor (looser
needs counsel) and nothing widens the window past 08:00-21:00; test numbers can't be in a real batch; holdout
contacts can't be in an AI batch. v2's self-test result is unchanged.

## 5. Launch gates, provenance and proof
- **Launch gates** (`assets/launch-gates.template.json`, `check-launch-gates.mjs`): 22 go/no-go gates drawn from
  v2, the blueprint and Retell's settings, each with its provenance; 8 run built-in checks (never commands from the
  file), 14 need a named signer, a date and an evidence file, and the owner signs the whole file. Counsel reviews must name a licensed person and cover the current
  config hash; simulated seats, agents and models are refused as signers.
- **Provenance on every threshold** (`references/thresholds.md`): `law` (a pointer), `counsel-confirmed`,
  `pilot-default`, `table-addition`. Only counsel-confirmed counts.
- **The opening** is a fixed block, linted: v2's elements in v2's order, plus how to stop and reach a person, a
  question to continue that names the processing, an approved non-sensitive purpose phrase, a callback number on
  every ending, and a silent hang-up on voicemail. Other orders ship disabled (`references/opening-profiles.md`).
- **Pilot design with a holdout** and a **claims guard** (`check-claims.mjs`): the pilot's label (DESCRIPTIVE or
  POWERED) is computed from its volume; CI fails causal or ROI claims before the holdout reaches its sample, and
  compliance claims that don't cite counsel's review.
- What the blueprint proposed beyond this is in `references/scale-later.md`, each item with its replacement.

## 6. Round tables as a reusable mode
- `skills/lane-roundtable` + `scripts/roundtable.mjs` (runners: `codex`, `claude`, `mock`) + a Claude Code
  Workflow version. Six phases: blind positions, chair draft, cross-examination, an **independent fidelity
  check** (new), the ruling, and a **mechanical check** (new) that every blocker and flag was resolved and every
  quoted snippet exists in the evidence. Seats run read-only; every ruling opens by saying seats are simulated.
- The first round table's 51 flags and 13 blockers were audited: all resolved (`merge/fidelity-audit.md`).

## 7. Decisions: dissent enforced
`check-decisions.mjs` replaces `check-decision-numbers.mjs`: unique ids, plus a recorded dissent on every entry,
a "Reopen if" on every final one, and no simulated input presented as counsel.

## Carried over from v2 unchanged
The lane model and charters · recorded dissent · author by owner · verified on disk · two-axis prioritization ·
honest tags · start gates · held roles · one worktree per session with the lead as sole git operator · the
compliance stance in `references/compliance.md` (v3 only adds tightenings and questions for counsel).

## Sources
v2's sources (OpenAI Codex docs and GPT-5.5/5.6 prompting guidance; Anthropic prompting and multi-agent
engineering posts; the Agent Skills spec; FCC rulings; EU AI Act Art. 50; state surveys), plus: the openai/codex
source (config loader, MCP tool filter, MCP approval modes, hooks, `exec` CLI), read November 2026; and the
catalog in `reference/voice-blueprint/sources.psv`.
