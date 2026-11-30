# Pilot design — {{CAMPAIGN}}

*Written and fixed BEFORE the first live call. `check-launch-gates.mjs` (gate `pilot-design-filed`) refuses
to report READY until the block below is filled in, including a holdout arm.*

## Why this file exists
A small pilot can tell you whether the calls are safe and whether people engage. It cannot, on its own, tell
you that AI calls *cause* bookings: leads who get a call may differ from those who don't, and a few dozen
outcomes are within noise. The simulated round table behind this kit recorded that objection as a standing
dissent ("a pilot at these volumes will not prove AI calls cause bookings"). This file turns it into a rule:
a random holdout arm, a sample size fixed in advance, and no causal or ROI claim until the holdout reaches it.

```pilot-design
primary_outcome: {{e.g. appointment attended, or lead marked qualified by a named person, from the system of record}}
outcome_window_days: {{e.g. 14}}
holdout_share: {{e.g. 0.3 — a random share of eligible, consented leads that gets the existing non-AI process}}
assignment_seed: {{any fixed string; check-call-batch.mjs --pilot assigns each contact_id to an arm from sha256(seed:contact_id), so nobody chooses who gets called}}
min_outcomes_per_arm: {{fixed now; until both arms reach it, results are descriptive only}}
baseline_rate_assumed: {{your best guess at the holdout arm's verified-outcome rate, e.g. 0.10 — marked as a guess}}
minimum_detectable_effect: {{the smallest absolute difference worth acting on, e.g. 0.10}}
expected_eligible_per_day: {{eligible, consented leads per day you really expect}}
pilot_days: {{how long the pilot runs}}
causal_claims_allowed_when: both arms reach min_outcomes_per_arm and the comparison is pre-registered below
decision_owner: {{OWNER}}
```

## The label is computed, not chosen
`check-claims.mjs` computes the sample each arm needs to detect `minimum_detectable_effect` (two-proportion
test, 5% significance, 80% power) and compares it with `expected_eligible_per_day × pilot_days` in the smaller
arm. If it can't get there, the pilot is **DESCRIPTIVE**: an operational-safety pilot. Example (arithmetic, not
evidence): telling 10% from 20% needs about 200 per arm; at 10 eligible leads a day with a 30% holdout, that
takes about 67 days. At typical solo volumes the label will usually be DESCRIPTIVE, and that's the honest result.

`check-claims.mjs` then fails any file in `voice/results/` (or any file with `business-case: true` in its
front matter) that claims lift, ROI, savings or causation while the label is DESCRIPTIVE, and any
"compliant / TCPA-safe / approved by counsel" claim that doesn't cite `voice/counsel/`.

## Pre-registered comparison
{{The one comparison you'll make (e.g. verified-outcome rate, AI arm vs holdout, with cost per verified
outcome including review time), and what result would make you stop, continue, or widen.}}

## What we will say before the holdout reaches its sample
"Descriptive results only: N calls, N right-party conversations, N verified outcomes, no comparison yet."
Nothing in a pitch, update or decision memo may say the calls caused an outcome before then.
