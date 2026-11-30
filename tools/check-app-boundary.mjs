#!/usr/bin/env node
/**
 * check-app-boundary: CI gate that the app (GUI + its server) contains no way around the safety gates.
 *   node tools/check-app-boundary.mjs [repoRoot] [--rules tools/app-boundary.json]
 * Exit 0 = clean, 1 = violations (each with file:line and the rule's reason). Zero dependencies. Node 18+.
 * It's a tripwire for code that AI Studio (or anyone) generates; the hard controls are that the app's server
 * holds only a read-scoped Retell key and that dialing needs the owner's signature in the owner zone.
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const TEXT = /\.(m?[jt]sx?|cjs|json|ya?ml|toml|env|html|vue|svelte|py|go|sh|mjs)$|(^|\/)\.env/i;

function walk(dir, root, exclude, out = []) {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const rel = relative(root, p).split("\\").join("/");
    if (n === ".git" || exclude.some((e) => rel === e || rel.startsWith(e + "/"))) continue;
    if (statSync(p).isDirectory()) walk(p, root, exclude, out); else out.push(p);
  }
  return out;
}

export function checkBoundary(root, cfg) {
  const skip = (cfg.skip_files ?? []).map((s) => new RegExp(s, "i"));
  const rules = cfg.rules.map((r) => ({ ...r, re: new RegExp(r.pattern, "i") }));
  const isClient = (rel) => (cfg.client_dirs ?? []).some((d) => rel === d || rel.startsWith(d + "/"));
  const out = [];
  for (const appDir of cfg.app_dirs ?? ["app"]) {
    for (const f of walk(join(root, appDir), root, cfg.exclude_dirs ?? [])) {
      const rel = relative(root, f).split("\\").join("/");
      if (skip.some((s) => s.test(rel)) || !TEXT.test(rel)) continue;
      readFileSync(f, "utf8").split("\n").forEach((line, i) => {
        for (const r of rules) {
          if (r.client_only && !isClient(rel)) continue;
          if ((r.allow_in ?? []).some((a) => rel.startsWith(a))) continue;
          if (r.re.test(line)) out.push({ rule: r.id, file: rel, line: i + 1, text: line.trim().slice(0, 120), message: r.message });
        }
      });
    }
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
  console.log(v.length ? `FAIL: ${v.length} boundary violation(s)` : "✓ app boundary clean: no dial, send, publish, payment, owner-zone or client-secret paths");
  process.exit(v.length ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
