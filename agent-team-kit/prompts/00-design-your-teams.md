# Prompt 00 — Design your lanes (run in any chat: ChatGPT, Claude, or Codex)

Attach `README.md`, `core/CHARTER.template.md` and `kit-config.example.md` from this kit, plus anything that
describes your project. Paste the block below. You'll get back `kit-config.md` to save at your repo root.

---

<context>
I'm setting up a "team of lanes" for my project, using the attached kit. Each lane is a separate agent session
(Codex, or Claude Code) in its own git worktree, with a charter, skills, and gated tools. Lanes coordinate only
through GitHub issues with routing labels, and through me. I want the kit's topology applied to my own use case.
</context>

<my_project>
What it is, who it's for, its stage: {{…}}
Me (role, hours per week, what I want to keep control of): {{…}}
Repo and stack: {{…}}
The agent tool I'll use: Codex / Claude Code / both
Outside systems agents may touch (CRM, email, voice-call platform, CMS, payments…), and which I already have: {{…}}
Will agents be involved in phone calls to real people? yes / no / later
</my_project>

<task>
Produce `kit-config.md` in the structure of `kit-config.example.md`.

1. Read the kit first. Then ask me up to 5 questions in one message, only ones whose answers would change the
   design (for example: primary users, decisions already made, what agents must never do in my domain, whether
   there's a second beneficiary, what call consent I actually collect). Infer the rest and mark it `[ASSUMPTION]`.
2. Choose the lanes. Start with Truth + Build + Verify. Add Edge, Outward, Voice or Side only when my answers
   justify them, with a one-line reason each. A new lane is justified by a different beneficiary, a different
   system of record, or a surface big enough to need its own owner. Otherwise, extend an existing lane.
3. For each lane: name, type, slug, a decision prefix (unique; no prefix that's the start of another), mission,
   success measure plus the vanity metric to rule out, 2–4 ratified premises, write surfaces, 2–5 invariants
   (each with its reason **and its enforcement mechanism**: tool config, CI, or a validator), the "ask first"
   list, the start gate, inbound/outbound, two prioritization axes, validation checks, Phase-0 audits, the R1
   evidence file and the R2 review, the failure mode, and a roster of 3–5 roles plus held roles.
4. Project-wide: truth files and their owner; labels; actions only I may take; a draft tool registry
   (capability → tool → tier R0–R3 → lanes allowed), with every R2/R3 capability disabled for agents; 3–8
   domain invariants with reasons.
5. If calls are in scope: the call purposes; informational vs marketing for each; the consent source and its
   exact wording; the states and countries; whether calls are recorded; and a first `voice-config.json`
   using the kit's conservative defaults. Flag every item that needs counsel.
6. Argue against your own design in a short "Objections" section: over-built for my size? Lanes colliding?
   A missing gate? Revise. Keep the objections that still stand, as recorded dissent.
7. End with a 5-line launch order for my setup.
</task>

<constraints>
Keep it as small as the project actually needs. Write rules as outcomes and decision rules, each with its
reason. Use absolute words only for true invariants. Put no status, counts or dates in the config apart from
today's date.
</constraints>
