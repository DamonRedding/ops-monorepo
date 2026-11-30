# Second first-time-user walk: friend-export-2

**Same persona** (small-business owner on Retell, uses **Codex**, edits JSON, not a developer or lawyer), **same skills**:
`rampstack-skills:usability-testing` (task walk, think-aloud, before/after), `ux-design:ux-heuristics` (Nielsen tag and
0-4 severity), `ux-design:design-everyday-things` (gulfs of execution/evaluation; T7 checked whether the consequence of a
choice is visible *when he makes it*). n=1 heuristic walkthrough, from README "Start here". Setup, batch and console ran in a
scratch copy (`scratchpad/walk2`), so `friend-export-2` is unchanged. My dev server is stopped. Baseline: `first-walk.md`.

**Ran:** the README step 2 checks (46 + 31 tests pass, boundary clean, SELFTEST PASSED); `setup.mjs` with piped answers
three times: all defaults then decline, then 6 changes plus 2 refusals then save; `check-tool-gates` on 6 configs;
validator and launch-gate check on the example files; the console on the staged `voice/` data.

## Before → after

| Task | Walk 1 | Walk 2 | Why |
|---|---|---|---|
| T1 What is it, does it fit | Partial | **Pass** (~3 min) | "Start here" step 1 names his two jobs; "already is your repo"; lanes and AI Studio moved to the end (`README.md:5-8,74`) |
| T2 Find and understand policies | Partial | **Pass** | Setup walks each policy with Does / Over weeks / Protects / Limit; `POLICIES.md` holds each explanation once |
| T3 Agents can't send or dial | **Fail** (false PASS) | **Pass** | Both old configs now FAIL (below); one config path (`README.md:30-34`) |
| T4 Stage + validate a batch | Partial | Partial | Clear, and "a FAIL on the examples is not your mistake" (`RUNBOOK.md:29-30`); consent reason still compound; no batch file is seeded |
| T5 Approvals + kill switch | Partial | Partial | Four approvals and "Stop everything" are on page one (`README.md:43-62`), but the launch-gates and counsel files have no setup step |
| T6 Console | Partial | Partial | Reads his `voice/` data; the contradiction is fixed; no policy view; "OFF" still ambiguous |
| T7 `setup.mjs` | n/a | **Pass, with friction** | Changes and refusals understood; a few labels and consequence texts mislead |

### T3 re-test of the two configs from walk 1
- `gmail_personal` with no deny list: was PASS, **now FAIL** ("server "gmail_personal" is not listed in the gates file"), exit 1.
- `RETELL_DIAL_KEY` on the agent's Retell server: was PASS, **now FAIL** ("references RETELL_DIAL_KEY, a dialing credential"), exit 1.
- The block setup prints, pasted as-is: PASS. Dropping `reply`/`forward` from gmail: FAIL naming both. The shipped example: PASS.
- Residual: a Retell server whose key env is any other name (`MY_RETELL_CALL_KEY`) passes. The checker can't see a key's Retell
  scope; gate G1-retell-key-scoped (signed by him) covers that. This is a known limit, not a regression.

### T7 think-aloud (setup.mjs)
- "Press Enter keeps the safe value, and nothing is saved until I type y. Good." **But** the first thing it prints is
  "created voice/… ×5" (`setup.mjs:151` vs `:187`). "Didn't it just save something?"
- **Change 1, window → 10:00-18:00:** accepted, shown in the review as `09:00-20:00 → 10:00-18:00`. On re-validation, row C-002
  newly fails "09:30 … outside 10:00-18:00". *Understood the consequence: yes.* (The gulf of evaluation is closed: the change
  shows up in real output.)
- **Change 2, max_attempts_30d → 2:** accepted. The review's consequence text still says "After the third, the fourth reminder
  fails" (`catalog.json:193`). "With 2, isn't it the third that fails?" *Understood: mostly; the text is static.*
- **Refused, max_attempts_24h → 2:** "Not allowed: 2 is above 1 … get your lawyer's written confirmation … Try again, or press
  Enter to keep 1." It says what, why, who it protects, and how to do it properly. *Understood: yes.* Best moment of the walk.
- **Unplanned refusal:** the question says "record, transcribe, **or neither**", so I typed `neither`. Refused: "Pick one of:
  off, transcribed, recorded" (`catalog.json:326`). Recovery was easy, but the question offered a word the answer doesn't accept.
