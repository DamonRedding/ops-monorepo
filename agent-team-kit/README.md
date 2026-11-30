# Agent Team Kit v3 (Codex-first, Retell AI voice calls)

**Just want AI calls? Start at the root [`README.md`](../README.md), "Start here".** It is six steps. You do not
need lanes, AI Studio or anything else on this page for reminder and call-back calls.

Agents prepare everything. Only you dial. The kit keeps safeguards only where a mistake reaches a real person or
money:
- a Retell key for agents that cannot place calls (`RETELL_READ_KEY`, Call = No Access);
- deny rules on every send, publish and pay tool, in your user-level `~/.codex/config.toml`;
- a batch validator (consent, do-not-call, calling window, attempt limits);
- your dialer, with a typed y/N and the kill switch;
- a post-call audit.

Each safeguard has a test. The policies are in [`policies/POLICIES.md`](policies/POLICIES.md). `CHANGES.md` lists
what changed since v2.

## Where things are
```
policies/              POLICIES.md: every calling policy, its floor, and what it causes
scripts/               setup.mjs (sets your policies) · check-tool-gates.mjs · selftest.sh · install-skills.sh
skills/voice-call-staging/   SKILL.md · the validator, launch gates and call audit · examples · references
owner/                 dispatch-batch.mjs: your dialer, run only by you
adapters/codex/        SETUP.md · config.toml.example (copy into ~/.codex/config.toml)
adapters/claude-code/  SETUP.md and examples, if you use Claude Code instead
core/ prompts/         lane charters and launch prompts (optional, see below)
tests/                 offline tests for the dialer, validator, launch gates, call audit and tool-gate check
```

## How a real call happens
1. Codex writes the script with a fixed, linted opening. You place test calls to your own numbers from Retell's
   dashboard. Codex drafts the evidence for each launch gate.
2. A lawyer confirms each rule in writing. You mark the launch gates passed. `check-launch-gates.mjs` prints READY.
3. Codex builds a batch. `check-call-batch.mjs` passes every row.
4. **You** do the dry run and then dial, in your own terminal (`docs/RUNBOOK.md` §1). The dialer asks y/N. It
   refuses if a number dropped off the do-not-call list or the batch's consent rows changed. It checks every row
   again at the moment of dialing.
5. You export the placed calls from Retell and run `audit-calls.mjs`. A RED finding writes `voice/KILL`. Then
   pause anything still running in Retell.

**Batches started in Retell's dashboard are not guarded.** They get no y/N, no dial-time check and no kill
switch. Use your dialer. If you do start a batch in Retell, use a validated batch file and run the audit after it.
Automated Retell flows that dial new leads without your approval of each batch are off
(`skills/voice-call-staging/references/standing-dialer-spec.md`).

## Running several lanes (optional)
A lane is one agent session with a charter, its own git worktree and its own skills. Lanes coordinate through
GitHub issues with routing labels, and through you. The lane types are Truth (direction), Build (the only lane
that commits), Verify (QA), Edge (onboarding surfaces), Outward (drafts messages, never sends), Voice (stages
calls, never dials) and Side (a second beneficiary). The smallest useful set is Truth, Build and Verify.

You need `git` and an authenticated `gh` for lanes.
1. Paste `prompts/00-design-your-teams.md` into any chat with a description of your project. Save the result as
   `kit-config.md` at the repo root and commit it.
2. Open Codex at the repo root and paste `prompts/01-bootstrap-repo.md`. It opens one pull request with
   `AGENTS.md`, the lane folders, skills, labels and CI. Review it and merge it. After bootstrap, the skills are
   also in `.agents/skills/`.
3. Launch Truth first (`prompts/launch-truth-lane.md`, in its own worktree). Launch Build after Truth's first
   wave, Verify after Build's first merges, and Voice when its start gate passes.
4. In every later session, use the `lane-resume` skill. After every wave, use the `lane-checkpoint-audit` skill.

## Principles
- **Guard people and money, trust the rest.** Agents cannot dial, send, publish or pay. Tests prove each gate
  refuses.
- **Every number has a source.** Only a lawyer's written confirmation counts as confirmed.
- **Simulated experts are never counsel.**
- **Done means on disk and checked,** not reported.
- **Name what you don't know:** `[ASSUMPTION]`, `[UNVERIFIED]`, `[GAP]`, `[BLOCKED]`.
