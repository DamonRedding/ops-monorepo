#!/usr/bin/env bash
# Offline self-test of the kit itself: no model calls, no network, no real phone numbers.
#   agent-team-kit/scripts/selftest.sh [--quick]      (exit 0 = every check passed)
#   1. skill frontmatter            validate-skills.mjs
#   2. gate tests                   node --test tests/*.test.mjs (dispatcher refusals and signatures, lint, hook,
#                                   Retell endpoint gating, settings parity, call audit, launch gates, claims, round table)
#   3. mutation check               every safety gate, removed one at a time, must make a test fail (slow; --quick skips it)
#   4. shipped configs lint clean   check-tool-gates.mjs on the adapter examples, with the owner-zone placeholder filled
#   5. validator self-test          check-call-batch.mjs --self-test
# Needs Node 18+ and ssh-keygen (OpenSSH 8+). The end-to-end test in a real agent (tests/e2e/) is separate because
# it spends model tokens.
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$KIT"
quick=0; [ "${1:-}" = "--quick" ] && quick=1
step() { printf '\n== %s\n' "$1"; }
step "1/5 skills";      node scripts/validate-skills.mjs skills
step "2/5 tests";       out="$(node --test --test-reporter=spec tests/*.test.mjs 2>&1)" || { echo "$out" | grep -E -A12 '^✖' | head -80 || true; echo "tests failed"; exit 1; }
                        echo "$out" | grep -E '^ℹ (tests|pass|fail)' || true
if [ $quick -eq 0 ]; then step "3/5 mutations"; node tests/mutation.mjs | tail -1; else step "3/5 mutations (skipped: --quick)"; fi
step "4/5 config lint"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
mkdir -p "$T/zone/hooks"; cp scripts/voice-guard.mjs "$T/zone/hooks/voice-guard.mjs"
for f in adapters/codex/config.toml.example adapters/codex/voice-test.config.toml.example adapters/claude-code/settings.json.example \
         adapters/claude-code/voice-test.settings.json.example adapters/claude-code/mcp.json.example; do
  sed "s#{{OWNER_ZONE}}#$T/zone#g" "$f" > "$T/$(basename "$f")"
done
node scripts/check-tool-gates.mjs --gates core/gates.template.json --codex "$T/config.toml.example" \
  --codex-profile "$T/voice-test.config.toml.example" --claude "$T/settings.json.example" \
  --claude-test "$T/voice-test.settings.json.example" --claude-mcp "$T/mcp.json.example" | tail -1
step "5/5 validator";   node skills/voice-call-staging/scripts/check-call-batch.mjs --self-test
printf '\nSELFTEST PASSED\n'
