Simulated round table: every seat is a model arguing a position. Nothing here is legal, medical or financial advice, and no seat is counsel.

# Round table, final ruling (chair)
**Question:** How should this one private repo be set up so that Google AI Studio can build the full-stack GUI and its integrations as well as possible, without the app ever becoming a way around the gates on dialing, sending, publishing and payments?

The seats are simulated: security, builder, owner and compliance. When this ruling says a seat argued something or voted a certain way, that is the chair's report of a simulated seat. It is not an established fact and not a real person's view (F15). The evidence is the five listed files and nothing else. Anything else is marked [ASSUMPTION], [UNVERIFIED] or [GAP]. AGENTS.md is not one of the evidence files. Where this ruling relies on it, that is marked [ASSUMPTION: AGENTS.md].

---

## 0. Corrections carried from the draft
- **Scope.** `tools/app-boundary.json` scans the root (`app_dirs: ["."]`) and skips the folders listed in `exclude_dirs`.
- **What exclude_dirs implies.** The draft said a file under an excluded folder (for example `docs/x.ts`) that is imported from `server/` would pass the boundary check. That is **[UNVERIFIED]**. The chair inferred it from the config alone. Whether the scanner follows imports depends on `tools/check-app-boundary.mjs`, which is not in evidence (F1).
  - The question no longer matters. The changed-path allowlist in Q1 makes any AI Studio edit outside the app paths a red PR, whatever the scanner does.
- **The stale `app/...` entries are not harmless.**
  - The `client_dirs` leftovers are harmless.
  - The `allow_in` entry `"app/server/integrations/retell-read"` is a second exemption from `retell-only-via-read-adapter`. Any root `app/` folder would inherit it. Remove it now (F2).
- **Where the control is.**
  - `_credentials_note`: separating the dialing key "is what makes it impossible, not merely forbidden, for an agent to dial".
  - README §Principles: "Enforce in keys, config and code, and test the enforcement."
  - `_shell_note` says something narrower: shell regexes are "a tripwire, not the control: owner signatures and the sandbox are." (F3)
- **Overarching principle, restated.** The control is **key scope plus process isolation**: the app holds no key that can dial, send, publish or pay, and its code can't reach the owner zone. Branch rules, the system-instructions panel and CI regexes are tripwires. CI is the only layer *in the repo* that blocks a merge (F4).
  - This principle holds only if the app's code never runs as the owner's OS user next to the owner zone (SECURITY-1, BUILDER-4, OWNER-1). That is why G-local-sandbox below is a blocker, not a refinement.

---

## Q1. Repo shape
**Ruling: option (a).**
- One repo. The app sits at the root of both `main` and `ai-studio`, with the kit, `voice/`, `tools/`, `docs/`, `contracts/` and `audit/` beside it (research §Consequences).
- AI Studio is linked **only** to the `ai-studio` branch.
- `main` changes only through a PR the owner merges, with required checks green.
- (b) is rejected: subfolder apps are undocumented (research §What we must not assume). (c) is ruled out by the owner.

**AI Studio's push behaviour, stated accurately (F7).** The research says AI Studio pushes to one connected branch, by default `main` per third-party reports, and that pushes to a protected branch are "expected to fail".
- Linking a non-default branch is **[UNVERIFIED]**. It is now a **precondition**: if AI Studio can't be linked to `ai-studio`, stop and reconvene. Do not make `main` linkable.
- That AI Studio force-pushes is [ASSUMPTION: AGENTS.md]. The table treats `ai-studio` as disposable either way.
- After every merge, the **owner** resets it from the owner's terminal: `git push --force origin main:ai-studio`. The kit's shell patterns block force-pushes by agents, not by the owner (BUILDER-7).

**Conditions, all required before AI Studio's first push:**

