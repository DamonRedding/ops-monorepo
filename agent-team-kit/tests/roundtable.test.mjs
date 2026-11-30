// Orchestration tests for the round-table runner, using a deterministic mock model. Run: node --test tests/
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { KIT } from "./helpers/project.mjs";
import { roundtable, DISCLAIMER } from "../scripts/roundtable.mjs";
import mock, { reset, seen } from "./fixtures/mock-runner.mjs";

const dir = join(KIT, "tests", ".tmp", "roundtable");
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "evidence.md"), "House window 09:00-20:00 callee-local.\n");
const spec = {
  question: "Test question", evidence: [join(dir, "evidence.md")], subquestions: ["Which?"], out_dir: dir,
  seats: [{ key: "a", title: "Seat A", lens: "lens a" }, { key: "b", title: "Seat B", lens: "lens b" }],
};
beforeEach(() => { reset(); delete process.env.MOCK_DROP_FIRST; delete process.env.MOCK_DROP_ALWAYS; });

test("runs all phases, resolves every blocker and fidelity flag, prepends the disclaimer", async () => {
  const out = await roundtable(spec, { runner: mock, cwd: KIT });
  assert.equal(out.ok, true);
  assert.deepEqual(out.mustResolve.map((m) => m.id).sort(), ["A-1", "B-1", "F1"]);
  assert.ok(out.ruling.ruling_markdown.startsWith(DISCLAIMER));
  // Round one is blind: no seat's first prompt contains another seat's output.
  const firsts = seen.filter((s) => s.keys.includes("stance"));
  assert.equal(firsts.length, 2);
  assert.ok(firsts.every((f) => !/seat stance/.test(f.prompt)));
  // Every prompt carries the simulated-seat disclaimer.
  assert.ok(seen.every((s) => s.prompt.includes(DISCLAIMER)));
});

test("a ruling that skips an item gets one repair round", async () => {
  process.env.MOCK_DROP_FIRST = "1";
  const out = await roundtable(spec, { runner: mock, cwd: KIT });
  assert.equal(out.ok, true);
  assert.equal(seen.filter((s) => s.keys.includes("resolutions")).length, 2);
});

test("a ruling that keeps skipping fails loudly with the missing ids", async () => {
  process.env.MOCK_DROP_ALWAYS = "1";
  const out = await roundtable(spec, { runner: mock, cwd: KIT });
  assert.equal(out.ok, false);
  assert.deepEqual(out.verification.missing, ["A-1"]);
});
