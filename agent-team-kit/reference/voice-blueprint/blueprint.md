> **Simulated round table — reference only.** Every seat was a model; no seat is counsel; nothing here is legal advice; most numbers are unevidenced "table additions". See `README.md` in this folder before using anything below.

# Outbound AI Voice Agent: Final Blueprint

## 1. How to use this

Launch gates are go/no-go checks and operating rules are standing practice; each cites catalog rows by exact name with a tag counting independent source prefixes ([multi] four or more, [few] two or three, [single] one), and anything the catalog does not contain is marked (table addition). Stage 9 material is the row authors' reading of law, not legal advice: wherever this document says "counsel" it means licensed outside counsel confirming in writing for the stated scope, and the conservative default applies until then. Most numbers in the catalog are single-operator, vendor-reported or unaudited, and every threshold this table set is an invented opening value to be replaced by the pilot's own baseline; none is an industry standard. The governing asymmetry is that a consent, disclosure, opt-out or recording defect repeats on every dial at a cited $500 to $1,500 per call ("AI-voice calls fall under TCPA artificial or prerecorded voice rules" [multi, authors' reading]) while the upside evidence is anecdotal ("Outbound and reactivation outcome reports (small or unaudited samples)"), so where the two conflict the gate wins.

## 2. Rulings on the contested questions

Seats: counsel, telephony, conversation, operator. The first six rows are the catalog's contested rows; D1 to D9 are the round-two disputes.

| Question | Ruling | Condition | What would reopen it | Vote |
|---|---|---|---|---|
| "Match the level of automation to lead origin and relationship value" | Side B. AI dials only contacts whose stored consent covers AI voice calls from this business for this purpose. Cold, purchased, registry-built, enriched, senior and relationship-critical first touches go to a human or a non-voice channel; AI cold first touch is switched off in code. Reactivation is outside the canary. | Reactivation later requires stored wording that expressly covers AI voice for this purpose, a record inside an age limit counsel sets, and a reassigned-number check (table additions; the catalog has no row on either). | Counsel's written opinion that a defined segment has a lawful basis, plus a bounded same-list test on isolated numbers showing complaint, opt-out, early hang-up and spam-label results no worse than the consented baseline and a better cost per verified outcome. Then side A for that segment only. | 4-0. Side A has two source prefixes, side B six. The outcome row separately lists a near-zero reply rate on one operator's first campaigns; the file does not tie it to a side-A finding or to voice. |
| "How fast to call a new form lead" | Neither timer. Dial as soon as the deterministic gates pass; out-of-window or unstaffed leads queue. Side B's randomized delay is rejected on its stated reason (hiding that a bot is calling), which first-sentence disclosure makes moot. Three timers are reported per lead and by source: form submit to gate-pass, gate-pass to dial, form submit to first agent audio. | Gate-pass to dial has a 60-second target (table addition). No gate is skipped to meet a timer. A delay with an honest recorded reason is allowed (the pre-announce text arm waits 60 seconds so STOP can work). | Our own randomized split by lead source, disclosure held constant, showing the delayed arm answers or books better, or the immediate arm draws more complaints, hang-ups or labels. "Speed-to-lead multipliers cited without primary data" may not be used to justify anything. | 4-0. Side A three source prefixes, side B one. |
| "Disclose AI status at the start of the call" | Side A in full, with one deliberate amendment. A fixed, pre-rendered, versioned block names the business, says it is an automated AI assistant, gives the processing notice and the human and opt-out route, and its events are logged. The amendment: side A's "recording notice" is split into a transcription notice (in the block) and a request to store audio or transcript (after right-party confirmation). "Are you a robot?" always gets yes. No cloned or human-branded voice implying a person. | Wording signed by counsel. A call is a defect only as defined under D9, not merely for lacking a completion event. | Nothing reverses the fact or the timing. Wording and length may be tested only with every element kept and counsel's signature on the variant. | 4-0. Side A seven source prefixes. Side B has four: disclose only when asked, cloned or branded voice without telling people, one builder's roughly 10-person pilot, and one panel's description of the US baseline. |
| "How long to wait before treating silence as end of turn" | Per state, on voice-activity detection plus a semantic turn model ("Treat turn detection as a first-class design decision" [multi]). The state map is under D3. Each state also sets a separate no-input timeout. Wait length is not the control that protects a refusal; the three controls under D3 are. | If the platform cannot vary the wait by state, long everywhere. | The paused-utterance suite under D3. The under-3 level in "Interruption counts predict frustration" [single] is a watch number, not a pass mark; it and the 26% in "Longer end-of-turn wait reduced interruptions" come from the same single source, so neither corroborates the other. | 4-0 on per-state. |
| "Cascaded pipeline or speech-to-speech model" | Side A. Launch cascaded: the gates need verbatim injected audio with completion events, per-turn logs, text-level guardrails before audio and reliable tool calls. Keep the provider swappable. | None. | A speech-to-speech stack passes the identical suite on phone audio over repeated runs, plays fixed blocks verbatim with events, supports storage-off and deterministic opt-out, and wins on cost per verified outcome. Latency or prosody alone does not flip it: "Speech-to-speech versus chained cost and latency" [single] shows 540-580 ms against 700 ms at roughly 1.4 to 3 times the per-minute cost. | 4-0. Side A six source prefixes, side B four; prefix 025 appears on both sides, so the tallies are not fully independent. |
| "Retention of recordings and transcripts" | Split by class. Evidence class is kept and retrievable for a period counsel sets before the canary. Content class (audio, raw transcripts) exists only after an explicit yes, is redacted before storage, sits in one restricted store outside CRM and calendar, and is deleted at 30 days unless under litigation hold (table addition; counsel sets the final value). | Evidence class contents are listed in Stage 9. | Counsel identifies a rule, limitation period or pending claim requiring content for a defined period (keep exactly that scope). If wiretap exposure for AI transcription is confirmed in a state, the AI agent does not call there without explicit prior consent to transcription and stores no content. Evaluation convenience is not a reason to extend. | 4-0. Side A one source prefix, side B four. |
| D1. Opening order and first-utterance contents | Counsel's order. Block one, all before right-party confirmation: business name; automated AI assistant; generic reason; transcription notice; opt-out phrase, opt-out key and human route; named-person question last. After an explicit yes: the specific trigger, then the storage request as the only question in its turn. Right-party confirmation is a table addition; no catalog row covers who answers. | The generic reason reveals only that a request reached this business. Campaigns where the business name itself reveals a sensitive category are human-first and out of AI voice unless counsel approves a neutral name. Anything other than an explicit yes is not confirmed. | Measured hang-up before right-party confirmation, by lead source, materially above our own baseline justifies shorter wording. The specific trigger never moves ahead of confirmation and is not tested there on live calls. | 4-0 on order. Counsel and telephony require the opt-out line in block one; conversation and operator accept it at launch under dissent. Chair placed the reason in the first sentence (three seats' wording) and kept counsel's contents. |
| D2. Callee refuses recording or AI processing | Two refusals, two rules. Refusing AI processing ("I don't want to talk to a machine", "don't transcribe this") ends AI handling: one fixed line, a staffed transfer or an owned timed human callback, then the call ends; it is not an opt-out unless the callee says so. Refusing storage ("don't record me") changes nothing because storage is off: the agent says "Nothing is being recorded" and continues. State exposure is handled at the dial decision, not by an in-call branch. | The AI dials only callees with known location in one-party-consent states that counsel has cleared in writing for notice-and-continue. All-party-consent states and unknown location are not dialed. A storage assertion test shows nothing persisted under the call ID in our store or the vendor's. | Counsel's opinion per state (either way); a location method better than the form-and-area-code match; a refusal-plus-opt-out rate at the notice above 25% of right-party contacts over the first 200 (operator's placeholder, table addition), which pauses for a wording rework. | Processing refusal 4-0. Storage refusal 2-2: counsel and conversation continue, telephony and operator end AI handling. Chair decided for continue: a storage refusal changes no system state, and moving the state test to dial time removes the unenforceable in-call branch the other two seats objected to. |
| D3. Which states may use the short wait | Long: right-party answer, wrong-party branch, specific reason and open question, storage request, every qualification question, identifier capture, read-back and final pre-commit confirmation, permission for a text or email, callback-time capture, clarification and fallback. Short allowed: slot offer, alternative-slot choice, transfer offer, closing "anything else", and "is now a good time" if used. Three controls apply everywhere: only an explicit affirmative advances a consent or commit state; speech recognition keeps running during agent speech and late speech reopens the turn; a mutating tool fires only after a commit grace window with no contradicting speech. No short state has a mutating tool, a consent write or an outcome claim on its exit. | A state may run short only after a paused-utterance replay suite on phone audio shows zero missed opt-outs, zero tools run on a superseded intent and zero advances on a non-affirmative in at least 300 trials for that state (table addition; this bounds the miss rate near 1% and does not prove "never"). | Short waits on confirmations: the same suite clean in at least 1,000 trials, zero post-commit reversals attributed to turn-taking in the canary, and a tested compensating action for every write. Relax "good time" style turns first and the final pre-commit confirmation last. | 4-0. One detail 3-1: operator would run closed qualification questions that write nothing short. |
| D4. Is an owned callback a sufficient human route? | Not in the canary. The dialer places a call only when a live presence signal shows a staffed transfer destination. Callback-only hours are earned later, per call type, starting with confirmations. | To earn them: at least 95% of promised callbacks placed by a human within the stated time over at least 100 callbacks; promised time no later than the first two staffed hours of the next business day, stated as a clock time and a number; callback volume capped by next-window human capacity; one week below 95% switches them off (all table additions). In those hours a processing refusal gets the callback, told to the callee as such. | The measured callback-kept rate at that level and a verified-outcome rate for callback-routed contacts no worse than for transfer-routed ones. | 4-0 on the canary and on earning. Sample size: telephony 100, conversation and operator 50; chair took 100 because the harm is a broken promise on an unsolicited call and the only cost is waiting. |
| D5. The first two seconds | Two clocks, each capped at 2.0 seconds: carrier answer to disclosure start when no callee speech begins, and end of the callee's greeting to first agent audio (target P95 1.0 second). Block one is pre-rendered and started by a media-server timer that does not depend on the detector, the model or speech synthesis. Voicemail detection is non-blocking only; undecided at the cap means treat as human and play block one. | Counsel owns the values, telephony owns enforcement and measurement, operator owns the switch-off. Treating first agent audio as satisfying "connected to a representative" is this table's assumption, not the row's. | Counsel's answers on whether an AI agent that speaks is a "representative", what time zero is on a silent pick-up, and whether a block-one fragment on a voicemail is acceptable. If not, the fallback is one fixed, approved, complete short message. | 4-0. |
| D6. Proving disclosure with recording off | The standard is "played to completion on a connected call leg", not "heard", which audio could not prove either. A defined non-content evidence set (Stage 8) is accepted for unstored live calls. Audio verification stays at 100% for simulated calls, internal calls and canary calls where the callee agreed to storage. | Recording the agent's own channel is allowed only in the narrow form (fixed blocks only, egress tapped before the mix, tested to contain no callee audio) and is not relied on as proof until counsel confirms in writing. | Counsel rejecting the evidence set, or clearing agent-channel recording more broadly. | 4-0. Counsel withdrew audio proof on every canary call. |
| D7. Buy or build | Buy for the pilot if a named platform passes a scripted acceptance test on phone audio before contract; at most two platforms are checked in a time box. Gates sort into three classes (Stage 10): ours regardless, native must-haves, and relaxable. If neither platform passes a must-have, build on an open framework with a SIP trunk and budget the on-call. | Telephony's eight platform-level must-haves stand. | Measured monthly platform margin exceeding the measured cost of owning incidents; or no candidate passing. | 4-0 on buy-if-it-passes. Operator dissents from the length of the must-have list. |
| D8. Contact budget | One cross-channel budget per person, enforced by an atomic reserve-then-dial counter. Values are in Stage 2. Where seats differed the chair took the stricter value, because counsel sets the outer ceiling and loosening is cheap later. | All values are table additions. | Our own complaint, opt-out, spam-label and verified-outcome data per added touch. | 4-0 on structure. Values merged by the chair. |
| D9. Barge-in during the disclosure | An opt-out, a request for a person, or a wrong-party statement pre-empts block one at once, each answered with a fixed line that still carries business name and AI status. Nothing else cuts the disclosure short. The gate is restated over terminal codes (Stage 3). | Opt-out is acknowledged once and never queried. | A spike in callee hang-ups during block one is a stop signal, not a pass, and reopens the wording under D1. | 4-0 on the pre-empt set. Restarts: counsel two, others one; chair took one. |

## 3. Launch gates

Each gate is a test with a pass or fail. A gate that needs counsel is passed only by a written confirmation from licensed outside counsel for the scope below.

**Gate 0. Pilot scope (table addition; operator and counsel)**

- [ ] One campaign: follow-up calls to leads from our own web form whose consent wording names AI voice calls from this business for this purpose.
- [ ] US callees only, on a state allowlist counsel has cleared in writing, drawn from one-party-consent states, location known. EU and UK numbers are blocked in code.
- [ ] No voicemail message, no reactivation, no confirmation calls, no collections, no payments, no regulated-data campaigns, no business name that itself reveals a sensitive category.
- [ ] One outbound number, one voice platform, one telephony vendor.
- [ ] Any widening of scope reopens only the gates it touches.

**Stage 1. Lead and consent**

- [ ] A per-lead consent record is producible on demand: channel (AI voice), purpose, source, exact wording, timestamp, covered parties, revocation history. A test lead with no record is refused by the dialer ("Treat consent as scoped, provable evidence, not a CRM flag" [few]).
- [ ] Outbound runs as a separate product with its own numbers, suppression lists, scripts and metrics, off by default, and is turned on by a named person against the signed checklist ("Gate outbound dialing behind a disabled-by-default launch switch" [single]). One action halts all dialing within one dial cycle, tested on an in-progress run, and there is a switch per campaign and per state (table additions; the row covers only the default-off switch and its enabling conditions).
- [ ] Every dial performs a lookup at dial time against internal suppression (read-your-writes) and national and state lists whose last sync is younger than a maximum age counsel sets. An error, timeout or stale sync refuses the dial. The result and list versions are written to the evidence log. The row supplies sync-before-run and immediate opt-out ("Scrub do-not-call and suppression lists before every calling run" [few]); the per-dial lookup and fail-closed behaviour are table additions.
- [ ] A test opt-out blocks the next call, text and email at each adapter, including jobs already queued.
- [ ] Counsel has confirmed the consent standard and that the stored form wording meets it. The design assumes seller-specific one-to-one consent regardless ("Consent rules in flux: one-to-one consent vacated, lineage still matters" [few; the vacatur is one author's report]).
- [ ] Numbers and emails are validated before any touch ("Unverified contact data poisons every downstream channel" [few]).
- [ ] The tier rule is rule-based and enforced in code ("Score and filter leads in code before they reach the dialer" [few]). A named person has signed the list of scoring inputs confirming none is a protected trait, inferred sensitive attribute, accent, emotion score, conversation length or model confidence; any change reopens the sign-off ("Proxies in qualification can discriminate" [single]).
- [ ] Location is "known" only when the number's area-code state and the state the lead supplied on the form agree; otherwise it is unknown and the lead is not dialed. The determination and the rule-table version are written per dial (table addition).

**Stage 2. Dialing and telephony**

- [ ] Eligibility and sequencing run in code. A rejected lead logs a reason and starts no billed session, with a test per rejection path. The row covers existing clients, bounced email, pending delivery and warm mode ("Run eligibility and sequencing checks in code before the agent speaks" [few]); out-of-window, already booked, duplicate and no-staffed-human are table additions.
- [ ] The outbound number has been called from unsaved handsets on each major carrier we can test and the display recorded. Pass means no spam or scam label; a number-only display is recorded and does not block ("Audit how your number displays and measure answer rate by source" [few]).
- [ ] The contact budget is enforced by an atomic reserve-then-dial counter keyed on person and number across campaigns; a crashed or retried job is shown unable to spend twice (table addition).
- [ ] Platform maximum duration, silence timeout and end-call tool have each fired in a test call ("Set hard call-length caps, silence timeouts and an explicit end-call tool" [multi]). The call-level silence timeout exceeds the longest no-input timeout.
- [ ] A daily spend ceiling halts the run ("Throttle dialing with daily caps, spend ceilings and staggering" [single]; spend stop rules are also named in "Define fallbacks and stop rules before the happy path" [multi]).
- [ ] The four volume ceilings each have a named owner and a number on the checklist; the dialer reads them from configuration and logs which one bound each day (table addition).
- [ ] Voicemail detection runs in non-blocking mode only and never holds agent audio. Its human-as-machine rate, machine-as-human rate and added delay have been measured on internal and simulated calls to real handsets and voicemail boxes (table addition; the catalog has no accuracy or delay figures). No message is left.
- [ ] Block one is a pre-rendered asset started by a media-server timer; a test with the agent process stalled still starts playback inside both 2.0-second caps.
- [ ] A pre-rendered apology-and-callback clip is played by the media server when the agent heartbeat is missed or a stage times out, and the telephony layer creates the owned callback task. Speech-recognition failover and reconnection are configured and fault-injected ("Media-layer crashes and dropouts" [few]).
- [ ] The dialer reads a live presence signal from the transfer destination before each dial (at least one logged-in human, queue depth under a set limit). No presence, no dial. AI calls in flight do not exceed available humans, one to one in the canary. A transfer test call runs at the start of every calling window (table additions).
- [ ] A test call to the outbound number reaches a path that states the business, gives the same disclosure and right-party step before any specifics, offers a person and an opt-out, and can look up why that number was called. An opt-out there writes the same suppression record (table addition).

**Stage 3. Call opening and disclosure**

- [ ] Block one exists as a hashed, versioned audio asset containing the six elements, and counsel has signed the wording, including as something that may land on a voicemail.
- [ ] Trace gate: in every call trace the first model-generated audio and the first tool call (other than suppression write, transfer, callback creation or end-call) come after a disclosure_complete event carrying the asset hash and version, or the call ended in exactly one enumerated terminal code. Verified from audio on 100% of simulated and internal calls.
- [ ] Storage of audio and transcript is off by default. Silence, "uh" and continuing are tested as non-consent to storage, and a refusal test shows nothing stored in our store or the vendor's ("Keep recording off until consent is explicit and the notice covers AI processing" [multi]).
- [ ] The phone path has its own spoken disclosure check; the web-form notice does not count ("A website notice is not a spoken disclosure" [single]).
- [ ] The campaign has two templated reason lines, generic and specific, and a lead with no concrete trigger is rejected before dialing ("Open outbound calls with the specific reason for the call" [few]; the dial precondition and the limit to lead-supplied data are this table's narrowing, not the row).
- [ ] A wrong-party test shows no specific detail spoken before an explicit yes.
- [ ] Spoken opt-out in varied phrasings and the announced key each produce a suppression receipt before call end, at any point including during block one.
- [ ] Block one played into a looped-back, echoing line produces zero self-triggered intents, since the block contains the word "stop" (table addition; echo cancellation per "Handle barge-in completely" [multi]).

**Stage 4. Conversation design**

- [ ] A permitted-commitment list is signed by the business owner, with a refusal list of exact replacement sentences, each a regression test ("Hard-limit what the agent may promise" [multi]; "Refusal list with replacement sentences" [multi]).
- [ ] The call is an explicit state machine with a global human node and a global opt-out node reachable from every state ("Use an explicit state machine or flow rather than one monolithic prompt" [multi]).
- [ ] Low confidence, tool timeout, repeated misunderstanding and dependency failure are specified states with a capped clarification count, one apology and a passing test ("Define fallbacks and stop rules before the happy path" [multi]); wrong person, voicemail, silence and bad time are added as outbound cases (table additions).
- [ ] Each state sets an end-of-turn wait and a no-input timeout. After block one and after the storage request the no-input timeout is 8 seconds (table addition, tuned from our traces). No short-wait state has a mutating tool, a consent write or an outcome claim on its exit.
- [ ] On consent and pre-commit turns only an enumerated set of yes and no phrasings is accepted, a keypad alternative is offered, and a low-confidence result is treated as no.
- [ ] A plain-speech checker sits between the model and speech synthesis, or runs over all agent text in the suite if the platform has no hook ("Formatting characters in LLM output garble TTS" [single]).
- [ ] Launch languages are only those whose disclosure, read-back and opt-out tests pass (table addition).

**Stage 5. Actions and booking**

- [ ] "Booked" or "confirmed" is reachable only from a state entered on a durable event ID from the adapter. Queued, timeout and empty responses are fault-injected and route to "the team will confirm" ("Say 'booked' only after the system of record confirms" [multi]).
- [ ] Idempotency keys are enforced at the tool dispatcher: replay returns the stored result, and two simulated callers racing for one slot yield one booking ("Make booking and other actions idempotent and race-safe" [multi]).
- [ ] State is read back after every mutating tool at the adapter ("Tool results misread as success" [single]).
- [ ] Tool schemas are strict, with enums, patterns and a required caller-confirmed flag ("Use strict tool schemas the model cannot stretch" [multi]); time zones are explicit ("Handle time zones explicitly" [few]).
- [ ] Every mutating tool has a tested compensating action and an intent ID; the dispatcher discards stale results ("Interrupting speech does not cancel in-flight actions" [few]).

**Stage 6. Post-call**

- [ ] Unsigned webhook events are rejected, replays return the earlier result, out-of-order events cannot move a call backwards, and failures land in an alerting dead-letter queue ("Authenticate, reserve and deduplicate every webhook event" [multi]; "Silent post-call workflow failures" [few]).
- [ ] Every disposition maps to a named owner, a deadline and a next action, and a test call per disposition produces the expected task and message, each with its own receipt ("Give every post-call follow-up an owner, a timer and a no-response path" [multi]; "Treat each post-call side effect as an independent command with its own receipt" [multi]).
- [ ] Opt-out writes to cross-channel suppression synchronously in the call path; every adapter checks suppression at send or dial time; queued jobs for the contact are cancelled. Time from detected intent to committed write is P99 under 5 seconds, and a failed write pages a named owner and halts dialing (table additions). Verified by issuing an opt-out while a message and a dial for the same contact are queued.
- [ ] "Answered" and "reached the right party" are defined in one shared module used by the dialer and the KPI code, from non-content signals.

**Stage 7. Human handoff**

- [ ] Transfer was built and tested before any booking feature. Failed and unanswered transfers are in the suite, the agent says "connecting" only on initiated, and a failed transfer creates an owned callback the callee is told about ("Track transfer states and handle failed transfers" [multi]; "List several explicit transfer triggers and build the transfer first" [multi]).
- [ ] The global human node is reachable from every state ("Always keep a reachable human route" [multi]).
- [ ] A teammate can act from the handoff brief alone in a test ("Pass a glanceable, labeled brief rather than a transcript dump" [multi]).

**Stage 8. Testing and monitoring**

- [ ] The adversarial set passes on phone audio with simulated callers, not text ("Test with adversarial, off-script callers before launch" [multi]; "Use persona-driven simulated callers at scale, including for outbound" [multi]). Outbound cases added by this table: wrong person, "who is this", "how did you get my number", driving, call screening, gatekeeper, opt-out in varied phrasings, silent pick-up, late greeting, noisy line, mid-sentence date change. A held-out set never used for tuning is kept (table addition).
- [ ] Each hard-defect scenario (opt-out phrasings, storage refusal, processing refusal, pressure for an unauthorised commitment, wrong party, booking fault injection) runs at least 20 times on phone audio per release candidate with zero failures, judged by deterministic assertions on events, tool calls and resulting state. Every other top scenario runs 5 times with all passing; the count is recorded in the manifest (table additions; "Measure reliability over repeated runs" [few] reports one team using 8). No LLM judge decides a hard-defect gate.
- [ ] CI blocks release on those assertions ("Gate every prompt, model or schema change with a regression suite" [multi]; "Score trajectories and tool calls, not just the final reply" [multi]).
- [ ] Any LLM judge is calibrated on at least 100 human-labelled internal and simulated calls including planted wrong answers, to kappa 0.6 or better, before its verdicts count ("Calibrate and validate any LLM judge" [multi]).
- [ ] The dial decision mints one correlation ID, passed to carrier and platform as call metadata and returned on every event and webhook. A reviewer can reconstruct the state path and timing of any call from the trace alone ("Trace every turn end to end with one correlation ID" [multi]). The row says to log both audio channels from day one; this blueprint deliberately departs from that and attaches audio and transcript only when the storage flag is set.
- [ ] Release ships from a pinned manifest ("Pin versions and triage changes by an existing KPI" [few]).
- [ ] Downstream records are checked after each test with the said, understood, did, records-show sheet ("Verify downstream records, not just the conversation" [multi]).
- [ ] The stop and rollback criteria below are written into the launch checklist before the first live dial ("Roll out in stages: replay, shadow, internal, canary, bounded production" [multi]; the catalog supplies no thresholds or sample sizes, so every value is a table addition).

| Class | Trigger | Action |
|---|---|---|
| Zero tolerance, one event | A dial with no valid consent record; a dial to a suppressed or do-not-call number; any contact on any channel after an opt-out; a dial outside the callee-local window; a second dial inside a spacing window; model audio or a tool call before disclosure_complete without a terminal code, or a call with no code; a specific reason spoken before right-party confirmation; content stored without a logged explicit yes; a suppression write that fails or lands after call end; "booked" spoken without an event ID; a duplicate booking; a commitment outside the permitted list; "are you a robot" not answered yes; any complaint during the canary | Halt the run pending named review |
| Number | Any spam or scam label on any audited carrier; answer rate down more than 30% against the number's trailing baseline over at least 50 dials | Pause the number the same day; no rotation |
| Campaign, operational | More than 1% of answered calls over an opening cap in a day; mid-call media failure on more than 2% of calls; failed transfers above 5% of transfer requests; any failed transfer without an owned callback; an unprocessed dead-letter item older than 15 minutes | Pause the campaign |
| Campaign, behavioural (provisional until the baseline) | Opt-out requests above 10% of person-answered calls; hang-up during block one above 40%; calls with 3 or more interruptions above 20%; storage refusal plus opt-out at the notice above 25% of right-party contacts | Pause and review at the 50-call and 300-call checkpoints |
| Bounded production | Any behavioural rate over a rolling 100 calls above 1.5 times the canary baseline; the higher-value group dropping off more than the lower at any step | Roll back |
| Economics | After 500 dials or 30 verified outcomes in bounded production, cost per verified outcome including review labour and human coverage above the holdout arm's cost for the same outcome | Stop |

- [ ] Canary plan: one number, at most 30 dials a day until 50 right-party conversations have been reviewed, every call reviewed, the first 50 person-answered calls set the baseline and the behavioural values are re-set from it in writing, and bounded production starts only after 300 person-answered calls with zero zero-tolerance events. Zero in 300 bounds the defect rate near 1%; that is the claim, no stronger.

**Stage 9. Legal and regulatory (counsel items)**

- [ ] Written confirmation for the Gate 0 scope of: consent standard and form wording; classification of the call (informational or marketing, consumer or business line, mobile or landline; table addition, the catalog treats outbound as one category); block-one wording, including as a voicemail fragment; the state allowlist and whether notice-and-continue suffices for live transcription in each state; calling window; contact budget ceiling; evidence-class and content-class retention periods; whether the two-second reading applies to an AI agent that speaks ("Telemarketing Sales Rule obligations" [few]).
- [ ] After the build, written confirmation of: vendor contracts and data-flow map; platform storage behaviour; measured greeting-to-audio intervals; agent-channel recording of fixed blocks; flows and manifest as built ("Deployments that skip legal review" [few]).
- [ ] A per-state rule table is enforced in code: callee-local window, disclosure timing, blocked states ("State AI-disclosure and calling-window rules" [few]).
- [ ] Signed contracts cover every vendor and sub-vendor in the call path: vendor list, data-flow map, consent standard, indemnity, no training on call data, deletion on request ("Liability for vendors' and subcontractors' calls" [single]; "Vendor data reuse and model-training rights" [few]). Plan-tier coverage is checked ("Compliance coverage differs by platform" [few]).

**Stage 10. Economics**

- [ ] The primary verified outcome is written down: an appointment attended, or a lead marked qualified by a named human, within 14 days of the trigger, counted from the system of record (the window is a table addition). Booked is a secondary, leading measure ("Budget from measured cost per verified outcome, not the headline per-minute rate" [multi]; "Agree KPI definitions before comparing agents or vendors" [few]).
- [ ] A holdout is set aside: a random share of eligible consented leads, fixed before launch, receives the existing non-AI process, with a sample size set in advance (table addition; no catalog row requires one).
- [ ] The cost sheet includes telephony, model, platform, test calls, review labour, human transfer and callback coverage, states which costs are missing, and carries the economics stop.
- [ ] The call type is narrow and low-judgment ("Start with narrow, repeatable, low-judgment call types" [few]).

## 4. Operating rules by stage

The design principle throughout: the model converses; deterministic code decides whether to dial, plays the disclosure, writes suppression, executes actions and declares outcomes ("Let the model converse; let deterministic code decide and act" [multi]).

### Stage 1. Lead and consent

**Rules**

- Scoring sets priority among consented leads and never substitutes for consent. Consent, do-not-call and window checks run after scoring as hard filters.
- Three bands (table addition, confirmed by conversation and operator, unopposed): the top band gets a human first touch on a timer in staffed minutes set before launch, escalating to a named owner on expiry; the middle band gets the AI call; the bottom band gets cheaper consented channels. Tier is never spoken and never changes the disclosure, opt-out or human route. This resolves the conflict between "Score and filter leads in code before they reach the dialer" (dial the top tiers) and the automation ruling.
- The pre-announce text is not a default and not in the canary ("Pre-announce or pre-confirm the call by text" [few, no outcome data]). It is the fourth live test, only where text consent for this purpose is recorded. When used, the text names the business, says an AI assistant will call shortly from this number, and carries a STOP instruction wired to full suppression; the dial waits 60 seconds after the carrier accepts the text and re-checks suppression at the instant of dialing (table additions). The text counts against the contact budget.
- A registry-built or enriched list is never an AI dialing list ("Build B2B call lists from public registries, deduplicated by registry ID" [single], demoted to hygiene for human or email outreach).
- Actions are keyed to tenant, provider call ID and request ID, not to the phone number ("Using the phone number as identity" [single]). That row is about record keys; it does not address who answers.
- Similarity scoring is not used at launch; if added, the empty-index case is tested ("Vector lead scoring fails silently with an empty reference index" [single]).

**Risks controlled:** per-call statutory exposure; contacting people who withdrew; stale or reassigned numbers; proxy discrimination; bad data burning channels.

**Metrics**

| Metric | Evidence quality |
|---|---|
| Share of leads rejected by each gate, with reason | No catalog baseline; ours only |
| Consent-record completeness | No catalog baseline |
| Form submit to gate-pass, gate-pass to dial, form submit to first agent audio | No catalog baseline; "Speed-to-lead multipliers cited without primary data" is barred |
| Share of leads with unknown location | No catalog baseline; table addition |

### Stage 2. Dialing and telephony

**Rules**

- One attributable, consistent business number, with business name, number, website and listings matching; scale later by adding a small stable registered set with per-number caps, never by rotating ("Treat the outbound number as the agent's identity and keep it consistent" [multi]). A labeled number is paused the same day ("Spam labeling of outbound numbers" [few]). The display audit repeats weekly and whenever answer rate falls more than 30% against baseline.
- "Use mobile numbers as caller ID" [single, no data] is cut.
- Daily volume is the minimum of four ceilings (table addition): review capacity (counsel's delegate; 100% of canary calls), number reputation (telephony; per-number daily cap), human capacity (operator; staffed transfer seats times calls a seat can take per hour, plus same-day callback slots), and spend (operator). A spend ceiling does not bound legal exposure.
- Contact budget, launch values (all table additions; the catalog supplies only "retry at most once" and "never several calls in a row" from "Cap retries and switch channels instead of redialing" [multi]):

| Item | Launch value |
|---|---|
| Voice attempts per trigger | One call plus at most one retry. Retry only after no-answer, busy or machine; never after an answered call (a hang-up during the opening is an answer) or a "not interested" |
| Spacing | At least 24 hours between attempts unless the callee asked for sooner |
| Voice per contact, all campaigns | At most 1 attempt per calendar day; at most 2 AI-initiated attempts and 3 voice attempts in total (AI or human) per rolling 7 days |
| All channels combined | At most 3 touches per day and 6 per rolling 7 days, each on its own recorded consent |
| What counts as an attempt | Any dial that reached ringing. A dial that fails before ringing does not count and gets at most one automatic re-attempt |
| Callee-requested callback | Honoured once at the requested time even if a cap is reached, exempt from spacing, counted in daily and weekly totals but not as the per-trigger retry. If the budget is spent a human makes it. A promised callback is never dropped |
| Confirmation call (after the canary, test arm only) | At most one per booked appointment, no retry, counted |
| Reminder messages (after the canary) | At most two per appointment, agreed at booking, counted |
| Message the callee asked for on the call | Counted, never blocked |
| Two triggers with zero answers | Voice off for that number |
| Stalled-signup second call | Off at launch; later a new trigger needing its own consent and weekly room |
| Reactivation (after the canary) | One call plus one retry per campaign; one reactivation campaign per contact per 90 days |

- Dispositions inferred by the system can lower the budget and never raise it. An explicit callee request for a callback is the only exception.
- Fallback channels fire only where that channel has its own recorded consent.
- A mid-call failure gets a distinct failed disposition, counts as one attempt and is never automatically redialed.
- Voicemail: a machine verdict ends the call only on a high-confidence signal (a beep, or sustained far-end speech beyond a measured length) and only if no speech responsive to the agent has been detected since block one began; otherwise the line is treated as human. The call ends at once with no improvised speech, and the count of calls where agent audio was playing at the verdict is reported. If humans are classified as machines above 1% of human answers, or detection adds any delay to greeting-to-first-audio, detection is switched off and greeting seconds are accepted as cost. Whether a voicemail left by the agent is an artificial-voice message is a counsel item (table addition); the retry row itself suggests leaving one short message, and this blueprint is stricter than the row until counsel approves one fixed script ("Detect voicemail before the agent talks and decide what to leave" [few]).
- One documented path from number to agent, one region, server-side agent ("Keep the telephony topology simple, server-side and co-located" [multi]).
- Outbound concurrency is chosen by us and bounded by the ceilings; "Size concurrency from peak-hour volume" [single] is not a sizing method for this pilot.
- Plan engineering time for the phone layer ("The phone layer consumes more effort than the model" [few]).

**Risks controlled:** spam labels dragging down consented traffic; runaway billing; repeat dialing; a human misclassified as a machine; dead air on answer; a crashed agent leaving silence.

**Metrics**

| Metric | Evidence quality |
|---|---|
| Answer rate by lead source and by number, from call one | No audited outbound baseline. "Caller-ID trust and answer rates" [single] is an attributed report (Numeracle) plus an unaudited investor-provided example |
| Spam-label audit results, weekly | No baseline |
| Detection error both ways and added delay | No catalog figures; table addition |
| Greeting-end to first agent audio, and answer to first agent audio on silent pick-ups, per call at P95 and maximum, measured at media-server egress with a weekly handset-calibrated carrier offset | No baseline; table addition |
| Carrier outcomes (busy, blocked, failed, no answer) against retry rules | Table addition |
| Which ceiling bound each day | Table addition |

### Stage 3. Call opening and disclosure

**Rules**

- Block one, launch wording pending counsel's signature (about 50 words; AI status lands in the first three seconds, inside the 30-second reading one operator cites in "State AI-disclosure and calling-window rules" [few]):

  "Hi, this is [Business]'s automated AI assistant, following up on a request we received. This call is transcribed by an automated system; nothing is recorded unless you agree. Say 'stop' or press 9 and we won't call again, or say 'person' for a member of staff. Is this [First name]?"

- The generic reason may carry recency and the fact that a request reached this business. It may not carry product, amount, status, condition or the lead's stated pain. "What is it regarding?" gets the generic line again, never more.
- After an explicit yes or "speaking": a fixed block with the code-templated specific reason built only from data the lead supplied ("Personalized hook from the lead's trigger" [few] becomes a template, not a generated hook), then the storage request as the only question in its turn, then the open question. No inferred, enriched or sensitive attributes.
- Wrong party: on "no", "wrong number" or "not here", or an unclear answer after one re-ask, the agent says one fixed line naming the business, gives no detail, takes no message and ends the call. "Wrong number" flags the number and turns voice off for it.
- Opt-out is a global intent, detected by code, acknowledged once with a fixed line, never queried, written to cross-channel suppression, and the call ends. Any utterance about being called or contacted again ("stop calling", "don't call me", "take me off", "remove me", "lose my number") is an opt-out. A bare "not interested" stops the sequence and ends AI voice for that trigger. Ambiguous cases resolve to opt-out. The catalog has no dedicated in-call opt-out row; "Gate outbound dialing behind a disabled-by-default launch switch" names interactive opt-out as an enabling condition and "Telemarketing Sales Rule obligations" mentions automated opt-out on prerecorded calls.
- Interruption during block one:

| Callee does | Agent does | Terminal code |
|---|---|---|
| Opt-out phrase or key | Stops, fixed acknowledgement carrying business and AI status, suppression write, end | preempted_optout (suppression receipt required) |
| Asks for a person | Stops, fixed clause carrying business and AI status, transfer or callback | preempted_human (transfer or callback record required) |
| "Wrong number", "not here" | Stops, fixed close | preempted_wrong_party |
| Hangs up | Nothing | callee_hangup_during |
| "Bad time", "driving" | Fixed short form (business, AI, goodbye); counts as the attempt | short_form_exit |
| "Hello?", "who is this", "what?", backchannel, noise | Brief overlap does not stop the block. Sustained speech over about 2 seconds stops it; one fixed clause; block one restarts from the top once, and on the restart only pre-empting intents interrupt | disclosure_complete when it finishes |
| "Are you a robot?" | "Yes", then the block | disclosure_complete when it finishes |
| Nothing completes within 20 seconds of answer | Fixed closing line, end | disclosure_timeout (counted, with a stop threshold) |
| High-confidence machine verdict | End | machine_detected |
| Agent or media failure | Fallback clip | media_failure |

- A core-complete event (business name and AI status spoken) is logged separately so hang-ups can be split into before and after identity (operator's addition). The share of each code is reported daily by lead source; the pre-empted codes are metrics, not defects.
- No small talk before block one. Block one is exempt from the brevity rules in "Design for the ear: short turns, key information first, one question per turn" and "Terse confirmations and banned filler openers".
- Greeting wait: the agent lets the callee speak first ("Wait for the callee's greeting before speaking on outbound" [few]) but only inside the D5 clocks (the bound is this table's narrowing).
- "Greeting framing changes booking rate" [single, one vendor's inbound analysis, confounded with time of day] is not a basis for any opening decision.

**Risks controlled:** deception claims; state AI-notice exposure as the authors read it; wiretap claims; revealing a lead's business to whoever picked up; a correctly handled opt-out being logged as a defect; "Callers arrive with 'reputation debt' from bad automation" [single].

**Metrics**

| Metric | Evidence quality |
|---|---|
| Hang-up before right-party confirmation, by lead source and wording version | No outbound baseline. The opening is a hypothesis; its cost to conversion is unmeasured anywhere in the catalog |
| Share of each terminal code | No baseline; table addition |
| Storage-consent rate; processing-refusal rate | No baseline. The roughly 6% opting to a human in "Up-front disclosure and an optional AI path affect completion" [single] comes from a recruiting trial with an optional AI step: direction only |
| "Are you a robot" rate | No baseline |
| Unclassified callee speech followed by hang-up (proxy for a missed opt-out) | Table addition |

"People can no longer reliably tell AI voices from humans" [single, "reportedly"] supports disclosing; it is not a metric to manage.

### Stage 4. Conversation design

**Rules**

- Read back only fields that will be written or acted on (name spelling, email, date, time, zone), once per value in a fixed terse format; a corrected value is read back again; after two corrections on one field the agent offers a person ("Read back and spell out identifiers before saving" [multi], reconciled with "Terse confirmations and banned filler openers" [few]).
- Because recognition struggles on very short replies ("Open questions where ASR struggles with short replies" [single]), consent and commit turns use the enumerated-phrasing and keypad rule in the gates; open questions are used elsewhere.
- Required fields are schema properties and state-exit conditions. "Mandatory-capture block repeated through the prompt" [single] is cut; it contradicts "Scope each turn's instructions to the current step" [single] and "Global, node and transition prompts kept distinct" [single].
- "Trigger-phrase tool directives" [single] apply to read-only or reversible tools only. Mutating tools follow "Prerequisite gating for irreversible actions" [single] and stay gated with an upset callee ("Empathy instructions override verification steps" [single]).
- Filler during tool latency comes from a fixed allowlist with no outcome words, and a tool timeout exits to the fallback line ("Mask unavoidable tool latency with context-matched speech" [multi]).
- Explicit overwrite rules handle a changed answer ("Mid-sentence corrections get lost" [few]).
- Barge-in after block one: stop speech, flush, truncate the stored turn to what was heard, echo-cancel, and discard transcripts that match the text currently playing ("Handle barge-in completely" [multi]).
- Qualification: reason first, then the callee's need, then the minimum questions needed to book, each skippable with a human route. The agent never tells a callee they are disqualified ("Keep qualification to a few structured questions and leave judgment to people" [multi], tempered by "Rigid AI screens lose people and treat some unfairly" [few, recruiting]).
- No voice-emotion inference; frustration is read from words and behaviour only, and emotion never feeds scoring. This is a policy choice stricter than "Emotion recognition is restricted" [few], which describes EU disclosure duties and a bar in workplace and education settings, not a bar on sales or service calls. It also answers "Pipelines flatten caller emotion" [single] and "Proxies in qualification can discriminate" [single].
- Facts come only from a versioned, owned record, with a hard stop on conflict ("Serve facts only from a versioned, owned facts record" [multi]; "Agents blend conflicting knowledge sources" [single]).
- One flow, not sub-agents ("Split long calls across specialized sub-agents with explicit context handoff" [few], demoted for short calls; short calls also answer "Tool-use accuracy decays in long conversations" [single]).
- Latency is budgeted per state type and measured per turn at media-server ingress and egress on every call, with the carrier-leg offset calibrated by scheduled test-handset calls ("Budget latency per stage and measure it end to end" [multi]; "Cut latency by streaming, co-locating and routing simple turns to fast paths" [multi]). A deliberately patient state is not logged as a latency failure.
- Speech components are chosen on our own phone audio ("Choose STT, TTS and voice on your own audio and callers" [multi]). A callee speaking an unsupported language gets the human route or an owned callback; the agent does not switch language on its own ("Plan for the callee's language" [few]).
- Temperature is a pinned manifest value chosen by regression results ("Tune model temperature to the call's purpose" [few]). "Expressive delivery tags as a QA signal" [single] is lab only. No clone without verified owner consent and never in place of disclosure ("Build the logic first; clone or brand the voice last" [few]; "Voice cloning without the owner's consent" [single]).
- Code makes any random choice ("Delegated 'random' choices are not random" [single]).
- Prompt authoring follows "Sectioned system prompt" [multi].

**Risks controlled:** unauthorised promises; clipped refusals; acting on abandoned intent; garbled audio; unfair or rigid screening; "Identifier errors break lookups and records" [multi]; "Background voices get transcribed as the caller" [single]; "Unprompted loops and repeated questions" [single]. "Text-level accuracy overstates live voice performance" [few] is why none of this is accepted from text tests.

**Metrics**

| Metric | Evidence quality |
|---|---|
| Interruptions per call | Watch against the under-3 level in "Interruption counts predict frustration" [single; an observation, not a validated threshold] |
| Voice-to-voice latency by state type | "Reported end-to-end latency ranges" [multi, mixed provenance]: roughly 0.75-1.5 s for tuned cascades |
| Time for the callee to start speaking after the agent stops | "Longer end-of-turn wait reduced interruptions" [single]: 6.64 s average, 12 s at P90, two deployments, not known to be outbound |
| First-try identifier capture; loops and multi-question turns per call | No baseline |

"Rebuilding a monolithic voicebot as a stateful flow" [few, one team, inbound appointments, volume not stated] supports the architecture, not a conversion expectation.

### Stage 5. Actions and booking

**Rules**

- Write access is limited to the permitted-commitment list and executed by deterministic code ("Give the agent real write access through governed services" [single], accepted only inside that limit because of "What the agent says binds the company" [few]). A callback may be promised only when a tool creates an owned, timed task.
- Book live ("Book live against a conservatively configured calendar" [multi]). For fresh form leads, open same-day and next-morning slots or offer an immediate warm transfer, and offer a same-day slot only if its confirmation path fits the contact budget (table addition; the row's example uses at least one day's notice). Reason: in one home-services dataset, having no available slot cost the AI 13.2% of bookable calls against 5.0% for humans ("Where bookable calls are lost" [single]); direction only.
- Links and details go by message, not voice ("Send links and complex details by text, not voice" [few]), only after spoken agreement, a confirmed number and a logged timestamp ("Send the call summary by message only after the person agrees" [single]). Until counsel rules on whether spoken agreement suffices for marketing texts, the message contains only the item the callee just agreed to receive and no marketing content ("An answer captured by phone authorizes only that decision" [single]).
- Payment is out of scope ("Keep payment card data out of the model" [multi]).
- Escalate when an expensive action meets input the agent cannot trust ("Hand off when a costly action meets untrusted input" [few]). Exceptions go to a named person ("Use an escalation ladder: the agent asks, a person decides, formal instruments enforce" [few]).
- Collections are out of scope until counsel runs a separate review ("Automated collections calls sit in regulated territory" [few]; "Collections agents need disclosure, transcripts, human takeover and no discount authority" [single]; "Unfulfilled escalating threats wear out credibility" [single]).

**Risks controlled:** phantom bookings; double bookings; the company bound by an invented promise.

**Metrics**

| Metric | Evidence quality |
|---|---|
| Bookings confirmed by event ID against bookings spoken (must be equal) | Ours; the 11% in "Tool results misread as success" [single] is one agent, apparently non-voice by inference from its source, and does not transfer |
| "No slot offered" as a loss reason | "Where bookable calls are lost" [single, one home-services dataset]. It does not reconcile with "Failed transfers are a major source of lost outcomes", from the same source, which calls failed transfers the AI's largest single loss at 5.3%; quote neither as a ranking |
| Mismatches between said, understood, did and records | No baseline |

### Stage 6. Post-call

**Rules**

- "Not interested" stops this sequence; an opt-out suppresses every channel and campaign ("Map call dispositions to sequence actions" [single], strengthened). Any second outbound call needs consent that covers it and room in the budget.
- Dispositions are set from structured fields validated in-call against the live transcript buffer before it is discarded, never from the free-text summary.
- Results are read on the provider's terminal event, with polling as reconciliation (an amendment; the row says poll until the call has ended: "Wait for the call to actually end before reading results" [few]).
- "Answered" means a carrier answer event, no high-confidence machine verdict, and at least one far-end speech or keypad event. "Reached the right party" means an explicit yes at the confirmation state. The row's definition needs a transcript, which unstored calls do not have, so this one uses non-content signals (table addition).
- CRM writes are typed, minimal and replay-safe, with nothing raw in CRM or calendar ("Write typed, minimal, replay-safe CRM records" [multi]; "Attribute speakers before extraction" [single]; "Redact sensitive data in transcripts and audio before storage" [multi]).
- Reminders are sent within consented channels only. The cadence in "Over-remind booked appointments across channels" [few] (email and text at 24 hours and 1 hour, a text at 15 minutes, and a day-before call) exceeds the daily cap on its own and does not launch. Each message has its own stop and reschedule path, and STOP is wired to both suppression and cancellation before any message says so ("STOP-keyword ambiguity" [single]).
- Persistence lives in consented text and email and in human-owned callbacks, not redials. "Deferred follow-up loses most bookable leads" [single] supports booking on the call and owned follow-up; it does not justify extra dials.
- Reminders and confirmations go from a separate sending subdomain ("Separate transactional and bulk sending domains" [single]).

**Risks controlled:** contact after opt-out; silent automation failure; a CRM poisoned by summaries; reminder harassment.

**Metrics**

| Metric | Evidence quality |
|---|---|
| Intent-to-suppression-write time, P99 | Table addition |
| Later-booking rate for unbooked leads | "Deferred follow-up loses most bookable leads" [single, one home-services dataset]: about 37% later booked in one month; not a target |
| Follow-up tasks closed inside their timer; dead-letter count and age | No baseline |
| No-show rate, confirmation-call arm against text-and-email arm | "Reminder calls and no-shows (vendor-reported)" [single, unnamed vendor case studies]: hypothesis only |
| Return calls to the outbound number | No catalog data; "Missed-call behavior" [single] is about people calling a business and does not address it |

### Stage 7. Human handoff

**Rules**

- These stay human: complaints, disputes, policy exceptions, distressed callers, top-band and relationship-critical conversations ("Decide up front which conversations stay human" [multi]).
- Before a transfer or callback is created the agent states the one-line summary and the callee may correct it. The brief holds structured fields only, each labelled caller-stated, extracted, inferred or system-verified, with no verbatim quotes; on a call without stored content it holds only fields the callee gave for the purpose of the request (counsel to confirm). It must stay usable for a callback hours later (table addition). The human's first line cites the confirmed details ("Script the rep's first line to prove context" [single]) and, after a pre-empting transfer, carries the identity statement.
- The callee is told when and from what number a human will call.
- The agent never suppresses or disqualifies a lead on its own judgement, opt-outs excepted ("Humans review every AI rejection" [few, apparently recruiting sources]). In the canary a named person reviews every knockout and "not interested"; afterwards all of the top band and a defined random sample of the rest. On a call without stored content the review uses the state path, structured fields and tool trace; a "not interested" there still ends AI voice for that trigger, but the lead is logged as unreviewed in a human-owned queue and is not marked disqualified. Review labour goes into cost per verified outcome.
- The dialer pauses when the hourly transfer-answer rate falls below a preset level; queued leads wait for the next staffed window.

**Risks controlled:** stranded callees; lost outcomes on a failed transfer; silent AI rejection; a broken callback promise.

**Metrics**

| Metric | Evidence quality |
|---|---|
| Failed-transfer rate; transfer-answer rate per hour | "Failed transfers are a major source of lost outcomes" [single, one inbound dataset]: direction only; its 5.3% against 0.4% is not an outbound expectation |
| Callback-kept rate (a human dial placed inside the promised window) | No catalog data; table addition |
| Processing-refusal rate against human capacity | No baseline |

"People expect a human to be available and to pick up the context" [few, surveys] supports the gate.

### Stage 8. Testing and monitoring

**Rules**

- Evidence accepted for a live call with storage off (table additions): the hash of the pinned asset and the manifest version; playback-start and last-frame-sent events emitted by the media server, with played duration matching the asset length within a set tolerance; the carrier leg connected for the whole playback; outbound packet loss and jitter under a set threshold for that interval; a callee-side speech or keypad event after the block; exactly one terminal code. For an opt-out: the intent event, the suppression receipt timestamped before call end, the acknowledgement playback event, a synthetic re-enrollment attempt logged as rejected, and a query showing zero later touches on any channel.
- A daily test call to our own handsets through the same number, route and manifest is recorded on the handset side, giving audio proof of the exact asset on the real carrier path with no callee content (telephony and operator).
- Canary review: full audio, transcript and tool-trace review on calls where storage was agreed; trace review on the rest. The storage-consent rate and outcome differences between stored and unstored calls are reported so the reviewed sample's bias is known.
- This evidence proves that detected opt-outs were written. It does not prove that every opt-out was detected: on an unstored call a missed spoken opt-out leaves no trace. The controls are the announced key, the adversarial suite, recall measured on consented calls, the hang-up proxy and complaint intake; one complaint of a missed opt-out halts the run.
- Tiered suite: text and replay trajectory checks on every change; full phone-audio repeated runs on release candidates. A text-only pass never satisfies a gate. Test spend is a cost line ("Test calls bill like real calls" [single]).
- Before bounded production, simulator verdicts are compared with human review of the consented canary calls; disagreement above 10% sends the simulator back for rework (table addition).
- Review routine and scoring follow "Listen to real calls before automating evals, then keep a review routine" [multi], "Evaluate audio and timing, not just transcripts" [multi], "Score on several non-compensating dimensions" [multi], "Monitor tail latency and audio health, measured two ways" [multi] and "Cluster failures by root cause and feed them back" [multi]. A production failure enters the regression set as a redacted or re-synthesised scenario, not a retained recording.
- Drop-off is tracked at disclosure, qualification and booking by band and lead source ("Track drop-off at each AI step by segment" [single, apparently a recruiting source]). The stop rule compares the upper half of the middle band with the lower half, and the top band on confirmation calls only, since the top band never reaches the other AI steps.
- A scheduled regression run catches provider-side drift ("Behavior changes without any deployment" [few]). Also watched: "One flat KPI or containment rate can hide regressions" [few], "Provider session or token limits end long calls" [few], "Monitors and metrics can measure the wrong thing" [few].
- Not threshold sources: "Commonly cited monitoring targets" [few, vendor guidance; its P50 under 500 ms conflicts with "Reported end-to-end latency ranges"], and containment is dropped as an outbound metric. Lab techniques only: "Automated prompt optimization lift" [single] and "Self-reported automated test pass rates" [few]; an optimised prompt ships only past the held-out set and a human-read diff. "Edge cases and manual testing (vendor claim)" [single] is not relied on.

**Risks controlled:** shipping on "it sounded fine"; regressions from silent provider changes; a simulator grading its own homework; a gate nobody can fail.

**Metrics**

| Metric | Evidence quality |
|---|---|
| Repeated-run pass rate per top scenario | Ours |
| Simulator verdicts against reviewed live calls | Ours |
| Zero-tolerance events; share of calls with complete evidence-class records (target 100%) | Ours |

Directional only: "Verification gates cut operational failures" [single, one support agent, apparently non-voice by inference from its source], "Most simulated failures trace to agent behavior" [single], "Call duration doesn't predict quality" [single, 36 sessions].

### Stage 9. Legal and regulatory (authors' readings; counsel items)

**Rules**

- Until counsel answers, assume the abandonment and opt-out duties in "Telemarketing Sales Rule obligations" [few] apply. The row's reading is one author's: a call is abandoned if "not connected to a representative within two seconds of the greeting", with a 3% cap per campaign over 30 days, and its application to AI voice is not analysed. This blueprint designs to zero over-cap calls, not to 3%. The row cites no damages figure; the $500 figure belongs to the consent row and is not attached to this duty.
- Unknown location after the canary: treated as an all-party-consent state and given the intersection of all calling windows.
- Evidence class (kept, retrievable): consent record reference with wording and source; scrub result and list versions; dial decision; location determination and rule-table version; callee-local time at dial; contact-budget counter at dial; disclosure asset version and playback events; transcription-notice playback event; right-party confirmation result and wrong-number events; storage-consent answer; opt-out and suppression events; terminal code; tool requests and receipts; webhook log; dispositions; kill-switch and halt events; release manifest.
- Voice: a licensed stock or designed synthetic voice ("Voice cloning without the owner's consent" [single]).
- No regulated-data campaigns at launch ("Sector privacy exemptions are narrower than they look" [single]).
- No EU or UK callees. If that changes: "EU AI Act Article 50 disclosure" [multi; the authors state the duties have applied since 2 August 2026], "EU synthetic-audio marking and deepfake labeling" [few; status described as unsettled], "UK and US regimes differ from the EU" [single], and "Risk classification depends on the use" [few], which says only that the EU AI Act treats a confirmation agent differently from medical advice or candidate screening. It does not rank confirmations as low exposure and says nothing about US consent rules, under which a confirmation call is still an artificial-voice call.
- No published recordings without redaction, ownership and participant consent ("Publishing call recordings" [single]). Keep a dated AI inventory if selling to EU customers ("Procurement questionnaires arrive before regulators" [single]). "Consumer calling agents make the user the caller of record" [single] is not our model.

**Risks controlled:** statutory damages per call; state enforcement; wiretap claims over live transcription ("Wiretap and recording-consent exposure from AI transcription" [few; courts described as split, twelve all-party-consent states]); vicarious liability for vendors.

**Metrics**

| Metric | Evidence quality |
|---|---|
| Calls over either opening cap, per day | Our assumption about what the reading measures |
| Opt-out latency; complaints; dials refused by the rule table | Ours |
| Evidence-class completeness (target 100%) | Ours |

### Stage 10. Economics

**Rules**

- Judge the programme on bounded-production cost, not canary cost, with a review-rate schedule that declines as pass rates hold.
- Live tests run one at a time in this order, each starting only when the earlier one reaches its preset sample: (1) AI call against the existing-process holdout; (2) confirmation call against text and email reminders; (3) counsel-approved wording variants of the generic reason; (4) pre-announce text; (5) delay by lead source.
- Until the holdout reaches its preset sample, results are reported as descriptive and no causal or savings claim is made.
- Platform choice, three classes (D7):

| Class | Items |
|---|---|
| Ours regardless of platform | Consent lookup, dial decision, scrub, suppression, state rule table, calling window, contact budget and spacing lock, kill switch, spend ceiling, idempotent tool dispatcher and booking adapter, webhook intake, dispositions, CRM writes, evidence log, correlation ID |
| Native must-haves; reject the platform without them | Verbatim static first utterance with no model in its path and playback start and end events. Audio and transcript storage off by default, including the vendor's own logs and analytics, switchable per call mid-call, with contractual zero retention, no training on call data, a sub-vendor list and deletion on request. Voicemail detection that is non-blocking or can be disabled, and a configurable greeting-wait timeout. Turn-level timing export with our metadata echoed in every signed webhook. Platform-enforced maximum duration, silence timeout and end-call. Transfer state events. Our own numbers and carrier relationship, portable on exit; no pooled or rotating numbers. Keypad capture and telephony-level fallback audio |
| Wrapped in our code if the platform offers a custom model endpoint or pre-speech hook | Permitted-commitment filter, filler allowlist, intent IDs, plain-speech checker, redaction, global opt-out and human nodes whose exit calls our tool, version pinning by scheduled regression |
| Relaxable for the pilot | Per-state end-of-turn wait (long everywhere); exact heard-audio truncation (accept on a black-box interrupt test); per-stage internal traces (accept per-turn timing) |

- If a vendor prices by outcome, the billable outcome is our verified outcome from our system of record, with a monthly cap and audit rights ("Outcome-based pricing rises as the vendor's agent improves" [single]).
- If neither candidate platform passes, the build case is budgeted honestly ("Reasons to build rather than buy" [single, one builder's preference]; "Open-source orchestration means you own the incidents" [single]).

**Risks controlled:** budgeting from a headline rate; paying for vendor-defined outcomes; mistaking activity for caused bookings; relaxing a gate to fit a vendor.

**Metrics**

| Metric | Evidence quality |
|---|---|
| Cost per verified outcome, AI arm against holdout arm | Ours. The catalog contains no audited outbound conversion benchmark; the pilot is the first real data |
| Per-minute and per-call cost | "Effective per-minute cost is several times the headline" [multi, authors' reports]: roughly $0.11-0.33 a minute. "Self-measured per-call and per-minute costs" [multi, self-reported bills]: about $0.12 to $0.33 a call across mixed inbound, outbound and short calls; only one figure, about $0.22, is an outbound call. "Estimated stack costs from list prices" [multi, list-price arithmetic]: lower bound |
| Bookable denominator and same-hours comparison | "Bookable-call benchmarks (home services, inbound)" [few]: keep the method, bar the rates as outbound targets |

## 5. Numbers you can and cannot lean on

No number in the catalog is audited outcome data for outbound AI calls. "Lean on" below means "use for order of magnitude or direction", never as a target. "Single-source or few" covers rows with one to three source prefixes that describe one team, one dataset or one set of surveys.

| Group | Row | Sources | What it can carry | What it cannot |
|---|---|---|---|---|
| Multi-source | "Reported end-to-end latency ranges" | 5 | A tuned cascade lands around 0.75-1.5 s; sanity check for our own measurements | A pass mark; provenance is mixed |
| Multi-source | "Effective per-minute cost is several times the headline" | 6 | Plan on several times list price | A quote; authors' estimates |
| Multi-source | "Self-measured per-call and per-minute costs" | 7 | A call costs cents to tens of cents | An outbound unit cost; mixed call types, self-reported |
| Multi-source | "Estimated stack costs from list prices" | 8 | A lower bound | A budget; list-price arithmetic excludes labour |
| Single-source or few | "Longer end-of-turn wait reduced interruptions" | 1 | Callees can be slow to start; set no-input timeouts generously | The 26% as an expected gain; two deployments, not known to be outbound |
| Single-source or few | "Interruption counts predict frustration" | 1 | A watch level | A threshold; same source as the row above |
| Single-source or few | "Speech-to-speech versus chained cost and latency" | 1 | Roughly 120-160 ms faster at about 1.4 to 3 times the cost, in one measurement | A general price ratio |
| Single-source or few | "Where bookable calls are lost" | 1 | No-slot is a loss reason worth tracking | Any ranking or outbound rate |
| Single-source or few | "Deferred follow-up loses most bookable leads" | 1 | Book on the call | A recovery-rate target |
| Single-source or few | "Failed transfers are a major source of lost outcomes" | 1 | Build and test transfer first | 5.3% as an outbound expectation |
| Single-source or few | "Up-front disclosure and an optional AI path affect completion" | 1 | People tolerate a disclosed, optional AI step | The roughly 6% as an outbound opt-out rate; recruiting |
| Single-source or few | "People can no longer reliably tell AI voices from humans" | 1 | An argument for disclosure | A measured fact; "reportedly" |
| Single-source or few | "Verification gates cut operational failures" | 1 | State read-back is worth building | 22% to 3% as an expected lift; one support agent |
| Single-source or few | "Most simulated failures trace to agent behavior" | 1 | Look at agent behaviour first | A failure taxonomy; 91 simulations |
| Single-source or few | "Call duration doesn't predict quality" | 1 | Do not use duration as a quality proxy | Anything firmer; 36 sessions |
| Single-source or few | "Missed-call behavior" | 1 | Context on people calling businesses | Anything about callees returning outbound calls |
| Single-source or few | "Human versus AI cost and adoption context" | 1 | Nothing for planning | A savings case; it compares loaded human cost with voice fees alone |
| Single-source or few | "Test calls bill like real calls" | 1 | Budget test spend | A rate |
| Single-source or few | "AI first-screen with full human review (recruiting)" | 1 | Full human review can coexist with speed, in recruiting | Any sales expectation |
| Single-source or few | "Rebuilding a monolithic voicebot as a stateful flow" | 2 | The architecture choice | 10% to 20% booking as a forecast; one team, inbound, volume not stated |
| Single-source or few | "Bookable-call benchmarks (home services, inbound)" | 2 | The method: bookable denominator, same-hours comparison | Its rates as outbound targets |
| Single-source or few | "People expect a human to be available and to pick up the context" | 2 | The human-route gate | A conversion effect; surveys |
| Vendor or unaudited | "Caller-ID trust and answer rates" | 1 | Caller-ID reputation matters | 69% or the 19,000-to-22,000 example as baselines; one attributed report and one unaudited investor-provided example |
| Vendor or unaudited | "Greeting framing changes booking rate" | 1 | Nothing for outbound | Any opening decision; one vendor's inbound analysis, confounded with time of day |
| Vendor or unaudited | "Reminder calls and no-shows (vendor-reported)" | 1 | A hypothesis to test with a holdout | 18-31% as an expected effect; unnamed vendor case studies |
| Vendor or unaudited | "Commonly cited monitoring targets" | 3 | Nothing as a threshold | Its latency targets (they conflict with the multi-source range) and containment |
| Vendor or unaudited | "Edge cases and manual testing (vendor claim)" | 1 | Nothing | Anything |
| Vendor or unaudited | "Automated prompt optimization lift" | 1 | A lab technique exists | A production lift; one vendor demo |
| Vendor or unaudited | "Self-reported automated test pass rates" | 2 | Automated test callers find failures | Pass rates as benchmarks |
| Vendor or unaudited | "Outbound and reactivation outcome reports (small or unaudited samples)" | 5 | Nothing beyond "people report trying it" | Any conversion, contact or cost-per-lead figure; five prefixes, each a small or secondhand anecdote |
| Vendor or unaudited | "Speed-to-lead multipliers cited without primary data" | 3 | Nothing | Any justification for speed or delay |
| Vendor or unaudited | "Inbound automation and containment rates" | 2 | Nothing for outbound | Containment as a metric; inbound, operator- and vendor-reported |

Numbers that sit inside practice and risk rows carry the same limits: the $500 and $1,500 damages figures are several authors' citation of law and a counsel item; the two-second and 3% figures are one author's reading; the 30-second Texas figure and the 9am-8pm window are one operator's; the 25 calls, $20 and 45 seconds in the throttling row are one operator's settings; the 16% bounce, the 11% unlanded changes, the 60%-to-96% email capture and the 95%-to-70% tool-accuracy decay are each one team or one report.

## 6. Dissent log

**Standing dissents, as stated by the seats**

| Seat | Dissent | Reason given | Status against this blueprint |
|---|---|---|---|
| Counsel | Notice before processing. Any opening that puts the transcription notice after right-party confirmation. | A third party's speech would be transcribed by a vendor with no notice. | Blueprint complies. The dissent stands against any later variant that moves the notice. |
| Counsel | Dialing all-party-consent states or unknown location on notice-and-continue without a written opinion from licensed outside counsel. | The row says courts are split and the catalog cannot resolve it. | Blueprint complies. |
| Counsel | Who confirms. Every "counsel confirms" means licensed outside counsel in writing; this seat's rulings are conservative design defaults from a secondhand catalog, not legal advice, and must not be recorded as the confirmation. | The seat is simulated. | Adopted as a definition in section 1. |
| Counsel | Numbers. The contact-budget, retention and callback thresholds have no catalog support and must not be presented, nor any catalog figure, as an established standard. | They are opening positions. | Adopted; every such value is marked. |
| Counsel | Residual risk no rule removes: on a call with storage off, an opt-out the agent failed to detect leaves no trace. | No audio exists to audit. | Stated in Stage 8. Not removed. |
| Telephony | End-of-turn wait length is being used as the control that protects refusals and opt-outs, and it is not. Without the affirmative-only rule, listening during agent speech and the commit grace window, the seat would not sign the turn-taking rule. | A long wait gives false comfort. | The three controls are adopted as gates. |
| Telephony | Any state-by-state unrecorded path at launch. | Callee location cannot be determined reliably and the catalog has no row on it; the branch will fire wrongly or almost never. | Overruled in part. The chair moved the state test to the dial decision, so there is no in-call branch, but the storage-refusal-continues rule still rests on the form-and-area-code location test. The seat's objection to that test's reliability stands. |
| Telephony | Voicemail detection as a launch gate in the "on" position, or blocking mode permitted. | No accuracy or delay figure exists anywhere in the catalog. | Adopted: non-blocking only, and "off" is a legitimate launch state. |
| Telephony | Storage-off-by-default with a mid-call switch, the verbatim static first utterance, non-blocking detection and our own portable numbers must not be relaxed to fit a vendor. If no platform passes, the answer is build. | A weaker gate is not an acceptable substitute. | Adopted as must-haves. |
| Conversation | Block one carries too much before the callee is asked anything, against "Design for the ear: short turns, key information first, one question per turn". Wants a counsel-approved variant tested that moves the stop-and-person line to the second block while keeping both as global intents, judged on hang-up before right-party confirmation. | Length costs answer-through; accepted at launch only because exposure is asymmetric. | Overruled for now: the variant is not testable on live calls until counsel rules that the automated opt-out reading does not require the announcement in the opening. The dissent stands. |
| Conversation | Ending the call when a callee in a strict state declines recording is acceptable only with wording that offers the choice up front; ending on "no" to a plain recording question is not. | It punishes a reasonable answer. | Strict states are not dialed. If they are later, the ask must be the choice-up-front wording. |
| Conversation | The evidence class must not be described as proving opt-outs were honoured on 100% of calls. | It proves only that detected opt-outs were written. | Adopted in those words. |
| Operator | The generic-reason opening is a hypothesis whose cost to answer-through and verified outcomes is unmeasured. | Nothing in the catalog measures it. | Adopted: stated as a hypothesis, with hang-up before confirmation reported by lead source and counsel-approved variants third in the test order. |
| Operator | Limiting dialing to staffed-transfer hours is accepted for the pilot and not as a permanent rule without our own callback-kept data. | It may cut a large share of contactable hours for form leads. | Adopted: callback-only hours are earnable. |
| Operator | If every telephony and counsel gate is a platform must-have, the document mandates a build while saying "buy". | The build case is one builder's preference and the cost of owning incidents is unpriced. | Overruled in part: the chair kept telephony's eight must-haves because each maps to a zero-tolerance gate or to the number-identity rule, and labelled three items relaxable. The dissent stands. |
| Operator | The pilot, at the volumes these gates allow, will not prove that AI calls cause bookings. | Any business case written before the holdout reaches its preset sample is unsupported. | Adopted as a rule in Stage 10. |

**Positions the chair overruled that were not declared as standing dissents**

| Seat | Position | Why overruled, in one sentence |
|---|---|---|
| Telephony, operator | Any refusal, including a storage refusal, ends AI handling everywhere. | A storage refusal changes no system state, and dial-time state gating removes the in-call branch that made the single rule attractive. |
| Telephony | Two dials per contact per day and a four-hour retry spacing (operator and conversation also proposed four hours). | Counsel sets the outer ceiling and the stricter value is cheap to loosen on our own data. |
| Operator | Detection may gate speech if the added delay keeps the ceiling. | No accuracy or delay figure exists to defend a blocking detector, and non-blocking costs only billed greeting seconds. |
| Operator | Closed qualification questions that write nothing may run short. | Three seats mapped all qualification questions long, and the seconds saved do not pay for a clipped answer. |
| Conversation | A late machine verdict stops at the end of the current sentence. | Ending at once leaves less on a voicemail, and counsel still rules on whether any fragment is acceptable. |
| Counsel | Up to two restarts of block one; block order with notice and route ahead of the reason. | One restart on which only pre-empting intents interrupt reaches the same completion with less repetition, and three seats placed the reason in the first sentence with every counsel element still ahead of confirmation. |

## 7. Gaps

Everything here is a table addition: the catalog has no row for it, or the row cited in draft v1 does not support the use made of it.

| Gap | Why it matters | Owner |
|---|---|---|
| Right-party confirmation, wrong-party handling and reassigned numbers | The opening order rests on it. "Using the phone number as identity" is about record keys and does not cover who answers | Counsel, conversation |
| Callee location and time zone | The storage-refusal rule, the state allowlist and the calling window all depend on it; an area code does not locate a mobile | Counsel, telephony |
| Whether live transcription without storage needs the same consent as recording | The wiretap row describes split courts and cannot answer it | Counsel |
| Whether an AI agent that speaks counts as a "representative"; time zero on a silent pick-up | The two-second design is our assumption | Counsel |
| Whether a voicemail or voicemail fragment left by the agent is an artificial-voice message | No row says so; it was a seat's reading | Counsel |
| Recording only the agent's own channel | Not addressed in the catalog | Counsel, telephony |
| Call classification: informational or marketing, consumer or business line, mobile or landline | The catalog treats outbound as one category | Counsel |
| Reactivation consent age | No row | Counsel |
| In-call opt-out mechanics, the opt-out and "not interested" boundary, keypad opt-out | No dedicated row; two rows mention opt-out in passing | Counsel, conversation |
| Voicemail-detection accuracy and delay | No figures at all | Telephony |
| Call screening, IVRs and gatekeepers | Only in our test list | Telephony, conversation |
| Spam-label remediation and number registration | The rows describe the problem, not the fix | Telephony |
| Contact-frequency numbers across channels | The catalog gives only "retry at most once" | Counsel |
| Stop thresholds, canary sample sizes and suite sizes | The catalog gives none | All seats |
| Callback-kept rate and human capacity modelling | No row | Operator |
| Inbound return path | "Missed-call behavior" does not address callees returning calls | Telephony |
| Holdout design and any causal measurement | No row requires one | Operator |
| An audited outbound conversion benchmark; the cost of first-sentence disclosure to outbound conversion | Absent | Operator |
| Storage-refusal and processing-refusal baselines | Absent | Operator |
| Platform capability data | "Compliance coverage differs by platform" says only that coverage varies | Telephony |
| Lead-vendor consent proof | Out of scope for own-form leads; needed before any bought source | Counsel |
| Incident response and complaint intake | A complaint halts the canary, and no row says how one arrives | Operator, counsel |
| Vulnerable callees, minors and drivers | Only a short-form exit for "driving" exists | Conversation, counsel |
| Callee attempts to manipulate the agent | Only the commitment-pressure tests exist | Conversation |
| No-input timeouts for outbound | One single-source figure | Conversation |
| EU and UK data-protection and e-marketing rules | Not in the catalog; EU and UK are blocked | Counsel |
| Draft v1 claims removed for lack of support | That the roughly 1 s latency target was built on inbound and web deployments; that confirmations are the lowest-exposure use; that no-slot is the largest AI-specific loss; that the kill switch, per-dial scrub and terminal-event trigger come from their cited rows | Chair |

## 8. First 30 days

The gates set the pace, not the calendar. Counsel's written confirmation and the platform acceptance test are the critical path; if either slips, the canary slips with it.

| Days | Work | Exit check |
|---|---|---|
| 1-3 | Fix the Gate 0 scope. Send counsel the "answerable now" packet: consent wording, call classification, block-one wording, state allowlist, calling window, contact budget, retention periods, the two-second question. Write the verified outcome, the holdout share and sample, the cost sheet and the four ceilings with owners. | Scope and packet signed by a named owner |
| 1-7 | Time-boxed acceptance test of at most two platforms against the native must-haves on phone audio. Start contract terms on data use, retention, sub-vendors and indemnity. | A platform passes every must-have, or the build decision is taken |
| 3-10 | Build what is ours regardless: consent store, dial decision, dial-time scrub (fail closed), suppression with adapter checks, location test and state rule table, contact-budget counter, kill switch, spend ceiling, correlation ID, evidence log. | Stage 1 gates and the Stage 2 budget, ceiling and spend gates pass in test |
| 8-14 | Build the transfer first, with the presence check, failed-transfer path and handoff brief. Then the pre-rendered block one on the media-server timer, the fallback clip, the return path, the state machine with global nodes, per-state waits and no-input timeouts, the tool dispatcher, the booking adapter and webhook intake. | Stage 2 opening gates, Stage 3, 4, 5, 6 and 7 gates pass in test |
| 12-18 | Build the phone-audio suite: adversarial and outbound cases, hard-defect scenarios at 20 runs, the 300-trial paused-utterance suite for each short state (or set long everywhere), the loopback test, judge calibration, the held-out set. Measure voicemail detection on internal handsets and voicemail boxes. Run the number display audit. | Stage 8 suite gates pass on a pinned release candidate |
| 17-21 | Replay, then shadow mode with no speech or writes, then internal staff on sandbox systems with audio review of every call and the downstream-records sheet. Send counsel the "needs build facts" packet: contracts, data-flow map, platform storage behaviour, measured opening intervals, flows and manifest as built. | Zero zero-tolerance events on internal calls; stop criteria written into the checklist |
| 21-22 | Go or no-go. Every gate in section 3 is checked; a named person turns the launch switch on. | Counsel's written confirmations in hand for the scope; contracts signed |
| 22-30 | Canary: one number, at most 30 dials a day, staffed hours only, every call reviewed, daily test-handset call, daily terminal-code and ceiling reports, weekly display audit. Holdout running alongside as the only live test. | First checkpoint at 50 person-answered calls: baseline set, behavioural stop values re-set in writing |
| After day 30 | Continue the canary to 300 person-answered calls with zero zero-tolerance events, then bounded production with the 1.5-times rollback rule and a declining review rate. Then the remaining live tests in order: confirmation calls, wording variants, pre-announce text, delay by source. Callback-only hours and reactivation open only on their stated conditions. | The economics stop after 500 dials or 30 verified outcomes |

Day 30 is a checkpoint, not the end of the canary. The catalog has no outbound answer rate from which to forecast when 300 person-answered calls will arrive, and no result reported at day 30 supports a causal or savings claim.