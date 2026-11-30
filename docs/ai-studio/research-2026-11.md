# Google AI Studio + GitHub: what it can do (checked late November 2026)

Sources: AI Studio Build-mode docs (aistudio.google.com/docs/aistudio-build-mode, undated), Google AI developer forum
threads (Aug–Nov 2026), MarkTechPost (2026-07-09), Firebase blog (2026-03, 2026-05), 9to5Google (2026-05-19).
Third-party claims are marked; anything not found in a source is [UNVERIFIED].

## What we can rely on
- **Import from GitHub** into Build mode (Add files → Import from GitHub), since July 2026.
- **Two-way sync** in Settings → GitHub: create or link a repo, push (AI-written commit messages), pull outside
  changes, and resolve conflicts file by file (AI Studio version vs GitHub version).
- **Full stack:** a React client plus a Node.js server runtime (API routes, npm packages, database connections);
  Firestore and Firebase Authentication (Sign in with Google) can be provisioned; **secrets are set in a Settings
  panel and available only to server code** (`GEMINI_API_KEY` is created automatically).
- **Deploy** to Cloud Run from AI Studio (custom domains need a paid Google Cloud project).

## What we must not assume
- ~~**Subdirectories:** nothing documents an app living in a subfolder. Assume AI Studio treats the repo root as the app.~~
  **Superseded:** subfolder import works (see Tested verdicts).
- **Pull requests / branch protection:** not documented. It pushes to one connected branch (default `main`, per
  third-party reports). Expect pushes to a protected branch to fail. **Tested:** no PR flow; it pushes to the
  default branch at link time; a protected target fails (see Tested verdicts).
- ~~**Instruction files** (AGENTS.md, GEMINI.md, rules files): no evidence AI Studio reads them. Rules go in the
  system-instructions panel and the prompt.~~ **Superseded:** AI Studio's agent reads and obeys AGENTS.md.
- **OAuth scopes / org repos:** undocumented.
- **"In sync" means synced:** open forum bugs (Sep–Nov 2026) report the panel saying "in sync" with nothing pushed,
  lost repo bindings after reconnect, and divergent-sync errors. Verify with `git log` every time.
- **Deploy from GitHub/CI:** not documented; only from AI Studio.

## Related tools (for later)
Firebase Studio is being sunset (accessible until 2027-03-22). Antigravity (May 2026) is Google's repo-native
agent tool (desktop, CLI, SDK); AI Studio apps can be exported to it. Jules opens PRs against repos [UNVERIFIED].

## Consequences for this repo (superseded)
~~The app lives at the repo root; AI Studio is connected to an `ai-studio` branch; CI checks that AI Studio changed
only app files.~~ **Superseded by REPO-011:** the app lives in `app/`; AGENTS.md carries AI Studio's rules; the
protected-paths check is cut because `main` takes changes only by PR with green CI.

## Tested verdicts (2026-11-29)
Tested live in AI Studio on 2026-11-29. These override anything above that disagrees.

- **Modes:** Default ("Make changes right away"), Plan and Max. There is no "Build", "Security review" or "Ultra" mode.
- **Import and sync binding:** the import dialog says "Imported code won't stay synced with GitHub". But the first
  "Sync to GitHub" creates a binding. After that, the project stays linked and later syncs push to the same repo.
- **Root import:** AI Studio edited only `package.json`, `server/index.ts` and `vite.config.ts`, and added
  `bun.lock`. It preserved every other file byte for byte.
- **Subfolder import** (for example `app/`): works. AI Studio adds a root `package.json` with workspaces and a root
  `metadata.json`. It preserves every other file.
- **Sync target:** sync targets the repo's default branch at link time ("<branch> branch will be replaced with this
  app's code"). If you link while the default branch is `ai-studio`, pushes go to `ai-studio`. The UI has no PR
  flow and no branch picker. It has a "Disconnect GitHub repository" button.
- **Branch protection:** protection on the target branch blocks the push, with the error "Request contains an
  invalid argument".
- **AGENTS.md:** AI Studio's agent reads and obeys it. It refused a `voice/` edit and cited AGENTS.md.
- **Pull:** manual. "There are changes in both…" shows Step 1 Pull, then Step 2 Push. Push stays disabled until you
  pull. Conflicts resolve per file: you keep one whole version (AI Studio's or GitHub's). There is no line merge.
  Outside edits that do not conflict merge cleanly. History stays linear.
- **Commit author:** AI Studio authors commits with the GitHub account's primary email. This is a privacy risk.
  Turn on "Keep my email addresses private" and use the noreply address.
- **GitHub App access:** the AI Studio GitHub App asked for access to all repos. Restrict it to this one repo.
- **Docs URLs:** `ai.google.dev/gemini-api/docs/aistudio-build-mode` and `.../aistudio-fullstack` now redirect (301)
  to `aistudio.google.com/docs/...`. Neither page shows a last-updated date.

### Briefing corrections
The original briefing had these wrong:
1. Mode names. The modes are Default, Plan and Max.
2. "No evidence it reads AGENTS.md." It reads AGENTS.md and obeys it.
3. Docs location. The docs moved to aistudio.google.com/docs.
4. "Won't stay synced." The sync binding persists after the first sync.
5. "Sync always goes to main." Sync goes to the default branch at link time.
6. Conflict resolution. It is whole-file, not line by line.
7. "Apps must live at the repo root." Subfolder apps work.
