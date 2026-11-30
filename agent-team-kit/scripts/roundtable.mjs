#!/usr/bin/env node
/**
 * roundtable: the kit's heavyweight debate mode, runnable from Codex or Claude Code (or a plain terminal).
 *
 * A chair runs a simulated round table of expert seats on a high-stakes question and issues a ruling with a
 * dissent log. The procedure is in skills/lane-roundtable/SKILL.md. This script runs it deterministically:
 *
 *   1 Positions          every seat answers blind, in parallel
 *   2 Draft              the chair merges them and names the open disputes
 *   3 Cross-examination  every seat attacks the draft, sees the others, says where it moved, records dissent
 *   4 Fidelity           an independent verifier checks the draft against the evidence files and lists flags
 *   5 Ruling             the chair rules on each dispute and must resolve every blocker and fidelity flag by id
 *   6 Verify (code)      the script checks that every id has a resolution and every quoted snippet exists in
 *                        the evidence; one repair round, then it fails loudly with the missing ids
 *
 * Step 4 and 6 exist because a round table run without them left nobody able to say whether its own
 * flags were resolved (see merge/decisions.md MERGE-007).
 *
 *   node scripts/roundtable.mjs --spec audit/<lane>/roundtable-<slug>.json --runner codex|claude|mock [--model M]
 *
 * Seats are simulated. Nothing a seat says is legal, medical or financial advice, and a "counsel" seat is
 * never counsel; the ruling opens with that line, and the script adds it if the chair leaves it out.
 * Agents in every phase run read-only: Codex `--sandbox read-only`; Claude Code with only Read/Grep/Glob and
 * no MCP servers. So a round table can't dial, send, publish or edit, whatever a seat argues for.
 *
 * Zero dependencies. Node 18+.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

export const DISCLAIMER = "Simulated round table: every seat is a model arguing a position. Nothing here is legal, medical or financial advice, and no seat is counsel.";

// ── schemas ─────────────────────────────────────────────────────────────────────────────
const str = { type: "string" };
const arr = (items) => ({ type: "array", items });
const obj = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
export const SCHEMAS = {
  position: obj({ stance: str, answers: arr(obj({ question: str, position: str, reopen_if: str })), gates: arr(str), gaps: arr(str) }),
  draft: obj({ draft_markdown: str, disputes: arr(obj({ id: str, topic: str, sides: str, question_for_table: str })) }),
  rebuttal: obj({
    dispute_answers: arr(obj({ dispute_id: str, position: str, moved: { type: "boolean" }, why: str })),
    objections: arr(obj({ id: str, severity: { type: "string", enum: ["blocker", "major", "minor"] }, target: str, objection: str, fix: str })),
    standing_dissent: str,
  }),
  fidelity: obj({ flags: arr(obj({ id: str, draft_claim: str, evidence_file: str, problem: str })) }),
  ruling: obj({
    ruling_markdown: str,
    resolutions: arr(obj({ id: str, disposition: { type: "string", enum: ["fixed", "overruled", "not-applicable"] }, how: str, quote_from_evidence: str })),
    dissent_log: arr(obj({ seat: str, dissent: str })),
  }),
};

// ── runners ─────────────────────────────────────────────────────────────────────────────
function run(cmd, args, input, { cwd } = {}) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { cwd, stdio: ["pipe", "pipe", "pipe"] });
    let out = "", err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", rej);
    p.on("close", (code) => (code === 0 ? res(out) : rej(new Error(`${cmd} exited ${code}: ${err.slice(-2000)}`))));
    p.stdin.end(input);
  });
}

export const RUNNERS = {
  /** Claude Code, non-interactive. Read-only tools, no MCP servers, no saved session. */
  claude: async (prompt, schema, { model, cwd }) => {
    // --tools restricts which built-in tools exist at all (--allowedTools would only pre-approve them, leaving
    // others available through project or user allow rules); no MCP servers; project settings only.
    const args = ["-p", "--output-format", "json", "--json-schema", JSON.stringify(schema),
      "--tools", "Read,Grep,Glob", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}',
      "--setting-sources", "project", "--permission-mode", "default", "--no-session-persistence"];
    if (model) args.push("--model", model);
    const env = JSON.parse(await run("claude", args, prompt, { cwd }));
    if (env.is_error || !env.structured_output) throw new Error(`claude returned no structured output: ${String(env.result).slice(0, 500)}`);
    return env.structured_output;
  },
  /** Codex, non-interactive. `--output-schema` and `-o` are documented codex exec flags; the read-only
   * sandbox keeps seats from editing anything. [UNVERIFIED in this kit's CI: no Codex login available.] */
  codex: async (prompt, schema, { model, cwd }) => {
    const dir = join(tmpdir(), `roundtable-${createHash("sha1").update(prompt).digest("hex").slice(0, 12)}`);
    mkdirSync(dir, { recursive: true });
    const schemaFile = join(dir, "schema.json"), outFile = join(dir, "out.json");
    writeFileSync(schemaFile, JSON.stringify(schema));
    // read-only sandbox; `-c mcp_servers={}` asks Codex to load no MCP servers for the seat [UNVERIFIED: an
    // empty-table override may merge with, not replace, servers from other layers. Check with /mcp in a seat run].
    const args = ["exec", "--sandbox", "read-only", "--skip-git-repo-check", "--ephemeral", "-c", "mcp_servers={}", "--output-schema", schemaFile, "-o", outFile];
    if (model) args.push("--model", model);
    args.push("-");
    await run("codex", args, prompt, { cwd });
    return JSON.parse(readFileSync(outFile, "utf8"));
  },
};

