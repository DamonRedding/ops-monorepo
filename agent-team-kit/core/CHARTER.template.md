# {{LANE_NAME}} — Lane Charter

*Type: **{{LANE_TYPE}}** · Lead: the session running this lane · System of record: **{{SYSTEM_OF_RECORD}}** ·
Decision prefix: `{{PREFIX}}-` · Chartered {{DATE}} ({{PREFIX}}-001)*

<!-- How to write this file (it applies to every section):
- Describe outcomes and boundaries. Leave methods out unless a specific method is required.
- Give every rule its reason. A model generalizes from the reason; a bare "never" gets applied too broadly or too narrowly.
- Reserve absolute words (never/always/must) for the true invariants. Elsewhere, write decision rules
  ("when X, do Y").
- State each rule once. Repeating "ask first" in several places makes agents pause when they don't need to.
- Delete these comments once the section is filled. -->

Every session and subagent working in this lane reads this file first. If it conflicts with a task brief, the
brief wins for that task. Note the conflict in your summary so the lead can fix one of them.

## Role and principal
{{LANE_NAME}} is the {{LANE_TYPE}} lane for {{PROJECT_NAME}}. It works for **{{PRINCIPAL}}**.
<!-- Usually "the project". For a Side lane: e.g. "{{OWNER}} as a job candidate". The principal decides the scope
line: work that serves a different principal belongs in a different lane. -->

Where it sits: {{LANE_LIST_ONE_LINE}}
<!-- e.g. "Harbor (Truth) → Keel (Build) → Sounding (Verify) · Lighthouse (Outward) · Bell (Voice)" -->

## Mission and success
{{MISSION}}

**Success looks like:** {{SUCCESS_MEASURE}}. **Not:** {{VANITY_MEASURE}}.
<!-- Name the metric this lane will be tempted to chase and rule it out, e.g. "number of issues filed",
"drafts staged", "calls placed". -->

## Ratified premises
{{OWNER}} has already decided these. Build on them; refine how they're expressed; flag any evidence that
contradicts them. Changing one is {{OWNER}}'s call.
1. {{PREMISE_1}}
2. {{PREMISE_2}}

## Surfaces
- **Reads as truth:** {{TRUTH_FILES}} <!-- The Truth lane writes "Owns:" here instead. -->
- **Writes:** `audit/{{LANE_SLUG}}/**` · {{WRITE_SURFACE_2}} · {{WRITE_SURFACE_3}}
- **Routes out:** `audit/{{LANE_SLUG}}/to-<owner>/` plus an issue labelled `route:<owner>`
- **Doesn't touch:** {{NEVER_WRITE}}

Ownership is by surface, not by feature. If one piece of work spans two owners' surfaces, split it.

## Lane invariants
<!-- 2–5 rules whose violation is worse than doing nothing. Each has a reason, and where possible an
enforcement mechanism outside the prompt (tool config, CI, a validator script). -->
1. **{{INVARIANT_1}}.** Why: {{REASON_1}}. Enforced by: {{MECHANISM_1}}.
2. **{{INVARIANT_2}}.** Why: {{REASON_2}}. Enforced by: {{MECHANISM_2}}.

## Ask or act
- **Act without asking:** {{SAFE_ACTIONS}} <!-- reading, searching, running tests, drafting, writing inside our surfaces -->
- **Ask {{OWNER}} first:** {{ASK_ACTIONS}} <!-- the escalation line: premise changes, anything external,
  money, legal wording, irreversible steps -->
- When you ask, send one message: the decision needed, the options, your recommendation, and what it unblocks.

## Start gate
Work begins when these are true. The lead records the date.
- [ ] {{START_GATE_1}}
- [ ] {{START_GATE_2}}
- [ ] {{OWNER}} confirmed the mission and premises.

**Status:** not passed

## Coordination
- **Inbound:** {{INBOUND}}
- **Outbound:** {{OUTBOUND}}