- Save: "changed rules are marked 'owner-set' … a lawyer must confirm." The config shows `source: owner-set` plus the previous
  value. Then "To get back to ready": edit provenance, which changes the hash again, then put the *final* hash in
  `review.md`. "So the hash my lawyer signs is for a file they never saw?" It's a confusing loop, though the logic holds.
- "**Set for you:** Does the Retell key your coding agent uses have Call set to No Access?" It's a question labeled as done.
  "Why: REPO-003 and REPO-004" (`catalog.json:455`): "What are those?"
- Setup never asks for `retell.agent_id`, `agent_version` or `from_number`. The saved config keeps `agent_...`, `0` and the
  example `+15125550100`, while the callback number is his own.

## Remaining problems (ranked)

| # | Sev | Heuristic | Where | Problem |
|---|---|---|---|---|
| 1 | 3 | Help & docs · Recognition | `README.md:47`; `RUNBOOK.md:13-18`; setup Step 5 | "check-launch-gates must print READY", but nothing creates `voice/launch-gates.json` or `voice/counsel/review.md`. The check says only "missing voice/launch-gates.json" (exit 2). The templates exist in `assets/`, but no doc tells him to copy them. This blocks T5 |
| 2 | 2 | Visibility of status | `setup.mjs:151` vs `:187` | It creates 5 `voice/` files before review, which contradicts "nothing is saved until you type y" |
| 3 | 2 | Error prevention | `setup.mjs:151`; `catalog.json:88` | Seeds synthetic data into his real `voice/`. `test-numbers.txt` gets example `+15125550199`, yet the docs say the default is "Empty". `dnc.txt` "may only grow", so replacing it after the dialer has seen it is refused. Nothing says to replace the seeded files before the first dry run |
| 4 | 2 | Match real world | `catalog.json:326` | The question says "neither"; the only accepted value is `off` |
| 5 | 2 | Visibility of status | `catalog.json:193` (and other `over_weeks` text) | The review echoes default-based consequence text, not text for his new value |
| 6 | 2 | Match real world | `catalog.json:455,457`; `:57` | "REPO-002/003/004" are internal decision ids shown to him as the "Why" |
| 7 | 2 | Consistency | `setup.mjs:235` | "Set for you:" heads a yes/no question he must make true himself (making the scoped key) |
| 8 | 2 | Recognition | `voice-config.json` `retell` block; POLICIES.md has no entry | The Retell agent, version and from-number are never asked or explained; the dialer needs them |
| 9 | 2 | Error recovery | `check-tool-gates.mjs:73`; `setup.mjs:161` | Setup says "use your server names", but a renamed server FAILs with "list its R2/R3 tools". He doesn't know the tool names, and the message doesn't say "use `/mcp`" |
| 10 | 2 | Help users diagnose | `check-call-batch.mjs` consent message | It's still compound ("AI voice + purpose (+ written)"); C-003's actual cause is `covers_ai_voice=no` |
| 11 | 2 | Visibility of status | `app/src/components/views/ValidatorView.tsx` | The API returns provenance (`confirmed:false`), but the view doesn't show it, so 1 PASS hides "dispatch would refuse". There's also no policy view |
| 12 | 2 | Help & docs | `GatesView.tsx:121-125` | The empty state still lacks "copy `launch-gates.template.json`" (the headline text above it is now correct, `:75`) |
| 13 | 1 | Match real world | `GatesView.tsx:101` | Kill switch "OFF" (does that mean calls are allowed?) |
| 14 | 1 | Consistency | `assets/dnc.example.txt:1` | The `# synced: 2026-11-30` date is in the future for a US user (11-29 local); `owner-set` refs are stamped with the UTC date |
| 15 | 1 | Match real world | `app/server/fixtures/agents.ts:4` | The demo "Follow-up survey" agent isn't one of his purposes |
| 16 | 1 | Recognition | `check-launch-gates` output | Stage 1 → Stage 3 with no Stage 2 |