// ── prompts ─────────────────────────────────────────────────────────────────────────────
function context(spec) {
  return `${DISCLAIMER}

Question for the table: ${spec.question}

Evidence (read these files; they are the only evidence; cite file and section; mark anything else [ASSUMPTION]):
${spec.evidence.map((e) => `- ${e}`).join("\n")}
${spec.constraints?.length ? `\nFixed constraints (do not argue these away):\n${spec.constraints.map((c) => `- ${c}`).join("\n")}` : ""}
Sub-questions:
${spec.subquestions.map((q, i) => `Q${i + 1}. ${q}`).join("\n")}

Rules: be decisive; a ruling says what to do, under what condition, and what would reopen it. Never present a
simulated seat as counsel or as a real person's view. Keep numbers you invent labelled [ASSUMPTION].`;
}

export async function roundtable(spec, { runner, model, cwd = process.cwd(), log = () => {} }) {
  const ask = (prompt, schema) => runner(prompt, schema, { model, cwd });
  const C = context(spec);
  const seats = spec.seats;

  log("1/6 positions");
  const positions = await Promise.all(seats.map((s) => ask(`${C}\n\nYour seat: ${s.title}. ${s.lens}\nRound one. You have not seen the other seats. Answer every sub-question from your seat.`, SCHEMAS.position).then((p) => ({ seat: s.key, ...p }))));

  log("2/6 draft");
  const draft = await ask(`${C}\n\nYou chair. Merge the blind positions into a draft ruling. Where seats split, do not average: record a dispute with an id (D1, D2…) and the question round two must settle.\n\nPositions:\n${JSON.stringify(positions)}`, SCHEMAS.draft);

  log("3/6 cross-examination");
  const rebuttals = await Promise.all(seats.map((s, i) => ask(`${C}\n\nYour seat: ${s.title}. ${s.lens}\nRound two. Answer every dispute; say where you moved and why. Object to defects in the draft with ids ${s.key.toUpperCase()}-1, ${s.key.toUpperCase()}-2…; mark blockers. Record standing dissent ("" if none).\n\nDisputes:\n${JSON.stringify(draft.disputes)}\n\nDraft:\n${draft.draft_markdown}\n\nOther seats, round one:\n${JSON.stringify(positions.filter((p) => p.seat !== s.key))}`, SCHEMAS.rebuttal).then((r) => ({ seat: s.key, ...r }))));

  log("4/6 fidelity");
  const fidelity = await ask(`${C}\n\nYou are an independent fidelity checker. You did not write the draft. Read the evidence files and list every place the draft overstates, misattributes, or presents a weakly evidenced claim as settled. Ids F1, F2…\n\nDraft:\n${draft.draft_markdown}`, SCHEMAS.fidelity);

  const mustResolve = [
    ...rebuttals.flatMap((r) => r.objections.filter((o) => o.severity === "blocker").map((o) => ({ id: o.id, kind: "blocker", text: o.objection, fix: o.fix }))),
    ...fidelity.flags.map((f) => ({ id: f.id, kind: "fidelity", text: f.problem, claim: f.draft_claim })),
  ];

  log(`5/6 ruling (${mustResolve.length} items to resolve)`);
  const rulingPrompt = (extra = "") => `${C}\n\nYou chair. Issue the final ruling. Open the markdown with this line exactly: "${DISCLAIMER}"
Rule on every dispute (ruling, deciding consideration, condition, what would reopen it, vote by seat). Then a dissent log attributed by seat, unsoftened.
You must return one resolution per item below, by id: fixed (say how), overruled (say why), or not-applicable. For a fidelity flag you fix, quote_from_evidence is a short exact snippet from an evidence file that supports the corrected claim, or "" if none.${extra}

Items to resolve:\n${JSON.stringify(mustResolve)}\n\nDisputes:\n${JSON.stringify(draft.disputes)}\n\nDraft:\n${draft.draft_markdown}\n\nRound two:\n${JSON.stringify(rebuttals)}`;
  let ruling = await ask(rulingPrompt(), SCHEMAS.ruling);

  log("6/6 verify");
  const evidenceText = spec.evidence.map((e) => { try { return readFileSync(resolve(cwd, e), "utf8"); } catch { return ""; } }).join("\n");
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const nEvidence = norm(evidenceText);
  const verify = (r) => {
    const have = new Set(r.resolutions.map((x) => x.id));
    const missing = mustResolve.filter((m) => !have.has(m.id)).map((m) => m.id);
    const badQuotes = r.resolutions.filter((x) => x.quote_from_evidence && !nEvidence.includes(norm(x.quote_from_evidence))).map((x) => x.id);
    return { missing, badQuotes };
  };
  let v = verify(ruling);
  if (v.missing.length || v.badQuotes.length) {
    log(`repair round: missing ${v.missing.join(",") || "none"}; unverifiable quotes ${v.badQuotes.join(",") || "none"}`);
    ruling = await ask(rulingPrompt(`\nYOUR PREVIOUS RULING FAILED VERIFICATION. Missing resolutions: ${JSON.stringify(v.missing)}. Quotes not found verbatim in the evidence: ${JSON.stringify(v.badQuotes)}. Fix both.`), SCHEMAS.ruling);
    v = verify(ruling);
  }
  if (!ruling.ruling_markdown.trim().startsWith(DISCLAIMER)) ruling.ruling_markdown = `${DISCLAIMER}\n\n${ruling.ruling_markdown}`;
  return { positions, draft, rebuttals, fidelity, ruling, mustResolve, verification: v, ok: !v.missing.length && !v.badQuotes.length };
}

