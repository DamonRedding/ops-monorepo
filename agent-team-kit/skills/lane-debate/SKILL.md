---
name: lane-debate
description: Settle a contested or hard-to-reverse lane decision with a two-round proponent vs adversary debate run by parallel subagents, then log the decision with recorded dissent. Use for direction calls, architecture forks, segment or script choices, and severity disputes. Skip for settled, cheap, or easily reversed calls.
---

# Lane debate

## When it's worth it
Use a debate when the call is contested, or would be expensive to undo. Don't debate a call that's cheap to
reverse: make it and log it. If settling the question would mean overturning a ratified premise in the
charter, take it to the owner instead of debating.

## Round 1 (spawn in parallel, then wait for both)
Give each side the same evidence pack: the file paths, plus the question phrased as named options.
- **Proponent** → `audit/<lane>/debate-<slug>-r1-pro.md`: the strongest evidence-backed case for option A,
  including what it costs and what it gives up.
- **Adversary** (the `adversary` custom agent if installed) → `audit/<lane>/debate-<slug>-r1-con.md`: the
  strongest case against A and for the best alternative, plus one falsifiable test that would settle it.
- Each side tags `[ASSUMPTION]` on anything it didn't source, and returns a summary of 10 lines or fewer.

## Round 2 (spawn in parallel)
Each side reads the other's file and writes a short `-r2` file: what it concedes, what it rebuts, and **new
evidence** (a measurement, a source, a quick test). Round 2 is for resolving the disagreement, not repeating it.

## Decision (the lead writes it)
Add a `decisions.md` entry with: the decision; which arguments carried it; the alternatives rejected; the
**recorded dissent** (the strongest objection still standing, attributed to whoever raised it); and the test or
signal that would reopen the question. If a measurement can settle it, prefer the measurement. If the decision
crosses the charter's "Ask first" line, send the owner one message: the decision, both cases in two lines
each, and your recommendation.