**Fixed since walk 1:** both sev-4 false PASSes, the Gates contradiction, three config paths reduced to one, no voice/ setup
step, lawyer requirement and kill switch buried, purpose/call_type semantics, `.agents/skills` paths, dead gates.json refs,
Node 24 vs 18, the 4th key name (now 2 keys: `RETELL_READ_KEY`/`RETELL_DIAL_KEY`), "copy into your repo", and "is the
example FAIL my fault?". That's 13 of the 19 walk-1 problems; #10, #13, #16 and #18 (now #14) remain, and #15 and #19 partly.

## Verdict
**Yes, it's approachable now for the parts he does alone:** understanding fit, setting policies, locking Codex down, and
knowing how to stop. Setup is the standout. Every choice shows its consequence and protection *before* he commits, the review
shows before → after, and refusals explain the lawful path. Safety claims he can't verify are no longer false. Everything I
ran either told the truth or refused.
**Not yet end-to-end:** the step from "policies set" to "launch gates READY" has no on-ramp (#1). The seeded example data and the
unasked Retell block (#3, #8) can trip him before his first dry run. Fixing #1, #3 and #8 (copy the gates and counsel
templates and ask for the Retell ids in setup; seed `test-numbers.txt` empty; say "replace the seeded files first") would
take him from "approachable" to "self-serve until the lawyer".

## Third check (friend-export-3): T7 and T5 only
Same persona and skills, in a scratch copy (`scratchpad/walk3`). `setup.mjs` ran with piped answers twice: all defaults then
`n`, then changes, refusals and `y`.

**Writes nothing before y, seeds no fake data: confirmed.** After the default run plus `n`, `voice/` held only `.gitignore`
("Not saved. Nothing was written."). The review now lists "Will create: +7 files" before the prompt. After `y`: the ledger and
attempts files have headers only, `test-numbers.txt` has comments only, `dnc.txt` is `# synced: NOT-SYNCED-YET` with no
numbers, `launch-gates.json` has every gate pending, and `review.md` is the template. No example phone numbers anywhere.

| Task | Walk 2 | Walk 3 | Notes |
|---|---|---|---|
| T7 setup | Pass, with friction | **Pass** | Window 10:00-18:00 and 30d = 2 saved and marked `owner-set`. 24h = 2 refused with what/why/lawyer path. `neither` now accepted (`off (neither)`). New Step 6 "Your Retell agent" asks for agent id, version (`latest` refused: "Never 'latest' … cannot reach customers before you test it") and from-number. The review shows before → after with "Does" per change and flags leftover example values. The REPO-ids and the "Set for you" label are gone ("You do this:") |
| T5 to READY | Partial | **Partial** (close) | Setup's "Next steps toward READY" (1-5) is followable, and the lawyer/hash order is now coherent ("That is the last edit … show your lawyer that final file"). Step 5's command ran and listed each gate's open items. Signing one gate as he'd guess (`status: pass`, `signed_by`, `signed_at`, an evidence file) turned it ✓ |

**Still sev 2+:**
- **Sev 2, missing steps (T5):** the next steps never mention the two things G3 needs that aren't signatures. One is the
  scripts (`voice/scripts/S-discovery-v2.md`, `S-reminder-v1.md`, which G3-opening-lint reports as "not found"). The other is
  that Codex drafts the 6 evidence files and he runs test calls from Retell's dashboard for the opt-out and recording gates.
  Step 2 says "sign it … and its evidence file" as if he already has them. He'd guess here. (setup.mjs "Next steps" block;
  README step 5 covers scripts only through "ask Codex to build a batch".)
- **Sev 2, gate signing (T5):** the seeded gates have no `signed_by`/`signed_at` keys to fill in. He has to add keys by hand
  in JSON, and the names appear only in `_about` and POLICIES.md:225, while the check output says only "not signed".
- Sev 1, noted only: `agent_version` default `0` isn't flagged as an example value. The `_about` in the seeded gates file
  still says "Copy to voice/launch-gates.json". `review.md` keeps `{{SCOPE_SHORT}}` and the "v3 round tables / lane-debate"
  jargon. G1-dnc-sync can be signed ✓ while `dnc.txt` is NOT-SYNCED-YET (the validator still blocks every row, so it's safe).

**Verdict:** T7 is done. T5 is one short paragraph from self-serve: name the scripts and evidence drafting (Codex) plus the
test calls in setup's next steps, and seed empty `signed_by`/`signed_at` fields.
