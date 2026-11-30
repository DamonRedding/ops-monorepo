/**
 * The owner's trust zone and signatures (MERGE-018).
 *
 * Files in the repo can be written by any agent session that can write the repo (in Claude Code through the
 * shell; in Codex anywhere in the workspace). So a name in a file proves nothing. What an agent can't do is:
 *   - write outside the workspace, when its session is sandboxed (Codex workspace-write; Claude Code with
 *     sandbox.enabled and the owner zone in denyWrite/denyRead), and
 *   - type the owner's signing-key passphrase, which ssh-keygen asks for on a terminal.
 * So the owner's tools (dispatcher, adapter, dialing key, allowed_signers) live in an owner zone OUTSIDE the
 * repo, and every owner-only file in the repo must carry an ssh signature (`<file>.sig`) made with the owner's
 * passphrase-protected key, checked against allowed_signers in the owner zone.
 *
 * Signing:   ssh-keygen -Y sign -f <owner-zone>/signing_key -n agent-team-kit-owner <file>      → <file>.sig
 * Verifying: ssh-keygen -Y verify -f <owner-zone>/allowed_signers -I owner -n agent-team-kit-owner -s <file>.sig < <file>
 * Zero dependencies beyond ssh-keygen (OpenSSH 8.0+, on macOS and Linux by default).
 */
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve, sep, basename, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";

export const SIG_NAMESPACE = "agent-team-kit-owner";
export const SIGNER_ID = "owner";

/** The main checkout for a path (a worktree resolves to the checkout it belongs to). */
export function mainCheckout(dir) {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: dir, encoding: "utf8" });
  return r.status === 0 && r.stdout.trim() ? dirname(r.stdout.trim()) : resolve(dir);
}
/** The owner zone for a repo: $KIT_OWNER_DIR, else ~/.config/agent-team-kit/<main checkout folder name>. */
export function ownerDir(repoRoot, env = process.env) {
  return resolve(env.KIT_OWNER_DIR || join(homedir(), ".config", "agent-team-kit", basename(mainCheckout(repoRoot))));
}

const real = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };
/** True if `p` is the repo root or inside it (after resolving symlinks). */
export function inside(p, root) {
  const a = real(p), r = real(root);
  return a === r || a.startsWith(r + sep);
}

/** Verify `<file>.sig` (or `sigPath`) against the owner zone's allowed_signers. Returns null or a reason. */
export function verifySignature(file, owner, sigPath = `${file}.sig`) {
  const signers = join(owner, "allowed_signers");
  if (!existsSync(signers)) return `no ${signers}: run agent-team-kit/owner/init.sh first`;
  if (!existsSync(file)) return `${file} is missing`;
  if (!existsSync(sigPath)) return `${basename(file)} is not signed by the owner (no ${basename(sigPath)})`;
  const r = spawnSync("ssh-keygen", ["-Y", "verify", "-f", signers, "-I", SIGNER_ID, "-n", SIG_NAMESPACE, "-s", sigPath],
    { input: readFileSync(file), encoding: "utf8" });
  if (r.error) return `ssh-keygen not available: ${r.error.message}`;
  return r.status === 0 ? null : `${basename(file)}: signature does not verify against the owner's key (edited after signing, or signed by someone else)`;
}

/** Problems with the owner zone itself: it must exist and sit outside the repo. */
export function ownerZoneProblems(owner, repoRoot) {
  const out = [];
  if (!existsSync(owner)) out.push(`owner zone ${owner} does not exist: run agent-team-kit/owner/init.sh`);
  else if (inside(owner, repoRoot)) out.push(`owner zone ${owner} is inside the repo, where agents can write; it must be outside`);
  return out;
}
