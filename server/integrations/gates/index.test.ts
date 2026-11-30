// RED first. The app's bridge to the kit's gate checks: it runs them and returns their verdicts; it never
// re-implements a rule, never writes an owner-only file, and has no dispatch or approval function.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, cpSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { createGatesBridge } from "./gates.ts";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

function project() {
  const root = mkdtempSync(join(tmpdir(), "gates-bridge-"));
  cpSync(join(REPO, "agent-team-kit"), join(root, "agent-team-kit"), { recursive: true, filter: (s) => !s.includes("/tests/.tmp") });
  const v = (rel: string, t: string) => { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), t); };
  v("voice/launch-gates.json", JSON.stringify({ gates: [{ id: "G2-validator", stage: 2, title: "validator self-test", kind: "auto", auto: "validator-self-test" }, { id: "G2-kill-switch", stage: 2, title: "kill switch tested", kind: "attest", evidence: "voice/evidence/k.md", status: "pending" }] }));
  v("voice/voice-config.json", JSON.stringify({ allowed_purposes: ["p"], approved_scripts: ["S"] }));
  v("voice/consent-ledger.csv", "phone,contact_id,consent_type,covers_ai_voice,purposes,captured_at,source,evidence,revoked_at\n");
  v("voice/dnc.txt", "# synced: 2026-11-30\n");
  v("voice/vendor/calls.json", JSON.stringify({ items: [] }));
  return root;
}

test("the bridge exposes read/check functions only", () => {
  const b = createGatesBridge({ root: project() });
  for (const k of Object.keys(b)) assert.match(k, /^(launchGates|validateBatch|auditCalls|retellParity|killSwitch)$/, k);
  assert.ok(!("dispatch" in b) && !("approve" in b) && !("sign" in b));
});

test("launchGates returns the kit checker's verdict per gate", async () => {
  const out = await createGatesBridge({ root: project() }).launchGates();
  assert.equal(out.ready, false);
  const byId = Object.fromEntries(out.results.map((r: { id: string; pass: boolean }) => [r.id, r.pass]));
  assert.equal(byId["G2-validator"], true);
  assert.equal(byId["G2-kill-switch"], false);
});

test("auditCalls runs the kit's audit and returns findings, read-only", async () => {
  const out = await createGatesBridge({ root: project() }).auditCalls();
  assert.equal(out.red, 0);
});

test("killSwitch reports state and can only turn the switch ON", async () => {
  const root = project();
  const b = createGatesBridge({ root });
  assert.equal((await b.killSwitch.status()).on, false);
  await b.killSwitch.engage("operator pressed stop in the console");
  assert.equal((await b.killSwitch.status()).on, true);
  assert.ok(!("release" in b.killSwitch) && !("off" in b.killSwitch), "turning it off is the owner's, in the terminal");
});

test("a batch id can't be used to escape voice/batches", async () => {
  await assert.rejects(createGatesBridge({ root: project() }).validateBatch("../../etc/passwd"), /invalid batch id/);
});
