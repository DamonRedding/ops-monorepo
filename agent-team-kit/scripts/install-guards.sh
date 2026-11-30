#!/usr/bin/env bash
# Install the kit's gate manifest into the repo (run from the repo root, after committing the kit as agent-team-kit/):
#   tools/gates.json   tool names by risk tier, set up for Retell's hosted MCP server (edit for another vendor)
# The voice-guard hook is NOT installed into the repo any more: owner/init.sh puts it in the owner zone, outside the
# repo, where sandboxed agents can't edit it, and prints the absolute path your agent configs should point at.
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"
GITDIR="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || { echo "run from inside the repo" >&2; exit 2; }
root="$(dirname "$GITDIR")"
mkdir -p "$root/tools"
if [ -e "$root/tools/gates.json" ]; then echo "  skip tools/gates.json (exists)"; else cp "$KIT/core/gates.template.json" "$root/tools/gates.json"; echo "  + tools/gates.json"; fi
echo "Next: agent-team-kit/owner/init.sh (in your own terminal) to create the owner zone and the hook, then sign tools/gates.json."
