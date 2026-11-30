# Drift audit: what's been built, item by item

**Goal (the owner's words):** a merged, repeatable agent-lane kit, plus its voice-agent workflow, in one private
GitHub repo. That repo connects to Google AI Studio so it can build the GUI and the full-stack integrations. Then
it gets exported cleanly for the owner's friend's project.

**Design stance (the owner's words):** the intended user trusts their agents. Design for lean, agent-driven
workflows rather than heavy infrastructure, isolation layers or ceremony. Keep only the safeguards that protect real
people and money (dialing, sending, publishing, payments); drop anything that exists mainly to contain the agents.

Two working copies exist:
- `KIT` = /Users/dredding/dev/personal/agent-team-kit-v3 (the kit's own repo, with maintainer/ export tooling)
- `REPO` = /Users/dredding/dev/personal/ops-monorepo (the private GitHub repo DamonRedding/ops-monorepo; contains a copy of the kit at agent-team-kit/)

| # | Item | Where | Why it was built |
|---|---|---|---|
| 1 | Lane kit core: charters, AGENTS section, skills (resume, checkpoint, debate, handoff, issue-authoring, tool-audit, skill-install, outreach), launch prompts, Codex/Claude adapters | KIT, REPO/agent-team-kit | the original v2 kit, merged |
| 2 | Voice workflow: batch validator (consent, DNC, window, attempts, v2 bug fixes, floor, provenance), launch gates (22), opening lint, pilot design + holdout + claims guard | KIT skills/voice-call-staging | v3 merge |
| 3 | Retell integration in the kit: gates.json for Retell's MCP (scoped key Call=No Access, endpoint allow-list in voice-guard), parity check, post-call audit, Retell adapter for the owner's dialer | KIT | MERGE-020 |
| 4 | Owner's dialer (`owner/dispatch-batch.mjs`) with dial-time re-check, kill switch, idempotency | KIT owner/ | MERGE-005 |
| 5 | Owner zone outside the repo + ssh signatures on every owner-only file + approve-batch signing + DNC/ledger snapshots | KIT owner/, scripts/lib/owner.mjs | MERGE-018, after a red team showed agents could forge approval paperwork |
| 6 | Linter rules requiring Claude Code sandbox strict mode, owner zone hidden, Codex network off, unlisted-server RED, hook path checks | KIT scripts/check-tool-gates.mjs | MERGE-018/019 |
| 7 | voice-guard hook (blocks R2/R3 tools, unlisted servers, dialing key in env, shell patterns, Retell endpoint allow-list) | KIT scripts/voice-guard.mjs | MERGE-004/018/020 |
| 8 | Test machinery: 137 tests, 55-mutation check, Claude e2e against a stub MCP server, Codex e2e instructions | KIT tests/ | "gates shown to work" |
| 9 | Round-table runner + lane-roundtable skill + Claude Workflow version | KIT scripts/roundtable.mjs | suggestion: reusable heavyweight debate mode |
| 10 | Reference blueprint + source catalog + fidelity audit | KIT reference/, merge/ | merge input |
| 11 | Export tooling: build-export.sh, redaction scan, upstream lock/diff | KIT maintainer/ (not exported) | "export rebuilt with one command" |
| 12 | REPO: app boundary checker + rules (no dial/send/publish/pay, no client keys, Retell only via read adapter, no exec, no tel: links, ...) | REPO tools/ | keep the GUI from bypassing gates |
| 13 | REPO: protected-paths check (ai-studio branch may change app files only) | REPO tools/ | AI Studio syncs the whole repo |
| 14 | REPO: server adapters (read-only Retell gateway with timeouts/breaker; gates bridge) | REPO server/integrations/ | give AI Studio safe building blocks |
| 15 | REPO: CI (guards.yml: boundary, protected paths, kit selftest, gitleaks), branch protection on main, ai-studio branch, CODEOWNERS | REPO .github/ + GitHub settings | repo setup |
| 16 | REPO: docs: AI Studio research, owner checklist, skills log, AGENTS.md | REPO docs/, AGENTS.md | AI Studio connection |
| 17 | REPO: round-table ruling on AI Studio setup, NOT yet implemented: G-local-sandbox (container/VM to run the app), G-local-guard (token, host/origin checks), G-pii-redaction, wording lint, harness-from-main, image-from-main, pull_request_target allowlist | REPO audit/roundtables/ai-studio-repo/ruling.md | round table |
| 18 | The podman VM (already on the machine; started today for item 17's sandbox; now stopped) | local machine | item 17 |
| 19 | Planned but not built: API contract, AI Studio BRIEF and SYSTEM_INSTRUCTIONS, decisions log, owner runbook | — | AI Studio connection |
