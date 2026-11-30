// RED first. The app (app/: GUI + its server, much of it written by Google AI Studio) has exactly two boundary
// rules (decision REPO-008): no keys in browser code, and no code path that dials, sends, publishes or pays.
// Everything else is the owner's call. Run: node --test tools/tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { checkBoundary } from "../check-app-boundary.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const rules = JSON.parse(readFileSync(join(HERE, "..", "app-boundary.json"), "utf8"));

function repo(files) {
  const root = mkdtempSync(join(tmpdir(), "boundary-"));
  for (const [rel, text] of Object.entries(files)) { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), text); }
  return root;
}
const ids = (files) => checkBoundary(repo(files), rules).map((v) => v.rule);

test("the config has exactly the two rules", () => {
  assert.deepEqual([...new Set(rules.rules.map((r) => r.id))].sort(), ["no-dial-send-publish-pay", "no-keys-in-browser"]);
});

test("a clean app passes", () => {
  assert.deepEqual(ids({
    "app/src/App.tsx": "export default () => <h1>Voice ops console</h1>; fetch('/api/agents')",
    "app/server/index.ts": "const key = process.env.RETELL_READ_KEY; app.listen(3000, '0.0.0.0')",
    "app/server/integrations/retell-read/index.ts": "fetch('https://api.retellai.com/get-agent/a1')",
  }), []);
});

// Rule 1: no keys in browser code (app/src/**, app/index.html, and a key pushed into the bundle by vite.config).
for (const [name, file, text] of [
  ["a Retell key name in client code", "app/src/api.ts", "const k = import.meta.env.VITE_RETELL_READ_KEY"],
  ["an API_KEY in client code", "app/src/ai.ts", "new GoogleGenAI({ apiKey: GEMINI_API_KEY })"],
  ["process.env in client code", "app/src/x.ts", "const t = process.env.TOKEN"],
  ["a Retell key literal", "app/src/x.ts", "const k = 'key_" + "9f8e7d6c5b4a39281706f5e4'"], // split so the export scan doesn't flag this file
  ["a Stripe secret literal", "app/src/x.ts", "const k = 'sk_" + "test_51Habcdefghijklmnop'"],
  ["a key in index.html", "app/index.html", "<script>window.RETELL_KEY = 'x'</script>"],
  ["a key pushed into the bundle via vite define", "app/vite.config.ts", "define: { 'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY) },"],
]) {
  test(`rule 1 catches: ${name}`, () => assert.ok(ids({ [file]: text }).includes("no-keys-in-browser"), String(ids({ [file]: text }))));
}
test("rule 1 is browser-only: the server may read its key from env", () => {
  assert.deepEqual(ids({ "app/server/index.ts": "const apiKey = process.env.RETELL_READ_KEY" }), []);
});

// Rule 2: no dial / send / publish / pay code path anywhere in app/.
for (const [name, file, text] of [
  ["Retell create-phone-call (REST)", "app/server/x.ts", "fetch(`${base}/v2/create-phone-call`)"],
  ["Retell create-phone-call (SDK)", "app/server/x.ts", "await retell.call.createPhoneCall({ to_number })"],
  ["Retell create-batch-call", "app/server/x.ts", "fetch('https://api.retellai.com/create-batch-call', o)"],
  ["Retell register-call", "app/server/x.ts", "await fetch(base + '/v2/register-phone-call')"],
  ["Retell register-call (SDK)", "app/server/x.ts", "retell.call.registerPhoneCall({})"],
  ["publishing a Retell agent", "app/server/x.ts", "await fetch(base + '/publish-agent/' + id)"],
  ["Gmail send", "app/server/x.ts", "await gmail.users.messages.send({ userId: 'me' })"],
  ["Gmail reply (MCP)", "app/server/x.ts", "mcp.call('mcp__claude_ai_Gmail__reply', args)"],
  ["Gmail forward (MCP)", "app/server/x.ts", "await callTool('forward', { messageId }) // gmail.forward"],
  ["Twenty send_email", "app/server/x.ts", "await twenty.call('send_email', draft)"],
  ["Twenty send_campaign", "app/server/x.ts", "await twenty.call('send_campaign', c)"],
  ["a Stripe charge", "app/server/x.ts", "await stripe.charges.create({ amount })"],
  ["a Stripe payment", "app/server/x.ts", "await stripe.paymentIntents.create({ amount })"],
  ["calling the Stripe API", "app/server/x.ts", "fetch('https://api.stripe.com/v1/payment_intents')"],
  ["a dial path in browser code", "app/src/x.ts", "fetch('/v2/create-phone-call')"],
]) {
  test(`rule 2 catches: ${name}`, () => assert.ok(ids({ [file]: text }).includes("no-dial-send-publish-pay"), String(ids({ [file]: text }))));
}

// The rules cut by REPO-008 must no longer fire.
test("cut rules no longer fire: tel: links, exec, --kill, public bind, kit imports, Retell outside the adapter", () => {
  assert.deepEqual(ids({
    "app/src/Contact.tsx": '<a href="tel:+15125550101">Call</a> <a href="mailto:x@example.com">',
    "app/server/run.ts": "import { execFile } from 'node:child_process'; spawn('node', ['a.mjs']); args.push('--kill')",
    "app/server/index.ts": "app.listen(3000, '0.0.0.0')",
    "app/vite.config.ts": "server: { host: true }",
    "app/server/x.ts": "import { checkGates } from '../../agent-team-kit/skills/x.mjs'; fetch('https://api.retellai.com/v2/list-calls')",
  }), []);
});

test("only app/ is scanned: the kit, voice, tools and docs legitimately name these endpoints", () => {
  assert.deepEqual(ids({
    "agent-team-kit/owner/dispatch-batch.mjs": "createPhoneCall /v2/create-phone-call",
    "voice/scripts/S.md": "createPhoneCall", "tools/x.mjs": "stripe.charges.create", "docs/x.ts": "send_email",
  }), []);
});
test("docs and tests inside app/ are not scanned", () => {
  assert.deepEqual(ids({ "app/README.md": "Never call createPhoneCall.", "app/server/x.test.ts": "assert.throws(() => createPhoneCall())" }), []);
});
test("a violation reports file and line", () => {
  const v = checkBoundary(repo({ "app/server/x.ts": "const a = 1;\nawait retell.call.createPhoneCall({})\n" }), rules)[0];
  assert.equal(v.file, "app/server/x.ts");
  assert.equal(v.line, 2);
});
