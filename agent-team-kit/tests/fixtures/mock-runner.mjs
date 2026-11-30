/**
 * Deterministic stand-in for a model, for testing roundtable.mjs's orchestration without spending tokens.
 * It answers by schema shape. Set MOCK_DROP_FIRST=1 to make the first ruling omit a resolution, so the
 * repair round is exercised; MOCK_DROP_ALWAYS=1 to make every ruling omit it, so the run must fail.
 */
let rulings = 0;
export const seen = [];
export default async function mock(prompt, schema) {
  seen.push({ prompt, keys: Object.keys(schema.properties) });
  const k = Object.keys(schema.properties);
  if (k.includes("stance")) return { stance: "seat stance", answers: [{ question: "Q1", position: "do A", reopen_if: "new data" }], gates: ["gate"], gaps: [] };
  if (k.includes("draft_markdown")) return { draft_markdown: "Draft: do A. Claim: the window is 09:00-20:00.", disputes: [{ id: "D1", topic: "timing", sides: "a vs b", question_for_table: "which?" }] };
  if (k.includes("dispute_answers")) {
    const seat = /Your seat: ([^.]+)\./.exec(prompt)?.[1] ?? "x";
    const id = /ids (\S+)-1/.exec(prompt)?.[1] ?? "S";
    return { dispute_answers: [{ dispute_id: "D1", position: "b", moved: false, why: "evidence" }], objections: [{ id: `${id}-1`, severity: "blocker", target: "draft", objection: `${seat} blocker`, fix: "fix it" }], standing_dissent: `${seat} still objects` };
  }
  if (k.includes("flags")) return { flags: [{ id: "F1", draft_claim: "the window is 09:00-20:00", evidence_file: "x", problem: "needs a source" }] };
  if (k.includes("resolutions")) {
    rulings++;
    const ids = [...prompt.matchAll(/"id":"([^"]+)","kind"/g)].map((m) => m[1]);
    const drop = process.env.MOCK_DROP_ALWAYS === "1" || (process.env.MOCK_DROP_FIRST === "1" && rulings === 1);
    const use = drop ? ids.slice(1) : ids;
    return {
      ruling_markdown: "## Rulings\nD1: b.",
      resolutions: use.map((id) => ({ id, disposition: "fixed", how: "changed", quote_from_evidence: id === "F1" ? "09:00" : "" })),
      dissent_log: [{ seat: "seat-a", dissent: "still objects" }],
    };
  }
  throw new Error(`mock: unknown schema ${k}`);
}
export function reset() { rulings = 0; seen.length = 0; }
