// Tests for your dialer (owner/dispatch-batch.mjs). Each test builds a ready project, breaks one thing, and
// checks that nothing reaches the (stub) adapter. Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync, appendFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { makeProject, ownerEnv, NOW } from "./helpers/project.mjs";
import { dispatch, confirmLive } from "../owner/dispatch-batch.mjs";

function stubAdapter(onDial = () => {}) {
  const calls = [];
  return { calls, load: async () => ({ KEY_ENV: "RETELL_DIAL_KEY", dial: async (a) => { calls.push(a); onDial(a, calls.length); return { status: "queued" }; } }) };
}
const yes = async () => true;
const run = (p, extra = {}) => {
  const a = extra.adapter ?? stubAdapter();
  return dispatch({ paths: p.paths, root: p.root, env: extra.envRaw ?? ownerEnv(p.state, extra.env ?? {}), live: extra.live ?? true, confirm: extra.confirm ?? yes, clock: extra.clock ?? (() => NOW), loadAdapter: a.load, log: () => {} }).then((out) => ({ out, calls: a.calls }));
};
const refusedWith = (out, re) => assert.ok(out.refused.some((r) => re.test(r)), `expected ${re} in: ${out.refused.join(" | ")}`);

test("a ready project dispatches every row live, once", async () => {
  const p = makeProject("ready");
  const { out, calls } = await run(p);
  assert.deepEqual(out.refused, []);
  assert.equal(calls.length, 3);
  assert.ok(calls.every((c) => /^[0-9a-f]{16}$/.test(c.correlation_id)));
  assert.equal(readFileSync(p.paths.attempts, "utf8").trim().split("\n").length, 4); // reserved before dialing
  const again = await run(p);
  assert.equal(again.calls.length, 0, "rerun of the same batch dials nobody");
});

test("dry run is the default and loads no adapter", async () => {
  const p = makeProject("dry");
  const { out, calls } = await run(p, { live: false });
  assert.equal(out.dialed.length, 3);
  assert.ok(out.dialed.every((d) => d.dry_run));
  assert.equal(calls.length, 0);
});

// ── the DNC list only grows ─────────────────────────────────────────────────────────────────
test("the dialer keeps an append-only copy of the DNC list outside the repo", async () => {
  const p = makeProject("dnc-copy");
  await run(p, { live: false });
  const seen = join(p.state, "dnc-seen.txt");
  assert.ok(existsSync(seen));
  assert.match(readFileSync(seen, "utf8"), /\+15125550177/);
  appendFileSync(p.paths.dnc, "+15125550188\n");
  await run(p, { live: false });
  assert.match(readFileSync(seen, "utf8"), /\+15125550177[\s\S]*\+15125550188/, "union, not replace");
});

test("refuses: a number dropped from dnc.txt (an agent regenerated the list)", async () => {
  const p = makeProject("dnc-shrunk");
  await run(p, { live: false });
  writeFileSync(p.paths.dnc, "# synced: 2026-11-30\n");
  const { out, calls } = await run(p);
  refusedWith(out, /1 number\(s\) were on the DNC list before and are missing now/);
  assert.equal(calls.length, 0);
});

test("mid-run: an opt-out added to DNC stops the next dial to that person", async () => {
  const p = makeProject("midrun-dnc");
  const adapter = stubAdapter((a, n) => { if (n === 1) appendFileSync(p.paths.dnc, "+15125550102\n"); });
  const { out, calls } = await run(p, { adapter });
  assert.deepEqual(calls.map((c) => c.contact_id), ["C-001", "C-003"]);
  assert.ok(out.skipped.some((s) => s.contact_id === "C-002" && /do-not-call/.test(s.why)));
});

test("mid-run: a DNC entry removed stops the run", async () => {
  const p = makeProject("midrun-dnc-shrunk");
  const adapter = stubAdapter((a, n) => { if (n === 1) writeFileSync(p.paths.dnc, "# synced: 2026-11-30\n"); });
  const { out, calls } = await run(p, { adapter });
  assert.equal(calls.length, 1);
  assert.ok(out.skipped.some((s) => /DNC or consent ledger loosened mid-run/.test(s.why)));
});

// ── consent rows don't change after the batch is prepared ─────────────────────────────────────
test("refuses: consent added to the ledger after the batch was prepared", async () => {
  const p = makeProject("ledger-added");
  await run(p, { live: false });
  appendFileSync(p.paths.ledger, "+15125550101,C-001,written,yes,discovery-call,2026-11-30T10:00:00Z,forged,x.json,\n");
  refusedWith((await run(p)).out, /added or changed after the batch was prepared/);
});

test("refuses: a consent row removed after the batch was prepared", async () => {
  const p = makeProject("ledger-removed");
  await run(p, { live: false });
  writeFileSync(p.paths.ledger, readFileSync(p.paths.ledger, "utf8").replace(/^\+15125550103,.*\n/m, ""));
  refusedWith((await run(p)).out, /removed after the batch was prepared/);
});

test("refuses: a revocation removed after the batch was prepared", async () => {
  // C-002 revoked once and consented again later, so the batch passes. Then the old revocation is blanked.
  const old = "+15125550102,C-002,written,yes,discovery-call,2026-10-01T00:00:00Z,web form v2,forms/old.json,";
  const p = makeProject("revocation-removed", { mutate: (c) => { c.files["voice/consent-ledger.csv"] += `${old}2026-10-05T00:00:00Z\n`; } });
  await run(p, { live: false });
  writeFileSync(p.paths.ledger, readFileSync(p.paths.ledger, "utf8").replace(`${old}2026-10-05T00:00:00Z`, old));
  refusedWith((await run(p)).out, /revocation for C-002 was removed or changed/);
});

