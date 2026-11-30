// RED first. The kit (agent-team-kit/) is an integration point the app may not have: Google AI Studio can run the
// imported app/ folder alone. Without the kit the bridge must fail soft to synthetic fixtures (Release It!: graceful
// degradation), never crash at import time, and still expose only its read functions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createGatesBridge } from "./index.ts";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

test("without the kit under its root, every bridge read returns synthetic fixtures and nothing throws", async () => {
  const root = mkdtempSync(join(tmpdir(), "gates-nokit-"));
  const b = createGatesBridge({ root });

  const gates = await b.launchGates();
  assert.equal(gates.source, "synthetic");
  assert.equal(gates.ready, false, "synthetic gates must never report ready");
  assert.ok(Array.isArray(gates.results) && gates.results.length > 0);

  const batch = await b.validateBatch("demo-batch-1");
  assert.equal(batch.source, "synthetic");
  assert.ok(Array.isArray(batch.rows));

  const audit = await b.auditCalls();
  assert.equal(audit.source, "synthetic");
  assert.equal(typeof audit.red, "number");

  const kill = await b.killSwitch.status();
  assert.equal(kill.source, "synthetic");
  assert.equal(typeof kill.on, "boolean");

  const list = await b.listBatches();
  assert.equal(list.source, "synthetic");

  // Still validates ids before anything else, kit or no kit.
  await assert.rejects(b.validateBatch("../../etc/passwd"), /invalid batch id/);
  // Fixtures are synthetic: no phone numbers or emails.
  const text = JSON.stringify([gates, batch, audit, kill, list]);
  assert.ok(!/@|\+?\d{10,}/.test(text), text);
});

test("app/ copied alone to a temp dir imports and serves synthetic data (no kit, no node_modules)", () => {
  const top = mkdtempSync(join(tmpdir(), "app-alone-"));
  const app = join(top, "app");
  cpSync(APP, app, { recursive: true, filter: (s) => !/[\\/](node_modules|dist)([\\/]|$)/.test(s) });
  assert.ok(!existsSync(join(top, "agent-team-kit")) && !existsSync(join(app, "node_modules")));

  const script = `
    const { createApi } = await import("./server/api.ts");
    const { createGatesBridge } = await import("./server/integrations/gates/index.ts");
    const b = createGatesBridge({ root: ${JSON.stringify(top)} });
    const api = createApi({ env: {} });
    const out = {
      health: api.health(), agents: (await api.agents()).body, batches: await api.batches(),
      gates: await b.launchGates(), batch: await b.validateBatch("demo-batch-1"), audit: await b.auditCalls(),
      kill: await b.killSwitch.status(), list: await b.listBatches(),
    };
    process.stdout.write(JSON.stringify(out));`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: app, encoding: "utf8", env: { PATH: process.env.PATH ?? "" } });
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.health.retell, "synthetic");
  assert.equal(out.agents.source, "synthetic");
  assert.equal(out.batches.status, 200);
  assert.equal(out.batches.body.source, "synthetic");
  for (const k of ["gates", "batch", "audit", "kill", "list"]) assert.equal(out[k].source, "synthetic", k);
});
