#!/usr/bin/env node
/**
 * check-protected-paths: fail a pull request from the ai-studio branch that changes anything outside the app.
 *   node tools/check-protected-paths.mjs --base origin/main --head HEAD [--branch ai-studio]
 * In CI the branch comes from GITHUB_HEAD_REF. On other branches the check passes (the owner changes these files there).
 * Exit 0 = clean, 1 = protected paths changed, 2 = bad input. Zero dependencies. Node 18+.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The changed paths that are protected. Entries ending in "/" protect a folder; others are exact files. */
export function protectedChanges(changed, cfg) {
  return changed.filter((f) => cfg.protected.some((p) => (p.endsWith("/") ? f.startsWith(p) : f === p)));
}

function arg(n) { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; }

function main() {
  const cfg = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "protected-paths.json"), "utf8"));
  const branch = arg("branch") ?? process.env.GITHUB_HEAD_REF ?? "";
  if (!cfg.branches.includes(branch)) { console.log(`✓ branch "${branch}" isn't an AI Studio branch; protected-path check not applied`); return; }
  const base = arg("base") ?? "origin/main", head = arg("head") ?? "HEAD";
  let changed;
  try { changed = execFileSync("git", ["diff", "--name-only", `${base}...${head}`], { encoding: "utf8" }).split("\n").filter(Boolean); }
  catch (e) { console.error(`can't diff ${base}...${head}: ${e.message}`); process.exit(2); }
  const bad = protectedChanges(changed, cfg);
  for (const f of bad) console.error(`✗ ${f}: the ai-studio branch may change app files only; this path is protected (tools/protected-paths.json)`);
  console.log(bad.length ? `FAIL: ${bad.length} protected path(s) changed on ${branch}` : `✓ ${changed.length} changed file(s) on ${branch}, none protected`);
  process.exit(bad.length ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
