#!/usr/bin/env bash
# Offline self-test of the kit itself: no model calls, no network, no real phone numbers.
#   agent-team-kit/scripts/selftest.sh [--quick]      (exit 0 = every check passed; --quick is accepted and ignored)
#   1. skill frontmatter            validate-skills.mjs
#   2. tests                        node --test tests/*.test.mjs (dialer, batch validator, launch gates, call audit,
#                                   Retell adapter, tool-gate lint, decisions log)
#   3. shipped configs deny sends   check-tool-gates.mjs on the adapter examples
#   4. validator self-test          check-call-batch.mjs --self-test
# Needs Node 18+.
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$KIT"
step() { printf '\n== %s\n' "$1"; }
step "1/4 skills";      node scripts/validate-skills.mjs skills
step "2/4 tests";       out="$(node --test --test-reporter=spec tests/*.test.mjs 2>&1)" || { echo "$out" | grep -E -A12 '^✖' | head -80 || true; echo "tests failed"; exit 1; }
                        echo "$out" | grep -E '^ℹ (tests|pass|fail)' || true
step "3/4 config deny-coverage"
node scripts/check-tool-gates.mjs --gates core/gates.template.json \
  --claude adapters/claude-code/settings.json.example \
  --codex adapters/codex/config.toml.example --codex adapters/codex/voice-test.config.toml.example | tail -1
step "4/4 validator";   node skills/voice-call-staging/scripts/check-call-batch.mjs --self-test
printf '\nSELFTEST PASSED\n'
