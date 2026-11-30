# Fidelity audit of the first voice round table

The first round table (`reference/voice-blueprint/`) ended with 51 fidelity flags (places a seat said the draft
overstated or misattributed the evidence) and 13 blockers, and nobody had checked whether the final blueprint
resolved them. This audit did.

## Method
1. The 64 items were extracted from the round table's own run journal.
2. Four independent auditors (16 items each), with no part in the blueprint, judged each item against the source
   catalog (`reference/voice-blueprint/sources.psv`) and the final blueprint, and proposed an exact fix for any
   that were valid and unresolved. A completeness critic then checked for missing ids and re-examined the
   verdicts most likely to be wrong.
3. The first pass cited checkable blueprint text for only some items, so the 14 items without a
   quote a script could find were re-run with a mandatory verbatim quote.
4. A script confirmed each quote appears verbatim in the blueprint.

## Result
- **64 of 64** criticisms were valid; **64 of 64** are resolved in the final blueprint; no fixes were needed.
- **55 of 64** verdicts rest on a quote the script found verbatim in the blueprint. 9 rest on an
  auditor's paraphrase of where the fix is (listed below as "no"). These are the ones to spot-check if you rely on them.
- What this does **not** prove: that each quoted passage really resolves its flag. That remains the auditors'
  judgment. And the blueprint's seats are simulated: "resolved" means internally consistent with the catalog,
  not correct.

