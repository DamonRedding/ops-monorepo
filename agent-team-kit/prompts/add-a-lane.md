# Add a lane later (or decide not to)

**Use:** paste this into Codex or Claude Code when you feel you need a new team. It first checks whether you do.

---

I think I need a new lane for: {{describe the work}}.

**Step 1: should this be a new lane at all?** Read `AGENTS.md` and every `audit/*/CHARTER.md`, then decide with
this test:
- A **new lane** is justified by a **different principal** (who benefits: e.g. me as a candidate vs the
  project) **or** a **different system of record** (where the output lives: a CRM, an external tool) **or** a
  surface no existing lane owns that is big enough for its own roster.
- Otherwise, **extend an existing lane**: add a seat or a held seat to its charter, or widen its surface list.

Give me the verdict, with the reasoning in 3 lines or fewer. If it's "extend", draft the charter edit as a diff
and stop.

**Step 2 (new lane only): draft the charter.**
- Use `agent-team-kit/core/CHARTER.template.md`, using the most similar existing charter as the structural
  model (and say which one).
- Fill in: name, type, slug, a **unique decision prefix** (check it against the CI guard's `PREFIXES`), mission,
  success measure + vanity metric, ratified premises (ask me for these; don't invent them), write surfaces,
  3–5 hard constraints each with a reason, start gate, inbound/outbound, escalation line, two axes, R1–R4,
  file map and phase map.
- Write the **topology block** so it states exactly where the new lane sits relative to every existing lane,
  and what it reads, writes and routes out.
- List the **edits other lanes need** (their "Where it sits" lines, `AGENTS.md`'s lane table, the CI `PREFIXES`, a new
  `route:` label, and the tool registry's "Lanes allowed" column, plus any new R2/R3 tools gated in config). Don't edit other lanes' charters without my approval.

**Step 3:** open one PR with the new `audit/<slug>/` scaffold (charter, RESUME, tasks.json, decisions, checkpoints,
phase-goals), the `AGENTS.md` table row, the CI prefix and the label. Then pick the closest
`prompts/launch-*.md` and adapt it into `audit/<slug>/LAUNCH.md` for this lane.
