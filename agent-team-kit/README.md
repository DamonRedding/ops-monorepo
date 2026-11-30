# Agent Team Kit v3: lanes of agents for one repo (Codex-first, works in Claude Code; voice calls via Retell AI)

This kit lets one person run several agent sessions in parallel on one project. Each session is a **lane**
with a charter, its own git worktree, a set of skills, and tools gated by risk. Lanes never talk to each other
directly: they coordinate through **GitHub issues with routing labels** and through **you**.

v3 is built for projects where **AI voice agents call real people**, set up for **Retell AI** and its hosted MCP
server. Agents prepare everything; only you dial. The kit trusts your agents and keeps safeguards only where a
mistake reaches a real person or money: a scoped Retell key that can't place calls, deny rules on every send,
publish and pay tool, a batch validator (consent, do-not-call, calling window, attempt limits), your dialer with a
typed y/N, and a post-call audit, each tested. `CHANGES.md` says what's new since v2.

---

## The topology

```
                    ┌──────────────────────────────────┐
                    │ YOU: ratify direction, send,     │
                    │ dial, publish, deploy, sign, pay │
                    └───────────────┬──────────────────┘
                     decisions ▲    │ approvals (incl. call batches, typed at dispatch)
  ┌──────────┐ issues ┌──────────┐ PRs ┌──────────┐
  │  TRUTH   │──────▶│  BUILD   │────▶│  VERIFY  │── route:<owner> ──┐
  │ what/why │◀──────│ commits  │      │ QA / UAT │                   │
  └──────────┘ route └──────────┘      └──────────┘                   │
     ▲  ▲  ▲                                                       ┌──┴───┐
     │  │  └───────────── route:truth ────────────────────────────│ EDGE │
     │  │ signal:market                                            └──────┘
  ┌──┴───────┐   ┌──────────┐        ┌──────────┐
  │ OUTWARD  │   │  VOICE   │        │   SIDE   │  different beneficiary;
  │ drafts   │   │ stages   │        │(optional)│  presents, never changes
  │ only     │   │ calls    │        └──────────┘
  └──────────┘   └──────────┘
```

| Type | Owns | Never does | Needed? |
|---|---|---|---|
| **Truth** | Direction, truth files, the issue backlog | Write code | Always |
| **Build** | Implementation (the only lane that commits) | Take tickets straight from outsiders | Always |
| **Verify** | QA, UAT, accessibility, regression | Fix what it finds | Strongly recommended |
| **Edge** | Landing, signup, onboarding, navigation, offboarding | Commit; redefine core truth | When those surfaces need their own owner |
| **Outward** | Written outreach: research, drafts, CRM | **Send** | When agents prepare messages to real people |
| **Voice** | AI phone agents: scripts, test calls, launch gates, validated batches, transcript review | **Dial a contact, publish an agent** | When AI voice calls are involved |
| **Side** | Work for a second beneficiary | Change the work it presents | Only with a second principal |

The minimum useful setup is **Truth + Build + Verify**.

## From this README to a running setup (Codex + Retell)

