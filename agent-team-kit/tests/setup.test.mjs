// setup.mjs: the guided policy setup. Floors agree with the validator, real data is never overwritten,
// nothing is saved without a typed y, and POLICIES.md is generated from the catalog.
// Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { KIT } from "./helpers/project.mjs";
import { V2_FLOOR, floorProblems, dncSyncedAt } from "../skills/voice-call-staging/scripts/check-call-batch.mjs";

const SETUP = join(KIT, "scripts", "setup.mjs");
const catalog = JSON.parse(readFileSync(join(KIT, "policies", "catalog.json"), "utf8"));
const policy = (key) => catalog.policies.find((p) => p.key === key);
const sha = (s) => createHash("sha256").update(s).digest("hex");

function freshRoot(name) {
  const root = join(KIT, "tests", ".tmp", `setup-${name}`);
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  return root;
}
function run(root, args = [], input = "") {
  const home = mkdtempSync(join(tmpdir(), "setup-home-"));
  const r = spawnSync(process.execPath, [SETUP, "--root", root, ...args], { input, encoding: "utf8", env: { ...process.env, HOME: home, CODEX_HOME: join(home, ".codex") } });
  return { ...r, out: r.stdout + r.stderr, home };
}
const config = (root) => JSON.parse(readFileSync(join(root, "voice", "voice-config.json"), "utf8"));

// ── The catalog's floors are the validator's floors ───────────────────────────────────────────
test("catalog floors match check-call-batch V2_FLOOR", () => {
  const [ws, we] = policy("window").allowed.limits_without_counsel.split("-");
  assert.deepEqual({ start: ws, end: we }, V2_FLOOR.window);
  for (const k of ["max_attempts_24h", "max_attempts_30d", "dnc_max_age_days"]) assert.equal(policy(k).allowed.max_without_counsel, V2_FLOOR[k], k);
  assert.deepEqual([policy("written_consent_required_for").allowed.must_include], V2_FLOOR.written_consent_required_for);
  for (const k of Object.keys(V2_FLOOR)) assert.deepEqual(policy(k).default, V2_FLOOR[k], `${k} default is the floor value`);
});

test("catalog hard window limits match floorProblems (no confirmation can widen them)", () => {
  const [hs, he] = policy("window").allowed.hard_limits.split("-");
  const confirmed = { provenance: { window: { source: "counsel-confirmed", ref: "letter 2026-01-01" } } };
  assert.deepEqual(floorProblems({ ...confirmed, window: { start: hs, end: he } }), []);
  const before = `${String(Number(hs.slice(0, 2)) - 1).padStart(2, "0")}:59`;
  assert.ok(floorProblems({ ...confirmed, window: { start: before, end: he } }).length > 0);
  assert.ok(floorProblems({ ...confirmed, window: { start: hs, end: `${he.slice(0, 2)}:01` } }).length > 0);
});

// ── voice/ folder ──────────────────────────────────────────────────────────────────────────────
const NEW_FILES = ["consent-ledger.csv", "attempts.csv", "test-numbers.txt", "dnc.txt", "voice-config.json", "launch-gates.json", "counsel/review.md"];

test("creates voice/ (with launch gates and counsel review), and never overwrites real data", () => {
  const root = freshRoot("create");
  mkdirSync(join(root, "voice"));
  writeFileSync(join(root, "voice", "dnc.txt"), "# synced: 2026-11-01\n+15125550177\n");
  const r = run(root, ["--answers", "{}", "--yes"]);
  assert.equal(r.status, 0, r.out);
  for (const f of NEW_FILES) assert.ok(existsSync(join(root, "voice", f)), f);
  assert.equal(readFileSync(join(root, "voice", "dnc.txt"), "utf8"), "# synced: 2026-11-01\n+15125550177\n");
  assert.match(r.out, /will create:[\s\S]*voice\/launch-gates\.json[\s\S]*voice\/counsel\/review\.md/i);
  assert.match(r.out, /\+ voice\/consent-ledger\.csv/);
  assert.doesNotMatch(r.out, /\+ voice\/dnc\.txt/, "an existing file is not in the plan");
  assert.match(r.out, /kept your voice\/dnc\.txt/i);
  assert.deepEqual(JSON.parse(readFileSync(join(root, "voice", "launch-gates.json"), "utf8")), JSON.parse(readFileSync(join(KIT, "skills", "voice-call-staging", "assets", "launch-gates.template.json"), "utf8")));
});