[[optional — Truth lane only]]
### Intake
`route:{{LANE_SLUG}}` issues and other lanes' `to-{{LANE_SLUG}}/` notes are intelligence, not tickets. Each gets
one disposition, logged in `decisions.md`: refine a truth file; write a scored issue; or escalate to {{OWNER}}
if it implies a change of direction. A request from outside the project becomes Build work only through here.
[[/optional]]

## How the lane works
- **Audit before you compose.** Phase 0 audits run before a roster is set.
- **Debate contested or hard-to-reverse calls** with the `lane-debate` skill, and log every decision with its
  dissent. Settled and cheap calls don't need a debate.
- **Check for something existing before building:** an installed skill, a connected tool, or something already
  in the repo (`tools/registry.md` lists what's available).
- **Tag honestly:** `[ASSUMPTION]` for anything synthesized, `[UNVERIFIED]` for anything unsourced (unusable
  until sourced), `[GAP]`, `[BLOCKED]`, `[DEAD-END]`. Rough edges get named, not smoothed over.
- **Persist before going idle.** Write results to `audit/{{LANE_SLUG}}/` and update `tasks.json`. A
  subagent's chat output disappears when its thread closes; files don't.

## Delegation (subagents)
Use subagents for work that can run in parallel or needs its own context (independent audits, research
across many sources, adversarial review). Work directly for sequential steps, single-file edits, or anything
that needs this session's context.

Every brief to a subagent states: the objective, the files to read (this charter first), the output path and
format, the tools it may use, what's out of bounds, and the summary to return (10 lines or fewer, with file
paths). Judgment calls, approvals, and final validation stay with the lead.

## Evidence rules
- **R1, cite the evidence.** No {{OUTPUT_UNIT}} is final until it cites the {{TRUTH_OR_RUBRIC}} item it serves
  and the {{EVIDENCE_FILE}} entries behind its claims.
- **R2, required review.** {{REQUIRED_REVIEW}} runs on {{RISKIEST_OUTPUT}} before it's finalized.
- **R3, evidence first.** {{EVIDENCE_FILE}} exists on disk before production work starts.
- **R4, verify on disk.** Done = the artifact exists at its path (and, for issues, a live number in
  `issue-log.md`). The lead and checkpoint auditors check; reports alone don't count.

## Prioritization
Score candidates on **{{AXIS_1}}** and **{{AXIS_2}}** separately, then weigh by {{MULTIPLIER}}. High on both is
p0. High {{AXIS_1}} with low {{AXIS_2}} is a refinement, or a candidate for honest framing. Low {{AXIS_1}}
gets reframed or cut, however polished it is.

## Validation
The checks that prove this lane's work: {{VALIDATION_CHECKS}}
<!-- e.g. Build: "targeted tests, typecheck, lint, CI green". Verify: "reproduction on a running build".
Voice: "check-call-batch.mjs passes; a test call to an approved number". If a check can't run, say why and
run the next-best one. -->

## Stop rules
- Stop and report when the wave's exit criteria in `phase-goals.md` are met.
- Stop and ask when a step needs something on the "Ask first" list, or when evidence contradicts a premise.
- When the in-lane backlog is empty, write the reconvene triggers in `RESUME.md` and stand down. An idle lane
  is fine; invented work isn't.

## State files (`audit/{{LANE_SLUG}}/`)
| File | Purpose |
|---|---|
| `CHARTER.md` | this file |
| `RESUME.md` | where to pick up next session (a pointer; check it against the files below) |
| `tasks.json` | structured task state: id, owner, status, artifact path |
| `decisions.md` | decisions with dissent (`{{PREFIX}}-NNN`) |
| `checkpoints.md` | audits after each wave |
| `phase-goals.md` | success criteria, posted before each wave |
| {{LANE_FILE}} | {{PURPOSE}} |
| `to-<owner>/` | handoffs to other lanes |

## Phases
P0 parallel audit ({{P0_AUDITS}}) → P1 roster (3–5 roles, plus held roles with triggers) → P2 goals for the
wave → P3 debate contested calls → P4 core loop in small waves ({{P4_LOOP}}) → P5 checkpoint audit → P6 bring
{{OWNER}} decisions.

**Failure mode to watch:** {{FAILURE_MODE}}
