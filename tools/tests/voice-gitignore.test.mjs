// RED first. Real call data (phone numbers, consent rows, transcripts) must never be committed or exported.
// voice/.gitignore keeps it out while still tracking examples and fixtures. Uses read-only `git check-ignore`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const ignored = (p) => spawnSync("git", ["-C", ROOT, "check-ignore", "-q", "--no-index", p]).status === 0;

for (const p of ["voice/consent-ledger.csv", "voice/attempts.csv", "voice/consent/2026-11-01.pdf", "voice/dnc.txt",
  "voice/dnc-2026-11.txt", "voice/transcripts/call-1.json", "voice/batches/B-1.csv", "voice/sub/x.csv"]) {
  test(`ignores real call data: ${p}`, () => assert.ok(ignored(p), p));
}
for (const p of ["voice/.gitignore", "voice/consent-ledger.example.csv", "voice/fixtures/batch.csv", "voice/scripts/S1.md"]) {
  test(`keeps tracked: ${p}`, () => assert.ok(!ignored(p), p));
}
