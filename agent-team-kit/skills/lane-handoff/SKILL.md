---
name: lane-handoff
description: Route a finding, signal, or question to the lane that owns it (write a to-<owner> note and a route:<owner> issue), or triage incoming handoffs as the receiving lane. Use when work falls outside your lane's surface, when a prospect or caller asks for something, or when processing route:<lane> issues.
---

# Handoffs between lanes

## Sending (you found something that isn't yours)
1. Check the owner in `AGENTS.md`'s lane table, and the owner's charter "Surfaces" section.
2. Dedupe first: `gh issue list --state all --search "<keywords>"`. If an issue already exists, comment on it
   instead.
3. Write `audit/<your-lane>/to-<owner>/<yyyy-mm-dd>-<slug>.md`:
   - **Type:** finding · signal · question · dependency
   - **What:** the facts, each with evidence (file:line, URL, transcript id, CRM record id)
   - **Why it's yours:** which of the owner's surfaces or truth files it touches
   - **What we're not doing:** we aren't fixing, filing or rewording it ourselves
   - **What would unblock us:** or "nothing; FYI"
4. Open an issue labelled `route:<owner>` (plus `signal:<kind>` for outside-world signals) whose body links the
   note. Move on.

Requests from outside the project (users, prospects, callers) go to the **Truth** lane, even when they look
like a Build ticket. Truth decides whether they become work.

## Receiving (you own the surface)
For each `route:<your-lane>` issue or note, choose one disposition and log it in `decisions.md`:
- **Absorb.** It refines something you own; update the file.
- **Author.** It becomes scored, atomic work; use the `issue-authoring` skill.
- **Decline.** Already handled, out of scope, or churn; say why on the issue.
- **Escalate.** It implies changing a ratified premise; send the owner one message.

Then remove your `route:` label (or close the issue) so the queue reflects reality.
