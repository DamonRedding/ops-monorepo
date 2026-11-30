# Merge decisions: kit v2 + the voice round table → kit v3

> How v3 was put together, one decision per entry, each with its reasoning, the dissent, and what would reopen
> it. This log is checked by the same CI gate the kit gives you (`scripts/check-decisions.mjs --prefixes MERGE`).
> "The maintainer" is the person who commissioned the merge. Round-table seats are simulated and never counsel.
> Inputs: kit v2 (README, CHANGES, skills, adapters, scripts), the first voice round table
> (`reference/voice-blueprint/`), a fidelity audit of that round table, and a second, merge-specific round table
> (three seats: compliance reviewer, voice reliability engineer, solo adopter in Codex).

---

## MERGE-001 — Kit v2 is the base, and its compliance stance is the floor

**Status:** final

**Decision:** v3 starts from kit v2's structure (lanes, charters, skills, adapters, launch prompts) and keeps
every v2 rule. The blueprint contributes only additions that tighten, plus documented options that are disabled.
Anything that would loosen a v2 gate or change v2's compliance stance went to the maintainer as a decision
(MERGE-008, MERGE-011), not adopted.

**Why:** v2 was built for this adopter (Codex-first, solo, voice-heavy) and already encodes the safety
invariants. The blueprint was written for a team running a production speed-to-lead dialer; most of it
over-builds a one-person pilot (MERGE-014).

**Alternatives considered:** blueprint-first with v2 as the tool layer (rejected: it would import ~150 gates and
thresholds with no evidence behind most of them); a fresh design (rejected: loses v2's tested shape).

**Dissent:** The adopter seat argued the blueprint's "merged" opening order should become the long-run default
(MERGE-011); held as an owner decision, not adopted.

**Reopen if:** the adopter's project grows to staff, several campaigns or more than about 30 dials a day
(the reopen triggers in `skills/voice-call-staging/references/scale-later.md`).

---

## MERGE-002 — Where the kit lives and how it's exported

**Status:** final

**Decision:** The merged kit is a new private git repo with no remote. `maintainer/build-export.sh` rebuilds a
clean export in `dist/` with one command: it runs every check, copies only the files in the export manifest,
runs a redaction scan against a private denylist that is not itself exported, and writes a hash manifest. The
maintainer's private material (`.private/`, `maintainer/`, `merge/work/`) never enters the export.

**Why:** "re-exportable whenever either side improves" needs a repeatable build, and "nothing from my private
work" needs a mechanical scan, not a promise. `maintainer/upstream-diff.mjs` shows which v2 or round-table
files changed since this merge, so a re-merge knows what to revisit.

**Alternatives considered:** exporting by hand-copying (rejected: not repeatable); keeping the denylist inside
the scan script (rejected: the script would itself contain the private terms).

**Dissent:** Dissent solicited from the reliability-engineer seat's general position (prefer automation over
process); here is why it did not hold: pushing the export to a remote was out of scope without the maintainer's
explicit go-ahead, so the build stops at a local `dist/`.

**Reopen if:** the maintainer names a private remote to push to.

---

## MERGE-003 — Codex details confirmed from source, not by running Codex

**Status:** final

**Decision:** The three Codex details v2 left unconfirmed were checked against the openai/codex source (Nov 2026)
and the adapter was corrected:
1. `--profile NAME` layers `$CODEX_HOME/NAME.config.toml` over the user config. v2's nested
   `[profiles.voice-test.mcp_servers…]` example was the wrong shape.
2. The project `.codex/config.toml` outranks that profile, so a profile can't loosen the project config. The
   test-call server therefore has its own name (`voice_test`) and lives only in the profile file.
3. Per-tool `approval_mode`: `prompt` always asks; `approve` never asks; the default `auto` decides from the
   vendor server's own read-only annotations. So R2 tools must say `prompt` explicitly and R3 tools must be
   absent; the stub server deliberately mislabels a dial tool as read-only to test this.
Also: `enabled_tools` is an allow-list applied before `disabled_tools`; `approval_policy = "never"`
auto-approves MCP prompts under full access; hooks fail OPEN on a timeout or any exit other than 2 and may need
to be trusted; skills live in `.agents/skills` between the project root and the working directory.

