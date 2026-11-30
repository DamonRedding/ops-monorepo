#!/usr/bin/env bash
# Install the kit's skills for Codex and/or Claude Code.
#   Repo scope (run from the repo root):  install-skills.sh --codex [--claude]
#   User scope (all your repos):          install-skills.sh --codex --user
# Codex reads .agents/skills (repo) and ~/.agents/skills (user). Claude Code reads .claude/skills and ~/.claude/skills.
# With both tools in repo scope, the skills live once in .agents/skills and .claude/skills symlinks to them.
set -euo pipefail

KIT_SKILLS="$(cd "$(dirname "$0")/../skills" && pwd)"
codex=0; claude=0; user=0
for a in "$@"; do
  case "$a" in
    --codex) codex=1 ;; --claude) claude=1 ;; --user) user=1 ;;
    -h|--help) sed -n '2,6p' "$0"; exit 0 ;;
    *) echo "unknown option: $a" >&2; exit 2 ;;
  esac
done
[ $codex -eq 0 ] && [ $claude -eq 0 ] && { echo "choose --codex and/or --claude" >&2; exit 2; }

if [ $user -eq 1 ]; then codex_dir="$HOME/.agents/skills"; claude_dir="$HOME/.claude/skills"
else
  git rev-parse --show-toplevel >/dev/null 2>&1 || { echo "run from inside the repo (or use --user)" >&2; exit 2; }
  root="$(git rev-parse --show-toplevel)"; codex_dir="$root/.agents/skills"; claude_dir="$root/.claude/skills"
fi

copy_skills() { # $1 = destination
  mkdir -p "$1"
  for s in "$KIT_SKILLS"/*/; do
    name="$(basename "$s")"
    if [ -e "$1/$name" ]; then echo "  skip $name (exists in $1; remove it to reinstall)"; continue; fi
    cp -R "$s" "$1/$name"; echo "  + $name → $1"
  done
}

if [ $codex -eq 1 ]; then echo "Codex skills:"; copy_skills "$codex_dir"; fi

if [ $claude -eq 1 ]; then
  echo "Claude Code skills:"
  if [ $codex -eq 1 ] && [ $user -eq 0 ]; then
    mkdir -p "$claude_dir"
    for s in "$codex_dir"/*/; do
      name="$(basename "$s")"
      if [ -e "$claude_dir/$name" ]; then echo "  skip $name (exists)"; continue; fi
      ln -s "../../.agents/skills/$name" "$claude_dir/$name"; echo "  ↪ $name (symlink to .agents/skills)"
    done
  else
    copy_skills "$claude_dir"
  fi
fi
echo "Done. Restart Codex / Claude Code if the skills don't appear."
