#!/usr/bin/env node
/**
 * check-app-boundary: CI gate for the two things the app may never contain (decision REPO-008):
 *   1. a key in browser code, and 2. a code path that dials, sends, publishes or pays.
 *   node tools/check-app-boundary.mjs [repoRoot] [--rules tools/app-boundary.json]
 * Exit 0 = clean, 1 = violations (each with file:line and the reason). Zero dependencies.
 * It's a tripwire for generated code; the hard control is that the app's server holds only a read-scoped Retell key.
 */
import { readFileSync, readdirSync, statSync, existsSync, realpathSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const TEXT = /\.(m?[jt]sx?|cjs|json|ya?ml|toml|env|html|vue|svelte|mdx|py|go|sh)$|(^|\/)\.env/i;

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    if (n === ".git" || n === "node_modules") continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

export function checkBoundary(root, cfg) {
  const skip = (cfg.skip_files ?? []).map((s) => new RegExp(s, "i"));
  const rules = cfg.rules.map((r) => ({ ...r, re: new RegExp(r.pattern, "i") }));
  const out = [];
  for (const f of walk(join(root, cfg.app_dir ?? "app"))) {
    const rel = relative(root, f).split("\\").join("/");
    if (skip.some((s) => s.test(rel)) || !TEXT.test(rel)) continue;
    const active = rules.filter((r) => !r.paths || r.paths.some((p) => rel.startsWith(p)));
    readFileSync(f, "utf8").split("\n").forEach((line, i) => {
      for (const r of active) {
        if (r.re.test(line)) out.push({ rule: r.id, file: rel, line: i + 1, text: line.trim().slice(0, 120), message: r.message });
      }
    });
  }
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const ri = args.indexOf("--rules");
  const root = resolve(args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--rules") ?? ".");
  const cfg = JSON.parse(readFileSync(ri > -1 ? args[ri + 1] : join(root, "tools", "app-boundary.json"), "utf8"));
  const v = checkBoundary(root, cfg);
  for (const x of v) console.error(`✗ ${x.file}:${x.line} [${x.rule}] ${x.message}\n    ${x.text}`);
  console.log(v.length ? `FAIL: ${v.length} boundary violation(s)` : "✓ app boundary clean: no keys in browser code, no dial/send/publish/pay paths");
  process.exit(v.length ? 1 : 0);
}

// realpath: on macOS /var is a symlink to /private/var, and a plain comparison would silently skip main() (exit 0).
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) main();