**Why:** these decide whether the Codex gates actually hold. The maintainer asked that Codex not be installed,
so runtime confirmation is left to the adopter (`tests/e2e/codex-gates.md`).

**Alternatives considered:** keep v2's text and a "check your version" note (rejected: the profile example
would silently not apply); install Codex in a scratch folder (declined by the maintainer).

**Dissent:** The reliability-engineer seat holds that a gate verified only from source is not verified. Recorded
as `[UNVERIFIED at runtime]` in `adapters/codex/SETUP.md` and in the final report.

**Reopen if:** a Codex release changes the config loader, the tool filter or the approval modes, or the
adopter's `tests/e2e/codex-gates.md` run disagrees with this entry.

---

## MERGE-004 — Gates are enforced three ways, and shown to work

**Status:** final

**Decision:** Each dangerous capability is gated by (1) tool configuration (Codex allow-list; Claude Code
`permissions.deny`), linted against a machine-readable manifest `tools/gates.json` by
`scripts/check-tool-gates.mjs`; (2) a PreToolUse hook, `voice-guard.mjs`, for both tools, as a second line;
(3) credential separation: the owner's dialing key exists only in the owner zone (MERGE-018), and the linter fails
if it appears in any agent session's MCP environment. For Retell, the vendor key's own permissions are the first
line (MERGE-020). Current counts are in CHANGES.md. Proof: an offline test suite; a mutation check that disables each
gate in turn and confirms a test fails every time; and an end-to-end run in real Claude Code against a stub
voice MCP server (`merge/evidence/e2e-claude-gates.json`): with the kit's config no dial or publish reached the
stub; with only the hook none did either; with neither, all three did, which shows the test can fail.

**Why:** v2 said "test that it prompts before you rely on it"; v3 ships the tests. A rule in a prompt guides; a
removed tool, a hook and a missing credential stop.

