#!/usr/bin/env node
/**
 * approve-batch: the OWNER's approval step. Run it from the owner zone copy, in your own terminal, after the
 * Voice lane sends you a batch id. It:
 *   1. refuses inside an agent session, from inside the repo, or if any owner-only repo file isn't owner-signed;
 *   2. re-runs the batch validator (with every threshold required to be counsel-confirmed) and the launch gates;
 *   3. shows you what you're approving (rows, purposes, scripts, call types) and asks you to confirm;
 *   4. snapshots the DNC list and the consent ledger into the owner zone;
 *   5. writes <owner zone>/approvals/<B-id>.md binding the hashes, and signs it with your key, which asks for
 *      your passphrase on this terminal. An agent can't do that step: that's what makes this an approval.
 *
 *   node <owner-zone>/kit/owner/approve-batch.mjs --root <repo> --batch B-007 --approved-by "Your Name" [--hours 24]
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";
import { checkBatch, loadInputs, provenanceReport, floorProblems, sha256 } from "../skills/voice-call-staging/scripts/check-call-batch.mjs";
import { checkGates } from "../skills/voice-call-staging/scripts/check-launch-gates.mjs";
import { ownerDir, verifySignature, ownerZoneProblems, inside, SIG_NAMESPACE } from "../scripts/lib/owner.mjs";
import { agentSession, defaultPaths, scriptsHash, SIGNED_REPO_FILES } from "./dispatch-batch.mjs";

/** Everything except the interactive parts, for tests. Returns { refuse } or { approvalPath, text }. */
export function prepareApproval({ root, batchId, owner, approvedBy, hours = 24, now = new Date(), env = process.env, self = fileURLToPath(import.meta.url), home }) {
  const refuse = [];
  if (agentSession(env).length) refuse.push("agent session detected: approve batches from your own terminal");
  if (inside(self, root)) refuse.push("running from inside the repo; use the owner-zone copy");
  refuse.push(...ownerZoneProblems(owner, root));
  if (!approvedBy) refuse.push("--approved-by is required");
  if (!(hours > 0 && hours <= 24)) refuse.push("--hours must be between 0 and 24");
  if (refuse.length) return { refuse };
  for (const rel of SIGNED_REPO_FILES) { const why = verifySignature(join(root, rel), owner); if (why) refuse.push(why); }
  if (refuse.length) return { refuse };
  const paths = defaultPaths(root, batchId, owner);
  if (!existsSync(paths.adapter)) return { refuse: [`no vendor adapter at ${paths.adapter} (owner/init.sh copies the template; fill it in)`] };
  const { batchText, configText, input } = loadInputs(paths);
  for (const f of floorProblems(input.config)) refuse.push(`config floor: ${f}`);
  const unconfirmed = provenanceReport(input.config).filter((p) => !p.confirmed);
  if (unconfirmed.length) refuse.push(`unconfirmed thresholds: ${unconfirmed.map((p) => p.key).join(", ")}`);
  const failing = checkBatch({ ...input, config: { ...input.config, now: now.toISOString() } }).filter((r) => !r.pass);
  if (failing.length) refuse.push(`${failing.length} row(s) fail validation; the Voice lane must remove them first`);
  const g = checkGates(JSON.parse(readFileSync(paths.gates, "utf8")), { root, now, home });
  if (!g.ready) refuse.push(`launch gates not ready: ${g.results.filter((r) => r.required && !r.pass).map((r) => r.id).join(", ")}`);
  const sc = scriptsHash(input.batch, paths.scriptsDir);
  if (sc.missing.length) refuse.push(`missing scripts: ${sc.missing.join(", ")}`);
  if (refuse.length) return { refuse };

  const snapDir = join(owner, "approvals", batchId);
  mkdirSync(snapDir, { recursive: true });
  copyFileSync(paths.dnc, paths.dncSnapshot);
  copyFileSync(paths.ledger, paths.ledgerSnapshot);
  const exp = new Date(now.getTime() + hours * 36e5);
  const fields = {
    batch: batchId, sha256: sha256(batchText), config_sha256: sha256(configText),
    launch_gates_sha256: sha256(readFileSync(paths.gates, "utf8")), scripts_sha256: sc.hash,
    adapter_sha256: sha256(readFileSync(paths.adapter, "utf8")),
    dnc_snapshot_sha256: sha256(readFileSync(paths.dncSnapshot, "utf8")),
    ledger_snapshot_sha256: sha256(readFileSync(paths.ledgerSnapshot, "utf8")),
    approved_by: approvedBy, approved_at: now.toISOString(), expires_at: exp.toISOString(),
  };
  const summary = {
    rows: input.batch.length,
    purposes: [...new Set(input.batch.map((r) => r.purpose))], call_types: [...new Set(input.batch.map((r) => r.call_type))], scripts: sc.ids,
  };
  const text = `# Batch approval — ${batchId}\n\nRows: ${summary.rows} · purposes: ${summary.purposes.join(", ")} · call types: ${summary.call_types.join(", ")} · scripts: ${summary.scripts.join(", ")}\n\n\`\`\`approval\n${Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join("\n")}\n\`\`\`\n\nSigned by the owner's key (${SIG_NAMESPACE}); the signature, not this name, is the approval.\n`;
  const approvalPath = paths.approval;
  writeFileSync(approvalPath, text);
  return { approvalPath, text, summary };
}

function arg(n) { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; }

async function main() {
  const root = resolve(arg("root") ?? ".");
  const owner = ownerDir(root);
  const batchId = arg("batch");
  if (!batchId) { console.error('usage: approve-batch.mjs --root <repo> --batch <B-id> --approved-by "Name" [--hours 24]'); process.exit(2); }
  const out = prepareApproval({ root, batchId, owner, approvedBy: arg("approved-by"), hours: Number(arg("hours") ?? 24) });
  if (out.refuse) { console.error("REFUSED:"); for (const r of out.refuse) console.error(`  ✗ ${r}`); process.exit(1); }
  console.log(out.text);
  const { createInterface } = await import("node:readline/promises");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const a = (await rl.question("Sign this approval with your key? Type yes: ")).trim();
  rl.close();
  if (a !== "yes") { console.error("not signed; the approval file is inert without a signature"); process.exit(1); }
  const r = spawnSync("ssh-keygen", ["-Y", "sign", "-f", join(owner, "signing_key"), "-n", SIG_NAMESPACE, out.approvalPath], { stdio: "inherit" });
  if (r.status !== 0) { console.error("signing failed"); process.exit(1); }
  console.log(`Signed. Dispatch with: node ${join(owner, "kit", "owner", "dispatch-batch.mjs")} --root ${root} --batch ${batchId}   (add --live to dial)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
