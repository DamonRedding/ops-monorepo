---
name: issue-authoring
description: Write and file atomic GitHub issues with testable acceptance criteria, evidence links, two-axis scores, and routing labels, recorded in the lane's issue-log. Use when a lane turns backlog items, findings, or triaged signals into work for another lane. Not for comments on existing issues.
---

# Issue authoring

## Standard for every issue
- **Atomic:** the smallest coherent unit of value. "Build the dashboard" isn't atomic; file the stories that
  make it up, and list what's explicitly out of scope with links.
- **Traceable:** names the truth item it serves and the evidence behind it.
- **Testable:** every acceptance criterion is observable. Include at least one failure path.
- **Scored** on the charter's two axes, plus reach and size, giving a priority.

## Steps
1. **Dedupe** against `audit/<lane>/issue-log.md`, `gh issue list --state all` (closed issues too), and the repo
   itself. Don't file what already exists or is already built.
2. Write the body at `audit/<lane>/issues/<slug>.md` using this shape:

```markdown
## Problem
<whose job is blocked or degraded, and how. Grounded in evidence>
**Traces to:** <truth file § / persona> · **Evidence:** <file:line, source, finding>

## Scope
**In:** <the smallest coherent unit>
**Out (→ #issue / follow-up):** <carved-out parts>

## Acceptance criteria
- [ ] AC1 Given <state>, when <action>, then <observable result>.
- [ ] AC2 Failure path: <what happens when it goes wrong>.
- [ ] AC3 <empty / permissions / accessibility / regression pin, as relevant>

## Constraint notes
<invariants or regulated claims this touches, with the evidence-file citation; "None" if none>

## Scores
<axis 1>: H/M/L · <axis 2>: H/M/L · reach: · size: S/M/L → priority:p0/p1/p2
```

3. Run the charter's R2 review if the issue is in the risky class.
4. File it: `gh issue create --title "<verb + object>" --body-file audit/<lane>/issues/<slug>.md --label
   "route:<owner>,priority:<p>,size:<s>,<domain labels>"`.
5. Record the URL and number in `issue-log.md`. **The issue isn't done until both exist.**
6. For a wave, leave one comment on the first issue for the receiving lane: the order, dependencies, settled
   context, and any claim guards.
