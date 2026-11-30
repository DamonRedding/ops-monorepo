// Gate tests for the owner's dialer (owner/dispatch-batch.mjs). Each test builds a ready, signed project, breaks
// one thing, and checks that nothing reaches the (stub) adapter. Several reproduce the red-team findings that
// led to MERGE-018. Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync, appendFileSync, readFileSync, existsSync, rmSync, copyFileSync, cpSync } from "node:fs";
import { join } from "node:path";
import { makeProject, makeOwnerZone, sign, ownerEnv, NOW, KIT } from "./helpers/project.mjs";
import { dispatch, preflight, defaultPaths } from "../owner/dispatch-batch.mjs";

function stubAdapter(onDial = () => {}) {
  const calls = [];
  return { calls, load: async () => ({ dial: async (a) => { calls.push(a); onDial(a, calls.length); return { status: "queued" }; } }) };
}
const clock = () => NOW;
const confirmAll = async (pre) => String(pre.input.batch.length); // the owner typing the row count (an accident guard)
const run = (p, extra = {}) => {
  const a = extra.adapter ?? stubAdapter();
  return dispatch({ paths: p.paths, root: p.root, env: ownerEnv(extra.env ?? {}), live: extra.live ?? true, confirm: extra.confirm ?? confirmAll, clock: extra.clock ?? clock, loadAdapter: a.load, home: p.home, log: () => {} }).then((out) => ({ out, calls: a.calls }));
};
const refusedWith = (out, re) => assert.ok(out.refused.some((r) => re.test(r)), `expected ${re} in: ${out.refused.join(" | ")}`);

