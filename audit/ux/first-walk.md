# First-time-user walk: friend export (baseline)

**Persona:** small-business owner, wants Retell AI agents for appointment reminders and requested discovery calls.
Uses **Codex**, not Claude Code. Runs terminal commands and edits JSON; not a developer, not a lawyer; new to the kit.
**Export walked:** `scratchpad/friend-export` (fresh copy). Started at `README.md` and followed links.
**Method:** one moderated, self-run think-aloud walk (n=1, a heuristic walkthrough in the persona's shoes, not a
recruited participant). Example files were copied to a scratch `walk/voice/` so the export stayed untouched.
**Ran (offline):** all 4 quick-start checks (46 + 31 + 65 tests PASS, boundary clean, SELFTEST PASSED),
`check-tool-gates` (on the examples and on two hand-made configs), `check-call-batch` and `check-launch-gates` on
the example files, a `dispatch-batch` dry run (refused because it saw an agent session, which is correct; **not verified
from a human terminal**), `npm install` + `npm run dev` + a browser walk of the console. I stopped my dev server afterwards.

**Skills used:**
- `rampstack-skills:usability-testing`: goal-framed tasks T1-T6, think-aloud log, success/partial/fail per task, issue inventory then clustering.
- `ux-design:ux-heuristics`: each problem tagged with a Nielsen heuristic and a 0-4 severity (frequency × impact × persistence).
- `ux-design:design-everyday-things`: framed T2/T3/T5 as gulfs of execution ("where do I set this?") and evaluation ("did that make me safe?"). This is what surfaced the false-PASS findings (#1, #2, #4).

## Per-task results

| Task | Result | Time to understand | One-line verdict |
|---|---|---|---|
| T1 What is this, does it fit | Partial | ~15-20 min | The fit is real but buried under "lanes", Truth/Build/Verify, and AI Studio |
| T2 Set calling policies | Partial | ~30+ min | They're all in one JSON, but nothing points him there and the semantics are implicit |
| T3 Agents can't send/dial (Codex) | **Fail (false pass)** | ~20 min | The checker says PASS on configs that are unsafe |
| T4 Stage + validate a batch | Partial | ~15 min | The validator works and explains each row; the overall FAIL looks like his mistake |
| T5 Approvals + kill switch | Partial | ~15 min | The y/N and the lawyer requirement are clear only after reading 3 files; the kill switch is not in the README |
| T6 See it in the console | Partial | ~5 min | It runs on demo data; the Gates view contradicts itself; there's no view for his policies |

### Think-aloud (verbatim-style)
**T1.** "'Voice ops… an agent-lane kit.' What's a lane? `README.md:3`." · "Lots about Google AI Studio and pull requests. Do I
need AI Studio? I just want reminder calls." · Kit README: "Truth, Build, Verify, Edge, Outward, Side… minimum is three
lanes? I'm one guy." (`agent-team-kit/README.md:37-47`) · "Step 1 says copy this folder into my repo. Isn't this already
my repo?" (`:55`) · "Root README says Node 24, kit says Node 18+. Which one?" (`README.md:29` vs `agent-team-kit/README.md:51`)
· "OK, 'Agents prepare everything; only you dial.' That's what I wanted to hear (`:8`). Good."

**T2.** "Where do I set my calling hours? README says the validator 'enforces' them but not where." (`README.md:22`) ·
"`voice/` only has a .gitignore. There's no voice-config.json." · Found it via SKILL.md → `assets/voice-config.example.json`:
"Copy it… to where? Bootstrap step 7 does it, but only if I run the whole bootstrap." (`prompts/01-bootstrap-repo.md:48`)
· "`allowed_purposes` and `purpose_phrases` are two lists. Does the first phrase go with the first purpose?"
(`voice-config.example.json:7,13`) · "`written_consent_required_for: [marketing]`, but my purposes are discovery-call and
reminder. Is a discovery call 'marketing'? The batch has a separate `call_type` column. 'When unsure, marketing' (`SKILL.md:71`).
So whatever I put in that column decides whether I need written consent?" · "`agent_version: 0`. Is that real?" ·
"thresholds.md: **dispatch refuses until every rule is counsel-confirmed** (`references/thresholds.md:26`). So I can't make a
single call without a lawyer signing every number? That should be on page one." · "If I change the window, does the
lawyer's review break? Yes, a hash (`:27`). Good to know, but it's only in this file."

**T3.** "Root README: put deny rules in `~/.codex/config.toml` (`README.md:23`); RUNBOOK says do **not** rely on repo settings
(`RUNBOOK.md:44-46`); kit README step 5 checks `.codex/config.toml`, the **repo** file (`agent-team-kit/README.md:72`).
Which one?" · Ran the README command: "`file not found: .codex/config.toml`, exit 2. So I make it first?" · Tried my real
setup (a Gmail server named `gmail_personal`, no deny list): **"PASS: 0 gap(s)". Great, I'm safe.** (He isn't.) ·
Put the dialing key's env name `RETELL_DIAL_KEY` on the agent's Retell server: **PASS again.** · "gates.json says unlisted
servers are 'blocked by voice-guard and flagged RED' (`tools/gates.json:2`), and it mentions `owner/sign.sh` and
`tools/registry.md`. Neither exists. CHANGES says voice-guard was cut (`CHANGES.md:9-10`)."

