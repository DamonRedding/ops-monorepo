#!/usr/bin/env node
/**
 * check-claims: CI guard so that nobody writes a business case or a compliance claim the evidence can't carry.
 *
 * It scans voice/results/** and any markdown file whose front matter says `business-case: true`, and fails:
 *  - a causal or ROI claim ("caused", "lift", "ROI", "saves", "increased bookings by", "speed-to-lead works"...)
 *    unless the pilot design's holdout has reached its pre-registered sample — the file's front matter must say
 *    `sample_reached: true` AND the pilot design must be adequately powered (its label is not DESCRIPTIVE).
 *    `sample_reached` is self-declared: the guard can stop accidental overclaiming, not a determined writer;
 *    the checkpoint audit verifies it against the system of record;
 *  - a compliance claim ("compliant", "TCPA-safe", "legal", "cleared", "approved by counsel") unless the file
 *    cites a file under voice/counsel/.
 * The pilot label is computed, not chosen: if the expected eligible leads × pilot days can't reach the sample
 * needed to detect the declared effect, the pilot is DESCRIPTIVE (an operational-safety pilot), whatever anyone
 * hopes. This mechanizes the simulated round table's standing revenue dissent (MERGE-012).
 *
 *   node check-claims.mjs [--root .] [--pilot voice/pilot-design.md] [extra files or dirs...]
 * Exit 0 = clean, 1 = an unsupported claim. Zero dependencies. Node 18+.
 */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve, relative } from "node:path";
import { pathToFileURL } from "node:url";

const CAUSAL = /\b(caus(e|ed|es|al|ation)|lift|uplift|roi\b|return on investment|saves?\b|saved\b|savings|(increase|improve|boost|raise|grow|double|triple)[sd]?\b|went up|go(es)? up|more (booked|bookings|calls|appointments|revenue|leads|conversions)|generated|drove|drives|led to|resulted in|thanks to|because of the (ai|calls?|agent)|proved?|proves|outperform(s|ed)?|beat(s)?|\d+(\.\d+)?\s?x\b|\d+%\s?(more|higher|better|lift|increase))/i;
const COMPLIANCE = /\b(compliant|compliance[- ]approved|tcpa[- ]safe|legally (safe|cleared)|\blegal\b|cleared by|approved by counsel|counsel[- ]approved)\b/i;

/** Required sample per arm for a two-proportion test (alpha 0.05 two-sided, power 0.80). */
export function requiredPerArm(p1, mde) {
  const p2 = p1 + mde;
  if (!(p1 > 0 && p1 < 1 && p2 > 0 && p2 < 1 && mde !== 0)) return Infinity;
  const za = 1.959964, zb = 0.841621, pbar = (p1 + p2) / 2;
  const n = (za * Math.sqrt(2 * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (mde ** 2);
  return Math.ceil(n);
}

export function pilotLabel(block) {
  if (!block) return { label: "DESCRIPTIVE", why: "no pilot design" };
  const p1 = Number(block.baseline_rate_assumed), mde = Number(block.minimum_detectable_effect);
  const perDay = Number(block.expected_eligible_per_day), days = Number(block.pilot_days), share = Number(block.holdout_share);
  const need = requiredPerArm(p1, mde);
  const smaller = perDay * days * Math.min(share, 1 - share);
  if (!isFinite(need) || !(smaller > 0)) return { label: "DESCRIPTIVE", why: "baseline_rate_assumed, minimum_detectable_effect, expected_eligible_per_day, pilot_days or holdout_share missing", need, reach: smaller };
  return smaller >= need
    ? { label: "POWERED", why: `smaller arm reaches ~${Math.floor(smaller)} of ${need} needed`, need, reach: smaller }
    : { label: "DESCRIPTIVE", why: `smaller arm reaches ~${Math.floor(smaller)} of ${need} needed per arm`, need, reach: smaller };
}

function fence(text, tag) {
  const m = new RegExp("```" + tag + "\\s*\\n([\\s\\S]*?)```").exec(text);
  return m ? Object.fromEntries(m[1].split(/\r?\n/).map((l) => /^\s*([A-Za-z_][\w-]*)\s*:\s*(.*?)\s*$/.exec(l)).filter(Boolean).map((x) => [x[1], x[2]])) : null;
}
function frontMatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  return m ? Object.fromEntries(m[1].split(/\r?\n/).map((l) => /^([\w-]+):\s*(.*)$/.exec(l)).filter(Boolean).map((x) => [x[1], x[2].trim()])) : {};
}
function walk(p, out = []) {
  if (!existsSync(p)) return out;
  if (statSync(p).isDirectory()) { for (const n of readdirSync(p)) if (!n.startsWith(".") && n !== "node_modules") walk(join(p, n), out); }
  else if (/\.(md|txt)$/i.test(p)) out.push(p);
  return out;
}

export function checkFile(text, label, { root = process.cwd() } = {}) {
  const fm = frontMatter(text);
  const cited = [...text.matchAll(/voice\/counsel\/[\w./-]+/g)].map((m) => m[0].replace(/[.)]+$/, ""));
  const citesRealReview = cited.some((c) => existsSync(join(root, c)));
  const problems = [];
  const body = text.replace(/^---[\s\S]*?---/, "");
  const lines = body.split("\n");
  lines.forEach((line, i) => {
    // Exempt only quoted lines and lines that state the descriptive caveat up front; "not" elsewhere doesn't exempt.
    if (/^\s*>/.test(line) || /^\s*(descriptive( only)?|no (causal|comparison)|we (can't|cannot) (yet )?(say|claim))\b/i.test(line)) return;
    if (CAUSAL.test(line) && !(fm.sample_reached === "true" && label.label === "POWERED")) {
      problems.push(`line ${i + 1}: causal/ROI claim before the holdout reached its sample (pilot is ${label.label}: ${label.why}): "${line.trim().slice(0, 100)}"`);
    }
    if (COMPLIANCE.test(line) && !citesRealReview) {
      problems.push(`line ${i + 1}: compliance claim without citing an existing voice/counsel/ review: "${line.trim().slice(0, 100)}"`);
    }
  });
  return problems;
}

function arg(name) { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : undefined; }

function main() {
  const root = resolve(arg("root") ?? ".");
  const pilotPath = resolve(root, arg("pilot") ?? "voice/pilot-design.md");
  const label = pilotLabel(existsSync(pilotPath) ? fence(readFileSync(pilotPath, "utf8"), "pilot-design") : null);
  const extra = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !["--root", "--pilot"].includes(all[i - 1]));
  const files = new Set(walk(join(root, "voice", "results")));
  for (const e of extra) for (const f of walk(resolve(root, e))) files.add(f);
  for (const f of walk(root)) { try { if (frontMatter(readFileSync(f, "utf8"))["business-case"] === "true") files.add(f); } catch { /* unreadable */ } }
  console.log(`pilot label: ${label.label} (${label.why})`);
  let bad = 0;
  for (const f of files) for (const p of checkFile(readFileSync(f, "utf8"), label, { root })) { bad++; console.error(`✗ ${relative(root, f)} ${p}`); }
  console.log(bad ? `FAIL: ${bad} unsupported claim(s)` : `✓ no unsupported claims in ${files.size} file(s)`);
  process.exit(bad ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
