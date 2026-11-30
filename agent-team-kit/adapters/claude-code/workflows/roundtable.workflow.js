export const meta = {
  name: 'lane-roundtable',
  description: 'Simulated expert round table: blind positions, chair draft, cross-examination, independent fidelity check, ruling that must resolve every blocker and flag',
  whenToUse: 'High-stakes, multi-stakeholder lane decisions (see skills/lane-roundtable/SKILL.md). Pass the spec JSON object as args.',
  phases: [
    { title: 'Positions', detail: 'each seat answers blind' },
    { title: 'Draft', detail: 'chair merges and names disputes' },
    { title: 'Cross-examination', detail: 'each seat attacks the draft' },
    { title: 'Fidelity', detail: 'independent check of the draft against the evidence' },
    { title: 'Ruling', detail: 'chair rules; code verifies every item is resolved' },
  ],
}
// Claude Code Workflow-tool version of scripts/roundtable.mjs. Same phases and schemas; run it with
// Workflow({ scriptPath: 'adapters/claude-code/workflows/roundtable.workflow.js', args: <spec object> }).
// Seats are simulated: nothing here is counsel or advice, and the ruling opens with that line.

const spec = args
for (const k of ['question', 'evidence', 'subquestions', 'seats']) if (!spec || !spec[k]) throw new Error(`spec is missing "${k}"`)
const DISCLAIMER = 'Simulated round table: every seat is a model arguing a position. Nothing here is legal, medical or financial advice, and no seat is counsel.'
const C = `${DISCLAIMER}

Question for the table: ${spec.question}
Evidence (the only evidence; read these files; cite file and section; mark anything else [ASSUMPTION]):
${spec.evidence.map((e) => `- ${e}`).join('\n')}
${(spec.constraints || []).length ? `Fixed constraints (do not argue these away):\n${spec.constraints.map((c) => `- ${c}`).join('\n')}` : ''}
Sub-questions:
${spec.subquestions.map((q, i) => `Q${i + 1}. ${q}`).join('\n')}
Be decisive. Never present a simulated seat as counsel. Use only read-only tools: you may read files, nothing else.`

const s = { type: 'string' }
const a = (items) => ({ type: 'array', items })
const o = (properties) => ({ type: 'object', properties, required: Object.keys(properties) })
const POSITION = o({ stance: s, answers: a(o({ question: s, position: s, reopen_if: s })), gates: a(s), gaps: a(s) })
const DRAFT = o({ draft_markdown: s, disputes: a(o({ id: s, topic: s, sides: s, question_for_table: s })) })
const REBUTTAL = o({ dispute_answers: a(o({ dispute_id: s, position: s, moved: { type: 'boolean' }, why: s })), objections: a(o({ id: s, severity: { type: 'string', enum: ['blocker', 'major', 'minor'] }, target: s, objection: s, fix: s })), standing_dissent: s })
const FIDELITY = o({ flags: a(o({ id: s, draft_claim: s, evidence_file: s, problem: s })) })
const RULING = o({ ruling_markdown: s, resolutions: a(o({ id: s, disposition: { type: 'string', enum: ['fixed', 'overruled', 'not-applicable'] }, how: s, quote_from_evidence: s })), dissent_log: a(o({ seat: s, dissent: s })) })

phase('Positions')
const positions = (await parallel(spec.seats.map((seat) => () =>
  agent(`${C}\n\nYour seat: ${seat.title}. ${seat.lens}\nRound one, blind. Answer every sub-question from your seat.`, { label: `position:${seat.key}`, phase: 'Positions', schema: POSITION })
    .then((p) => p && { seat: seat.key, ...p })))).filter(Boolean)
if (positions.length < 2) return { error: 'fewer than two seats reported', positions }

phase('Draft')
const draft = await agent(`${C}\n\nYou chair. Merge the blind positions. Where seats split, record a dispute (D1, D2…) with the question round two must settle; don't average.\n\n${JSON.stringify(positions)}`, { label: 'chair:draft', phase: 'Draft', schema: DRAFT })

phase('Cross-examination')
const rebuttals = (await parallel(spec.seats.map((seat) => () =>
  agent(`${C}\n\nYour seat: ${seat.title}. ${seat.lens}\nRound two. Answer every dispute; say where you moved. Object to defects with ids ${seat.key.toUpperCase()}-1, -2…; mark blockers. Record standing dissent ("" if none).\n\nDisputes: ${JSON.stringify(draft.disputes)}\n\nDraft:\n${draft.draft_markdown}\n\nOther seats, round one: ${JSON.stringify(positions.filter((p) => p.seat !== seat.key))}`, { label: `rebuttal:${seat.key}`, phase: 'Cross-examination', schema: REBUTTAL })
    .then((r) => r && { seat: seat.key, ...r })))).filter(Boolean)

phase('Fidelity')
const fidelity = await agent(`${C}\n\nYou are an independent fidelity checker who did not write the draft. Read the evidence files and list every overstatement, misattribution, or weak claim presented as settled, with ids F1, F2…\n\nDraft:\n${draft.draft_markdown}`, { label: 'fidelity', phase: 'Fidelity', schema: FIDELITY })

const mustResolve = [
  ...rebuttals.flatMap((r) => r.objections.filter((x) => x.severity === 'blocker').map((x) => ({ id: x.id, kind: 'blocker', text: x.objection, fix: x.fix }))),
  ...fidelity.flags.map((f) => ({ id: f.id, kind: 'fidelity', text: f.problem, claim: f.draft_claim })),
]
log(`${mustResolve.length} blockers and fidelity flags must be resolved`)

phase('Ruling')
const rulingPrompt = (extra) => `${C}\n\nYou chair. Final ruling. Open the markdown with exactly: "${DISCLAIMER}". Rule on every dispute (ruling, deciding consideration, condition, reopen-if, vote). Dissent log by seat, unsoftened. Return one resolution per item by id (fixed / overruled / not-applicable). For a fixed fidelity flag, quote_from_evidence is a short exact snippet from an evidence file (grep it first) or "".${extra || ''}\n\nItems: ${JSON.stringify(mustResolve)}\nDisputes: ${JSON.stringify(draft.disputes)}\nDraft:\n${draft.draft_markdown}\nRound two: ${JSON.stringify(rebuttals)}`
let ruling = await agent(rulingPrompt(), { label: 'chair:ruling', phase: 'Ruling', schema: RULING, effort: 'high' })
const missing = (r) => mustResolve.filter((m) => !r.resolutions.some((x) => x.id === m.id)).map((m) => m.id)
if (missing(ruling).length) {
  log(`repair round: missing ${missing(ruling).join(', ')}`)
  ruling = await agent(rulingPrompt(`\nYOUR PREVIOUS RULING SKIPPED: ${JSON.stringify(missing(ruling))}. Resolve them.`), { label: 'chair:repair', phase: 'Ruling', schema: RULING, effort: 'high' })
}
// Quotes are checked verbatim by the caller (the Workflow sandbox has no file access): run
// `node scripts/roundtable.mjs --verify <saved-result.json>` or grep each quote_from_evidence.
return { ok: missing(ruling).length === 0, missing: missing(ruling), disclaimer: DISCLAIMER, positions, draft, rebuttals, fidelity, ruling, mustResolve }
