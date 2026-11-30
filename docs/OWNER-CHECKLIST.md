---
artifact: launch-checklist
version: "2.0"
created: 2026-11-29
status: draft
---

# Owner checklist

Only you can do these items. They need your accounts, your keys or your money. Agents did everything else.
This file is not in the export.

## 1. GitHub (now, about 10 minutes)
| Item | Done when |
|---|---|
| [ ] Restrict the AI Studio GitHub App to one repo: github.com/settings/installations → Google AI Studio → Configure → Repository access → **Only select repositories** → `DamonRedding/ops-monorepo` → Save | the app's page lists only `ops-monorepo` |
| [ ] Turn on **Keep my email addresses private** at github.com/settings/emails | the setting shows on |
| [ ] Turn on **Block command line pushes that expose my email** on the same page | the setting shows on |
| [ ] After the next AI Studio sync, check the commit author: `git fetch && git log -1 --format='%ae' origin/ai-studio` | it prints the `users.noreply.github.com` address |

If the author still shows your primary email, AI Studio's push may fail with the block setting on. Then check
which email AI Studio uses and set the noreply address as the commit email.

## 2. Google Cloud (optional)
| Item | Done when |
|---|---|
| [ ] Set a budget alert on the Gemini billing account, if you attach a paid project | a test threshold email arrives |

## 3. Retell keys (later, before the app reads real data; about 10 minutes)
Retell → Settings → API Keys → Restrict permissions.

| Key | Permissions | Where it goes |
|---|---|---|
| [ ] App and agent key (`RETELL_READ_KEY`) | Agent **Read**; Call **No Access** | AI Studio Secrets panel; your shell for lane sessions |
| [ ] Dialing key | Call **Edit** | your password manager only. `op run` injects it for one dispatch command (see `docs/RUNBOOK.md`) |

Never put the dialing key in the repo, a shell profile, AI Studio or the app.

## 4. Agent deny rules (once, about 5 minutes)
| Item | Done when |
|---|---|
| [ ] Copy the kit's example deny rules (dial, send, publish, pay) into `~/.claude/settings.json` and `~/.codex/config.toml`. Keep them at user level, not in repo settings, so an AI Studio sync can't remove them | both files contain the deny rules |

## 5. Secret scanning (optional)
gitleaks already runs in CI. GitHub's paid secret scanning is optional on a private repo.

## If something goes wrong
- **A key leaked** (a commit, a log, the browser bundle): revoke it in Retell at once. Create a new key. Update it
  in the Secrets panel.
- **AI Studio pushed something bad:** do not merge the pull request. `main` is safe because it takes only pull
  requests.