1. **G-protected-paths, a changed-path allowlist** (BUILDER-1).
   - It runs as a `pull_request_target` job, so the workflow and the checker come from `main`. It reads the head as text only, with `contents: read`, no secrets and no head code.
   - For PRs whose head is `ai-studio`, every added, modified, deleted or renamed path must match: `src/**`, `server/**`, `public/**`, `shared/**`, `fixtures/**`, `index.html`, `package.json`, `package-lock.json`, `vite.config.*`, `tsconfig*`, `metadata.json`, `.env.example`. Anything else fails. That includes AGENTS.md, README.md and any other existing root file.
   - **Inside** the allowlist, these owner-written paths still fail on `ai-studio` PRs (D7):
     - `server/integrations/retell-read/`
     - `server/integrations/gates/`
     - the local-guard and auth middleware
     - the PII logger and serializer module
     - `fixtures/`, `contracts/` and `docs/ai-studio/*`, which already fall outside the allowlist
   - Root `.gitignore` is the exception: it is allowed **additions-only**. Every line on `main` must still be present in the head (BUILDER-2).
   - The denylist (exclude_dirs, `owner_only_paths`, `**/*.sig`, `.github/`, `CODEOWNERS`) stays as a second, explicit error message.
   - It fails any added symlink (git mode 120000). It also fails any import, require or fs/child_process path literal in app code that resolves outside the allowlist (SECURITY-4).
   - On PRs from other branches (the owner's own), it only **posts** the list of protected paths touched, as an advisory (OWNER-3).
2. **The test harness is owned by main** (SECURITY-3).
   - The 401/403 sweep, the canary scan, route-not-in-contract, the PII runtime test and the wording lint live under `tools/` (protected). They are checked out from `main` and invoked by path against the head's build output, never through the head's npm scripts or test files.
   - The head is installed with `npm ci --ignore-scripts` in an unprivileged `pull_request` job that holds only fake canary env values.
   - The 401 sweep also probes paths that are not in the contract: `/api/*`, `/`, unknown routes and template proxy routes.
   - Both jobs are **required checks by name**, so a head that deletes a workflow leaves a required check missing and the PR blocked [ASSUMPTION: GitHub required-check behaviour].
3. **Fix `tools/app-boundary.json`** (owner-reviewed):
   - Remove every `app/...` entry.
   - Add `shared`, `index.html` and `vite.config.*` to client coverage (BUILDER-9).
   - Remove `\.mdx$` from `skip_files`.
   - Fail any non-test file that imports a test file.
   - **Adapter paths use the directory form** for both adapters: `server/integrations/retell-read/` and `server/integrations/gates/`, each with a trailing slash. The rule message and AGENTS.md currently say `server/integrations/retell-read.*`, a file form (F6, SECURITY-9). Update both texts to the directory form in the same owner PR. Add tests proving that `server/integrations/retell-read/index.ts` passes and `server/integrations/retell-read-write.ts` importing retell-sdk fails.
   - **New rules:**
     - `href=["'](tel|sms|mailto):`
     - Twilio `calls.create`
     - `resend`, `emails.send`
     - `hooks.slack.com`
     - `paymentLinks.create`, `invoices.(create|send|finalize)`
     - `rk_live_`
     - `retell-client-js-sdk`
     - Firebase Trigger-Email
     - imports into `agent-team-kit/` or `.agents/`
     - `child_process|execa|\bexec\(|\bspawn\(|\bfork\(|shell\s*:\s*true` everywhere except `server/integrations/gates/`
     - `--kill` everywhere, with no exception (BUILDER-3, SECURITY-5)
     - `host: true` or `0.0.0.0` in server or Vite config (SECURITY-2)
     - every URL literal and fetch/axios target in server code must be on a host allowlist: Gemini; Firebase auth for a later round; `api.retellai.com` only in the read adapter (SECURITY-6)
   - **Copied checkers:** CI fails any app file that is byte-identical to a kit script or shares its name.
   - **Mutation fixtures:** one fixture per plant under `tools/tests`. Each must fail its expected rule id on its own (BUILDER-6, COMPLIANCE-7):
     - a dial call
     - a `define` key leak
     - a `tel:` link
     - an import of `docs/x.ts`
     - an edit under `.github/`
     - a copied checker
     - `--kill`
     - a symlink
     - a real-shaped phone number in a fixture
     - a log line that prints a row
     - a route that returns the phone field

     This extends the README's mutation-check principle, which is written about the kit's gate tests, to app CI (F13). One end-to-end red PR is kept as well.
4. **Personal data stays untracked** (G-pii-untracked, F8, COMPLIANCE-1).
   - Put the SKILL.md template lines in `voice/.gitignore` **rewritten relative to `voice/`**: `consent-ledger.csv`, `attempts.csv`, `dnc.txt`, `batches/`, `vendor/calls.json`, `results/`, plus `app-out/`. Copied verbatim, the `voice/...` prefixes would not match [ASSUMPTION: nested .gitignore patterns are relative to their own folder].
   - The reason for a second file is that AI Studio scaffolds may rewrite the root `.gitignore` [ASSUMPTION].
   - **Before AI Studio's first import**, the owner decides, file by file, for `voice/test-numbers.txt` (and its `.sig`), `voice/counsel/`, `voice/tests/` and `voice/evidence/`: gitignore it, or record that it holds no personal data. **The default is gitignore.** Their signatures are verified locally by the dispatcher.
   - CI fails if any of these paths is tracked. It also runs the phone- and transcript-shaped content scan over `voice/`, even though `voice/` is in exclude_dirs.
5. **Ruleset on `main`** (owner checklist): PR required, required status checks, no force-push, no deletion, no bypass. No required approving review (D7).

**Reopen if:**
- AI Studio causes more than 2 red protected-path PRs in a rolling 30 days by touching non-app files [ASSUMPTION N=2].
- Any non-app edit from `ai-studio` comes back green. Treat this at once as a gate failure.
- AI Studio documents subfolder apps or PR-based pushes.
- AI Studio's grant can write to `main` despite the ruleset. Then move its GitHub connection to a separate write-limited account, still one repo.

## Q2. What the GUI may do near the gates
**The line:**
- The app may **read, compute, and stage drafts in its own output folder**.
- It never writes a file a gate reads.
- It never produces an approval file, signed or unsigned.
- It never names, prefills or triggers an owner act.
- It never shows a status that reads as clearance.

**Allowed:**
- **Display.** Launch-gate status, batch-validation results, parity, audit findings, KILL present or absent, and ledger counts by `contact_id`.
- **Call audit.** The view reads the `audit-calls.mjs` output and the lane's own export (`voice/vendor/calls.json`, SKILL.md §Workflow step 8) through the read-only mount. It never calls Retell's History endpoints live, which keeps it consistent with D6 (F14).
- **Running checkers.** Only through owner-written `server/integrations/gates/`, using `execFile` with a fixed table of {script path, argv constants}.
  - No shell. No caller-supplied `--config`, `--ledger` or `--dnc`. Never `--kill`.
  - The checkers are **not** called "pure". `audit-calls.mjs --kill` writes `voice/KILL`, and the checkers read gitignored personal data. That is why they run only through this adapter, over a read-only mount (F11).
- **Script drafts.** Shown as a diff against the exported agent. The owner downloads them, commits them, applies them and publishes (SKILL.md §Workflow step 1).
- **Subset batch files.** Allowed under D5 only.
- **Handover card.** Batch id, row count, path, the check-call-batch verdict and run time, and "Next: owner approval in your own terminal (owner runbook)" (SKILL.md §Workflow step 7). No hash and no command (D3).

**Not allowed:**
- An Approve button, live or dead.
- Starting an approval.
- Generating an approval file.
  - The reason is the table's inference from the invariants that the owner signs only inputs the owner zone built. The evidence says only that the owner approves with `approve-batch.mjs`, signed with their passphrase, from the owner zone (README §How a real call happens, step 4; F9).
- `tel:`, `sms:` or `mailto:` links.
- Any GitHub write token.
- Any kill action (D2).
- Deleting or renaming `voice/KILL`, ever.
- localStorage or IndexedDB for contact data.

**Status wording** (a table addition; enforced by G-wording-lint, OWNER-7, COMPLIANCE-3/4/5, SECURITY-10):
- **Allowlist.** Status components may show only allowlisted strings: PASS/FAIL and READY/NOT READY word for word, with the tool name, run time and input hash; "tool check, not legal review" on every READY; "see owner terminal" in place of "signed"; and "evidence file present / absent" for attest gates, never "met".
- **Banned words in status components.** Approved, compliant, cleared, legal, safe to call, eligible, callable, consented, verified, OK to dial, cleared to call, counsel approved, and ✓ icons.
  - The kit's own "approved numbers" and "approved purpose phrase" stay legal outside status components.
- **Opt-outs** (replaces the draft's sync-date rule, which was the table's own design, not SKILL.md or the README; F10). For each opt-out, show "IN DNC FILE (synced <date>)" or "MISSING FROM DNC FILE". Flag it OVERDUE if it is still missing after the call day (SKILL.md step 8: "the same day"). Always add "source-system revocation: not verifiable by this app". Never write "logged", "handled" or "resolved".
- **KILL caption.** Every KILL status carries a fixed, required caption: "Stops the owner dispatcher only. Pause Retell batches and flows yourself: see owner runbook." (SKILL.md §Two ways a call gets placed)

**Reopen if:** the kit ships a fail-closed stop channel that the app can raise and can never clear, with a kit test proving both (D2).

## Q3. How AI Studio gets its rules
**Ruling.** The research finds "no evidence AI Studio reads" instruction files. That is an absence of evidence, not proof that it reads none. The table acts as if it reads none (F5).

**Three layers.** CI is the only layer in the repo that blocks a merge. Key scope and the sandbox are the control (F4).

1. **System-instructions panel**, about 20 numbered imperative lines, pasted by the owner. The source text is `docs/ai-studio/SYSTEM_INSTRUCTIONS.md` on `main`, the name AGENTS.md already uses [ASSUMPTION: AGENTS.md; no evidence file fixes the path] (F12, BUILDER-10).
   - The Q1 edit allowlist, and "never create new top-level paths".
   - The never-touch list: every exclude_dirs entry, `owner_only_paths`, `contracts/`, `docs/`, the adapters and the middleware.
   - Never write code that dials, sends, publishes, buys numbers, pays, approves, signs, dispatches, or writes or deletes KILL. Mirror each rule `id` and `message`. If asked to, answer "owner-only" and stop.
   - Keys stay in server code only: no `define` or `loadEnv` into the client. The browser calls only `/api/*`. Bind to 127.0.0.1, never `host: true`.
   - Retell is reached only through the existing `server/integrations/retell-read/`. Checkers run only through the existing `server/integrations/gates/`. Never edit either, and never write `child_process` code anywhere.
   - Fixtures are synthetic, `contact_id` only, with fake phones from the canary range. No personal data in logs, errors or Gemini prompts. Use the provided logger only.
   - The Q2 status-wording rules.
   - One feature per turn; list the files changed.
2. **In the repo, owner-edited:**
   - `docs/ai-studio/BRIEF.md`. It includes the order of work: **the owner commits the contract change first, AI Studio implements second.**
   - `contracts/api.yaml` [ASSUMPTION: AGENTS.md]: every route marked `read` or `stage`, and every field marked `contact_id` / `masked` / `never`.
   - `docs/ai-studio/design.md`.
   - A dependency allowlist.
   - Synthetic fixtures.
   - `docs/owner-runbook.md`, which holds the owner's commands (D3).
3. **CI from `main`:**
   - protected paths
   - boundary rules
   - route-not-in-contract
   - a fail-closed dependency denylist: `twilio`, `stripe`, `nodemailer`, `@sendgrid/*`, `resend`; `retell-sdk` and `@modelcontextprotocol/*` outside the adapter
   - the PII scan
   - the wording lint

**Reopen if:**
- AI Studio is shown to read a repo instruction file. Mirror the panel text into it; CI stays the control.
- A rule blocks a legitimate read feature. Narrow it with an owner-reviewed exception; never switch the rule off.

## Q4. Credentials, auth, deployment
**v1 runs locally from merged `main`, sandboxed, with no Cloud Run deploy (D4).**

**G-local-sandbox** (SECURITY-1, BUILDER-4, OWNER-1; blocker). App code and its dependencies **never run on the owner's host outside the sandbox**: no `npm install`, `npm ci` or `npm run dev` on the host. The only local entry point is a committed launcher (`npm run app:local` calling `tools/app-sandbox.*` [ASSUMPTION: names]), which runs a container or a dedicated macOS user with:
- the app files only, built with `npm ci --ignore-scripts`;
- `voice/` mounted **read-only**, plus one read-write mount, `voice/app-out/` (gitignored);
- no home directory, no `~/.config/agent-team-kit`, no `~/.ssh`;
- egress limited to an allowlist: Gemini, plus `api.retellai.com` from slice 3;
- `-p 127.0.0.1:<port>` only;
- only the allowed keys in its env.

**Self-test, required before any local run.** Plant a read of the owner-zone path and confirm it fails. Confirm that writing anywhere in `voice/` outside `app-out/` fails. Until both are green, local mode is not allowed, **even on fixtures**. This is stricter than the builder's "before real data" version, because fixture runs also execute AI-generated code.

**G-local-guard** (replaces G-owner-auth for v1; SECURITY-2, BUILDER-5, OWNER-5):
- an explicit 127.0.0.1 bind;
- a Host allowlist (`localhost`, `127.0.0.1:<port>`);
- an Origin check on every non-GET request;
- a random per-launch token printed to the terminal and required on every `/api` call. This is a capability token, not a login;
- no CORS middleware;
- CI tests that every route returns 401 without the token and 403 with a foreign Host.

**Firebase Auth and `OWNER_UID`** stay out of v1. They are specified for a later Cloud Run round.

**Keys:**
- **AI Studio Settings:** `GEMINI_API_KEY` only (OWNER-8). AI Studio's preview only ever sees synthetic fixtures. Real-data mode switches on only when the launcher sets `VOICE_DATA_DIR` or `APP_DATA=local`.
- **Container env,** from an env file outside the repo: optionally `GEMINI_API_KEY`; from slice 3, `RETELL_READ_API_KEY`.
- **The read key** is a **new** key, separate from `RETELL_AGENT_API_KEY` (README §setup step 5), with Restrict permissions on: **Agent = Read; Call, Export, Testing, Phone, History = No Access** (D6).
- **Never on the app:** the dial key, the test key, the signing key, any Retell Edit permission, GitHub write tokens, or Stripe, Twilio, email or Slack credentials. No Firestore in v1 (SECURITY-6, COMPLIANCE-6).

**G-pii-redaction** (COMPLIANCE-2; blocker; required before real-data mode):
1. A response serializer driven by the contract drops `never` fields.
2. One logger with a phone and transcript scrubber. No `console.log` of request bodies or rows.
3. The Gemini module accepts only typed script and config inputs.
4. A CI runtime test loads canary-phone fixtures (555-0100–0199 [ASSUMPTION]), exercises every route, error path and the Gemini stub, and fails if a canary appears unmasked in a response, a log or a prompt.
5. No localStorage or IndexedDB for contact data.

**Version check** (SECURITY-8, BUILDER-8). `tools/app-hash.mjs`, owner-written, computes a content hash of the app-allowlist files. The per-push script checks that the container image was built from `main` HEAD. The check is a **tripwire, not an attestation**: the app reports its own version. Key scope and the sandbox are what cover unreviewed code.

**Reopen if:**
- The owner needs the console away from the desk. Then a separate round on a Cloud Run read-only readiness view, behind Firebase plus `OWNER_UID`, with no personal data reaching the cloud without a recorded owner decision.
- Retell's permission model changes.
- The read key is ever found able to dial or write.
- The sandbox self-test ever goes green on an owner-zone read.

## Q5. First slice and verifying each push
**Slice 0 (owner and agents, outside AI Studio, merged to `main` first):**
- every Q1 condition;
- the main-owned harness;
- G-local-sandbox and G-local-guard, with their tests;
- G-pii-redaction scaffolding;
- the wording lint;
- the per-plant mutation fixtures;
- BRIEF, the contract, SYSTEM_INSTRUCTIONS and the owner runbook;
- hand-written stubs of `server/integrations/retell-read/`, `server/integrations/gates/`, the local-guard middleware and the logger;
- `tools/ai-studio-check.sh` (OWNER-4).

**Slice 1 (AI Studio):** Launch readiness on synthetic fixtures shaped like `voice/launch-gates.json` and the checker output, with no exec. Gemini key only; no Retell key (D8).

**Slice 2:** The Batch check screen on fixtures.
- It turns on with real local data only after G-local-sandbox, G-pii-redaction and G-local-guard are green, and the gates adapter's subset test is green.
- Rows are shown by `contact_id` and reason, with **no phone column**.

**Slice 3:** Retell parity through the read adapter, after G-read-key-refuses (SECURITY-7).
- From the owner's terminal, the key must be **refused** on: createPhoneCall, createBatchCall, createWebCall, updateAgent, publish, updateRetellLlm, phone-number create and import, listCalls and getCall.
- It must **succeed** on getAgent and getRetellLlm. If getRetellLlm needs more than Agent = Read [UNVERIFIED], record the exact extra permission as an owner decision and re-run the test.

**Per-push check** (`tools/ai-studio-check.sh`; the time estimate is [ASSUMPTION]):
1. `git fetch`. If there is no new commit on `origin/ai-studio`, it didn't push, whatever the panel says (research: "Verify with `git log` every time"). Re-push; don't reconnect.
2. List the changed paths and flag any path outside the allowlist.
3. Open or update the PR and confirm the checks from `main` are green.
4. Print only the diffs the owner must read: `server/`, `package.json`, `vite.config.*`, stage routes, status strings. Read the diff, not the AI-written commit message.
5. Merge. Run `git push --force origin main:ai-studio` from the owner's terminal. Pull in AI Studio, keeping the GitHub version on conflict. Compare `app-hash`.
6. Rebuild the container from `main` HEAD. **Never run `npm ci` on the host.**

**Reopen if:**
- Two consecutive pushes go missing or diverge. Move generation to Antigravity (research §Related tools) and keep AI Studio for UI prototyping.
- Any mutation fixture or canary comes back green. Freeze local runs of new builds.

---

## Disputes

**D1. Repo shape.**
- **Ruling:** plain (a). No subtree or orphan branch.
- **Deciding consideration:** with `app_dirs: ["."]` and the changed-path allowlist, the remaining harm (AI Studio "tidying" files, diluted context; [ASSUMPTION]) shows up as a red PR. Subtree sync adds manual steps on top of a sync the research already reports as unreliable ("divergent-sync errors").
- **Condition:** BUILDER-1's allowlist is merged first.
- **Reopen:** more than 2 red protected-path PRs in a rolling 30 days [ASSUMPTION N=2], or any green non-app edit. A single AI Studio commit that removes a personal-data ignore line or adds a file under `voice/` triggers immediate review.
- **Vote:** security yes, builder yes (moved), owner yes, compliance yes. **4–0.**

**D2. Kill switch.**
- **Ruling:** no kill action in v1, local or cloud. A RED banner shows the audit finding word for word, the KILL file status read from the read-only mount with its fixed caption, and the owner's stop steps as plain text that names no owner-zone tool.
- **Deciding consideration:** `audit-calls.mjs --kill` already writes `voice/KILL` on a RED finding (SKILL.md §Workflow step 8; README step 5), so the button saves almost nothing. It would need a writable `voice/` mount, which the sandbox exists to deny. Exclusive-create in AI-generated code is a code-level promise, not a mount-level guarantee: whatever can write the stop can usually remove it.
- **Condition:** none. This is the v1 state.
- **Reopen:** the kit ships a fail-closed stop channel (security's append-only, owner-signed-CLEAR `stop.log`, or the builder's stop directory), with a kit test proving the app can raise a stop and can't clear it. Only then mount that path read-write. Also reopen if KILL is ever found missing after a RED audit.
- **Vote:** security no-kill (moved to conditional), builder no-kill, owner no-kill (moved), compliance yes-locally with `wx`. **3–1.**

**D3. Hash and command on the handover card.**
- **Ruling:** neither the hash nor the command appears in the app. `no-owner-zone` stays exactly as written. The owner's commands go in `docs/owner-runbook.md`, which the app may name by path only.
- **Deciding consideration:** the dispatcher "asks the owner to type the batch hash" (`_owner_only_note`) so that the owner looks at the batch. A hash on screen gets copied. Any display-string exception to a line regex is the same shape an exec call can hide in.
- **Condition:** none.
- **Reopen:** `approve-batch.mjs` itself starts printing a hash meant to be compared over a second channel, and only by an owner-reviewed decision.
- **Vote:** **4–0.** Security, owner and compliance moved.

**D4. v1 deployment.**
- **Ruling:** local only, from merged `main`, inside G-local-sandbox and behind G-local-guard. No Cloud Run in v1. The AI Studio preview runs on fixtures only.
- **Deciding consideration:** personal data is gitignored and local (SKILL.md §Personal data stays out of git), so a cloud app has nothing real to work on. Deploy is "only from AI Studio", which means unreviewed workspace code. An unsandboxed local run would break the key principle, so the sandbox is required.
- **Condition:** both sandbox self-tests are green before any local run. The local guard's tests are green.
- **Reopen:** a need for remote use, which means a separate round on Cloud Run.
- **Vote:** security yes, conditional on the sandbox (moved); builder yes (moved); owner yes (moved, accepted the container); compliance yes (moved). **4–0.**

**D5. Batch work in the app.**
- **Ruling:** local only, through owner-written `server/integrations/gates/`.
  - It reads `voice/batches/*.csv` read-only and runs check-call-batch with the step-6 flags hard-coded.
  - "Drop failing rows" writes a **new** file, `voice/app-out/<B-id>.r<n>.csv`, whose rows are a byte-identical strict subset of the input rows, in the original order. This is enforced at runtime and by a CI test with a planted extra or edited row. The app then re-runs the checker on it.
  - The app never writes the ledger, DNC list, attempts file, config or `voice/batches/`. In SKILL.md's words: "Never edit the ledger, DNC list or config to make a row pass."
  - The Voice lane or the owner runs an owner-written `tools/check-batch-subset.mjs` [ASSUMPTION: new] in the terminal, moves the file into `voice/batches/`, and re-runs check-call-batch there before `approve-batch.mjs`. So the app never writes a file a gate reads, and the dispatcher still re-checks every row at dial time.
  - No phone column in the UI.
  - On Cloud Run, batch work is dropped. The contact_id-only kit path is recorded as a [GAP] and not commissioned.
- **Deciding consideration:** removing rows can only reduce calls, and every downstream gate re-checks independently.
- **Condition:** G-local-sandbox, G-pii-redaction and the subset tests are green.
- **Reopen:** any output row is found that isn't in the input, or the app needs to build batches from the ledger.
- **Vote:** 4–0 to allow. On the output location, **3–1** (security proposed `voice/batches/`).

**D6. Read key permissions.**
- **Ruling:** Agent = Read; everything else No Access. Widening needs a recorded owner decision.
- **Deciding consideration:** parity needs only getAgent and getRetellLlm (SKILL.md step 2), and no slice needs Phone or History.
- **Condition:** G-read-key-refuses as expanded under Q5.
- **Reopen:** getRetellLlm needs more permission, or the owner records a transcripts decision (the compliance seat wants counsel's input on that).
- **Vote:** **4–0.** Security and owner moved.

**D7. Required reviews.**
- **Ruling:** no required approving review and no label gate. A branch-origin rule instead: owner-written files are protected for PRs whose head is `ai-studio`. CODEOWNERS is documentation only.
- **Deciding consideration:** a review or label applied under the same identity AI Studio may push as [ASSUMPTION] is self-attestation. A check keyed on branch origin holds regardless of identity.
- **Condition:** this is part of G-protected-paths.
- **Reopen:** AI Studio is found pushing to a branch other than the one it's linked to.
- **Vote:** security, owner and compliance yes; builder for a label applied after the last push. **3–1.**

**D8. Slice 1.**
- **Ruling:** launch readiness on fixtures is slice 1. The batch check on fixtures is slice 2, with real data after its gates. Parity is slice 3.
- **Deciding consideration:** the batch screen is only worth building with real data. Real data needs G-local-sandbox, G-pii-redaction and the gates adapter, none of which exist at slice 1. Readiness carries no phone fields and proves the wording lint first.
- **Condition:** none.
- **Reopen:** slice-0 gates go green early. Then the owner may build slices 1 and 2 together. Also reopen if the batch screen saves the owner no time after 4 weekly cycles [ASSUMPTION].
- **Vote:** security readiness, compliance readiness, builder batch, owner batch. **2–2; the chair breaks the tie for readiness.**

---

## Gates (adopted)
| Id | Condition | Required before |
|---|---|---|
| G-protected-paths | changed-path allowlist plus denylist, from `main`; symlink and path-escape checks; owner-file protection on `ai-studio` PRs; advisory on other branches | AI Studio's first push |
| G-harness-from-main | 401/403, canary, route, PII and wording tests from `tools/`, run against the head's build output, `--ignore-scripts` | AI Studio's first push |
| G-boundary-fixes | Q1.3 merged; every mutation fixture fails its rule id | AI Studio's first push |
| G-main-ruleset | PR, required checks, no force-push, no deletion, no bypass | linking AI Studio |
| G-pii-untracked | SKILL.md paths, the COMPLIANCE-1 paths and `app-out/` untracked; content scan includes `voice/` | AI Studio's first import |
| G-local-sandbox | committed launcher; owner-zone read and `voice/` write self-tests fail as expected | any local run of app code |
| G-local-guard | loopback, Host, Origin, token, no CORS; CI 401/403 | any local run of app code |
| G-pii-redaction | serializer, scrubbing logger, typed Gemini input, canary runtime test, no browser storage | real-data mode |
| G-wording-lint | status-string allowlist, banned words, KILL caption | slice 1 merge |
| G-read-key-refuses | the full refuse and succeed matrix, recorded | slice 3 |
| G-image-from-main | container built from `main` HEAD, app-hash compared (tripwire) | every local rebuild |

## Owner checklist
- Create the repo and the `ai-studio` branch. Set the `main` ruleset and make both CI jobs required checks.
- Decide, file by file, on `test-numbers.txt` and its `.sig`, `counsel/`, `tests/` and `evidence/` **before** AI Studio's import. The default is gitignore.
- Sign in to AI Studio and link only `ai-studio`. If it can't be linked, stop and report back.
- Paste SYSTEM_INSTRUCTIONS.md.
- Set a Google Cloud budget alert and a Gemini quota cap. The amounts are the owner's choice [ASSUMPTION].
- Install the container runtime and run the sandbox self-tests.
- From slice 3: create `RETELL_READ_API_KEY`, store it in an env file outside the repo, and run the refusal matrix.
- After every merge: reset `ai-studio` from `main`.

## Open gaps
- `tools/check-app-boundary.mjs`, the workflow files and DECISIONS.md are not in evidence. The scanner's behaviour is [UNVERIFIED].
- AI Studio's OAuth scopes, non-default-branch linking, and its handling of a force-reset branch are [UNVERIFIED].
- No evidence shows whether `dispatch-batch.mjs` reads anything under `voice/app-out/`. It must not [GAP].
- The kit has no contact_id-only draft path [GAP].
- `references/compliance.md`, `thresholds.md` and `standing-dialer-spec.md` are not in evidence.

## Dissent log
- **compliance:** D2: In local mode the app should be allowed a stop-only 'write voice/KILL' action. One module writes the file with exclusive-create ('wx'), a rule fails any other app line naming KILL, a test proves there is no delete route, and the re-read status and fixed caption remove the false-assurance risk. Refusing it leaves the owner without a one-click stop for something only the audit would otherwise trigger.
- **compliance:** Standing: if the table later lets any personal-data class into the app beyond masked phones and contact_id, I dissent unless the owner first records a decision with counsel's input on that processing. That covers transcripts via History = Read, unmasked numbers, and any personal data on Cloud Run or in Gemini prompts. Simulated seats can't settle that question.
- **builder:** D7: a pull_request_target check requiring an 'owner-reviewed' label applied after the head commit's push time would give a real, deliberate owner act on retell-read/, gates/, auth middleware, contracts/ and package.json. The branch-origin rule does nothing for owner-branch PRs that a compromised workflow could still land.
- **builder:** D8: slice 1 should be the Batch check screen on fixtures, with launch status in the header. It is what the owner will actually use within weeks, and readiness first delays the payoff.
- **builder:** Standing (conditional, not triggered): if the table adopts the batch hash or a copy-paste approve-batch/dispatch-batch command on the handover card, I dissent; it defeats the typed-hash check. If local v1 runs without G-local-sandbox, I dissent; AI-generated code would have read access to the owner zone's dialing and signing keys.
- **owner:** D8: Batch validation is my weekly chore with the most steps. Putting launch readiness first builds the screen I need least, first.
- **owner:** Standing (conditional, not triggered): if the table rules Cloud Run for v1, I dissent. A cloud console can't see the gitignored batch, ledger or audit data, so it would add a deploy surface, Firebase and a hash-check routine while saving me no time on my weekly batches. I'd rather not build v1 at all than maintain that.
- **security:** D5 output location: I proposed voice/batches/<B-id>.r<n>.csv, re-checked in place. The separate app-out/ directory adds a manual move step that will get skipped or done carelessly.
- **security:** Standing (conditional, not triggered): if the table adopts local npm run dev from main without the SECURITY-1 sandbox, I dissent. That runs AI-generated code with read access to the owner's dialing key, which goes around the gates the fixed constraints protect. I also dissent from any narrowing of no-owner-zone that lets the owner's commands appear in app code.

## Resolutions
| id | disposition | how |
|---|---|---|
| SECURITY-1 | fixed | Added G-local-sandbox to Q4 as a blocker. App code never runs on the owner's host outside a committed container or dedicated-user launcher. The launcher has no mount of ~/.config/agent-team-kit or ~/.ssh, mounts voice/ read-only except voice/app-out/, installs with npm ci --ignore-scripts, and limits egress to an allowlist. Local mode, fixtures included, is not allowed until a planted read of the owner-zone path is shown to fail. |
| SECURITY-3 | fixed | Added G-harness-from-main. The 401/403 sweep, canary scan, route-not-in-contract, PII and wording tests live under tools/, are checked out from main and are invoked by path against the head's build output, never through head npm scripts. The 401 sweep also probes non-contract paths. Both jobs are required checks by name. |
| BUILDER-1 | fixed | G-protected-paths is now a changed-path allowlist for ai-studio PRs: src/**, server/**, public/**, shared/**, fixtures/**, index.html, package.json, package-lock.json, vite.config.*, tsconfig*, metadata.json, .env.example. Anything else fails, AGENTS.md and README.md included. The denylist stays as a second message. Root .gitignore is allowed additions-only. |
| BUILDER-3 | fixed | Added an allow_in for server/integrations/gates/ (owner-written, protected on ai-studio PRs). It uses execFile with a fixed table of script paths and argv constants, no shell and no caller-supplied paths. New rules fail child_process/exec/spawn/fork/shell:true everywhere else and fail --kill everywhere. A CI check fails app files that are byte-identical to, or share a name with, a kit script. |
| BUILDER-4 | fixed | Merged into G-local-sandbox, made stricter than proposed: it is required before any local run of app code, not only before real data. Mounts: app files, voice/ read-only, voice/app-out/ read-write, no home directory, egress allowlist. Self-tests: the owner-zone path is absent, and writes to voice/ outside app-out/ fail. |
| OWNER-1 | fixed | Adopted as G-local-sandbox (same gate as G-local-isolated). There is one launcher script, it binds -p 127.0.0.1 only, mounts voice/ read-only with a single output dir read-write, has no home or ~/.config mount, and carries only allowed keys in its env. The per-push checklist now says 'never run npm ci on the host'. |
| COMPLIANCE-1 | fixed | Before AI Studio's first import, the owner decides file by file for voice/test-numbers.txt and its .sig, voice/counsel/, voice/tests/ and voice/evidence/: gitignore (the default), or record that the file holds no personal data. Those paths are added to G-pii-untracked, and the phone/transcript content scan runs over voice/ even though it is an exclude_dir. |
| COMPLIANCE-2 | fixed | Added G-pii-redaction, required before real-data mode. It covers a contract-driven serializer that drops 'never' fields, one scrubbing logger with no logging of rows or bodies, a typed-input-only Gemini module, a CI runtime test with canary fake phones (555-0100–0199 [ASSUMPTION]) across every route, error path and the Gemini stub, and no browser storage for contact data. |
| F1 | fixed | §0 now marks the exclude_dirs import hole [UNVERIFIED], inferred from the config alone, because check-app-boundary.mjs is not in evidence. It also notes that the changed-path allowlist makes the question moot. |
| F2 | fixed | §0 now says the stale allow_in entry is a second exemption from retell-only-via-read-adapter that any root app/ folder would inherit. It is removed in Q1.3. Only the client_dirs leftovers are called harmless. |
| F3 | fixed | The principle is re-cited to _credentials_note and README §Principles. _shell_note is quoted accurately, as naming owner signatures and the sandbox for agent shell commands. The control is restated as key scope plus process isolation. |
| F4 | fixed | Q3 now says CI is the only layer in the repo that blocks a merge, while key scope and the sandbox are the control. |
| F5 | fixed | Q3 now states it as absence of evidence, and says the table acts as if AI Studio reads no instruction files. The reopen condition stays. |
| F6 | fixed | Q1.3 notes that the evidence's rule message uses the file form retell-read.*. The ruling picks the directory form explicitly for both adapters, updates the rule message and AGENTS.md in the same owner PR, and adds tests: retell-read/index.ts passes, retell-read-write.ts fails. |
| F7 | fixed | Force-pushes by AI Studio are labelled [ASSUMPTION: AGENTS.md]. Linking a non-default branch is marked [UNVERIFIED] and made a precondition: if it can't be linked, stop and reconvene. The ai-studio reset is an owner-terminal action. |
| F8 | fixed | The voice/.gitignore lines are rewritten relative to voice/ (consent-ledger.csv, attempts.csv, dnc.txt, batches/, vendor/calls.json, results/, app-out/), with the nested-pattern behaviour marked [ASSUMPTION]. 'AI Studio may rewrite the root file' is marked [ASSUMPTION]. |
| F9 | fixed | The ban on app-generated approval files is now presented as the table's inference from the invariants. The README is cited only for the owner approving with approve-batch.mjs, signed with their passphrase. |
| F10 | fixed | The README 'Only counsel confirms' citation is dropped. The sync-date rule is replaced (per COMPLIANCE-3) by a per-contact_id presence check in dnc.txt, OVERDUE after the call day, plus the 'source-system revocation: not verifiable' caption. Marked as a table addition. |
| F11 | fixed | 'Pure' is dropped. Q2 says audit-calls --kill writes KILL and that the checkers read personal data, so they run only through the owner-written gates/ adapter (allow_in) with fixed argv, never --kill, over a read-only mount. Real batches are governed by D5. |
| F12 | fixed | The ruling uses docs/ai-studio/SYSTEM_INSTRUCTIONS.md and contracts/api.yaml, marked [ASSUMPTION: AGENTS.md], since no evidence file fixes the paths. |
| F13 | fixed | Q1.3 and Q5 now say the mutation fixtures extend the README's mutation-check principle, which is written about the kit's gate tests, to app CI. |
| F14 | fixed | D1–D8 are now defined and ruled in the Disputes section. The call-audit view reads audit-calls output and the lane's own calls.json export through the read-only mount, never Retell History live, which is consistent with History = No Access. |
| F15 | fixed | The ruling states up front that every seat attribution and vote is the chair's report of simulated seats, not established fact. 'Unanimous' and 'unopposed' claims from the draft are dropped in favour of recorded votes. |
