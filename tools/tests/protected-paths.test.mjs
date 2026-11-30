// RED first: AI Studio syncs the whole repo and can force-push, so its branch may change app files only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { protectedChanges } from "../check-protected-paths.mjs";

const cfg = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "protected-paths.json"), "utf8"));

test("app changes on the ai-studio branch pass", () => {
  assert.deepEqual(protectedChanges(["src/App.tsx", "server/routes/calls.ts", "package.json", "metadata.json"], cfg), []);
});
for (const f of ["agent-team-kit/owner/dispatch-batch.mjs", "tools/app-boundary.json", "tools/check-app-boundary.mjs", "voice/voice-config.json",
  "voice/consent-ledger.csv", ".github/workflows/guards.yml", ".github/CODEOWNERS", "AGENTS.md", "CLAUDE.md", ".codex/config.toml",
  ".claude/settings.json", ".mcp.json", "docs/ai-studio/SYSTEM_INSTRUCTIONS.md", "docs/DECISIONS.md", "audit/x/decisions.md", ".gitignore", "contracts/api.yaml"]) {
  test(`ai-studio may not change ${f}`, () => assert.deepEqual(protectedChanges([f], cfg), [f]));
}
test("deleting a protected file is a change too (git reports the path)", () => {
  assert.deepEqual(protectedChanges(["tools/gates.json"], cfg), ["tools/gates.json"]);
});
test("paths are matched exactly, not by substring", () => {
  assert.deepEqual(protectedChanges(["src/tools/format.ts", "src/voice/Player.tsx", "server/agents.ts"], cfg), []);
});
