// Launch-gate checker, batch validator (v3 additions) and decisions-log tests. Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { KIT, SCRIPTS, makeProject } from "./helpers/project.mjs";
import { checkGates, NOT_A_PERSON } from "../skills/voice-call-staging/scripts/check-launch-gates.mjs";
import { checkBatch, provenanceReport } from "../skills/voice-call-staging/scripts/check-call-batch.mjs";
import { lintLog } from "../scripts/check-decisions.mjs";

test("validator self-test (v2 behaviour unchanged)", () => {
  const r = spawnSync(process.execPath, [join(SCRIPTS, "check-call-batch.mjs"), "--self-test"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("the shipped launch-gates template is NOT ready (nothing is signed)", () => {
  const tpl = JSON.parse(readFileSync(join(KIT, "skills/voice-call-staging/assets/launch-gates.template.json"), "utf8"));
  const out = checkGates(tpl, { root: join(KIT, "tests", ".tmp", "empty") });
  assert.equal(out.ready, false);
  assert.ok(out.results.filter((r) => r.id !== "G2-validator").every((r) => !r.pass));
});

test("a fully signed project is ready", () => {
  const { root, home } = makeProject("gates-ready");
  const doc = JSON.parse(readFileSync(join(root, "voice/launch-gates.json"), "utf8"));
  const out = checkGates(doc, { root, home });
  assert.equal(out.ready, true, JSON.stringify(out.results.filter((r) => !r.pass), null, 1));
});

test("signers that aren't people are refused; real names that look similar are not", () => {
  for (const s of ["Compliance seat (simulated)", "Codex", "claude", "Round table chair", "AI reviewer", "{{OWNER}}", "TBD"]) assert.ok(NOT_A_PERSON.test(s), s);
  for (const s of ["Sam Owner", "Ai Tanaka", "Jordan Example, Esq.", "Agnes Modelski"]) assert.ok(!NOT_A_PERSON.test(s), s);
});

test("pilot design without a holdout arm is refused", () => {
  const { root, w } = makeProject("gates-no-holdout", { approve: false });
  w("voice/pilot-design.md", "```pilot-design\nprimary_outcome: attended\noutcome_window_days: 14\nholdout_share: 0\nmin_outcomes_per_arm: 30\ncausal_claims_allowed_when: never\ndecision_owner: Sam\n```\n");
  const doc = JSON.parse(readFileSync(join(root, "voice/launch-gates.json"), "utf8"));
  const r = checkGates(doc, { root }).results.find((x) => x.id === "G10-pilot-design");
  assert.ok(r, "G10 present");
  assert.equal(r.pass, false);
  assert.match(r.fails.join(" "), /holdout arm is required/);
});

test("an evidence file that doesn't exist fails the gate even if marked pass", () => {
  const { root } = makeProject("gates-no-evidence", { approve: false, mutate: (ctx) => { ctx.gatesPatch = (g) => { g.gates.find((x) => x.id === "G2-call-caps").evidence = "voice/evidence/missing.md"; return g; }; } });
  const doc = JSON.parse(readFileSync(join(root, "voice/launch-gates.json"), "utf8"));
  const r = checkGates(doc, { root }).results.find((x) => x.id === "G2-call-caps");
  assert.match(r.fails.join(" "), /evidence file missing/);
});

test("gates cannot run arbitrary commands", () => {
  const out = checkGates({ gates: [{ id: "X", stage: 0, title: "x", kind: "auto", auto: "rm -rf /" }] }, { root: KIT });
  assert.match(out.results[0].fails[0], /unknown built-in check/);
});

test("validator v3 strict rules are off unless named, and work when named", () => {
  const base = { allowed_purposes: ["p"], approved_scripts: ["s"], now: "2026-12-01T16:00:00Z" };
  const ledger = [{ phone: "+447700900123", consent_type: "written", covers_ai_voice: "yes", purposes: "p", captured_at: "2025-01-01T00:00:00Z", source: "form", evidence: "f.json" }];
  const batch = [{ contact_id: "C", phone: "+447700900123", timezone: "Europe/London", purpose: "p", call_type: "marketing", scheduled_at: "2026-12-01T12:00:00Z", script_id: "s" }];
  const io = (config) => checkBatch({ batch, ledger, dnc: new Set(), attempts: [], config: { ...base, ...config } })[0];
  assert.equal(io({}).pass, true, "v2 rules alone pass this row");
  assert.match(io({ allowed_country_codes: ["1"] }).fails.join(), /country code/);
  assert.match(io({ max_consent_age_days: 365 }).fails.join(), /older than max_consent_age_days/);
  assert.match(io({ allowed_states: ["TX"] }).fails.join(), /no state/);
  assert.match(io({ require_reason: true }).fails.join(), /no reason_id/);
});

test("provenance: only counsel-confirmed with a reference counts", () => {
  const p = provenanceReport({ provenance: { window: { source: "counsel-confirmed", ref: "letter" }, max_attempts_24h: { source: "counsel-confirmed" }, max_attempts_30d: { source: "law", ref: "47 CFR" } } });
  const by = Object.fromEntries(p.map((x) => [x.key, x.confirmed]));
  assert.deepEqual(by, { window: true, max_attempts_24h: false, max_attempts_30d: false, written_consent_required_for: false, dnc_max_age_days: false });
});

// ── decisions log ─────────────────────────────────────────────────────────
const P = ["X"];
const entry = (body) => `# Log\n\n## X-001 — Something\n\n**Status:** final\n\n**Decision:** do it\n\n${body}\n`;
test("decisions: dissent and reopen are required", () => {
  assert.deepEqual(lintLog(entry("**Dissent:** Seat B: too costly.\n\n**Reopen if:** cost doubles."), P).problems, []);
  assert.deepEqual(lintLog(entry("Dissent solicited from adversary; here is why it did not hold: no evidence.\n\n**Reopen if:** new data."), P).problems, []);
  assert.match(lintLog(entry("**Reopen if:** x"), P).problems[0].problem, /no \*\*Dissent/);
  assert.match(lintLog(entry("**Dissent:** none\n\n**Reopen if:** x"), P).problems[0].problem, /empty or a placeholder/);
  assert.match(lintLog(entry("**Dissent:** real objection"), P).problems[0].problem, /Reopen if/);
  const multi = entry("**Dissent:**\n- Seat A: objection one\n- Seat B: objection two\n\n**Reopen if:** x");
  assert.deepEqual(lintLog(multi, P).problems, []);
});
test("decisions: duplicate ids fail", () => {
  const md = entry("**Dissent:** a\n**Reopen if:** b") + "\n## X-001 — again\n**Status:** proposed\n**Dissent:** c\n";
  assert.ok(lintLog(md, P).problems.some((p) => /duplicate/.test(p.problem)));
});
test("decisions: simulated input presented as counsel fails", () => {
  const bad = entry("Counsel confirmed the window (round-table compliance seat).\n**Dissent:** a\n**Reopen if:** b");
  assert.ok(lintLog(bad, P).problems.some((p) => /simulated input as counsel/.test(p.problem)));
  const fine = entry("The round table's compliance seat is not counsel and nothing here is counsel-confirmed.\n**Dissent:** a\n**Reopen if:** b");
  assert.deepEqual(lintLog(fine, P).problems, []);
});
test("decisions: the kit's own merge log passes", () => {
  const md = readFileSync(join(KIT, "merge/decisions.md"), "utf8");
  const r = lintLog(md, ["MERGE"]);
  assert.ok(r.count >= 10, `only ${r.count} entries`);
  assert.deepEqual(r.problems, []);
});

// ── v2 bugs fixed in v3 (MERGE-009) ──────────────────────────────────────
const cfg = { allowed_purposes: ["p"], approved_scripts: ["s"], now: "2026-12-01T16:00:00Z" };
const row = { contact_id: "C1", phone: "+15125550101", timezone: "America/Chicago", purpose: "p", call_type: "marketing", scheduled_at: "2026-12-01T16:00:00Z", script_id: "s" };
const good = { phone: "+15125550101", contact_id: "C1", consent_type: "written", covers_ai_voice: "yes", purposes: "p", captured_at: "2026-11-01T00:00:00Z", source: "form", evidence: "f.json", revoked_at: "" };
const check = (o) => checkBatch({ batch: [row], ledger: [good], dnc: new Set(), attempts: [], dncSynced: new Date("2026-11-30"), config: cfg, ...o })[0];
test("v2 bug: one revocation blocks the number even if another consent row exists", () => {
  assert.equal(check({}).pass, true);
  const r = check({ ledger: [good, { ...good, captured_at: "2026-10-01T00:00:00Z", revoked_at: "2026-11-15T00:00:00Z" }] });
  assert.match(r.fails.join(), /revoked/);
  // ...unless consent was captured again after the revocation
  assert.equal(check({ ledger: [{ ...good, captured_at: "2026-11-20T00:00:00Z" }, { ...good, revoked_at: "2026-11-15T00:00:00Z" }] }).pass, true);
});
test("v2 bug: a revocation under the same contact_id on another phone also blocks", () => {
  const r = check({ ledger: [good, { ...good, phone: "+15125550177", revoked_at: "2026-11-15T00:00:00Z" }] });
  assert.match(r.fails.join(), /revoked/);
});
test("v2 bug: consent must belong to this contact_id and carry source and evidence", () => {
  assert.match(check({ ledger: [{ ...good, contact_id: "C9" }] }).fails.join(), /no consent record|doesn't cover/);
  assert.match(check({ ledger: [{ ...good, evidence: "" }] }).fails.join(), /missing its source, evidence/);
});
test("v2 bug: a backdated scheduled_at can't hide attempts made since", () => {
  const r = check({ batch: [{ ...row, scheduled_at: "2026-11-01T16:00:00Z" }], attempts: [{ phone: row.phone, called_at: "2026-11-30T16:00:00Z" }] });
  assert.match(r.fails.join(), /attempt limit/);
});
test("DNC list must say when it was synced, and be fresh for marketing", () => {
  assert.match(check({ dncSynced: null }).fails.join(), /no "# synced/);
  assert.match(check({ dncSynced: new Date("2026-09-01") }).fails.join(), /more than dnc_max_age_days/);
  assert.equal(check({ dncSynced: new Date("2026-09-01"), batch: [{ ...row, call_type: "informational" }], ledger: [{ ...good }] }).fails.some((f) => /dnc_max_age/.test(f)), false);
});
test("a test number in a real batch fails", () => {
  assert.match(check({ testNumbers: new Set([row.phone]) }).fails.join(), /test number/);
});
test("CLI: missing DNC file is an input error (exit 2), not an empty list", () => {
  const { root } = makeProject("cli-no-dnc", { approve: false });
  const r = spawnSync(process.execPath, [join(SCRIPTS, "check-call-batch.mjs"), "--batch", join(root, "voice/batches/B-001.csv"), "--ledger", join(root, "voice/consent-ledger.csv"), "--dnc", join(root, "voice/nope.txt"), "--attempts", join(root, "voice/attempts.csv"), "--config", join(root, "voice/voice-config.json")], { encoding: "utf8" });
  assert.equal(r.status, 2, r.stdout + r.stderr);
});
test("floor: looser than v2 needs counsel; outside 08:00-21:00 is never allowed", async () => {
  const { floorProblems } = await import("../skills/voice-call-staging/scripts/check-call-batch.mjs");
  assert.deepEqual(floorProblems({}), []);
  assert.ok(floorProblems({ max_attempts_24h: 2 }).some((f) => /looser than v2/.test(f)));
  assert.deepEqual(floorProblems({ max_attempts_24h: 2, provenance: { max_attempts_24h: { source: "counsel-confirmed", ref: "letter" } } }), []);
  assert.ok(floorProblems({ window: { start: "07:30", end: "20:00" }, provenance: { window: { source: "counsel-confirmed", ref: "x" } } }).some((f) => /federal/.test(f)));
  assert.ok(floorProblems({ written_consent_required_for: [] }).some((f) => /marketing/.test(f)));
});
test("pilot arm assignment is deterministic and roughly the declared share", async () => {
  const { pilotArm } = await import("../skills/voice-call-staging/scripts/check-call-batch.mjs");
  const pilot = { assignment_seed: "s", holdout_share: "0.3" };
  const arms = Array.from({ length: 2000 }, (_, i) => pilotArm(`C-${i}`, pilot));
  const share = arms.filter((a) => a === "holdout").length / arms.length;
  assert.ok(share > 0.25 && share < 0.35, String(share));
  assert.equal(pilotArm("C-7", pilot), pilotArm("C-7", pilot));
});

test("opening lint: the v3 default opening passes; each missing element fails", async () => {
  const { lintOpenings } = await import("../skills/voice-call-staging/scripts/check-launch-gates.mjs");
  const cfg = { approved_scripts: ["S"], opening: { business_name: "Tidewater", purpose_phrases: ["the discovery call you asked for"], recording_mode: "transcribed", callback_number: "+1 512 555 0100" } };
  const ok = "```opening\nHi, this is Robin, an AI assistant calling for Tidewater about the discovery call you asked for.\nThis call is transcribed.\nYou can say stop at any time, or ask for a person.\nIs it OK to continue, with this call being transcribed?\n```\nClose: +1 512 555 0100\n";
  assert.deepEqual(lintOpenings(cfg, () => ok), []);
  const cases = [
    [ok.replace("an AI assistant", "a team member"), /AI assistant/],
    [ok.replace("calling for Tidewater", "calling"), /name the business/],
    [ok.replace("the discovery call you asked for", "your recent medical test"), /purpose_phrases/],
    [ok.replace("This call is transcribed.\n", "").replace(", with this call being transcribed", ""), /doesn't say the call is transcribed/],
    [ok.replace("You can say stop at any time, or ask for a person.\n", ""), /how to stop/],
    [ok.replace("Is it OK to continue, with this call being transcribed?", "Is now a good time for a two-minute chat?"), /asking whether it's OK to continue/],
    [ok.replace("Close: +1 512 555 0100\n", ""), /callback number/],
    ["no opening block here", /no ```opening block/],
  ];
  for (const [text, re] of cases) assert.ok(lintOpenings(cfg, () => text).some((p) => re.test(p)), `expected ${re}`);
});

test("claims guard: required sample, machine-set label, and blocked claims", async () => {
  const { requiredPerArm, pilotLabel, checkFile } = await import("../skills/voice-call-staging/scripts/check-claims.mjs");
  const n = requiredPerArm(0.1, 0.1); // 10% vs 20%
  assert.ok(n > 180 && n < 210, String(n)); // ~199 per arm
  const solo = pilotLabel({ baseline_rate_assumed: "0.1", minimum_detectable_effect: "0.1", expected_eligible_per_day: "10", pilot_days: "30", holdout_share: "0.3" });
  assert.equal(solo.label, "DESCRIPTIVE"); // 10/day x 30 days x 0.3 = 90 < 199
  const big = pilotLabel({ baseline_rate_assumed: "0.1", minimum_detectable_effect: "0.1", expected_eligible_per_day: "40", pilot_days: "30", holdout_share: "0.5" });
  assert.equal(big.label, "POWERED");
  assert.equal(pilotLabel(null).label, "DESCRIPTIVE");
  assert.ok(checkFile("AI calls increased bookings by 30%.", solo).length === 1);
  assert.ok(checkFile("---\nsample_reached: true\n---\nThe AI arm caused a 9-point lift.", solo).length === 1, "still DESCRIPTIVE");
  assert.deepEqual(checkFile("---\nsample_reached: true\n---\nThe AI arm caused a 9-point lift.", big), []);
  assert.deepEqual(checkFile("Descriptive only: 40 calls, 6 booked. No comparison yet.", solo), []);
  assert.ok(checkFile("Our calls are TCPA-safe.", solo).some((p) => /compliance claim/.test(p)));
  const { mkdtempSync, mkdirSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const r = mkdtempSync(join(tmpdir(), "claims-")); mkdirSync(join(r, "voice/counsel"), { recursive: true }); writeFileSync(join(r, "voice/counsel/review.md"), "x");
  assert.deepEqual(checkFile("Scope cleared by counsel (see voice/counsel/review.md).", solo, { root: r }), []);
});

test("launch gates: evidence paths can't escape the repo", () => {
  const { root } = makeProject("gates-escape", { approve: false, mutate: (c) => { c.gatesPatch = (g) => { g.gates.find((x) => x.id === "G2-call-caps").evidence = "../../../../etc/hosts"; return g; }; } });
  const doc = JSON.parse(readFileSync(join(root, "voice/launch-gates.json"), "utf8"));
  const r = checkGates(doc, { root }).results.find((x) => x.id === "G2-call-caps");
  assert.match(r.fails.join(" "), /inside the repo/);
});
test("launch gates: a tiny holdout is refused", () => {
  const { root } = makeProject("gates-tiny-holdout", { approve: false, mutate: (c) => { c.holdout = "0.0001"; } });
  const doc = JSON.parse(readFileSync(join(root, "voice/launch-gates.json"), "utf8"));
  assert.match(checkGates(doc, { root }).results.find((x) => x.id === "G10-pilot-design").fails.join(" "), /too small/);
});

test("claims guard catches the red team's phrasings", async () => {
  const { checkFile, pilotLabel } = await import("../skills/voice-call-staging/scripts/check-claims.mjs");
  const solo = pilotLabel(null);
  for (const t of ["The agent generated 40% more booked calls.", "Bookings went up 3x.", "Speed to lead improved revenue by 20%.", "We did not hire anyone, and AI calls doubled bookings."]) {
    assert.ok(checkFile(t, solo).length, t);
  }
  assert.ok(checkFile("TCPA compliant per voice/counsel/fake.md", solo, { root: KIT }).length, "a cited counsel file must exist");
});
test("decisions: simulated counsel caught across lines and by model/agent names", () => {
  for (const body of ["Counsel confirmed the window (source: Opus counsel persona).", "Counsel confirmed via the legal agent.", "Counsel confirmed the window.\nSource: round-table compliance seat."]) {
    const md = `## X-001 — t\n\n**Status:** final\n\n${body}\n\n**Dissent:** a\n\n**Reopen if:** b\n`;
    assert.ok(lintLog(md, ["X"]).problems.some((p) => /simulated input as counsel/.test(p.problem)), body);
  }
});

test("validator: a holdout-arm contact fails in an AI batch", () => {
  const r = checkBatch({ batch: [row], ledger: [good], dnc: new Set(), attempts: [], dncSynced: new Date("2026-11-30"), config: cfg, pilot: { assignment_seed: "s", holdout_share: "0.99" } })[0];
  assert.match(r.fails.join(), /holdout arm/);
});
test("launch gates: counsel reviewed a different config (hash mismatch)", () => {
  const { root, home } = makeProject("gates-counsel-stale", { approve: false });
  const p = join(root, "voice/voice-config.json");
  const c = JSON.parse(readFileSync(p, "utf8")); c.max_attempts_24h = 1; c.note = "edited after counsel's review";
  writeFileSync(p, JSON.stringify(c, null, 2));
  const doc = JSON.parse(readFileSync(join(root, "voice/launch-gates.json"), "utf8"));
  const r = checkGates(doc, { root, home }).results.find((x) => x.id === "G2-thresholds-confirmed");
  assert.match(r.fails.join(" "), /reviewed a different voice-config.json/);
});