test("writes nothing before the typed y", () => {
  const root = freshRoot("nothing-before-y");
  const r = run(root, ["--answers", "{}"], "n\n");
  assert.match(r.out, /Not saved/);
  assert.ok(!existsSync(join(root, "voice")), "voice/ was not created");
});

test("seeds no synthetic data: the new files hold headers and comments only", () => {
  const root = freshRoot("no-seed");
  run(root, ["--answers", "{}", "--yes"]);
  const v = (f) => readFileSync(join(root, "voice", f), "utf8");
  const numbers = (t) => t.split("\n").filter((l) => /^\+\d/.test(l.trim()));
  assert.deepEqual(numbers(v("test-numbers.txt")), []);
  assert.deepEqual(numbers(v("dnc.txt")), []);
  assert.equal(v("consent-ledger.csv").trim().split("\n").length, 1, "header only");
  assert.equal(v("attempts.csv").trim().split("\n").length, 1, "header only");
  assert.match(v("dnc.txt"), /^# synced:/m);
  assert.equal(dncSyncedAt(v("dnc.txt")), null, "an unsynced placeholder must not count as synced");
  assert.match(v("dnc.txt"), /replace/i);
  assert.equal(policy("voice/test-numbers.txt").default.startsWith("Empty"), true);
});

test("the closing message names launch gates and counsel review as next steps", () => {
  const root = freshRoot("next-steps");
  const r = run(root, ["--answers", "{}", "--yes"]);
  const tail = r.out.split("Saved")[1] ?? "";
  assert.match(tail, /voice\/launch-gates\.json/);
  assert.match(tail, /voice\/counsel\/review\.md/);
  assert.match(tail, /check-launch-gates/);
});

// ── Your Retell agent ──────────────────────────────────────────────────────────────────────────
test("asks for the Retell agent and saves valid values", () => {
  const root = freshRoot("retell");
  const r = run(root, ["--answers", JSON.stringify({ "retell.agent_id": "agent_3f9a1c", "retell.agent_version": 4, "retell.from_number": "+15125550123" }), "--yes"]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Your Retell agent/);
  assert.deepEqual(config(root).retell, { agent_id: "agent_3f9a1c", agent_version: 4, from_number: "+15125550123" });
});
refusedFresh("the placeholder agent id", { "retell.agent_id": "agent_..." }, /agent_/);
refusedFresh("agent_version latest", { "retell.agent_version": "latest" }, /latest|whole number/);
refusedFresh("a from number that is not E.164", { "retell.from_number": "512-555-0123" }, /\+1/);

test("recording mode accepts every option the question names", () => {
  const root = freshRoot("neither");
  assert.match(policy("opening.recording_mode").question, /neither/);
  const r = run(root, ["--answers", JSON.stringify({ "opening.recording_mode": "neither" }), "--yes"]);
  assert.equal(r.status, 0, r.out);
  assert.equal(config(root).opening.recording_mode, "off");
});

test("review consequence text does not contradict the new value", () => {
  const root = freshRoot("consequence");
  run(root, ["--answers", "{}", "--yes"]);
  const r = run(root, ["--answers", JSON.stringify({ max_attempts_30d: 2 }), "--yes"]);
  const review = r.out.split("Review")[1];
  assert.ok(!/third/.test(review), review);
});

test("no internal decision ids or version jargon in text he reads", () => {
  for (const p of catalog.policies) for (const f of ["question", "what_it_does", "over_weeks", "for_people_and_you", "why_this_default", "protects"])
    assert.ok(!/REPO-\d|\b[Kk]it v\d|\bv[23]\b/.test(p[f] ?? ""), `${p.key}.${f}: ${p[f]}`);
});

// ── Saving ─────────────────────────────────────────────────────────────────────────────────────
test("--answers --yes writes a stricter value, keeps unknown keys, keeps provenance", () => {
  const root = freshRoot("save");
  run(root, ["--answers", "{}", "--yes"]);
  const c = config(root);
  c.my_own_key = { keep: true };
  writeFileSync(join(root, "voice", "voice-config.json"), JSON.stringify(c, null, 2) + "\n");
  const r = run(root, ["--answers", JSON.stringify({ window: "10:00-18:00", max_attempts_30d: 2 }), "--yes"]);
  assert.equal(r.status, 0, r.out);
  const after = config(root);
  assert.deepEqual(after.window, { start: "10:00", end: "18:00" });
  assert.equal(after.max_attempts_30d, 2);
  assert.deepEqual(after.my_own_key, { keep: true });
  assert.equal(after.provenance.max_attempts_24h.source, c.provenance.max_attempts_24h.source, "untouched rule keeps its provenance");
  assert.equal(after.provenance.window.source, "owner-set", "a changed rule is no longer what was reviewed");
  assert.equal(after.provenance.window.previous.source, c.provenance.window.source);
  assert.match(r.out, /lawyer must confirm/i);
  assert.ok(r.out.includes(sha(readFileSync(join(root, "voice", "voice-config.json"), "utf8"))), "prints the new hash");
});

test("a changed counsel-confirmed rule loses its confirmation", () => {
  const root = freshRoot("reconfirm");
  run(root, ["--answers", "{}", "--yes"]);
  const c = config(root);
  c.provenance.max_attempts_30d = { source: "counsel-confirmed", ref: "letter 2026-10-01" };
  writeFileSync(join(root, "voice", "voice-config.json"), JSON.stringify(c, null, 2) + "\n");
  run(root, ["--answers", JSON.stringify({ max_attempts_30d: 2 }), "--yes"]);
  assert.equal(config(root).provenance.max_attempts_30d.source, "owner-set");
});

test("without a typed y nothing is saved", () => {
  const root = freshRoot("noyes");
  run(root, ["--answers", "{}", "--yes"]);
  const before = readFileSync(join(root, "voice", "voice-config.json"), "utf8");
  const r = run(root, ["--answers", JSON.stringify({ max_attempts_30d: 2 })], "n\n");
  assert.equal(readFileSync(join(root, "voice", "voice-config.json"), "utf8"), before);
  assert.match(r.out, /Not saved/);
});

test("no changes means no write (the lawyer's hash stays valid)", () => {
  const root = freshRoot("nochange");
  run(root, ["--answers", "{}", "--yes"]);
  const before = readFileSync(join(root, "voice", "voice-config.json"), "utf8");
  const r = run(root, ["--answers", JSON.stringify({ max_attempts_30d: 3 }), "--yes"]);
  assert.equal(r.status, 0, r.out);
  assert.equal(readFileSync(join(root, "voice", "voice-config.json"), "utf8"), before);
  assert.match(r.out, /No changes/);
});

// ── Floors and edge cases ──────────────────────────────────────────────────────────────────────
function refused(name, answers, pattern) {
  test(`refuses ${name}`, () => {
    const root = freshRoot(`refuse-${name.replace(/\W+/g, "-")}`);
    run(root, ["--answers", "{}", "--yes"]);
    const before = readFileSync(join(root, "voice", "voice-config.json"), "utf8");
    const r = run(root, ["--answers", JSON.stringify(answers), "--yes"]);
    assert.notEqual(r.status, 0, r.out);
    assert.match(r.out, pattern);
    assert.equal(readFileSync(join(root, "voice", "voice-config.json"), "utf8"), before, "config untouched");
  });
}
function refusedFresh(name, answers, pattern) {
  test(`refuses ${name}`, () => {
    const root = freshRoot(`refuse-${name.replace(/\W+/g, "-")}`);
    const r = run(root, ["--answers", JSON.stringify(answers), "--yes"]);
    assert.notEqual(r.status, 0, r.out);
    assert.match(r.out, pattern);
    assert.ok(!existsSync(join(root, "voice")), "nothing written");
  });
}
refused("a window wider than 09:00-20:00", { window: "08:30-20:00" }, /lawyer[\s\S]*Protects: The people you call/);
refused("a window outside 08:00-21:00", { window: "07:00-20:00" }, /08:00-21:00/);
refused("a window that ends before it starts", { window: "18:00-10:00" }, /start before end/i);
refused("max_attempts_24h = 0", { max_attempts_24h: 0 }, /blocks every call/);
refused("max_attempts_24h = 2", { max_attempts_24h: 2 }, /above 1[\s\S]*Protects:/);
refused("max_attempts_30d = 5", { max_attempts_30d: 5 }, /above 3/);
refused("dnc_max_age_days = 45", { dnc_max_age_days: 45 }, /above 31/);
refused("dropping marketing from written consent", { written_consent_required_for: ["informational"] }, /marketing/);
refused("a recording mode that is not an option", { "opening.recording_mode": "maybe" }, /off, transcribed, recorded/);
refused("max_dials_per_run = 0", { "dispatch.max_dials_per_run": 0 }, /places no calls/);
refused("an answer for provenance (only you record a lawyer's confirmation, by hand)", { "provenance.window": { source: "counsel-confirmed", ref: "x" } }, /by hand/);
refused("an unknown key", { windw: "10:00-18:00" }, /not a setting/i);

test("window end is exclusive: the prompt says so", () => {
  const root = freshRoot("exclusive");
  const r = run(root, ["--answers", "{}", "--yes"]);
  assert.match(r.out, /a call at 20:00 fails/);
});

// ── Interactive ────────────────────────────────────────────────────────────────────────────────
test("interactive: a refused answer asks again, Enter keeps the value, y saves", () => {
  const root = freshRoot("interactive");
  run(root, ["--answers", "{}", "--yes"]);
  const asks = catalog.policies.filter((p) => p.show === "ask");
  const lines = asks.map((p) => (p.key === "max_attempts_24h" ? "0\n1" : ""));
  const r = run(root, [], lines.join("\n") + "\ny\n");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /blocks every call/);
  assert.equal(config(root).max_attempts_24h, 1);
});