**Alternatives considered:** an in-process fake client only (the merge round table's 2-1 preference). Kept for
the dispatcher tests, and added the MCP stub as well, because only a real agent session against a server shows
the tool-config gate working.

**Dissent:** The engineer seat wanted the HTTP/MCP boundary tested, the other two the in-process fake; both
exist, so the dissent is moot. Standing: Codex's runtime behaviour is unverified here (MERGE-003).

**Reopen if:** a vendor's MCP server exposes tools the manifest doesn't list (voice-guard blocks unknown tools
on gated servers, but the manifest must be updated), or an agent tool changes how deny rules or hooks work.

---

## MERGE-005 — Who dials: the owner, through one hardened command

**Status:** final

**Decision:** Agent sessions never dial. The owner dispatches each approved batch from their own terminal with
`dispatch-batch.mjs`, which: refuses in an agent session; honors a kill switch (`voice/KILL`), also mid-run;
checks the approval's hashes of the batch, `voice-config.json`, `launch-gates.json` and every script the batch
uses; requires READY launch gates, counsel-confirmed thresholds and v2's floor; re-checks every row against
freshly read ledger, DNC and attempts at the moment of dialing; reserves the attempt before dialing; is
idempotent on batch + contact; defaults to a dry run; and on a live run asks the owner to type the batch hash.
Dashboard upload is removed as a dispatch method, because it skips the dial-time re-check.

**Why:** The maintainer's suggestion was to keep both models: agents never dial, and speed-to-lead calls come
from an owner-deployed production dialer under a signed standing approval. **Overridden:** a standing approval
replaces v2's per-batch approval, which weakens a v2 gate, and the only argument for it (speed-to-lead) rests on
figures the round tables found unsourced. So the production dialer ships as a disabled specification
(`references/standing-dialer-spec.md`) and an owner decision (MERGE-008). Scheduled micro-batches through the
dispatcher cover the pilot. The merge round table voted 3-0 for this.

**Alternatives considered:** v2 as-is (owner matches hashes by hand: rejected, the dial-time re-check is the
cheapest control for an opt-out arriving after approval); the standing dialer (deferred, above).

**Dissent:** The adopter seat: one command per micro-batch is fine, but hot leads will sometimes wait; accepted,
with "the owner calls a hot lead personally" as the stopgap.

**Reopen if:** counsel gives a written opinion covering an unattended dialer, and an owner-dispatched pilot
shows zero gate defects over a preset number of calls.

---

## MERGE-006 — The typed confirmation is the control; the approval file is evidence

**Status:** final · **Superseded by:** MERGE-018 (the red team showed the typed hash was printed on screen, so it
proved nothing; the owner's signature is now the control and the typed row count is only an accident guard)

**Decision:** In Codex there is no per-path write deny, so an agent could in principle write an approval file.
v3 treats the approval file as evidence of what was reviewed, and the owner typing the batch-hash prefix in
their own terminal, at the moment of a live dispatch, as the act of approval. In Claude Code, writes to the
owner-only files are also denied. The docs say plainly that without owner signatures these files are advisory.

**Why:** the merge round table proposed owner signatures (`ssh-keygen -Y sign`) on every protected file. That's
the stronger design, but an owner's loaded ssh-agent is reachable from an agent session on the same machine, so
signatures only help with a hardware key or a passphrase prompt. That's more setup than a solo pilot will keep up.

**Alternatives considered:** signatures (deferred to scale-later); CODEOWNERS (rejected: not a control in a
one-person repo, as the table agreed).

**Dissent:** The compliance seat: "without signatures and write-denies these protections are advisory." Agreed
and printed in the docs; standing.

**Reopen if:** a second person joins, or an agent is found to have written an owner-only file.

---

## MERGE-007 — The first round table's flags were checked, and the runner now checks its own

**Status:** final

**Decision:** All 51 fidelity flags and 13 blockers from the first round table were re-checked by four
independent auditors and a completeness critic, then 14 items without a checkable quote were re-run with a
verbatim-quote requirement, and a script checked every quote against the final blueprint. Result: all 64 were
valid criticisms and all 64 are judged resolved in the final blueprint; 55 of those verdicts rest on a quote the
script found verbatim, and 9 on an auditor's paraphrase, listed for spot-checking (`merge/fidelity-audit.md`). The reusable
round-table runner adds the two steps that run lacked: an independent fidelity check of the draft, and a
mechanical check that the ruling resolves every blocker and flag by id, with one repair round, then a loud failure.

**Why:** "nobody has confirmed the flags were resolved" was true. Now it isn't, and future runs can't end that way.

**Alternatives considered:** trusting the first audit pass (rejected: 39 of 64 verdicts cited no blueprint text;
the stricter pass fixed that).

**Dissent:** The script proves each quote exists in the blueprint; whether the quoted text actually resolves the
flag is still the auditors' judgment. Standing, and stated in the audit file.

**Reopen if:** the blueprint is edited, or a reader finds a flag the quote doesn't actually resolve.

---

## MERGE-008 — The standing-approval dialer is the owner's decision

**Status:** proposed

**Decision:** Not adopted. Recommendation to the maintainer: don't enable it for the pilot.

**Dissent:** The suggestions favoured building it now for speed-to-lead; the merge round table voted 3-0 to
ship only the spec.

**Reopen if:** see MERGE-005.

---

## MERGE-009 — v2's validator was looser than v2's own rules; fixed

**Status:** final

**Decision:** The merge round table's chair found, by line number, places where v2's `check-call-batch.mjs` was
looser than v2's `compliance.md`. All fixed in v3 (each a tightening, with a regression test):
a phone with one revoked and one valid consent row passed (now any revocation for the phone or the
`contact_id` blocks it unless consent was captured again later); consent matched on phone only (now
`contact_id` too, and the row must carry source, evidence and captured_at); a backdated `scheduled_at` hid
attempts made since (now counted up to now); a missing DNC file silently meant "no DNC" (now an input error,
and the list must record its sync date); `config.now` could override the clock on the CLI (now ignored).
Also added: v2's numbers as a floor, the federal 08:00-21:00 window as an absolute limit, test numbers can't
appear in a real batch, holdout-arm contacts fail. v2's own self-test result (1 PASS, 4 FAIL) is unchanged.

**Why:** each was a way for a call to go out that v2's written rules forbid.

**Alternatives considered:** adopting the table's attempts-schema change and failing every row without
`scheduled_at` (not adopted: the dispatcher now checks the window at dial time, which closes the gap the warning
pointed at, and the v2 attempts header stays compatible).

**Dissent:** The compliance seat wanted a 90-day reassigned-number rule on by default; kept as the opt-in
`max_consent_age_days`, because the right age is a counsel question and the kit shouldn't invent it.

**Reopen if:** counsel sets a consent-age or reassigned-number rule; a test shows another path where the code
is looser than `compliance.md`.

---

## MERGE-010 — Approvals last at most 24 hours (the table proposed 4)

**Status:** final

**Decision:** An approval's `expires_at` may be at most 24 hours after `approved_at`.

**Why:** the merge round table proposed 4 hours. **Overridden:** what an approval protects against (a new
opt-out, a revocation, a rule change) is now re-checked at the moment of every dial, and the batch, config,
gates and scripts are hash-bound. A 4-hour limit adds re-approval work for a solo owner without adding a check
the dispatcher doesn't already make. 24 hours still prevents an old approval being reused days later.

**Alternatives considered:** 4 hours (table); 7 days (my first draft, rejected as too loose for "the batch you
approved today").

**Dissent:** The compliance seat's 4-hour value stands as its recorded position; it would reduce the window in
which a reviewed agent configuration could change on the vendor side. The adopter seat supported the longer window.

**Reopen if:** the vendor's agent configuration can change without changing a hashed file, or a batch is found
dispatched on stale information.

---

## MERGE-011 — The opening: v2's order with additions; other orders are owner decisions

**Status:** final

**Decision:** The suggestion noted the tension (v2: recording notice in the opening; blueprint: transcription
notice in the opening, storage request after right-party confirmation). v3's default opening keeps v2's elements
in v2's order and adds: how to stop and reach a person; a question to continue that names the processing
(replacing v2's template line "Is now an OK time for a two-minute chat?", which asked about time, not consent);
a purpose phrase from an owner-approved non-sensitive list; a callback number on every ending; voicemail hang-up
without speaking. It's a fixed block, linted by a launch gate. The blueprint's "merged" order and its block one
as written ship as disabled profiles (`references/opening-profiles.md`), because each changes v2's stance.

**Why:** the merge round table voted 3-0 for this default. Every element it adds tightens v2. Moving the purpose
out of the first sentence or dropping the question to continue changes it.

**Alternatives considered:** the blueprint's order as default (rejected: stance change); v2's template unchanged
(rejected: its consent line didn't match its own house rule).

**Dissent:** The adopter seat wants the merged order as the long-run default (2-1 to hold it). The engineer seat
notes every added element depends on speech recognition, which no gate here can measure.

**Reopen if:** counsel signs a different order for named states; the FCC adopts a final AI-disclosure rule; or
hang-ups before the question to continue are materially worse with one counsel-approved wording.

---

## MERGE-012 — The revenue dissent became a rule

**Status:** final

**Decision:** Before launch, the owner files `voice/pilot-design.md` with a primary verified outcome, a random
holdout arm assigned by hash (so nobody picks who's called), a minimum sample per arm, and the assumptions to
compute power. `check-claims.mjs` computes the label: if the expected volume can't reach the needed sample, the
pilot is DESCRIPTIVE, and any results file or business case that claims lift, ROI, savings or causation fails
CI, as does any "compliant / approved by counsel" claim that doesn't cite `voice/counsel/`. The validator fails
holdout contacts in an AI batch.

**Why:** the first round table's standing revenue dissent ("a pilot at these volumes will not prove AI calls
cause bookings"). At 10 leads a day the honest label is DESCRIPTIVE, and the kit should make it the default
output, not something to remember.

**Alternatives considered:** a template paragraph asking people not to overclaim (rejected: prose doesn't stop
a pitch deck).

**Dissent:** The adopter seat: one more form. Accepted because the label is computed, so there is no arithmetic
to do.

**Reopen if:** volume makes the sample reachable within about 8 weeks, or a holdout proves impossible (then the
kit says no causal claim is possible, rather than dropping the holdout).

---

## MERGE-013 — Every threshold carries provenance; only counsel confirms

**Status:** final

**Decision:** Tags: `law` (a pointer), `counsel-confirmed`, `pilot-default`, `table-addition`, as the
suggestion proposed. Only `counsel-confirmed` with a reference counts as confirmed, and dispatch refuses until
every rule in force is confirmed and counsel's review covers the current `voice-config.json` hash.

**Why:** the merge round table would also let a `cited_rule` count. **Overridden:** an agent can write a
citation on anything, so a citation tag would let an agent confirm its own numbers. It stays a pointer.

**Alternatives considered:** the table's five-field schema per threshold (`value, provenance, source,
confirmed_by, confirmed_at, review_by`); simplified to `source` + `ref`, with counsel's review date and hash in
one counsel file.

**Dissent:** The engineer seat preferred per-threshold `review_by` dates; not adopted for a pilot (one counsel
review, re-done on any config change).

**Reopen if:** counsel wants per-value expiry dates, or the config grows past a handful of thresholds.

---

## MERGE-014 — A minimum launch-gate set, machine-checked; the rest waits

**Status:** final

**Decision:** 19 launch gates in `voice/launch-gates.json` (5 automatic built-in checks, 14 signed attestations
with evidence files), checked by `check-launch-gates.mjs`, which runs no command from the file. Everything else
from the blueprint's ~70 gates moves to `references/scale-later.md` with what replaces it.

**Why:** the suggestion asked for the blueprint's checklist as something machine-checkable. Making all of it
checkable would produce a gate list a solo founder fills in once and then ignores. The merge round table's cut
list (3-0) was adopted.

**Alternatives considered:** the table's "three commands with one summary" packaging. Not adopted as a new
wrapper: `check-launch-gates` (launch), `check-call-batch` (batch) and `dispatch-batch` (dial) are already the
three commands.

**Dissent:** The engineer seat holds that "attested" gates are only as good as the person signing them. True,
and stated in the checker's header: it checks that the paperwork exists, not that it's right.

**Reopen if:** any scale-later reopen trigger fires, or a zero-tolerance event happens that a cut gate would have caught.

---

## MERGE-015 — Round tables became a reusable heavyweight mode, for both tools

**Status:** final

**Decision:** New skill `lane-roundtable` plus `scripts/roundtable.mjs`, which runs the six phases with Codex
(`codex exec --sandbox read-only --output-schema`), Claude Code (`claude -p --json-schema`, read-only tools, no
MCP servers) or a mock, and a Claude Code Workflow version. Every prompt and ruling carries the line that seats
are simulated and none is counsel; `check-decisions.mjs` and `check-launch-gates.mjs` refuse simulated seats as
counsel or signers.

**Why:** the suggestion asked for it; the merge itself used two such runs. Read-only seats mean a round table
can't act on what it argues.

**Alternatives considered:** keeping `lane-debate` only (rejected: two sides are too few for compliance ×
engineering × operator questions).

**Dissent:** Dissent solicited from the adopter seat's position on cost; here is why it did not hold: the skill
says when not to use it, and a run costs about ten model calls, so it's for rare, expensive decisions only.

**Reopen if:** the Codex runner fails in practice (its flags are confirmed from source only), or runs routinely
end INCOMPLETE.

---

## MERGE-016 — Dissent and reopen conditions are enforced in CI

**Status:** final

**Decision:** `check-decisions.mjs` replaces `check-decision-numbers.mjs`. It keeps the duplicate-id check and
adds: every entry records dissent (or the "solicited; why it did not hold" line); every final entry has a
"Reopen if"; no line presents simulated input as counsel.

**Why:** v2 required recorded dissent in prose only; the suggestion named this gap.

**Alternatives considered:** a separate dissent linter (rejected: one CI step is easier to keep running).

**Dissent:** A rubber-stamp dissent ("none of substance") still passes the checker; the checkpoint audit's
"dissent quality" dimension is the human check for that. Standing.

**Reopen if:** checkpoint audits keep finding placeholder dissents that pass CI.

---

## MERGE-017 — The blueprint ships as reference, clearly labelled

**Status:** final

**Decision:** `reference/voice-blueprint/` holds the first round table's blueprint and its source catalog, with
a README stating that the seats were simulated, the numbers are mostly table additions, the legal material is not
counsel, and the fidelity audit's result. It's reference reading, not configuration.

**Why:** the adopter's work is voice-heavy, and the blueprint's reasoning (and its dissents) are useful when a
scale-later item needs to come back. It names no private project.

**Alternatives considered:** leaving it out of the export (`--no-reference` drops it: the maintainer may prefer
that).

**Dissent:** The compliance seat: a long, confident document invites people to treat it as advice. Mitigated
by the README banner and by every launch gate's provenance pointing at it as `table-addition`. Standing.

**Reopen if:** the maintainer decides the blueprint should stay private, or a reader treats it as advice.

---

## MERGE-018 — After the red team: signatures, an owner zone, and sandboxed sessions

**Status:** final

**Context:** An independent red-team review (an agent that didn't build the kit) showed that an agent able to
write the repo could forge every owner-only file: a "counsel" review with a plausible name, signed-off gates, and
an approval with matching hashes, so every checker reported READY. The typed confirmation printed the hash it asked
for. The launch-gate checker ran a script path taken from the (agent-writable) gates file. The dispatcher, validator
and vendor adapter were agent-editable and unhashed. A dialing key exported in the owner's shell would be inherited
by Claude Code's Bash. A renamed voice server escaped every gate.

**Decision:**
- The owner's tools (dispatcher, approver, adapter, hook, dialing key, signing key, `allowed_signers`) live in an
  **owner zone** outside the repo (`owner/init.sh`). The dispatcher refuses to run from inside the repo, and refuses
  an owner zone inside it.
- Every owner-only file in the repo carries an **ssh signature** made with the owner's passphrase-protected key
  (`owner/sign.sh`); approvals are made and signed by `owner/approve-batch.mjs`. The dispatcher verifies
  signatures **before** running any check that executes code, and the approval binds the adapter's hash and
  snapshots of the DNC list and the consent ledger: at dial time the DNC list may only have grown and consent rows
  may only have gained revocations.
- Lane sessions must be **sandboxed**: Codex `workspace-write` with network off; Claude Code with the sandbox in
  strict mode and the owner zone in `denyRead`/`denyWrite`. The linter makes each of these RED if missing.
- The gates file can no longer choose what runs (fixed lint paths); evidence paths must stay inside the repo.
- Unlisted MCP servers are RED in the linter and blocked by the hook; the hook blocks every tool while a dialing key
  is in the session's environment, and verifies the gates manifest's signature.
- Each attack in the review is now a regression test.

**Why:** a check that reads a file an agent can write is only as strong as the agent's honesty. Signatures and
the sandbox move the trust anchor somewhere the agent can't reach. This tightens every gate; nothing loosens.

**Alternatives considered:** keeping everything in the repo with CODEOWNERS (rejected: not a control for one
person); hardware keys (stronger, optional: a passphrase on a key not loaded in ssh-agent is the minimum).

**Dissent:** The adopter seat's standing concern (MERGE-012) applies: this adds setup steps (`init.sh`, signing).
Accepted: they happen once per file change and are the only thing that makes an approval mean something. Residual
risk, recorded: an *unsandboxed* agent running as the owner's user can still tamper with the owner zone; the kit
can only make the linter refuse such a configuration.

**Reopen if:** Codex gains a per-path read/write deny (then the owner zone could be protected by config too), or
signing proves too heavy in practice (consider a hardware key with touch instead of a passphrase).

---

## MERGE-019 — Fixes from the adopter walkthrough

**Status:** final

**Context:** An independent reviewer walked from README to a running setup as a Codex-only solo founder.

**Decision:** Fixed: the bootstrap worktree couldn't see an uncommitted kit (README and prompt 01 now say commit
first); the hook path pointed into a worktree that gets deleted (the hook now lives in the owner zone; the linter
rejects relative or placeholder paths); the shipped approval template lacked a field the dispatcher required
(approvals are now generated by `approve-batch.mjs`, and the template is gone); `voice/test-numbers.txt` was
called owner-only but wasn't protected (now signed and denied); CHANGES' gate counts; the mutation check's shared
temp folder; a 7-day expiry wording vs the 24-hour limit; personal data in git (the skill now gives `.gitignore`
lines); `roundtable.mjs` silently defaulting to the claude runner (now required).

**Why:** each was a place where following the docs literally left a gate off or a step impossible.

**Alternatives considered:** documenting the workarounds instead (rejected: the adopter would hit them one by one).

**Dissent:** The reviewer's point that CI runs a 5-minute mutation suite stands partly: `selftest.sh --quick`
skips it, and the CI snippet uses `--quick`; the full run is for kit releases.

**Reopen if:** the adopter's first real setup hits a step the docs don't cover.

---

## MERGE-020 — Retell AI, through its hosted MCP server

**Status:** final

**Context:** The maintainer confirmed the adopter's voice platform: Retell AI and its MCP server. Retell's hosted
server exposes three tools, and `invoke_api_endpoint` can call any endpoint the key allows, so the kit's
tool-name gating can't separate reading from dialing.

**Decision:**
- **The key is the first gate.** Agent sessions use a Retell key with *Restrict permissions* on and Call = No
  Access (Retell's documented permission groups), so Retell refuses every phone, batch and web call made with it.
  Test calls use a separate key in the test session only. The owner's dialing key lives in the owner zone.
  Launch gate `G2-retell-key-scoped` records the key settings.
- **voice-guard reads the endpoint** inside `invoke_api_endpoint` and allows only `get…`/`list…`; in the test
  session, `createPhoneCall` only to a listed test number. Shown end to end in Claude Code against a Retell-shaped stub.
- **Retell's settings are part of the gate:** `check-retell-parity.mjs` (launch gate `G2-retell-parity`) checks the
  approved, published agent version, `begin_message` = the approved opening, `start_speaker = user`, voicemail
  hang-up, call and silence caps, and data storage vs the recording mode.
- **The owner's dispatcher places each call through Retell** (`assets/retell-adapter.mjs`): `create-phone-call`
  with the pinned agent version, `honor_internal_dnc`, an idempotency key and correlation metadata.
- **`audit-calls.mjs` checks every call Retell actually placed**, however it was placed (dispatcher, dashboard
  batch, automated flow), and can trip the kill switch. Launch gate `G8-call-audit`.

**Why:** with Retell, the vendor is where a call actually happens, so the kit's controls have to sit on the vendor's
key, the vendor's settings and the vendor's call log, not only on our own files.

**Alternatives considered:** blocking `invoke_api_endpoint` entirely (rejected: agents then can't read call history
or check settings, which the audit and parity checks need); running Retell's MCP locally with a tool filter
(rejected: the hosted server is what Retell documents for Codex and Claude Code).

**Dissent:** The exact argument name `invoke_api_endpoint` uses for the endpoint is [UNVERIFIED]; the hook looks in
several likely fields and blocks when it finds none (fail closed, which could block legitimate reads until the
manifest's `name_fields` is corrected). The Retell field names used by the parity check come from Retell's API
reference and should be checked against a real export.

**Reopen if:** Retell changes its MCP tool shape or key permission groups; a real export shows different field
names; or a call in the audit is found that the parity or key gates should have stopped.

---

## MERGE-021 — Automated Retell flows that dial without per-batch approval

**Status:** proposed

**Decision:** Not enabled. A Retell flow that calls new leads automatically (speed-to-lead), with no owner approval
per batch, would replace v2's per-batch approval with a standing one, which is the maintainer's decision. Until
then: owner-dispatched batches (dispatcher, or a dashboard batch built from a validated batch file, then audited).

**Dissent:** The suggestions and the adopter seat both favour speed-to-lead. The merge round table voted 3-0 to
ship only the spec (`references/standing-dialer-spec.md`). With Retell, the minimum for enabling it would be: a
signed, scoped, expiring standing approval; Retell-side calling windows and `honor_internal_dnc`; the parity check
passing; `audit-calls.mjs --kill` on a schedule; and counsel's written review of the flow.

**Reopen if:** the maintainer decides; or an owner-dispatched pilot runs a preset number of calls with zero
audit REDs.