test("a revocation ADDED after preparing is honoured: that row is skipped, the rest dial", async () => {
  const p = makeProject("revocation-added");
  const adapter = stubAdapter((a, n) => { if (n === 1) writeFileSync(p.paths.ledger, readFileSync(p.paths.ledger, "utf8").replace("forms/C002.json,\n", "forms/C002.json,2026-12-01T16:00:00Z\n")); });
  const { out, calls } = await run(p, { adapter });
  assert.deepEqual(calls.map((c) => c.contact_id), ["C-001", "C-003"]);
  assert.ok(out.skipped.some((s) => s.contact_id === "C-002" && /revoked/.test(s.why)));
});

test("an edited batch is a new batch: its consent rows are recorded afresh", async () => {
  const p = makeProject("batch-edited");
  await run(p, { live: false });
  writeFileSync(p.paths.batch, readFileSync(p.paths.batch, "utf8").replace(/^C-003,.*\n/m, ""));
  const { out, calls } = await run(p);
  assert.deepEqual(out.refused, []);
  assert.equal(calls.length, 2);
});

// ── typed y/N confirmation and the dialing key ────────────────────────────────────────────────
test("confirmLive: only y or yes typed at a terminal confirms; default is No", async () => {
  const at = (answer, env = {}) => confirmLive({ isTTY: true, env, ask: async () => answer });
  for (const a of ["y", "yes", "Y", " YES "]) assert.equal(await at(a), true, a);
  for (const a of ["", "n", "no", "yes please", "3", "ok"]) assert.equal(await at(a), false, JSON.stringify(a));
  assert.equal(await at("", { DIALER_CONFIRM: "yes" }), false, "the env var never skips the prompt at a terminal");
});
test("confirmLive: without a terminal, only DIALER_CONFIRM=yes confirms", async () => {
  const asked = [];
  const off = (env) => confirmLive({ isTTY: false, env, ask: async (q) => { asked.push(q); return "yes"; } });
  assert.equal(await off({}), false);
  assert.equal(await off({ DIALER_CONFIRM: "1" }), false);
  assert.equal(await off({ DIALER_CONFIRM: "yes" }), true);
  assert.deepEqual(asked, [], "no prompt is read from a non-terminal stdin");
});
test("refuses: a live run that isn't confirmed dials nobody", async () => {
  const p = makeProject("not-confirmed");
  const { out, calls } = await run(p, { confirm: async () => false });
  refusedWith(out, /not confirmed/);
  assert.equal(calls.length, 0);
});

test("refuses: a live run without the dialing key in the environment", async () => {
  const p = makeProject("no-key");
  const env = ownerEnv(p.state); delete env.RETELL_DIAL_KEY;
  const { out, calls } = await run(p, { envRaw: env });
  refusedWith(out, /RETELL_DIAL_KEY is not set.*op run/);
  assert.equal(calls.length, 0);
});
test("a dry run needs no dialing key", async () => {
  const p = makeProject("dry-no-key");
  const env = ownerEnv(p.state); delete env.RETELL_DIAL_KEY;
  assert.deepEqual((await run(p, { envRaw: env, live: false })).out.refused, []);
});

// ── kill switch and the rest of preflight ─────────────────────────────────────────────────────
test("mid-run: the kill switch stops the run (repo or dialer state dir)", async () => {
  for (const where of ["repo", "state"]) {
    const p = makeProject(`midrun-kill-${where}`);
    const adapter = stubAdapter((a, n) => { if (n === 1) writeFileSync(where === "repo" ? join(p.root, "voice/KILL") : join(p.state, "KILL"), "stop\n"); });
    const { out, calls } = await run(p, { adapter });
    assert.equal(calls.length, 1, where);
    assert.ok(out.skipped.some((s) => /kill switch/.test(s.why)));
  }
});

const simple = [
  ["inside a Claude Code session", { env: { CLAUDECODE: "1" } }, /agent session detected/],
  ["inside a Codex sandbox", { env: { CODEX_SANDBOX: "seatbelt" } }, /agent session detected/],
  ["kill switch env", { env: { VOICE_KILL: "1" } }, /kill switch/],
];
for (const [name, extra, re] of simple) {
  test(`refuses: ${name}`, async () => {
    const p = makeProject(`refuse-${name.replace(/\W+/g, "-")}`);
    const { out, calls } = await run(p, extra);
    refusedWith(out, re);
    assert.equal(calls.length, 0);
  });
}

test("refuses: launch gates not ready", async () => {
  const p = makeProject("gates-not-ready", { mutate: (c) => { c.gatesPatch = (g) => { g.gates[0].status = "pending"; return g; }; } });
  refusedWith((await run(p)).out, /launch gates not ready/);
});

test("refuses: a threshold resting on an unconfirmed value", async () => {
  const p = makeProject("unconfirmed", { mutate: (c) => { c.config.provenance.max_attempts_30d = { source: "pilot-default", ref: "kit" }; } });
  refusedWith((await run(p)).out, /unconfirmed thresholds in force: max_attempts_30d/);
});

test("outside the calling window at dial time: rows are skipped, not dialed", async () => {
  const p = makeProject("window");
  const { out, calls } = await run(p, { clock: () => new Date("2026-12-02T03:30:00Z") }); // 21:30 Chicago
  assert.equal(calls.length, 0);
  assert.ok(out.skipped.length === 3 && out.skipped.every((s) => /outside 09:00-20:00/.test(s.why)));
});
