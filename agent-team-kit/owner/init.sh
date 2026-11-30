#!/usr/bin/env bash
# Set up the owner zone for one repo. Run it once, in YOUR terminal (never in an agent session), from the repo root:
#   agent-team-kit/owner/init.sh
# It creates (default) ~/.config/agent-team-kit/<repo-name>/ — override with KIT_OWNER_DIR — containing:
#   kit/            a pinned copy of the owner tools (dispatcher, approver, validator, gate checker, hook)
#   hooks/voice-guard.mjs   the hook your agent configs point at (outside the repo, so agents can't edit it)
#   signing_key(.pub)       an ed25519 key WITH a passphrase: it signs approvals and owner-only files
#   allowed_signers         the only key the dispatcher accepts
#   adapter.mjs             your vendor adapter (from the template; you fill it in)
#   approvals/              signed batch approvals and their DNC/ledger snapshots
# Re-run after upgrading the kit to refresh kit/ and hooks/ (your key, adapter and approvals are kept).
#
# The zone is only safe if agent sessions can't write or read it: Codex lanes run with sandbox_mode
# "workspace-write" (writes limited to the repo); Claude Code lanes run with the sandbox on and this folder in
# sandbox.filesystem.denyRead/denyWrite. See adapters/*/SETUP.md.
set -euo pipefail
for v in CLAUDECODE CLAUDE_CODE_ENTRYPOINT CODEX_SANDBOX CODEX_THREAD_ID; do
  if [ -n "${!v:-}" ]; then echo "refusing: this looks like an agent session ($v is set). Run this in your own terminal." >&2; exit 1; fi
done
KIT="$(cd "$(dirname "$0")/.." && pwd)"
GITDIR="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || { echo "run from inside your repo" >&2; exit 2; }
ROOT="$(dirname "$GITDIR")"   # the main checkout, even when run from a worktree
OWNER="${KIT_OWNER_DIR:-$HOME/.config/agent-team-kit/$(basename "$ROOT")}"
case "$OWNER/" in "$ROOT"/*) echo "refusing: the owner zone ($OWNER) must be outside the repo" >&2; exit 1 ;; esac

mkdir -p "$OWNER/kit" "$OWNER/hooks" "$OWNER/approvals"; chmod 700 "$OWNER"
rm -rf "$OWNER/kit"; mkdir -p "$OWNER/kit/skills/voice-call-staging" "$OWNER/kit/scripts"
cp -R "$KIT/owner" "$OWNER/kit/owner"
cp -R "$KIT/skills/voice-call-staging/scripts" "$OWNER/kit/skills/voice-call-staging/scripts"
cp -R "$KIT/scripts/lib" "$OWNER/kit/scripts/lib"
cp "$KIT/scripts/check-tool-gates.mjs" "$KIT/scripts/voice-guard.mjs" "$OWNER/kit/scripts/"
cp "$KIT/scripts/voice-guard.mjs" "$OWNER/hooks/voice-guard.mjs"
echo "  + pinned owner tools in $OWNER/kit (kit $(cd "$KIT" && git rev-parse --short HEAD 2>/dev/null || echo 'unversioned'))"

if [ ! -f "$OWNER/signing_key" ]; then
  echo "Creating your signing key. Choose a passphrase you will type each time you approve (agents can't type it)."
  ssh-keygen -t ed25519 -f "$OWNER/signing_key" -C "agent-team-kit-owner" -q
fi
if ssh-keygen -y -P "" -f "$OWNER/signing_key" >/dev/null 2>&1; then
  echo "refusing: $OWNER/signing_key has no passphrase, so any process running as you could sign. Re-create it with one:" >&2
  echo "  rm $OWNER/signing_key*; agent-team-kit/owner/init.sh" >&2; exit 1
fi
printf 'owner namespaces="agent-team-kit-owner" %s\n' "$(cat "$OWNER/signing_key.pub")" > "$OWNER/allowed_signers"
echo "  + allowed_signers"
if [ ! -f "$OWNER/adapter.mjs" ]; then
  if [ "${VENDOR:-retell}" = "retell" ]; then
    cp "$KIT/skills/voice-call-staging/assets/retell-adapter.mjs" "$OWNER/adapter.mjs"
    [ -f "$OWNER/retell.json" ] || printf '{\n  "from_number": "+1XXXXXXXXXX",\n  "agent_id": "agent_...",\n  "agent_version": 0\n}\n' > "$OWNER/retell.json"
    echo "  + adapter.mjs (Retell) and retell.json (fill in from_number, agent_id and the published agent_version you approve)"
    echo "  ! put your Retell DIALING key (Call = Edit) in $OWNER/dial_key and chmod 600 it; never export it in a shell you start agents from"
  else
    cp "$KIT/skills/voice-call-staging/assets/vendor-adapter.template.mjs" "$OWNER/adapter.mjs"; echo "  + adapter.mjs (template: fill it in for your vendor)"
  fi
fi
chmod -R go-rwx "$OWNER"

cat <<EOF

Owner zone ready: $OWNER
Next:
  1. Point the hooks at $OWNER/hooks/voice-guard.mjs (Codex [[hooks.PreToolUse]] command; Claude Code hooks.PreToolUse).
  2. Sandbox your lane sessions so they can't touch this folder (adapters/codex/SETUP.md §4, adapters/claude-code/SETUP.md).
  3. Keep the dialing key out of every shell you start agents from. adapter.mjs reads it from $OWNER/dial_key (chmod 600).
     Agent sessions get a separate Retell key with Call = No Access (RETELL_AGENT_API_KEY).
  4. After reviewing each owner-only file, sign it:  agent-team-kit/owner/sign.sh voice/voice-config.json voice/launch-gates.json \\
       voice/pilot-design.md voice/test-numbers.txt voice/counsel/review.md tools/gates.json
  5. Approve a batch:  node $OWNER/kit/owner/approve-batch.mjs --root $ROOT --batch B-001 --approved-by "Your Name"
     Dispatch it:      node $OWNER/kit/owner/dispatch-batch.mjs --root $ROOT --batch B-001 [--live]
EOF
