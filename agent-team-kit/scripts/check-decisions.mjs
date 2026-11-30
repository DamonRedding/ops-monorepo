#!/usr/bin/env node
/**
 * CI gate for every decisions.md under a directory (default: audit/).
 *
 * 1. No duplicate decision ids (from v2's check-decision-numbers: concurrent sessions allocating
 *    "highest + 1" on separate branches collide, and git worktrees can't prevent it).
 * 2. Every decision records dissent: a `**Dissent:**` line with real content, or the line
 *    `Dissent solicited from <who>; here is why it did not hold: <reason>`. Placeholders, "none", "n/a"
 *    and empty values fail. v2 required this in prose; v3 enforces it, because a debate whose dissent was
 *    never written down can't be reopened properly.
 * 3. Every decision whose status is final records what would reopen it: a `**Reopen if:**` line.
 * 4. A decision may not present simulated input as counsel: a line that pairs "counsel" with
 *    "confirmed/approved/signed" fails if the same entry names a round table, a simulated seat or a model
 *    as the source.
 *
 * Prefixes come from --prefixes A,B,C or the PREFIXES constant below; an entry is any `## <PREFIX>-NNN` header.
 * Usage: node scripts/check-decisions.mjs [dir] [--prefixes T,B,V] [--no-dissent-check]
 * Exit 0 = clean, 1 = a violation. Zero dependencies. Node 18.17+.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// ⬇️ EDIT: one prefix per lane (from kit-config.md), or pass --prefixes.
export const PREFIXES = ["{{TRUTH_PREFIX}}", "{{BUILD_PREFIX}}", "{{VERIFY_PREFIX}}"];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function headerRegex(prefixes) {
  const alt = [...prefixes].sort((a, b) => b.length - a.length).map(escape).join("|");
  return new RegExp(`^## ((?:${alt})-\\d+(?:-[A-Za-z][A-Za-z0-9]*)?)\\b.*$`, "gm");
}

/** Split a decisions log into entries: [{ id, body, line }]. */
export function entries(markdown, prefixes) {
  const re = headerRegex(prefixes);
  const marks = [...markdown.matchAll(re)].map((m) => ({ id: m[1], index: m.index }));
  return marks.map((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].index : markdown.length;
    const body = markdown.slice(m.index, end).replace(/\n---\s*\n[\s\S]*$/, "\n");
    return { id: m.id, body, line: markdown.slice(0, m.index).split("\n").length };
  });
}

const EMPTY = /^\s*(\{\{.*\}\}|none\.?|n\/a\.?|-|—|tbd\.?|todo\.?|)\s*$/i;
const SIMULATED = /\b(round[- ]?table|simulated|simulation|seat|chair|panel|subagent|agent|persona|model|LLM|AI|GPT|Claude|Codex|Opus|Sonnet|Haiku|Gemini|chatbot|bot)\b/i;

export function lintEntry(e, { dissentCheck = true } = {}) {
  const problems = [];
  if (/\{\{/.test(e.body.split("\n")[0])) return problems; // template stub header: skip
  if (dissentCheck) {
    const d = /^\*\*Dissent:\*\*[ \t]*(.*)$/m.exec(e.body);
    const solicited = /Dissent solicited from\s+\S.+?;\s*here is why it did not hold:\s*\S/i.test(e.body);
    if (!solicited) {
      if (!d) problems.push("no **Dissent:** line (or 'Dissent solicited from …; here is why it did not hold: …')");
      else {
        // The dissent may continue on the following lines (lists, quotes) until the next bold field.
        const after = e.body.slice(d.index + d[0].length).split(/\n\*\*[A-Z][^*]*:\*\*/)[0];
        const content = (d[1] + after).replace(/^[\s>*-]+/gm, "").trim();
        if (EMPTY.test(content) || /\{\{/.test(content)) problems.push("**Dissent:** is empty or a placeholder");
      }
    }
    const status = /\*\*Status:\*\*\s*([^·\n]*)/.exec(e.body)?.[1]?.trim() ?? "";
    if (/\bfinal\b/i.test(status) && !/→\s*final/.test(status) && !/^\*\*Reopen if:\*\*\s*\S/m.test(e.body)) {
      problems.push("status is final but there is no **Reopen if:** line (the test or signal that would reopen it)");
    }
  }
  // Checked per paragraph, so a claim and its simulated source on the next line are still caught.
  for (const para of e.body.split(/\n\s*\n/)) {
    const flat = para.replace(/\s+/g, " ");
    const sentences = flat.split(/(?<=[.;:])\s+/);
    sentences.forEach((sentence, i) => {
      // A claim: counsel/attorney/lawyer/legal + a verb of confirmation, not a hyphenated label like "counsel-confirmed".
      const claims = /\b(counsel|attorney|lawyer|legal)\b(?!-)/i.test(sentence) && /(?<!-)\b(confirmed|approved|signed off|cleared|reviewed|blessed|ok'?d)\b/i.test(sentence);
      if (!claims) return;
      const negated = /\b(not|never|no|without|unless)\b|isn't|is not|aren't|doesn't|don't/i.test(sentence);
      const window = sentences.slice(i, i + 3).join(" ");
      if (!negated && SIMULATED.test(window)) problems.push(`presents simulated input as counsel: "${sentence.trim().slice(0, 120)}"`);
    });
  }
  return problems;
}

export function lintLog(markdown, prefixes, opts) {
  const es = entries(markdown, prefixes);
  const seen = new Map(), out = [];
  for (const e of es) {
    if (seen.has(e.id)) out.push({ id: e.id, line: e.line, problem: `duplicate decision id (first at line ${seen.get(e.id)}). Renumber the later entry on your branch (next free id)` });
    else seen.set(e.id, e.line);
    for (const p of lintEntry(e, opts)) out.push({ id: e.id, line: e.line, problem: p });
  }
  return { count: es.length, problems: out };
}

function findLogs(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === "node_modules" || name.startsWith(".")) continue;
    if (statSync(p).isDirectory()) out.push(...findLogs(p));
    else if (name === "decisions.md") out.push(p);
  }
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const pi = args.indexOf("--prefixes");
  const prefixes = pi > -1 ? args[pi + 1].split(",").map((s) => s.trim()).filter(Boolean) : PREFIXES;
  const dir = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--prefixes") ?? "audit";
  if (prefixes.some((p) => p.includes("{{"))) { console.error("✗ set PREFIXES in check-decisions.mjs or pass --prefixes"); process.exit(1); }
  const opts = { dissentCheck: !args.includes("--no-dissent-check") };
  let failed = false, total = 0;
  for (const file of findLogs(dir)) {
    const { count, problems } = lintLog(readFileSync(file, "utf8"), prefixes, opts);
    total += count;
    for (const p of problems) { failed = true; console.error(`✗ ${file}:${p.line} ${p.id}: ${p.problem}`); }
  }
  if (failed) process.exit(1);
  console.log(`✓ Decisions gate passed: ${total} entries, no duplicate ids, dissent and reopen conditions recorded.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
