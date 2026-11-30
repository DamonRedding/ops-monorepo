---
artifact: launch-checklist
version: "1.0"
created: 2026-11-29
status: draft
---

# Owner checklist: connect the repo to GitHub and Google AI Studio

Only you can do these: they need your accounts, keys or money. Everything else is already in the repo or is the
agents' work. Do them in order; each step says how to check it worked.

| Field | Value |
|---|---|
| What | This repo on GitHub (private), connected to Google AI Studio on its own branch, with the guards required |
| Launch type | Setup (no calls to anyone; nothing here dials) |
| Owner and go/no-go | You |

## 1. GitHub (day 0, ~15 min)
| Item | Done when |
|---|---|
| [ ] Create a **private** repository (personal account or an org you control). Don't add a README or licence | it exists, visibility = Private |
| [ ] Push this local repo: `git remote add origin git@github.com:<you>/<repo>.git && git push -u origin main` | `git log origin/main` matches local |
| [ ] Create the AI Studio branch: `git push origin main:ai-studio` | the `ai-studio` branch exists on GitHub |
| [ ] Protect **main**: Settings → Branches → add rule for `main`: require a pull request; require status checks **app boundary**, **ai-studio changes app files only**, **lane kit selftest**; block force pushes; include administrators | a direct `git push origin main` from a test commit is rejected |
| [ ] Don't protect `ai-studio` against force pushes (AI Studio may need to); its changes only reach `main` through a PR | — |
| [ ] Replace `{{OWNER_GITHUB_USERNAME}}` in `.github/CODEOWNERS` | no `{{` left in the file |
| [ ] Turn on 2FA for your GitHub account, Dependabot alerts and secret scanning (Settings → Code security) | both show "Enabled" |

## 2. Google AI Studio (day 0, ~20 min)
| Item | Done when |
|---|---|
| [ ] Sign in to AI Studio with the Google account that will own the app; turn on 2FA for it | — |
| [ ] Build → Import from GitHub → this repo. In Settings → GitHub, connect it to the **`ai-studio`** branch, never `main` | the GitHub panel shows the repo and branch `ai-studio` |
| [ ] Paste `docs/ai-studio/SYSTEM_INSTRUCTIONS.md` into the app's system-instructions panel | the panel shows the text |
| [ ] Secrets panel: add `RETELL_READ_API_KEY` (step 3) and `ALLOWED_OWNER_EMAIL`. `GEMINI_API_KEY` is created automatically. **Add no other Retell key, ever** | the Secrets panel lists exactly these |
| [ ] Turn on Firebase Authentication (Sign in with Google) when AI Studio offers it; the app admits only `ALLOWED_OWNER_EMAIL` | a different Google account gets "not allowed" |
| [ ] After each AI Studio push: check the PR's CI on GitHub, then `git fetch && git log origin/ai-studio`. AI Studio's "in sync" has been wrong for others | the commit you expect is on GitHub |

## 3. Retell keys (day 0, ~10 min; Retell → Settings → API Keys → Restrict permissions)
| Key | Permissions | Where it goes |
|---|---|---|
| [ ] `RETELL_READ_API_KEY` (the app's) | Call **No Access**, Export No Access, Testing No Access; Agent, Phone, History **Read** | AI Studio Secrets panel (and Cloud Run secrets if you deploy) |
| [ ] `RETELL_AGENT_API_KEY` (lane sessions) | the same as above | your shell, only when starting a lane session |
| [ ] `RETELL_TEST_API_KEY` (test calls) | Call **Edit**, rest Read | only the shell you start the voice-test session from; unset after |
| [ ] dialing key (yours) | Call **Edit** | `~/.config/agent-team-kit/<repo>/dial_key`, `chmod 600` (`agent-team-kit/owner/init.sh` sets up the folder) |
| [ ] Screenshot each key's permission table into `voice/evidence/retell-keys.md` (launch gate G2-retell-key-scoped) | — |

## 4. Billing and deploy (when you're ready to deploy, not before)
| Item | Done when |
|---|---|
| [ ] Decide whether the app needs to be online at all, or runs only in AI Studio's preview. A console for one person is often fine in preview | decision noted in `docs/decisions.md` |
| [ ] If deploying: attach a paid Google Cloud project, set a **budget alert**, deploy to Cloud Run from AI Studio, require authentication (no public unauthenticated access) | budget alert email arrives on a test threshold; an incognito visit is refused |
| [ ] Set the same two secrets in Cloud Run; never put `RETELL_DIAL_API_KEY` there | — |

## Go / no-go before AI Studio's first PR is merged
- [ ] CI green on the PR: app boundary, ai-studio changes app files only, kit selftest.
- [ ] `node tools/check-app-boundary.mjs .` passes locally on the merged result.
- [ ] The app's Secrets panel holds only the read-scoped Retell key.

## If something goes wrong
- **AI Studio pushed something bad:** don't merge the PR; reset `ai-studio` to `main` (`git push -f origin main:ai-studio`)
  and re-import in AI Studio. `main` is untouched because it only takes PRs.
- **A key leaked** (in a commit, a log, the browser bundle): revoke it in Retell at once, create a new one, and
  rotate it in the Secrets panel. GitHub's secret scanning may flag it first.
- **The sync panel and GitHub disagree:** trust GitHub. Download the project ZIP from AI Studio as a backup before
  resolving conflicts.

## Check-ins
After the first AI Studio session, and then weekly while the app is being built: open the latest PR, read the CI
results, skim the diff for anything near Retell or keys.
