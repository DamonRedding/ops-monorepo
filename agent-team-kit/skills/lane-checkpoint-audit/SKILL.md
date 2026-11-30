---
name: lane-checkpoint-audit
description: Run an independent checkpoint audit after a lane finishes a wave, verifying deliverables on disk and in GitHub against the lane charter and phase goals, and writing a GREEN/AMBER/RED verdict table. Use after every wave, before the next wave starts, or when asked to audit a lane's recent work. The audit must be done by a fresh subagent, not the agent that did the work.
---

# Checkpoint audit

An audit by the agent that did the work isn't independent. **Spawn a fresh subagent** (in Codex, the
`auditor` custom agent if it's installed) and give it the brief below. The lead acts on the result; the
auditor fixes nothing.

## Brief to give the auditor (fill in the brackets)
> Audit the [LANE] lane, wave [N]. You had no part in this wave.
> Read: `audit/[lane]/CHARTER.md` (the standard), `audit/[lane]/phase-goals.md` (wave [N], written before the
> wave started), the [PREFIX]-[from]…[to] entries in `decisions.md`, `tasks.json`, and these artifacts: [list].
> Verify every claimed deliverable on disk and with `gh` (issue/PR numbers live, CI status). Quote the command
> output or file:line behind each finding.
> Judge each dimension GREEN / AMBER / RED with a one-line basis:
> 1 Done = on disk with live ids · 2 Atomic scope (no disguised epics) · 3 Traceable to truth/rubric + evidence ·
> 4 Evidence spot-check (3 citations against their sources) · 5 The required review (R2) actually ran ·
> 6 Prioritized by value, not ease · 7 Tools used genuinely (no box-ticking) · 8 Dissent is real ·
> 9 Lane invariants held (check each one, including the tool-config gates) · 10 Honest tags used where due ·
> 11 Phase goals met, missed, or quietly changed (quietly changed = RED) · 12 [lane-specific dimension]
> Write a new dated section in `audit/[lane]/checkpoints.md`: headline, verdict table, one subsection per
> AMBER/RED (evidence, risk if left alone, an atomic fix with an owner), and a carry-forward watchlist.
> A clean audit still lists at least one AMBER, or explains specifically why there is none.
> Return 8 lines or fewer: headline, RED/AMBER counts, the most important fix, the file path. Edit nothing else.

## Lead's follow-up
- Fix every RED before the next wave starts. Put AMBERs on the next wave's `phase-goals.md` or `tasks.json`.
- Log any change of process as a decision, with dissent.

## Lane-specific dimensions (dimension 12)
- Build: tests map to acceptance criteria · no scope creep · CI green on every merge.
- Verify: reproduction quality · routing accuracy · UAT done, not just functional tests.
- Outward: personal rather than templated · every hook linked · compliance checklist passed.
- Voice: every batch passed `check-call-batch.mjs --require-confirmed` · `check-tool-gates.mjs` has no RED ·
  every opening passes `G3-opening-lint` · test calls only to approved numbers · no owner-only file or gate
  signature changed by an agent (check `git log` authorship on `voice/launch-gates.json` and `voice/approvals/`) ·
  `check-claims.mjs` clean · no round-table output cited as counsel.
