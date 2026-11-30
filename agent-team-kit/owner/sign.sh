#!/usr/bin/env bash
# Sign owner-only files after you've reviewed them (run in YOUR terminal, from the repo root):
#   agent-team-kit/owner/sign.sh voice/voice-config.json voice/launch-gates.json ...
# Writes <file>.sig next to each file. ssh-keygen asks for your passphrase. Any later edit to a file
# invalidates its signature, and the dispatcher refuses until you review and sign again.
set -euo pipefail
for v in CLAUDECODE CLAUDE_CODE_ENTRYPOINT CODEX_SANDBOX CODEX_THREAD_ID; do
  if [ -n "${!v:-}" ]; then echo "refusing: this looks like an agent session ($v is set)." >&2; exit 1; fi
done
[ $# -gt 0 ] || { echo "usage: sign.sh <file> [file...]" >&2; exit 2; }
GITDIR="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || { echo "run from inside your repo" >&2; exit 2; }
ROOT="$(dirname "$GITDIR")"   # the main checkout, even when run from a worktree
OWNER="${KIT_OWNER_DIR:-$HOME/.config/agent-team-kit/$(basename "$ROOT")}"
[ -f "$OWNER/signing_key" ] || { echo "no signing key: run agent-team-kit/owner/init.sh first" >&2; exit 1; }
for f in "$@"; do
  [ -f "$f" ] || { echo "not a file: $f" >&2; exit 2; }
  echo "--- $f"; head -c 4000 "$f"; echo; echo "---"
  read -r -p "Sign $f as reviewed? Type yes: " a; [ "$a" = "yes" ] || { echo "skipped $f"; continue; }
  rm -f "$f.sig"; ssh-keygen -Y sign -f "$OWNER/signing_key" -n agent-team-kit-owner "$f"
done
