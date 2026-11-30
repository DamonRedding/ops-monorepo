---
name: lane-roundtable
description: Run a heavyweight simulated expert round table (3-5 seats, blind positions, chair draft, cross-examination, independent fidelity check, ruling with dissent log) on a high-stakes, multi-stakeholder decision such as a voice-calling policy, a launch gate set, or a compliance posture, using scripts/roundtable.mjs from Codex or Claude Code. Use when lane-debate's two sides are too few, when the call is expensive to reverse, or when evidence must be checked claim by claim. Not for routine or cheap decisions.
---

# Lane round table

`lane-debate` pits one proponent against one adversary. A round table is for questions with more than two
legitimate sides (compliance, engineering, the person who has to operate it, the person paying), where a
wrong call is expensive and the evidence is uneven. It costs roughly ten model runs, so use it rarely.

## The rule that matters most
**Every seat is simulated.** A "counsel" or "compliance" seat is a model arguing a position. Its output is
never counsel's advice, never fills a `counsel_review` file, and never counts as a threshold's confirmation.
`roundtable.mjs` opens every ruling with a line that says so; `check-decisions.mjs` fails a decision that
presents round-table input as counsel; `check-launch-gates.mjs` refuses a reviewer that looks like a seat.

## Steps
1. **Write the spec** at `audit/<lane>/roundtable-<slug>.json` from `assets/roundtable.spec.template.json`:
   the question, 3-6 sub-questions, the evidence files (only these count as evidence), fixed constraints the
   table may not argue away (e.g. "no agent session dials a real person"), and 3-5 seats. Each seat needs a
   lens that would genuinely disagree with the others, including one for the person who will have to run
   the result day to day.
2. **Run it** from the repo root:
   `node .agents/skills/lane-roundtable/scripts/roundtable.mjs --spec audit/<lane>/roundtable-<slug>.json --runner codex`
   (Claude Code: `--runner claude`; the script is also at `agent-team-kit/scripts/roundtable.mjs`).
   Seats run read-only (Codex `--sandbox read-only`; Claude Code with Read/Grep/Glob only and no MCP
   servers), so nothing a seat argues for can be acted on. In Claude Code you may instead run
   `adapters/claude-code/workflows/roundtable.workflow.js` with the Workflow tool, which does the same phases.
3. **Read the result.** The script exits 1 (INCOMPLETE) if the ruling left a blocker or fidelity flag
   unresolved, or quoted evidence that doesn't exist, after one repair round. Don't use an incomplete ruling;
   rerun or resolve the listed ids yourself.
4. **Record the decision** in `decisions.md` with the lane's prefix: the ruling, which arguments carried it,
   the dissent log (attributed by seat, unsoftened), and the "Reopen if" condition. Link `ruling.md` and
   `transcript.json`. If the ruling touches anything on the charter's "Ask first" list, send the owner one
   message: the decision, the options, your recommendation.
5. **Turn invented numbers into provenance.** Any threshold the table proposed goes into config tagged
   `table-addition`. It stays unconfirmed until someone qualified confirms it (see
   `voice-call-staging/references/thresholds.md`).

## When not to use it
- The call is cheap to reverse: make it and log it.
- Two sides are enough: use `lane-debate`.
- The question is legal: a round table can sharpen the questions for counsel; it can't answer them.
