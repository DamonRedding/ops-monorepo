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
- **Subdirectories:** nothing documents an app living in a subfolder. Assume AI Studio treats the repo root as the app.
- **Pull requests / branch protection:** not documented. It pushes to one connected branch (default `main`, per
  third-party reports). Expect pushes to a protected branch to fail.
- **Instruction files** (AGENTS.md, GEMINI.md, rules files): no evidence AI Studio reads them. Rules go in the
  system-instructions panel and the prompt.
- **OAuth scopes / org repos:** undocumented.
- **"In sync" means synced:** open forum bugs (Sep–Nov 2026) report the panel saying "in sync" with nothing pushed,
  lost repo bindings after reconnect, and divergent-sync errors. Verify with `git log` every time.
- **Deploy from GitHub/CI:** not documented; only from AI Studio.

## Related tools (for later)
Firebase Studio is being sunset (accessible until 2027-03-22). Antigravity (May 2026) is Google's repo-native
agent tool (desktop, CLI, SDK); AI Studio apps can be exported to it. Jules opens PRs against repos [UNVERIFIED].

## Consequences for this repo (see DECISIONS.md)
The app lives at the repo root (AI Studio's assumption); everything else lives in folders AI Studio must not touch.
AI Studio is connected to an `ai-studio` branch, never `main`; changes reach `main` only through a PR the owner
merges, after CI checks that AI Studio changed only app files and that the app contains no route around the gates.
