# Outbound AI voice calls: compliance reference

**Status: compiled November 2026 from public sources. This is not legal advice.** Rules in this area are
changing fast at both federal and state level. The owner should have counsel review the house rules
(`voice-config.json`) and the scripts before the first real batch, and again whenever the use case changes
(new purpose, new states, marketing vs informational, a regulated industry).

## United States (federal)

- **AI voices count as "artificial or prerecorded voice" under the TCPA.** The FCC's February 2024
  Declaratory Ruling applies the TCPA's artificial-voice rules to AI-generated and cloned voices. Calls using
  them need the called party's **prior express consent** (and **prior express written consent** for
  telemarketing), unless an emergency purpose or exemption applies.
- **Identification.** Artificial-voice calls must identify the business responsible at the start of the call
  and give a callback number. Telemarketing artificial-voice calls also need an automated opt-out during the
  call.
- **Calling hours.** Telephone solicitations aren't allowed before 8 a.m. or after 9 p.m. in the called party's
  local time. Some states set narrower windows. The kit's default is **9:00–20:00 callee-local**, which is
  deliberately stricter.
- **Do-not-call.** Scrub against the National DNC Registry (for telemarketing) and your internal DNC list,
  and honor opt-outs made during the call.
- **Revoking consent.** People may revoke consent by any reasonable means unless you designate an
  exclusive method the rules allow. An FCC order effective **Nov 25, 2026** narrowed the 2024 "revoke all"
  rule for *informational* calls (a revocation can apply to that category). For *telemarketing*, one
  revocation still stops all telemarketing robocalls from that caller. The kit treats every revocation as
  covering all AI-voice calls, which is the simplest compliant default.
- **An AI-disclosure rule is still a proposal.** The FCC proposed in Aug 2024 requiring an AI disclosure at the
  start of AI-generated calls; reports as of fall 2026 describe it as still pending. **The kit requires the
  disclosure anyway** (see below).
- Penalties are statutory and assessed per call ($500, or up to $1,500 if willful), so mistakes multiply
  across a batch.

## States (examples, not a complete list)
- **Utah:** the person must be told it's AI if they ask, and the AI must never claim to be human. Regulated
  occupations need disclosure up front.
- **Maine:** prohibits using a bot in trade in a way that could mislead someone into thinking they're talking to
  a human, unless clearly disclosed.
- **California:** AB 2905 covers prerecorded autodialed messages (a natural voice speaks first; the artificial
  voice is disclosed). AB 3030 covers AI in health-care communications.
- **Call recording:** about a dozen states require **all-party consent** to record. Because a call crosses
  state lines, follow the stricter state. **Kit default:** if the call is recorded or transcribed, say so in
  the opening and continue only with consent.

## EU and elsewhere
- **EU AI Act, Article 50**, applies from Aug 2, 2026: systems that interact with people must inform them that
  they're dealing with AI, clearly and no later than the first interaction. Fines go up to €15M or 3% of
  turnover.
- Outside the US/EU: don't dial until counsel confirms the destination country's rules.

## House rules the kit enforces (stricter than the minimums)
1. **Consent ledger first.** A number can go in a batch only with a ledger record that covers AI voice and this
   purpose (and written consent for marketing), with a source and evidence, and no revocation.
2. **Disclosure in the first sentence:** the business name, that the caller is an AI assistant, the purpose,
   and the recording notice if applicable. Then ask whether it's OK to continue.
3. **Never claim to be human,** even if asked, and even in jest.
4. **Live opt-out:** "stop calling" or anything equivalent ends the call politely, gets logged as a
   revocation, and the number is added to DNC the same day.
5. **A human path:** offer a transfer or a callback from a person whenever asked, or whenever the agent can't help.
6. **No voicemail drops** unless the consent explicitly covers prerecorded messages.
7. **Calling window** 9:00–20:00 callee-local; **at most** 1 attempt per 24h and 3 per 30 days.
8. **Out of scope without counsel:** political calls, debt collection, health information, calls to minors,
   emergency or health-care lines, and destinations outside the US.

## What v3 adds (enforcement and tightening only; the stance above is unchanged)
v3 keeps every rule above and makes more of them mechanical. Nothing here loosens a v2 rule.
- **One revocation covers all AI-voice calls, in code too.** v2's validator let a number through if it had a
  revoked consent row *and* another consent row. Now any revocation for the phone or the `contact_id` blocks
  the number, unless consent was captured again afterwards.
- **Dial-time re-check.** Your dialer (`dispatch-batch.mjs`) re-reads the ledger, DNC and attempts before every
  single dial and checks the calling window at that moment, so an opt-out recorded after the batch was prepared
  is honored. It also refuses if a number has dropped off the DNC list since it last saw it.
- **Fail closed on the DNC list.** A missing DNC file is an error, not an empty list, and the list must record
  when it was last synced (`# synced: YYYY-MM-DD`); marketing rows fail when it's older than `dnc_max_age_days`.
- **v2's numbers are the floor.** A window wider than 09:00-20:00, more attempts, or dropping written consent for
  marketing is a config error unless counsel confirmed it. Nothing can widen past 08:00-21:00.
- **Every threshold carries provenance** (`references/thresholds.md`), and dispatch refuses until counsel has
  confirmed each one. A `law` tag is a pointer, not a confirmation.
- **The opening** (house rule 2) is a fixed block that the launch gate lints: business, "AI assistant", an
  approved non-sensitive purpose phrase, the processing notice, how to stop and reach a person, and a question
  asking to continue that names the processing. The template's old "Is now an OK time for a two-minute chat?"
  was a scheduling question, not the consent to continue this rule asks for, so it was replaced.
- **Voicemail** (house rule 6): the agent speaks only after a greeting; on a machine it hangs up silently.
- **A callback number on every ending**, not only the polite close, because calls that end early never reach it.
- **Sensitive purposes stay out of AI voice.** A campaign whose purpose phrase or business name reveals a
  sensitive category (health, debt, legal trouble, ...) needs counsel first (extends house rule 8).

## A risk no opening order removes
> Under every opening order, the callee's speech is transcribed live from the first word, including the answer
> to the consent question, before any consent exists, because opt-out detection needs speech recognition.
> Courts are split on whether that is lawful in all-party-consent states. Only counsel can clear it, state by state.

(Recorded by the kit's simulated round table, whose compliance seat is not counsel. That's why it's here as a
question for your counsel, not as an answer.)

## Not in v3's defaults: options that need the owner's decision
- **A standing-approval production dialer** for speed-to-lead: `references/standing-dialer-spec.md` (disabled;
  no code ships).
- **Other opening orders** (generic reason before right-party confirmation, deferred storage request):
  `references/opening-profiles.md` (disabled).

## Sources
- FCC, Declaratory Ruling on AI-generated voices under the TCPA (Feb 2024): fcc.gov/document/fcc-makes-ai-generated-voices-robocalls-illegal
- FCC NPRM on AI-generated calls (Federal Register, Sept 10, 2024): federalregister.gov/documents/2024/09/10/2024-19028
- FCC revocation-rule changes (Report & Order, Sept 30, 2026; effective Nov 25, 2026): summaries by Day Pitney, Nelson Mullins, Womble Bond Dickinson, Brownstein (Oct–Nov 2026)
- State AI-disclosure survey (vendor blog, updated Oct 15, 2026; verify against the statutes): justcall.io/blog/ai-voice-agent-disclosure-laws.html
- 47 CFR § 64.1200 (TCPA rules: calling hours, identification, DNC)