**T4.** Copied the examples, ran the RUNBOOK validator command: "1 PASS, 4 FAIL, then `✗ FAIL: 5 rules rest on unconfirmed
values`. Did I break it? Oh, the example is meant to fail…" · "C-003: 'consent doesn't cover AI voice + this purpose
(+ written consent if marketing)'. Which of the three is it?" (it's `covers_ai_voice=no`) · "The DNC file says synced
2026-11-30. Today is the 29th. No warning." · "SKILL.md commands use `.agents/skills/...`, which doesn't exist here
(`SKILL.md:72,83`). RUNBOOK's path works." · "Launch gates: Stage 1, then Stage 3. Where's 2? 'counsel_review file
missing'. Which file? (It's in the JSON: `voice/counsel/review.md`.) Seven evidence .md files, no templates for any of them."

**T5.** "Approval = typed y/N, default No (`RUNBOOK.md:33`). Clear once found." · "Kill switch: not in either README. RUNBOOK
§3 (`:48-54`). `echo reason > voice/KILL`. But it **doesn't stop a batch I start in Retell's dashboard.** Kit README step 4
offers 'or launch from Retell's batch UI' (`:88`) as an equal option." · "A RED audit writes KILL and 'tells you to pause
Retell'. Tells me how? It's a file I have to go look at."

**T6.** "Runs. Demo banner, good." · "One demo agent is a 'Follow-up survey', which isn't one of my allowed purposes."
(`app/server/fixtures/agents.ts:4`) · Gates view: **"NOT READY" with "All required launch gates currently report pass" right
under it, and "No launch gates configured."** "Which is it?" · "Kill Switch OFF. Is OFF good or bad?" · "Where are my policies
(window, limits, purposes)? There's no view for them." · "The validator view shows 7 PASS, but the dispatcher would refuse
all of them (unconfirmed rules)." · "How do I point it at my voice/ data? `.env.example` only has `RETELL_READ_KEY`. That's a
fourth key name next to the README's RETELL_AGENT_API_KEY / TEST / DIAL."

## Ranked problem list

| # | Sev | Heuristic | Where | Problem | Smallest fix |
|---|---|---|---|---|---|
| 1 | 4 | Error prevention · Visibility of status | `agent-team-kit/scripts/check-tool-gates.mjs:38`; `tools/gates.json:2` | Any server not named in gates.json (e.g. `gmail_personal`) is ignored, so the result is **PASS**. gates.json claims these get flagged RED. False assurance on T3. | Fail (RED) on any configured `mcp_servers.*` that is not in `servers` or `ungated_servers`, as gates.json already promises |
| 2 | 4 | Consistency · Error prevention | `tools/gates.json:60-62` vs `owner/dispatch-batch.mjs:129` | `dial_credential_env` lists `RETELL_DIAL_API_KEY`, but the real dialing key is `RETELL_DIAL_KEY`. The checker also doesn't scan `bearer_token_env_var`. The dialing key on an agent server → PASS | Add `RETELL_DIAL_KEY` and have the checker reject any `*DIAL*KEY*` in `bearer_token_env_var`/`env`/`env_vars` |
| 3 | 3 | Visibility of status · Consistency | `app/src/components/views/GatesView.tsx:74-80` | With no gates file, it shows "NOT READY" plus "All required launch gates currently report pass" | Branch on a missing/empty gates file: "No launch gates file. Copy `launch-gates.template.json` to `voice/launch-gates.json`" |
| 4 | 3 | Consistency · Match real world | `README.md:23`, `RUNBOOK.md:44-46`, `agent-team-kit/README.md:72` | Three conflicting places for the deny rules (user vs repo `.codex/config.toml`). The README check command fails with file-not-found | One sentence in both READMEs: which file, the copy command, then the check command pointing at that file |
| 5 | 3 | Help & documentation · Recognition | `README.md:26-40`; no voice/ setup step | No "set up your voice/ folder" step. Policies live in `voice/voice-config.json`, which only the full bootstrap creates | Add a 4-line "Your policies" quick start: `cp` the 6 assets into `voice/`, then "edit `voice/voice-config.json`: window, limits, purposes" |
| 6 | 3 | Visibility of status · Match real world | `references/thresholds.md:26`; `README.md:21-22` | The hard prerequisite (a licensed lawyer must confirm **every** rule, and any edit voids it via hash) appears only deep in references | One README "Before your first real call" box: counsel-confirmed provenance for each rule, plus a signed `voice/counsel/review.md`; any config edit means a new review |
| 7 | 3 | User control (emergency exit) | `RUNBOOK.md:48-54`; `agent-team-kit/README.md:88` | The kill switch is missing from both READMEs, and it doesn't stop Retell-dashboard batches, which the README offers as an equal path | Add a "Stop everything" line to the root README: `echo reason > voice/KILL` **and** pause in Retell. Mark the dashboard path as unguarded |
| 8 | 3 | Match real world · Error prevention | `voice-config.example.json:6-7,13`; `SKILL.md:71` | Purpose vs `call_type` vs the written-consent trigger is implicit, and the list-to-phrase pairing is positional | Turn `purposes` into objects (`{id, phrase, call_type}`) or add a `_help` per key; say that `call_type` is what triggers written consent |
| 9 | 2 | Aesthetic & minimalist · Match real world | `README.md:3`; `agent-team-kit/README.md:15-47,55` | Lane topology, AI Studio, and "copy into your repo" dominate T1 for a single operator | Add a top section "Just want AI calls? Read these 3 files" (SKILL.md, voice-config, RUNBOOK) and say the export already is the repo |
| 10 | 2 | Help users diagnose errors | `check-call-batch.mjs` (consent message) | A compound reason ("AI voice + purpose (+ written)") hides which part failed. The overall FAIL on the example reads as user error | Name the failing part; say "example: 4 rows fail on purpose" in the RUNBOOK |
| 11 | 2 | Consistency | `SKILL.md:72,83` | Commands use `.agents/skills/…`, which exists only after bootstrap | Use `agent-team-kit/skills/…` (as RUNBOOK does), or note "after bootstrap" |
| 12 | 2 | Consistency | `tools/gates.json:2,45-80` | Mentions `voice-guard`, `owner/sign.sh`, `tools/registry.md`, `shell_block_patterns`, `owner_zone`, all cut or missing | Trim `_about` and the dead keys to what v3 enforces |
| 13 | 2 | Help & documentation | `check-launch-gates.mjs` output; `launch-gates.template.json` | Stage 1 → Stage 3 gap; "counsel_review file missing" gives no path; 7 evidence files have no templates | Print the path; add a one-line evidence stub per gate |
| 14 | 2 | Consistency | `.env.example:3`; `README.md:63-69` | `RETELL_READ_KEY` is a fourth key name with no tie to RETELL_AGENT_API_KEY | Say "same scoped key as RETELL_AGENT_API_KEY" |
| 15 | 2 | Visibility of status | Console (no view) | The console shows no policies, and validator PASS ignores the dispatcher's provenance refusal | Add a "Rules in force + provenance" panel and show "dispatch would refuse: N unconfirmed rules" |
| 16 | 1 | Match real world | `GatesView` kill-switch badge | "OFF" is ambiguous | "Not engaged (calls allowed)" |
| 17 | 1 | Consistency | `README.md:29` vs kit `:51` | Node 24 vs Node 18+ | Pick one |
| 18 | 1 | Error prevention | `dnc.example.txt:1`; validator | A future `# synced:` date gets no warning | Warn when the sync date is in the future |
| 19 | 1 | Match real world | `app/server/fixtures/agents.ts:4` | The demo "survey" agent isn't an allowed purpose | Rename it to a discovery-call demo |

## What worked
- The single promise "agents prepare, only you dial" landed in 30 seconds and is consistent everywhere.
- The batch validator explains each failing row in plain words and prints where each rule comes from. The RUNBOOK commands ran as written.
- The y/N defaults to No, the dry run needs no key, the dispatcher refused inside an agent session, and the console says "Synthetic demo fixtures active". All good signifiers.
- All 4 quick-start checks passed on Node 24. The app installed and ran (npm 12 printed install-scripts warnings, which are harmless but alarming).

## Top 5 fixes
1. **The tool-gate checker must fail on unlisted MCP servers and on any dialing-key env name in an agent config** (#1, #2). Today it gives a false PASS on T3, the one check he's told to trust.
2. **Fix the Gates view's contradictory text when no gates file exists** (#3).
3. **Add a root-README "Your setup" block:** copy assets into `voice/`, edit `voice/voice-config.json` (where each policy lives), pick **one** Codex config path and check it (#4, #5).
4. **Add a "Before your first real call / Stop everything" box:** every rule counsel-confirmed, a config edit voids the review, and the kill switch plus a Retell pause (#6, #7).
5. **Make the policy semantics explicit in voice-config:** purpose → phrase → call_type → consent needed (#8).
