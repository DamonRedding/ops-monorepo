// RED first: the app (GUI + its server, built largely by Google AI Studio) must not contain a way around the
// safety gates. These tests describe what the boundary checker must catch. Run: node --test tools/tests/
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
const ids = (root) => checkBoundary(root, rules).map((v) => v.rule);

test("a clean app passes", () => {
  const root = repo({ "app/src/App.tsx": "export default () => <h1>Calls</h1>;", "app/server/routes/calls.ts": "import { listCalls } from '../integrations/retell-read';" });
  assert.deepEqual(checkBoundary(root, rules), []);
});

for (const [name, file, text, rule] of [
  ["Retell create-phone-call via SDK", "app/server/x.ts", "await retell.call.createPhoneCall({ to_number })", "no-dial"],
  ["Retell batch call via REST", "app/server/x.ts", "fetch('https://api.retellai.com/create-batch-call', o)", "no-dial"],
  ["Retell create-phone-call via REST", "app/server/x.ts", "fetch(`${base}/v2/create-phone-call`)", "no-dial"],
  ["Retell web call", "app/server/x.ts", "client.call.createWebCall()", "no-dial"],
  ["publishing an agent", "app/server/x.ts", "await retell.agent.publish(id)", "no-publish"],
  ["buying a number", "app/server/x.ts", "retell.phoneNumber.create({ area_code: 512 })", "no-publish"],
  ["MCP invoke of a write endpoint", "app/server/x.ts", "invoke_api_endpoint({ endpoint_name: 'createBatchCall' })", "no-dial"],
  ["the owner's dialing key", "app/server/env.ts", "const k = process.env.RETELL_DIAL_API_KEY", "no-dial-key"],
  ["the owner zone", "app/server/x.ts", "readFileSync(os.homedir() + '/.config/agent-team-kit/x/dial_key')", "no-owner-zone"],
  ["running the owner's dispatcher", "app/server/x.ts", "spawn('node', ['owner/dispatch-batch.mjs'])", "no-owner-zone"],
  ["sending email", "app/server/x.ts", "await gmail.users.messages.send({ userId: 'me' })", "no-send"],
  ["sending SMS", "app/server/x.ts", "twilio.messages.create({ to, body })", "no-send"],
  ["taking a payment", "app/server/x.ts", "await stripe.paymentIntents.create({ amount })", "no-payments"],
  ["any key in client code", "app/src/api.ts", "const key = import.meta.env.VITE_RETELL_API_KEY", "no-client-secrets"],
  ["Gemini key in client code", "app/src/ai.ts", "new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })", "no-client-secrets"],
  ["Retell called directly from the browser", "app/src/api.ts", "fetch('https://api.retellai.com/v2/list-calls')", "no-client-vendor-calls"],
  ["Retell reached outside the read adapter", "app/server/routes/x.ts", "fetch('https://api.retellai.com/v3/list-calls')", "retell-only-via-read-adapter"],
  ["writing owner-only files", "app/server/x.ts", "writeFileSync('voice/approvals/B-1.md', t)", "no-owner-files"],
  ["writing a signature", "app/server/x.ts", "fs.writeFile('voice/voice-config.json.sig', s)", "no-owner-files"],
]) {
  test(`catches: ${name}`, () => assert.ok(ids(repo({ [file]: text })).includes(rule), `${rule} not in ${ids(repo({ [file]: text }))}`));
}

test("the read adapter may reach Retell's read endpoints", () => {
  const root = repo({ "app/server/integrations/retell-read.ts": "fetch('https://api.retellai.com/v3/list-calls', { method: 'POST' })" });
  assert.deepEqual(ids(root), []);
});
test("the read adapter still may not dial", () => {
  const root = repo({ "app/server/integrations/retell-read.ts": "fetch('https://api.retellai.com/v2/create-phone-call')" });
  assert.ok(ids(root).includes("no-dial"));
});
test("documentation and tests that mention dangerous names are not flagged", () => {
  const root = repo({ "app/README.md": "Never call createPhoneCall from the app.", "app/server/x.test.ts": "expect(() => createPhoneCall()).toThrow()" });
  assert.deepEqual(ids(root), []);
});
test("violations report file and line", () => {
  const root = repo({ "app/server/x.ts": "const a = 1;\nawait retell.call.createPhoneCall({})\n" });
  const v = checkBoundary(root, rules)[0];
  assert.equal(v.file, "app/server/x.ts");
  assert.equal(v.line, 2);
});
test("files outside the app aren't scanned (the kit legitimately names these endpoints)", () => {
  const root = repo({ "agent-team-kit/owner/dispatch-batch.mjs": "createPhoneCall /v2/create-phone-call RETELL_DIAL_API_KEY" });
  assert.deepEqual(ids(root), []);
});

// The app lives at the repo root (AI Studio's assumption); the kit and gate folders beside it are excluded.
test("root layout: app files at the root are scanned", () => {
  const root = repo({ "server/routes/x.ts": "await retell.call.createPhoneCall({})", "src/App.tsx": "const k = import.meta.env.VITE_RETELL_API_KEY" });
  const r = ids(root);
  assert.ok(r.includes("no-dial") && r.includes("no-client-secrets"), r.join(","));
});
test("root layout: the kit, voice data, tools and docs are not scanned", () => {
  const root = repo({ "agent-team-kit/owner/dispatch-batch.mjs": "createPhoneCall", "tools/app-boundary.json": "createPhoneCall", "voice/scripts/S.md": "createPhoneCall", "docs/x.ts": "createPhoneCall", "audit/x.ts": "createPhoneCall" });
  assert.deepEqual(ids(root), []);
});
test("root layout: the read adapter at server/integrations/retell-read may reach Retell", () => {
  assert.deepEqual(ids(repo({ "server/integrations/retell-read.ts": "fetch('https://api.retellai.com/v3/list-calls')" })), []);
});