| id | kind | criticism (abridged) | valid | resolved | quote verified |
|---|---|---|---|---|---|
| F01 | fidelity | The row says 85% of callers do not leave a voicemail and 69% of missed business calls get no callback within 48 hours. It describes people calling a business, a… | valid | resolved | yes |
| F02 | fidelity | The row gives 13.2% for AI against 5.0% for humans but never says 'largest'. The superlative belongs to 'Failed transfers are a major source of lost outcomes', … | valid | resolved | yes |
| F03 | fidelity | The row is about data keys: bind actions to tenant, provider call ID and request ID instead of the phone number. It says nothing about who answers or third-part… | valid | resolved | yes |
| F04 | fidelity | The range drops the row's highest figure (about $195 a month for 600 four-minute inbound calls, roughly $0.33 a call) and mixes inbound, outbound and a short si… | valid | resolved | yes |
| F05 | fidelity | The $500 figure comes from 'AI-voice calls fall under TCPA artificial or prerecorded voice rules'. The TSR row, which carries the two-second reading, cites no d… | valid | resolved | yes |
| F06 | fidelity | The same author's reading includes a 3% abandonment cap per campaign over 30 days and speaks of connection to a representative within two seconds of the greetin… | valid | resolved | no |
| F07 | fidelity | The row says only that the EU AI Act treats an appointment-confirmation agent differently from medical advice or candidate screening. It does not rank exposure,… | valid | resolved | yes |
| F08 | fidelity | The row says sync before each run and honor opt-outs immediately. The per-dial lookup is telephony's addition and should be marked as a table addition. | valid | resolved | yes |
| F09 | fidelity | The row does not state the provenance of the 1 s target. This is a seat's inference presented as a property of the row. | valid | resolved | yes |
| F10 | fidelity | No row says this. It is counsel's reading built on the TCPA row and should be marked as a counsel item, not stated as fact. | valid | resolved | yes |
| F11 | fidelity | Source prefix 025 appears on both sides (025.5 under A, 025.6 under B), so the sides are not fully independent. The count is right but should carry that note. | valid | resolved | yes |
| F12 | fidelity | Side B has four source prefixes and also includes builders using a cloned or branded voice without telling people. The ruling does not change, but the draft und… | valid | resolved | yes |
| F13 | fidelity | Garbled sentence that introduces a misspelled row name. Cite the exact name once and say it is a single vendor claim not relied on. | valid | resolved | yes |
| B14 | blocker | Seven counsel gates each need written confirmation 'for the specific campaign, states and vendors', but the draft names no campaign, state list, lead source or … | valid | resolved | no |
| B15 | blocker | The gate requires error and delay rates 'on a labeled sample of our own calls' before launch. There are no own calls before launch, so it cannot be met. | valid | resolved | yes |
| B16 | blocker | 'Booked in the system of record, later showed or qualified' is three different outcomes with no time window, so cost per verified outcome cannot be computed. Th… | valid | resolved | no |
| B17 | blocker | Both gates require thresholds that do not exist, so neither can be passed. The catalog has no baselines, so absolute rate thresholds would be invented. | valid | resolved | yes |
| F18 | fidelity | The row says a phone number is not a reliable identity key and that actions should be bound to tenant, provider call ID and request ID. It concerns data keying,… | valid | resolved | yes |
| F19 | fidelity | The $500 figure comes from 'AI-voice calls fall under TCPA artificial or prerecorded voice rules' and concerns consent. The abandonment row cites no damages fig… | valid | resolved | yes |
| F20 | fidelity | The row's reading is 'not connected to a representative within two seconds of the greeting', with a 3% per-campaign cap over 30 days, and says the application t… | valid | resolved | yes |
| F21 | fidelity | The row says 85% of callers leave no voicemail and 69% of missed business calls get no callback within 48 hours. It describes businesses not returning calls and… | valid | resolved | yes |
| F22 | fidelity | The row says only that under the EU AI Act a confirmation agent is treated differently from medical advice or candidate screening. It does not rank confirmation… | valid | resolved | yes |
| F23 | fidelity | Side A as written also puts any recording notice and the human route in the first sentence. The draft adopts A but moves those two elements into an open dispute… | valid | resolved | yes |
| F24 | fidelity | No row says this. The cited row is about billed minutes and a voicemail action, and 'Cap retries and switch channels instead of redialing' actually recommends l… | valid | resolved | yes |
| F25 | fidelity | The row covers a disabled-by-default switch and enabling conditions. The kill switch and its halt test are telephony's addition and should be marked as such. | valid | resolved | yes |
| F26 | fidelity | The outcome row lists a near-zero reply rate on 'one operator's first campaigns' without tying it to a named finding or to voice calls; 'reply rate' may describ… | valid | resolved | yes |
| F27 | fidelity | The row says voice-emotion inference triggers EU disclosure duties and is barred in workplace and education settings. It is not described as barred for sales or… | valid | resolved | yes |
| F28 | fidelity | Source prefix 025 appears on both sides, so the two counts are not fully independent. Minor, but the tally overstates the separation. | valid | resolved | yes |
| F29 | fidelity | Garbled sentence with a misspelled row name. Use the exact name once. | valid | resolved | yes |
| B30 | blocker | Speech-to-text runs from answer, for greeting detection, voicemail detection and right-party confirmation. The draft places the recording notice after right-par… | valid | resolved | yes |
| B31 | blocker | The draft's ruling A lists only business name and AI status in the fixed block, and the D1 lean reduces the human and opt-out route to an unspecified 'short' el… | valid | resolved | yes |
| B32 | blocker | The draft defers all thresholds to round two and frames them as rates. For my metrics a rate is the wrong form: exposure is per call, so one defect is the thres… | valid | resolved | yes |
| F33 | fidelity | The row says a phone number is not a reliable identity key and to bind actions to tenant, provider call ID and request ID. It is about record keys, single sourc… | valid | resolved | yes |
| F34 | fidelity | The row's reading is 'not connected to a representative within two seconds of the greeting', from one author, with application to AI voice not analysed. The dra… | valid | resolved | yes |
| F35 | fidelity | The $500 figure belongs to the TCPA consent row. The TSR row gives no dollar amount for abandonment. The lean attaches one row's damages to another row's duty. | valid | resolved | yes |
| F36 | fidelity | The row gives 13.2% for no slot but does not call it the largest. 'Failed transfers are a major source of lost outcomes', from the same source, calls failed tra… | valid | resolved | yes |
| F37 | fidelity | The row reports that 85% of callers leave no voicemail and 69% of missed business calls get no callback within 48 hours. It concerns inbound callers and busines… | valid | resolved | no |
| F38 | fidelity | The row says nothing about the deployments behind the target. This is the telephony seat's assertion and should be attributed to that seat. | valid | resolved | no |
| F39 | fidelity | The row does not say the agents were non-voice. That is inferred from the shared source prefix with 'Agents blend conflicting knowledge sources'. It should be l… | valid | resolved | yes |
| F40 | fidelity | The fallback row lists low confidence, tool timeout, repeated misunderstanding and dependency failure. The eligibility row lists existing clients, bounced email… | valid | resolved | yes |
| F41 | fidelity | The row says only that the EU AI Act treats an appointment-confirmation agent differently from medical advice or candidate screening. 'Lowest exposure' is the t… | valid | resolved | no |
| F42 | fidelity | Position A as written puts the recording notice and the human route in the first sentence. Deferring the recording ask departs from the adopted side and should … | valid | resolved | yes |
| F43 | fidelity | Neither statement is in the cited rows, and the catalog has nothing on callbacks being the common outbound case. Both are unmarked table additions. The row's 'L… | valid | resolved | yes |
| F44 | fidelity | The row says 'Numeracle reports' 69%. It does not describe a survey method or call Numeracle a vendor. Keep it as an attributed, unaudited report. | valid | resolved | yes |
| B45 | blocker | 'A call with no disclosure-complete event is a defect that blocks the run' has no denominator. No-answer, voicemail, immediate hang-up, wrong party and a correc… | valid | resolved | yes |
| B46 | blocker | The gate requires thresholds to exist before the canary and the draft says none exist. As written the pilot cannot start. My seat's proposal follows; every valu… | valid | resolved | yes |
| B47 | blocker | No run count, no pass definition, no statement of which checks are deterministic. 'Zero over repeated runs' cannot be checked or failed. | valid | resolved | yes |
| F48 | fidelity | The row is about system keys: do not use the phone number as an identity key; bind actions to tenant, provider call ID and request ID. It says nothing about who… | valid | resolved | yes |
| F49 | fidelity | The row reports that callers who miss a business mostly leave no voicemail and that most missed business calls get no callback within 48 hours. It gives no evid… | valid | resolved | yes |
| F50 | fidelity | The row gives 13.2% for no slot and does not rank it. "Failed transfers are a major source of lost outcomes" calls failed transfers the AI's largest single loss… | valid | resolved | yes |
| F51 | fidelity | The row does not say what kind of deployments its target came from. The provenance statement is not in the file and should be removed or marked as the table's a… | valid | resolved | yes |
| F52 | fidelity | The row says to sync lists before each run and honour opt-outs immediately. The per-dial lookup and the refusal behaviour are table additions and should be mark… | valid | resolved | yes |
| F53 | fidelity | The row says to poll status until the call ends. Using the terminal event as the trigger is an amendment, not the row. The row's definition of answered also nee… | valid | resolved | yes |
| F54 | fidelity | The row's reading is 'not connected to a representative within two seconds of the greeting'. It does not measure from answer, and it does not say an AI voice co… | valid | resolved | no |
| F55 | fidelity | Neither row states the agent was non-voice. That is inferred from the shared source prefix with "Agents blend conflicting knowledge sources", which does say so.… | valid | resolved | yes |
| F56 | fidelity | This row and "Longer end-of-turn wait reduced interruptions" come from the same single source, so one cannot corroborate the other. The row reports an observati… | valid | resolved | yes |
| F57 | fidelity | That row covers end-call function, maximum duration and silence timeout. The spend ceiling comes from "Throttle dialing with daily caps, spend ceilings and stag… | valid | resolved | yes |
| F58 | fidelity | The row describes a separate outbound product enabled after listed controls are in place. The kill switch, its timing and the per-jurisdiction switch are not in… | valid | resolved | yes |
| F59 | fidelity | The row explicitly says to log both audio channels from day one. The draft's two-tier tracing departs from the row; the departure is explained under operating r… | valid | resolved | yes |
| F60 | fidelity | The row says to open with the concrete trigger and lists a state-specific event among its examples, which is not callee-supplied. The dial precondition and the … | valid | resolved | yes |
| F61 | fidelity | The row's ranges ($0.18-0.21 against $0.07-0.13) give anywhere from about 1.4 to 3 times. 'About twice' is a midpoint of one measurement; state the range. | valid | resolved | yes |
| B62 | blocker | The gate requires detection to be on, while the D5 lean says to turn it off if it adds dead air. It also does not forbid blocking mode, which is the mode that c… | valid | resolved | no |
| B63 | blocker | Not checkable. It merges two clocks (answer to callee speech, and greeting end to agent audio), names no value, no measurement point and no enforcing component.… | valid | resolved | no |
| B64 | blocker | As written the first callee who hangs up mid-sentence, opts out early or turns out to be a voicemail halts the canary. The gate would never let a pilot run past… | valid | resolved | yes |
