#!/usr/bin/env node
/**
 * Redaction scan for the export: fails if any file (content or path) matches a private denylist term or a generic
 * leak pattern. The denylist lives OUTSIDE the repo (EXPORT_DENYLIST, default ~/.config/ops-export/denylist.txt)
 * and is never exported, so this script contains no private terms itself.
 *
 *   node tools/redaction-scan.mjs <dir> [--denylist file]
 * Denylist format: one regex per line; "i:" prefix = case-insensitive; "#" comments.
 * Exit 0 = clean, 1 = a hit, 2 = bad input.
 */
import { readFileSync, readdirSync, statSync, existsSync, realpathSync } from "node:fs";
import { join, relative } from "node:path";
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";

const EMAIL_OK = (local, domain) => /^(noreply|no-reply)$/i.test(local) || /(^|\.)example\.(com|org|net)$/i.test(domain);
// Fictional numbers: exchange 555 with line 0100-0199, or area code 555 (not a real NANP area code; used in format examples).
const PHONE_OK = (m) => { const d = m.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, ""); return d.slice(0, 3) === "555" || (d.slice(3, 6) === "555" && d.slice(6, 8) === "01"); };
// Placeholder repo owners in templates and docs.
const REPO_PLACEHOLDER = /github\.com[/:](org|owner|your-org|your-name|you|example|OWNER|ORG)\//;

const GENERIC = [
  { re: /\/Users\/[A-Za-z0-9._-]+/g, label: "absolute macOS home path" },
  { re: /\/home\/[A-Za-z0-9._-]+\//g, label: "absolute Linux home path" },
  { re: /[A-Za-z]:\\Users\\[^\\\s]+/g, label: "absolute Windows home path" },
  { re: /\b([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, label: "email address", ok: (m) => EMAIL_OK(m[1], m[2]) },
  { re: /\+1[ .-]?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}(?!\d)|(?<![\d+])\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}(?!\d)/g, label: "phone number outside 555-01xx", ok: (m) => PHONE_OK(m[0]) },
  { re: /github\.com[/:][A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/g, label: "GitHub repo URL", ok: (m) => REPO_PLACEHOLDER.test(m[0]) },
  { re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g, label: "private key" },
  { re: /\b(sk-[A-Za-z0-9_-]{20,}|sk_live_[A-Za-z0-9]{10,}|rk_live_[A-Za-z0-9]{10,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[bapr]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|key_[0-9a-f]{24,})\b/g, label: "credential-shaped string" },
];
// Lines allowed to look like a leak. Keep this tiny and specific: public tool downloads only.
const ALLOW = [/github\.com\/gitleaks\/gitleaks\/releases\/download\//];

export function loadDenylist(path) {
  if (!path || !existsSync(path)) return [];
  return readFileSync(path, "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
    .map((l) => (l.startsWith("i:") ? new RegExp(l.slice(2), "i") : new RegExp(l)));
}

const LOCKFILE = /(^|\/)(package-lock\.json|bun\.lockb?|yarn\.lock|pnpm-lock\.yaml)$/;

/** Hits in one line of text: [{ label, match }]. `deny` is a list of RegExps (private terms). */
export function scanText(line, deny) {
  if (ALLOW.some((a) => a.test(line))) return [];
  const hits = [];
  for (const re of deny) { const m = re.exec(line); if (m) hits.push({ label: "denylist (private term)", match: m[0] }); }
  for (const g of GENERIC) {
    for (const m of line.matchAll(g.re)) if (!g.ok?.(m)) hits.push({ label: g.label, match: m[0] });
  }
  return hits;
}

export function scanDir(dir, deny) {
  const hits = [];
  let files = 0;
  (function walk(p) {
    for (const name of readdirSync(p)) {
      if (name === ".git") continue;
      const f = join(p, name);
      const rel = relative(dir, f);
      for (const re of deny) if (re.test(rel)) hits.push({ where: `path ${rel}`, label: "denylist (private term)", match: rel });
      if (statSync(f).isDirectory()) { walk(f); continue; }
      files++;
      const buf = readFileSync(f);
      if (buf.includes(0)) continue; // binary
      buf.toString("utf8").split("\n").forEach((line, i) => {
        for (const h of scanText(line, deny)) {
          // Lockfiles list public npm packages' source repos; that's package metadata, not a private repo link.
          if (LOCKFILE.test(rel) && h.label === "GitHub repo URL") continue;
          hits.push({ where: `${rel}:${i + 1}`, ...h });
        }
      });
    }
  })(dir);
  return { hits, files };
}

function main() {
  const dir = process.argv[2];
  const di = process.argv.indexOf("--denylist");
  const denyPath = di > -1 ? process.argv[di + 1] : process.env.EXPORT_DENYLIST || join(homedir(), ".config", "ops-export", "denylist.txt");
  if (!dir || !existsSync(dir)) { console.error("usage: redaction-scan.mjs <dir> [--denylist file]"); process.exit(2); }
  if (!existsSync(denyPath)) console.error(`warning: no denylist at ${denyPath}; checking generic patterns only. Put private terms (names, repo, company) there.`);
  const deny = loadDenylist(denyPath);
  const { hits, files } = scanDir(dir, deny);
  // Private terms are not echoed in full, so CI logs don't repeat them.
  for (const h of hits) console.error(`✗ ${h.where}: ${h.label}${h.label.startsWith("denylist") ? "" : `: "${h.match}"`}`);
  console.log(hits.length ? `FAIL: ${hits.length} hit(s) in ${files} files` : `✓ redaction scan clean: ${files} files, ${deny.length} private patterns + ${GENERIC.length} generic`);
  process.exit(hits.length ? 1 : 0);
}

// realpath: on macOS /var is a symlink to /private/var, and a plain comparison would silently skip main() (exit 0).
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) main();
