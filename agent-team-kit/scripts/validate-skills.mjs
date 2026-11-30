#!/usr/bin/env node
/**
 * Validate Agent Skills folders against the core of the open spec (agentskills.io):
 *  - SKILL.md exists and starts with YAML frontmatter
 *  - name: 1-64 chars, lowercase a-z0-9 and single hyphens, no leading or trailing hyphen, matches the folder name
 *  - description: 1-1024 chars
 * It also warns when a body exceeds ~500 lines (move the detail to references/), or when two descriptions
 * share too many words to tell apart.
 * Usage: node validate-skills.mjs <skills-dir> [more dirs...]   Exit 1 on any error. Zero dependencies.
 */
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, basename } from "node:path";

const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
let errors = 0;
const descs = [];

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2].replace(/^["']|["']$/g, "");
  }
  return { fields: out, body: text.slice(m[0].length) };
}

for (const dir of process.argv.slice(2)) {
  if (!existsSync(dir)) { console.error(`✗ ${dir} not found`); errors++; continue; }
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (!statSync(p).isDirectory()) continue;
    const f = join(p, "SKILL.md");
    const err = (msg) => { console.error(`✗ ${entry}: ${msg}`); errors++; };
    if (!existsSync(f)) { err("missing SKILL.md"); continue; }
    const fm = frontmatter(readFileSync(f, "utf8"));
    if (!fm) { err("SKILL.md has no YAML frontmatter"); continue; }
    const { name, description } = fm.fields;
    if (!name) err("frontmatter: missing name");
    else {
      if (name.length > 64) err(`name longer than 64 chars`);
      if (!NAME.test(name)) err(`name "${name}" must be lowercase letters, digits, single hyphens`);
      if (name !== basename(p)) err(`name "${name}" doesn't match folder "${basename(p)}"`);
    }
    if (!description) err("frontmatter: missing description");
    else if (description.length > 1024) err(`description is ${description.length} chars (max 1024)`);
    const lines = fm.body.split("\n").length;
    if (lines > 500) console.warn(`! ${entry}: body is ${lines} lines; consider moving detail to references/`);
    if (description) descs.push([entry, new Set(description.toLowerCase().match(/[a-z]{4,}/g) ?? [])]);
    if (!errors) console.log(`✓ ${entry}`);
  }
}
for (let i = 0; i < descs.length; i++) for (let j = i + 1; j < descs.length; j++) {
  const [a, A] = descs[i], [b, B] = descs[j];
  const inter = [...A].filter((w) => B.has(w)).length, uni = new Set([...A, ...B]).size;
  if (uni && inter / uni > 0.5) console.warn(`! ${a} and ${b}: descriptions overlap heavily; agents may pick the wrong one`);
}
process.exit(errors ? 1 : 0);
