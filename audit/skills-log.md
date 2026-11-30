# Skills log

Every task in setting up this repo used at least two skills, chosen because they shape the result. This records
which ones and what each changed. Agents are listed too.

| # | Task | Skills (and agents) | What each one changed |
|---|---|---|---|
| 1 | Find out what Google AI Studio's GitHub integration really does | **verification-before-completion** (no claim without a source); **prioritization-framework** (the earlier pass that put "check the platform first" at the top); agent: **web researcher** | Every capability in `docs/ai-studio/research-2026-11.md` carries a source or `[UNVERIFIED]`. The findings that matter, all checked: AI Studio assumes the repo root is the app, doesn't open PRs, doesn't read instruction files, keeps secrets on the server, and its sync is reported unreliable. Those findings drove the layout, the branch model and where AI Studio's rules live. |
| 2 | Repo architecture: where the app, the gates and the owner's tools sit | **clean-architecture** (dependency rule, use cases, boundaries); **security-baseline** (six layers: transport, headers, auth, input, secrets, operations) | Clean architecture: the gates are the inner core, the app is an outer ring that may import them and never re-implement them, and the app has *no* dial/send/publish/pay use case at all. Dispatch is a use case that exists only in the owner zone. Security baseline: the app's server holds only a read-scoped Retell key, so a bug in generated code can't place a call; owner-only login with 2FA; headers and CSP; secrets in AI Studio's Secrets panel. |
| 3 | CI guards for what AI Studio pushes | **test-driven-development** (each check's tests written and seen failing first); **security-baseline** (what counts as a secret leak); **clean-architecture** (one adapter may reach Retell) | `tools/check-app-boundary.mjs` (no dial, send, publish, pay, owner-zone access, keys in browser code, or Retell outside the read adapter) and `tools/check-protected-paths.mjs` (the `ai-studio` branch changes app files only). Both were red first, then green; 48 tests. |
| 4 | Decide the open design questions (repo shape, the GUI's line near the gates, how AI Studio gets its rules, credentials, first slice) | **lane-roundtable** (the kit's heavyweight debate mode: four simulated seats, blind positions, cross-examination, independent fidelity check, ruling with dissent); **lane-debate** principles (record dissent, name what would reopen it) | See `audit/roundtables/ai-studio-repo/ruling.md` and `docs/decisions.md`. |

## Implementation (2026-11-29)

| Task | Teammate | Skills | How they shaped it |
|---|---|---|---|
| Kit trim (REPO-002..007) | kit-trimmer | superpowers:test-driven-development; superpowers:verification-before-completion (done by hand); ce-simplify-code (not run) | red-first tests for DNC-only-grows, consent-unchanged, y/N, env-only key; fresh selftest before report |
| App shape, boundary, CI, export | repo-builder | superpowers:test-driven-development; systems-architecture:clean-architecture; engineering:testing-strategy | red tests caught a fail-open scan bug; keys stay server-side behind adapters; tests only where people/money are at stake |
| AGENTS.md, brief, first prompt, runbook, REPO-011 | docs-writer | engineering:documentation; posthog:writing-simplified-technical-english; superpowers:verification-before-completion | one reader per doc; one instruction per sentence for AI Studio; decisions gate + privacy grep |
| REPO-011 dissent | safety-keeper | (review) | condition: deny rules at user level; dialer change check before dispatch; accepted / partly accepted |
| Integration | Lead | superpowers:verification-before-completion; superpowers:test-driven-development | re-ran every check after sync; fixed parity import + gate test; restored the Retell key-scope launch gate |

## GUI through AI Studio (2026-11-29)

Inventory audited first (installed skills confirmed on disk). Gap: no installed skill covers Google AI Studio; covered by the live-tested notes in `docs/ai-studio/research-2026-11.md` plus verification-before-completion.

| Task | Who | Skills | How they shaped it |
|---|---|---|---|
| Make app/ run standalone | app-hardener | superpowers:systematic-debugging; systems-architecture:release-it; superpowers:test-driven-development; superpowers:verification-before-completion | root-caused the import-time crash; lazy kit load with a synthetic fallback that never hides a real KILL; red-first standalone test; fresh runs in-repo and app/-alone |
| Build the GUI | AI Studio's agent (briefed by the Lead) | AGENTS.md + docs/ai-studio/FIRST-PROMPT.md | edited only app/ (plus boot-only root files) |
| Review the GUI | gui-reviewer | code-review, security-baseline (layers 4-5), accessibility-audit, applied by hand: the agent type had no Skill tool (gap; next time use a skill-capable role) | 8 findings, all fixed by AI Studio and re-verified; one finding withdrawn after merge-base re-check |
| Link, CI, export, merges | Lead | superpowers:verification-before-completion; superpowers:test-driven-development | CI runs scripts via bash (sync drops exec bits); lockfile rule in the export scan, red first |
