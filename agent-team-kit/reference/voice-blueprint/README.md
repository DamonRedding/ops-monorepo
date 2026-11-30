# Voice blueprint (reference reading, not configuration)

**Read this first.** `blueprint.md` is the output of a *simulated* round table: four model "seats" (compliance
and consent counsel, telephony engineer, conversation designer, revenue operator) argued over a catalog of
published practices for outbound AI voice agents (`sources.psv`), and a model chair ruled.

- **No seat is counsel.** The "counsel" seat is a model arguing a position. Nothing here is legal advice, and
  nothing here can confirm a threshold or fill `voice/counsel/review.md`.
- **Most numbers are "table additions"**: the seats invented them, with no evidence behind them. The catalog's
  own figures are mostly single-operator, vendor-reported or unaudited, and the blueprint says which.
- **It was written for a production speed-to-lead dialer run by a team.** The kit's defaults are deliberately
  smaller; see `skills/voice-call-staging/references/scale-later.md` for what was left out and why.
- **Its self-criticism was checked.** The round table raised 51 fidelity flags and 13 blockers against its own
  draft. An independent audit found all 64 resolved in this final version (`merge/fidelity-audit.md`; 55 of the
  64 verdicts are backed by verbatim quotes).
- **Its standing dissents matter.** Section 6 (dissent log) records what each seat still disagreed with,
  including the revenue operator's: a pilot at these volumes can't prove AI calls cause bookings. The kit turned
  that one into a rule (`pilot-design.md` + `check-claims.mjs`).

Use it when a `scale-later` item needs to come back, when designing a test scenario, or when you want the
argument behind a gate. Bring any number from it into config tagged `table-addition`.

`sources.psv` format: `TYPE|STAGE|NAME|CLAIM|MEMBERS|CONTESTED`. TYPE: P practice, R risk, M metric, PP prompt
pattern. STAGE 1-10 is the call lifecycle. MEMBERS are finding ids; distinct prefixes before the dot are
independent sources.
