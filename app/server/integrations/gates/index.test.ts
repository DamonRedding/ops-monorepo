// RED first. The app's bridge to the kit's gate checks: it runs them and returns their verdicts; it never
// re-implements a rule, never writes an owner-only file, and has no dispatch or approval function.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, cpSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { createGatesBridge } from "./index.ts";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
// app/ can run alone (AI Studio); then the kit isn't beside it and only the tests of the kit's own verdicts skip.
const KIT = existsSync(join(REPO, "agent-team-kit"));
const needsKit = { skip: KIT ? false : "agent-team-kit/ is not beside app/ (app running alone)" };

function project() {
  const root = mkdtempSync(join(tmpdir(), "gates-bridge-"));
  if (KIT) cpSync(join(REPO, "agent-team-kit"), join(root, "agent-team-kit"), { recursive: true, filter: (s) => !s.includes("/tests/.tmp") });
  const v = (rel: string, t: string) => { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), t); };
  v("voice/launch-gates.json", JSON.stringify({ gates: [{ id: "G2-validator", stage: 2, title: "validator run on the batch", kind: "attest", evidence: "voice/evidence/v.md", status: "pass", signed_by: "Sam Example", signed_at: "2026-11-01" },{ id: "G2-kill-switch", stage: 2, title: "kill switch tested", kind: "attest", evidence: "voice/evidence/k.md", status: "pending" }] }));
  v("voice/voice-config.json", JSON.stringify({ allowed_purposes: ["p"], approved_scripts: ["S"] }));
  v("voice/consent-ledger.csv", "phone,contact_id,consent_type,covers_ai_voice,purposes,captured_at,source,evidence,revoked_at\n");
  v("voice/dnc.txt", "# synced: 2026-11-30\n");
  v("voice/evidence/v.md", "validator output: all rows pass\n");
  v("voice/vendor/calls.json", JSON.stringify({ items: [] }));
  return root;
}

test("the bridge exposes read/check functions only", () => {
  const b = createGatesBridge({ root: project() });
  for (const k of Object.keys(b)) assert.match(k, /^(launchGates|validateBatch|auditCalls|killSwitch|listBatches)$/, k);
  assert.ok(!("dispatch" in b) && !("approve" in b) && !("sign" in b));
});

test("launchGates returns the kit checker's verdict per gate", needsKit, async () => {
  const out = await createGatesBridge({ root: project() }).launchGates();
  assert.equal(out.ready, false);
  const byId = Object.fromEntries(out.results.map((r: { id: string; pass: boolean }) => [r.id, r.pass]));
  assert.equal(byId["G2-validator"], true);
  assert.equal(byId["G2-kill-switch"], false);
});

test("auditCalls runs the kit's audit and returns findings, read-only", needsKit, async () => {
  const out = await createGatesBridge({ root: project() }).auditCalls();
  assert.equal(out.red, 0);
});

test("killSwitch only reports state; the console never writes voice/KILL (round table D2)", async () => {
  const root = project();
  const b = createGatesBridge({ root });
  assert.deepEqual(Object.keys(b.killSwitch), ["status"]);
  assert.equal((await b.killSwitch.status()).on, false);
  writeFileSync(join(root, "voice/KILL"), "stopped by the owner\n");
  assert.deepEqual(await b.killSwitch.status(), { on: true, reason: "stopped by the owner" });
});

test("a batch id can't be used to escape voice/batches", async () => {
  await assert.rejects(createGatesBridge({ root: project() }).validateBatch("../../etc/passwd"), /invalid batch id/);
});

test("listBatches returns staged batch ids and row counts only, never the rows (phone numbers)", async () => {
  const root = project();
  mkdirSync(join(root, "voice/batches"), { recursive: true });
  writeFileSync(join(root, "voice/batches/B-1.csv"), "phone,contact_id\n+15125550101,c1\n+15125550102,c2\n");
  writeFileSync(join(root, "voice/batches/B-2.csv"), "phone,contact_id\n");
  writeFileSync(join(root, "voice/batches/notes.txt"), "ignored");
  writeFileSync(join(root, "voice/batches/bad name.csv"), "phone\n+15125550103\n");
  const out = await createGatesBridge({ root }).listBatches();
  assert.deepEqual(out, { source: "voice", batches: [{ id: "B-1", rows: 2 }, { id: "B-2", rows: 0 }] });
  assert.ok(!JSON.stringify(out).includes("+1"));
});

test("listBatches falls back to synthetic fixtures when no batches are staged", async () => {
  const out = await createGatesBridge({ root: project() }).listBatches();
  assert.equal(out.source, "synthetic");
  assert.ok(out.batches.length > 0 && out.batches.every((b: { id: string; rows: number }) => /demo/.test(b.id) && Number.isInteger(b.rows)));
});
