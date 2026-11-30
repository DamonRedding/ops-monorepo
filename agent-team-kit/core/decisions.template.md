# {{LANE_NAME}} — Decisions Log (with required recorded dissent)

> Every entry carries EITHER a named dissent OR the line:
> `Dissent solicited from [teammate]; here is why it did not hold: [reason]`.
> Every final entry carries `**Reopen if:**` (the test or signal that would reopen it).
> CI enforces both (`agent-team-kit/scripts/check-decisions.mjs`).
> Reversing a recorded decision takes a debate round. Each entry names the capabilities that shaped it.
> **Ids:** `{{PREFIX}}-NNN`, allocated at the last moment. Re-grep the highest id on `origin/main`
> immediately before appending AND before pushing; renumber on your branch if it moved. CI rejects duplicates.

---

## {{PREFIX}}-001 — Roster composition

**Date:** {{DATE}} · **Owner:** lane lead · **Status:** proposed → soliciting dissent → final

**Decision:** {{WHAT_WAS_DECIDED}}

| Seat | Role | Origin (NEW / REPURPOSED from a P0 auditor) | Capabilities (from tools/registry.md) |
|---|---|---|---|
| {{seat}} | {{role}} | {{origin}} | {{capability}} + {{capability}} |

**Held seats:** {{seat}} (trigger: {{trigger}})

**Why this shape, compared with the alternatives:**
- *{{alternative}}*: rejected because {{reason}}.

**Dissent:** {{named dissent}} — OR — `Dissent solicited from {{teammate}}; here is why it did not hold: {{reason}}`

**Reopen if:** {{the test, measurement or event that would reopen this}}

**Capabilities that shaped this decision:** {{capability}} + {{capability}}

---

## {{PREFIX}}-NNN — {{Title}}

**Date:** · **Owner:** · **Status:** · **Supersedes / superseded by:**

**Context:** what forced a decision, with links to the evidence.

**Decision:**

**Alternatives considered:**

**Dissent:**

**Reopen if:**

**Capabilities used:**

**Follow-ups:** issues filed (#), handoffs written (`to-<owner>/…`), escalations to {{OWNER}}.