**You need:** Codex (CLI, IDE or app) or Claude Code; `git`; `gh`, authenticated; Node 18+. For Voice: a Retell AI
account, a real consent source, licensed counsel before the first real call, and a password manager that can inject
an env var for one command (e.g. 1Password's `op run`).

1. **Commit the kit to your repo.** Copy this folder into your repo as `agent-team-kit/`, run
   `agent-team-kit/scripts/selftest.sh` (offline, no tokens; `SELFTEST PASSED`), and commit it to `main`. The
   bootstrap works in a worktree made from `origin/main`, so the kit has to be committed first.
2. **Design your lanes:** paste `prompts/00-design-your-teams.md` into any chat with a description of your
   project. Save the result as `kit-config.md` at the repo root and commit it too.
3. **Bootstrap:** open Codex at the repo root and paste `prompts/01-bootstrap-repo.md`. It writes `AGENTS.md`, the
   lane folders, skills, the tool registry and gate manifest, gated tool config, labels and CI, as one PR. Review
   it, merge it.
4. **Make three Retell API keys** (Retell → Settings → API Keys → Restrict permissions):
   - **agent sessions** (`RETELL_AGENT_API_KEY`): Call = No Access, Export = No Access, Testing = No Access,
     Agent / Phone / History = Read. With Call = No Access, Retell refuses every call made with it.
   - **test calls** (`RETELL_TEST_API_KEY`): Call = Edit; set it only in the shell where you start the test session.
   - **dialing** (yours): Call = Edit. Keep it in your password manager. It reaches the dialer only as
     `RETELL_DIAL_KEY` for the one command (`op run -- node agent-team-kit/owner/dispatch-batch.mjs …`): never in a
     file, never in a shell profile.
5. **Read `adapters/codex/SETUP.md`** (or `adapters/claude-code/SETUP.md`), then check that every send, publish,
   dial and pay tool is denied:
   `node agent-team-kit/scripts/check-tool-gates.mjs --gates tools/gates.json --codex .codex/config.toml` → PASS.
6. **Launch Truth first** (`prompts/launch-truth-lane.md`, in its own worktree). Launch Build after Truth's first
   wave, Verify after Build's first merges, Voice when its start gate passes.
7. **Every later session:** the `lane-resume` skill. **After every wave:** the `lane-checkpoint-audit` skill.

## How a real call happens (Voice, with Retell)
1. The Voice lane writes the script (a fixed, linted opening), tests it on your own numbers in the
   `codex --profile voice-test` session (you approve each call), and drafts the evidence for each launch gate.
2. You mark the consent, disclosure and opt-out launch gates passed, record counsel's review, and
   `check-launch-gates.mjs` reports READY.
3. The lane builds a batch; `check-call-batch.mjs` passes every row.
4. **You** dry-run it, then dial it, in your own terminal:
   `op run -- node agent-team-kit/owner/dispatch-batch.mjs --root . --batch B-001` and the same with `--live`, which
   asks y/N. Your dialer refuses if any number has dropped off the do-not-call list since it last saw it, or if the
   batch's consent rows changed since it first saw the batch, and re-checks every row at the moment of dialing.
   Each call goes through Retell with the approved agent version, Retell's own do-not-call check and an idempotency
   key. Or launch the validated batch from Retell's batch UI.
5. Afterwards, `audit-calls.mjs` checks every call Retell actually placed. A RED finding writes `voice/KILL`
   and tells you to pause Retell.

Agents can't dial: their Retell key has calls disabled, and the dialing key exists only in your password manager.
Automated Retell flows that dial new leads with no per-batch approval are off by default
(`references/standing-dialer-spec.md`).

## What's in the kit
```
README.md · CHANGES.md · kit-config.example.md
core/                  AGENTS.md section · charter, decisions (dissent + reopen), RESUME, tasks, checkpoints, phase goals,
                       handoff and issue templates · tool registry · gates.template.json (tool names by risk tier)
owner/                 dispatch-batch.mjs (your dialer, run only by you)
adapters/codex/        SETUP.md · config.toml.example · voice-test.config.toml.example · agents/*.toml
adapters/claude-code/  SETUP.md · settings.json / mcp.json / voice-test examples
skills/                lane-resume · lane-checkpoint-audit · lane-debate · lane-handoff · issue-authoring
                       tool-audit · skill-install · outreach-staging · voice-agent-prompt
                       voice-call-staging (validator, launch gates, call audit, Retell adapter, references, templates)
scripts/               selftest.sh · check-tool-gates.mjs · check-decisions.mjs · validate-skills.mjs
                       install-skills.sh · install-guards.sh · ci-snippet.yml
prompts/               00-design · 01-bootstrap · launch-{truth,build,verify,edge,outward,voice,side} · add-a-lane
tests/                 offline tests (dialer, validator, launch gates, call audit, Retell adapter, tool-gate lint)
```

## Principles
- **Outcomes, not procedures.** Prompts say what done looks like and when to stop; procedures live in skills.
- **Trust the agents; guard people and money.** Every action that reaches a person or costs money (dialing,
  sending, publishing, paying) is impossible for agent sessions (their vendor key can't do it) or denied in tool
  config, and stays with you. Tests prove each of those gates refuses. Nothing else is fenced.
- **Every rule carries its reason**; absolute words only for true invariants.
- **Every number carries its provenance**: law (a pointer), counsel-confirmed, pilot-default or table-addition.
  Only counsel confirms.
- **Simulated experts are never counsel.** Debates sharpen questions; they don't answer legal ones.
- **Persist or it didn't happen.** Done means on disk with live ids, verified, not reported.
- **Recorded dissent** on every decision, enforced in CI; reversing one takes a debate round.
- **Author by owner, not by finder.** Out-of-surface findings get routed, not fixed in place.
- **Name what you don't know:** `[ASSUMPTION]`, `[UNVERIFIED]`, `[GAP]`, `[BLOCKED]`.

Placeholders look like `{{UPPER_SNAKE}}`; `<!-- comments -->` are guidance to delete; `[[optional]]` blocks are
for some lane types only.