function arg(name) { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : undefined; }

/** Check a saved result (from this script or the Claude Code workflow) against its evidence files. */
export function verifyResult(result, spec, cwd = process.cwd()) {
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const evidence = norm(spec.evidence.map((e) => { try { return readFileSync(resolve(cwd, e), "utf8"); } catch { return ""; } }).join("\n"));
  const have = new Set(result.ruling.resolutions.map((x) => x.id));
  return {
    missing: result.mustResolve.filter((m) => !have.has(m.id)).map((m) => m.id),
    badQuotes: result.ruling.resolutions.filter((x) => x.quote_from_evidence && !evidence.includes(norm(x.quote_from_evidence))).map((x) => x.id),
    disclaimer: result.ruling.ruling_markdown.trim().startsWith(DISCLAIMER),
  };
}

async function main() {
  const specPath = arg("spec");
  if (arg("verify")) {
    const v = verifyResult(JSON.parse(readFileSync(arg("verify"), "utf8")), JSON.parse(readFileSync(specPath, "utf8")));
    console.log(JSON.stringify(v, null, 2));
    process.exit(!v.missing.length && !v.badQuotes.length && v.disclaimer ? 0 : 1);
  }
  if (!specPath || !existsSync(specPath)) { console.error("usage: roundtable.mjs --spec <file.json> --runner codex|claude|mock"); process.exit(2); }
  const spec = JSON.parse(readFileSync(specPath, "utf8"));
  for (const k of ["question", "evidence", "subquestions", "seats", "out_dir"]) if (!spec[k]) { console.error(`spec is missing "${k}"`); process.exit(2); }
  const name = arg("runner");
  if (!name) { console.error("--runner codex|claude|mock is required"); process.exit(2); }
  let runner = RUNNERS[name];
  if (name === "mock") runner = (await import(pathToFileURL(resolve(arg("mock") ?? "tests/fixtures/mock-runner.mjs")).href)).default;
  if (!runner) { console.error(`unknown runner ${name}`); process.exit(2); }
  const out = await roundtable(spec, { runner, model: arg("model"), cwd: process.cwd(), log: (m) => console.error(`roundtable: ${m}`) });
  const dir = resolve(spec.out_dir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "transcript.json"), JSON.stringify(out, null, 2));
  writeFileSync(join(dir, "ruling.md"), out.ruling.ruling_markdown + "\n\n## Dissent log\n" + out.ruling.dissent_log.map((d) => `- **${d.seat}:** ${d.dissent}`).join("\n") +
    "\n\n## Resolutions\n| id | disposition | how |\n|---|---|---|\n" + out.ruling.resolutions.map((r) => `| ${r.id} | ${r.disposition} | ${r.how.replace(/\|/g, "/").replace(/\n/g, " ")} |`).join("\n") + "\n");
  console.log(`${out.ok ? "OK" : "INCOMPLETE"}: ${out.mustResolve.length} items, missing ${out.verification.missing.length}, unverifiable quotes ${out.verification.badQuotes.length} → ${join(dir, "ruling.md")}`);
  process.exit(out.ok ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