// ── Fixed items and agent permissions ─────────────────────────────────────────────────────────
test("fixed items are explained without a prompt; deny rules are printed, home config untouched", () => {
  const root = freshRoot("fixed");
  const r = run(root, ["--answers", "{}", "--yes"]);
  for (const p of catalog.policies.filter((x) => x.show === "fixed")) assert.ok(r.out.includes(p.why_this_default), p.key);
  assert.match(r.out, /Set for you: Before real calls, the dialer asks/);
  assert.match(r.out, /You do this: [^\n]*Retell key/);
  assert.match(r.out, /\/mcp/, "tells him how to see his servers' tool names");
  assert.match(r.out, /\[mcp_servers\.gmail\][\s\S]*disabled_tools = \["send_message", "reply", "forward"\]/);
  assert.match(r.out, /~\/\.codex\/config\.toml/);
  assert.ok(!existsSync(join(r.home, ".codex")), "never writes the user's home config");
});

test("advanced policies are not asked", () => {
  const root = freshRoot("advanced");
  const r = run(root, ["--answers", "{}", "--yes"]);
  for (const p of catalog.policies.filter((x) => x.show === "advanced")) assert.ok(!r.out.includes(p.question), p.key);
});

// ── Generated doc ──────────────────────────────────────────────────────────────────────────────
test("committed POLICIES.md equals setup.mjs --explain", () => {
  const r = spawnSync(process.execPath, [SETUP, "--explain"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(join(KIT, "policies", "POLICIES.md"), "utf8"), r.stdout, "regenerate: node agent-team-kit/scripts/setup.mjs --explain > agent-team-kit/policies/POLICIES.md");
});

// ── Round 3: the path to READY ─────────────────────────────────────────────────────────────────
const ASSET = (f) => join(KIT, "skills", "voice-call-staging", "assets", f);

test("next steps name scripts, evidence drafting and test calls, in at most 7 steps", () => {
  const root = freshRoot("next-steps-3");
  const tail = run(root, ["--answers", "{}", "--yes"]).out.split("Next steps toward READY")[1];
  assert.match(tail, /voice\/scripts\/<id>\.md/);
  assert.match(tail, /Codex[^\n]*draft[^\n]*voice\/evidence\//);
  assert.match(tail, /test calls[^\n]*Retell's dashboard/i);
  const steps = tail.match(/^\s+(\d)\. /gm).map((s) => Number(s.trim().slice(0, -1)));
  assert.ok(steps.length <= 7, `${steps.length} steps`);
  assert.deepEqual(steps, steps.map((_, i) => i + 1), "numbered in order");
});

test("every attest gate in the template has empty signed_by and signed_at to fill in, and still counts as not signed", async () => {
  const { checkGates } = await import("../skills/voice-call-staging/scripts/check-launch-gates.mjs");
  const tpl = JSON.parse(readFileSync(ASSET("launch-gates.template.json"), "utf8"));
  const attest = tpl.gates.filter((g) => g.kind === "attest");
  assert.ok(attest.length > 0);
  for (const g of attest) { assert.equal(g.signed_by, "", g.id); assert.equal(g.signed_at, "", g.id); }
  const out = checkGates(tpl, { root: join(KIT, "tests", ".tmp", "empty") });
  for (const g of attest) assert.ok(out.results.find((r) => r.id === g.id).fails.includes("not signed"), g.id);
  assert.doesNotMatch(tpl._about, /Copy to/);
});

test("agent_version 0 is flagged as an example value", () => {
  const root = freshRoot("version-example");
  assert.match(run(root, ["--answers", "{}", "--yes"]).out, /Now: +0 +\(this is the example value/);
});

test("the counsel-review template uses plain words", () => {
  const t = readFileSync(ASSET("counsel-review.template.md"), "utf8");
  assert.doesNotMatch(t, /\{\{SCOPE_SHORT\}\}|lane-debate|round table|\bv3\b/);
});
