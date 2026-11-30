#!/usr/bin/env bash
# Install the kit's gate manifest into the repo (run from the repo root, after committing the kit as agent-team-kit/):
#   tools/gates.json   tool names by risk tier; every R2/R3 tool must be denied in your agent configs
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"
GITDIR="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || { echo "run from inside the repo" >&2; exit 2; }
root="$(dirname "$GITDIR")"
mkdir -p "$root/tools"
if [ -e "$root/tools/gates.json" ]; then echo "  skip tools/gates.json (exists)"; else cp "$KIT/core/gates.template.json" "$root/tools/gates.json"; echo "  + tools/gates.json"; fi
echo "Next: add every send/publish/dial/pay tool you connect to tools/gates.json, deny it in .claude/settings.json or .codex/config.toml, and run check-tool-gates.mjs."