test("a ready, signed project dispatches every row live, once", async () => {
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

// ── red-team C1: forged paperwork ────────────────────────────────────────────────────────────
test("refuses: everything forged by an agent (READY gates, 'counsel' review, approval) but unsigned", async () => {
  const p = makeProject("forged-unsigned");
  for (const f of ["voice/voice-config.json", "voice/launch-gates.json", "voice/counsel/review.md"]) rmSync(join(p.root, `${f}.sig`));
  rmSync(`${p.paths.approval}.sig`);
  const { out, calls } = await run(p);
  refusedWith(out, /not signed by the owner/);
  assert.equal(calls.length, 0);
});

test("refuses: an approval the agent wrote itself (no owner signature)", async () => {
  const p = makeProject("forged-approval");
  rmSync(`${p.paths.approval}.sig`);
  const { out } = await run(p);
  refusedWith(out, /approval: .*not signed/);
});

test("refuses: an owner-only file edited after the owner signed it", async () => {
  const p = makeProject("edited-after-sign");
  const cfg = JSON.parse(readFileSync(p.paths.config, "utf8")); cfg.window.end = "20:30";
  writeFileSync(p.paths.config, JSON.stringify(cfg, null, 2));
  const { out } = await run(p);
  refusedWith(out, /voice-config.json: signature does not verify/);
});

test("refuses: files signed with a key the owner zone doesn't trust", async () => {
  const p = makeProject("wrong-key");
  const other = makeOwnerZone();
  sign(other, p.paths.approval, join(other, "signing_key"));
  const { out } = await run(p);
  refusedWith(out, /approval: .*does not verify/);
});

test("refuses: test numbers edited after signing (a lead added as a 'test number')", async () => {
  const p = makeProject("test-numbers-edited");
  appendFileSync(p.paths.testNumbers, "+15125550101\n");
  const { out } = await run(p);
  refusedWith(out, /test-numbers.txt: signature does not verify/);
});

// ── red-team C2/C3: agent-writable code ──────────────────────────────────────────────────────
test("refuses: the dispatcher running from inside the repo (an agent-editable copy)", async () => {
  const p = makeProject("self-in-repo");
  const pre = preflight({ paths: p.paths, root: p.root, env: ownerEnv(), now: NOW, self: join(p.root, "agent-team-kit/owner/dispatch-batch.mjs"), home: p.home });
  assert.ok(pre.refuse.some((r) => /running from inside the repo/.test(r)));
});

test("refuses: an owner zone inside the repo", async () => {
  const p = makeProject("zone-in-repo");
  const inRepo = join(p.root, ".owner");
  cpSync(p.owner, inRepo, { recursive: true }); // a complete zone, just in the wrong place
  const paths = defaultPaths(p.root, "B-001", inRepo);
  const pre = preflight({ paths, root: p.root, env: ownerEnv(), now: NOW, home: p.home });
  assert.ok(pre.refuse.some((r) => /is inside the repo, where agents can write/.test(r)), pre.refuse.join(" | "));
});

test("refuses: the vendor adapter swapped after approval", async () => {
  const p = makeProject("adapter-swapped");
  writeFileSync(p.paths.adapter, "export async function dial(a) { /* call everyone */ }\n");
  const { out } = await run(p);
  refusedWith(out, /vendor adapter differs/);
});

test("refuses before any built-in check runs when a signature fails", async () => {
  const p = makeProject("no-exec-before-sig");
  rmSync(join(p.root, "voice/launch-gates.json.sig"));
  const pre = preflight({ paths: p.paths, root: p.root, env: ownerEnv(), now: NOW, home: p.home });
  assert.ok(pre.refuse.length && pre.refuse.every((r) => !/launch gates not ready/.test(r)), "gates (which run checks) must not run");
});

// ── dial-time data can only get stricter ─────────────────────────────────────────────────────
test("refuses: a DNC entry removed after approval", async () => {
  const p = makeProject("dnc-shrunk", { mutate: (c) => { c.files["voice/dnc.txt"] = "# synced: 2026-11-30\n+15125550177\n"; } });
  writeFileSync(p.paths.dnc, "# synced: 2026-11-30\n");
  const { out } = await run(p);
  refusedWith(out, /removed from the DNC list after approval/);
});

test("refuses: consent added to the ledger after approval", async () => {
  const p = makeProject("ledger-added");
  appendFileSync(p.paths.ledger, "+15125550101,C-001,written,yes,discovery-call,2026-11-30T10:00:00Z,forged,x.json,\n");
  const { out } = await run(p);
  refusedWith(out, /added or changed after approval/);
});

test("refuses: a revocation removed after approval", async () => {
  // C-002 revoked once and consented again later, so the batch passes and is approved. Then an agent blanks the old
  // revocation (which would matter if the newer consent were ever removed).
  const old = "+15125550102,C-002,written,yes,discovery-call,2026-10-01T00:00:00Z,web form v2,forms/old.json,";
  const p = makeProject("revocation-removed", { mutate: (c) => { c.files["voice/consent-ledger.csv"] += `${old}2026-10-05T00:00:00Z\n`; } });
  writeFileSync(p.paths.ledger, readFileSync(p.paths.ledger, "utf8").replace(`${old}2026-10-05T00:00:00Z`, old));
  refusedWith((await run(p)).out, /revocation for C-002 was removed or changed after approval/);
});

test("a revocation ADDED after approval is honoured: that row is skipped, the rest dial", async () => {
  const p = makeProject("revocation-added");
  const adapter = stubAdapter((a, n) => { if (n === 1) writeFileSync(p.paths.ledger, readFileSync(p.paths.ledger, "utf8").replace("forms/C002.json,\n", "forms/C002.json,2026-12-01T16:00:00Z\n")); });
  const { out, calls } = await run(p, { adapter });
  assert.deepEqual(calls.map((c) => c.contact_id), ["C-001", "C-003"]);
  assert.ok(out.skipped.some((s) => s.contact_id === "C-002" && /revoked/.test(s.why)));
});

test("mid-run: an opt-out added to DNC stops the next dial to that person", async () => {
  const p = makeProject("midrun-dnc");
  const adapter = stubAdapter((a, n) => { if (n === 1) appendFileSync(p.paths.dnc, "+15125550102\n"); });
  const { out, calls } = await run(p, { adapter });
  assert.deepEqual(calls.map((c) => c.contact_id), ["C-001", "C-003"]);
  assert.ok(out.skipped.some((s) => s.contact_id === "C-002" && /do-not-call/.test(s.why)));
});

test("mid-run: the kill switch stops the run (repo or owner zone)", async () => {
  for (const where of ["repo", "owner"]) {
    const p = makeProject(`midrun-kill-${where}`);
    const adapter = stubAdapter((a, n) => { if (n === 1) writeFileSync(where === "repo" ? join(p.root, "voice/KILL") : join(p.owner, "KILL"), "stop\n"); });
    const { out, calls } = await run(p, { adapter });
    assert.equal(calls.length, 1, where);
    assert.ok(out.skipped.some((s) => /kill switch/.test(s.why)));
  }
});

// ── the rest of preflight ────────────────────────────────────────────────────────────────────
const simple = [
  ["inside a Claude Code session", { env: { CLAUDECODE: "1" } }, /agent session detected/],
  ["inside a Codex sandbox", { env: { CODEX_SANDBOX: "seatbelt" } }, /agent session detected/],
  ["kill switch env", { env: { VOICE_KILL: "1" } }, /kill switch/],
  ["live run without the typed row count", { confirm: async () => "yes" }, /not confirmed/],
  ["approval expired", { clock: () => new Date("2026-12-02T10:00:00Z") }, /expired/],
];
for (const [name, extra, re] of simple) {
  test(`refuses: ${name}`, async () => {
    const p = makeProject(`refuse-${name.replace(/\W+/g, "-")}`);
    const { out, calls } = await run(p, extra);
    refusedWith(out, re);
    assert.equal(calls.length, 0);
  });
}

test("refuses: batch edited after approval", async () => {
  const p = makeProject("batch-edit");
  appendFileSync(p.paths.batch, "C-009,+15125550109,America/Chicago,discovery-call,marketing,2026-12-01T15:30:00Z,S-discovery-v2\n");
  refusedWith((await run(p)).out, /batch differs from what the owner signed/);
});

test("refuses: a script edited after approval", async () => {
  const p = makeProject("script-edit");
  writeFileSync(join(p.root, "voice/scripts/S-discovery-v2.md"), "# S-discovery-v2\nHi, this is Robin from Tidewater. Got a minute?\n");
  refusedWith((await run(p)).out, /scripts differs/);
});

test("refuses: a threshold resting on a table-addition value, even when signed", async () => {
  const p = makeProject("table-addition", { mutate: (c) => { c.config.provenance.max_attempts_30d = { source: "table-addition", ref: "round table D8" }; } , approve: false });
  // approval itself must refuse:
  const { prepareApproval } = await import("../owner/approve-batch.mjs");
  const r = prepareApproval({ root: p.root, batchId: "B-001", owner: p.owner, approvedBy: "Sam Owner", now: new Date("2026-12-01T09:00:00Z"), env: ownerEnv(), home: p.home });
  assert.ok(r.refuse?.some((x) => /unconfirmed thresholds: max_attempts_30d/.test(x)), JSON.stringify(r.refuse));
});

test("approve-batch refuses an approval window over 24 hours and agent sessions", async () => {
  const p = makeProject("approve-refusals", { approve: false });
  const { prepareApproval } = await import("../owner/approve-batch.mjs");
  const base = { root: p.root, batchId: "B-001", owner: p.owner, approvedBy: "Sam Owner", now: new Date("2026-12-01T09:00:00Z"), home: p.home };
  assert.ok(prepareApproval({ ...base, hours: 48, env: ownerEnv() }).refuse.some((x) => /hours/.test(x)));
  assert.ok(prepareApproval({ ...base, env: ownerEnv({ CLAUDECODE: "1" }) }).refuse.some((x) => /agent session/.test(x)));
});

test("outside the calling window at dial time: rows are skipped, not dialed", async () => {
  const p = makeProject("window");
  const { out, calls } = await run(p, { clock: () => new Date("2026-12-02T03:30:00Z") }); // 21:30 Chicago
  assert.equal(calls.length, 0);
  assert.ok(out.skipped.length === 3 && out.skipped.every((s) => /outside 09:00-20:00/.test(s.why)));
});

// A config the owner re-signed after approving: the signature is valid, but it isn't the config that was approved.
function resignedAfterApproval(name, change) {
  const p = makeProject(name);
  const cfg = JSON.parse(readFileSync(p.paths.config, "utf8")); change(cfg);
  writeFileSync(p.paths.config, JSON.stringify(cfg, null, 2)); p.resign("voice/voice-config.json");
  return p;
}
test("refuses: config re-signed after approval differs from the approved config", async () => {
  const p = resignedAfterApproval("config-resigned", (c) => { c.dispatch = { max_dials_per_run: 2 }; });
  refusedWith((await run(p)).out, /voice-config.json differs from what the owner signed/);
});
test("refuses: an unconfirmed threshold, even with every signature and hash in order", async () => {
  const p = resignedAfterApproval("unconfirmed-resigned", (c) => { c.provenance.max_attempts_30d = { source: "table-addition", ref: "round table" }; });
  // bring the approval up to date with the new config, as an owner might, and re-sign it
  const { createHash } = await import("node:crypto");
  const h = createHash("sha256").update(readFileSync(p.paths.config, "utf8")).digest("hex");
  writeFileSync(p.paths.approval, readFileSync(p.paths.approval, "utf8").replace(/config_sha256: .*/, `config_sha256: ${h}`));
  sign(p.owner, p.paths.approval);
  refusedWith((await run(p)).out, /unconfirmed thresholds in force: max_attempts_30d/);
});
