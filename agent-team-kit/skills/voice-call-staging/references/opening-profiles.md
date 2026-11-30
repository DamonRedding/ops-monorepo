# Opening profiles

The kit ships one opening, the **default**, and the launch gate `G3-opening-lint` enforces it. The two other
orders below came out of the simulated round tables. Each changes v2's compliance stance, so each is
**disabled** until the owner decides (merge/decisions.md MERGE-011) and counsel signs the exact wording.

## Default (enabled): v2's elements in v2's order, with additions only
1. "Hi, this is {{AGENT_NAME}}, an AI assistant calling for {{BUSINESS}} about {{PURPOSE_PHRASE}}."
   (`PURPOSE_PHRASE` comes from `opening.purpose_phrases`, an owner-approved list of non-sensitive phrases.)
2. The processing notice for `opening.recording_mode`: "This call is transcribed." / "This call is recorded."
3. "You can say stop at any time, or ask for a person." (Add "or press 9" only once a test call shows keypad
   opt-out works during the opening.)
4. "Is it OK to continue, with this call being transcribed?"

Only an explicit yes continues. Silence, "what?", "who is this?" or anything unclear ends the call politely
with the callback number.

## Merged order (DISABLED: owner decision 2)
Business → "automated AI assistant" → a generic reason ("about a request you made") → the processing notice →
stop / person → "Is this {{FIRST_NAME}}?" → only after an explicit yes: the specific purpose and the question
to continue. *Why it's tempting:* it tells a wrong person less. *Why it's disabled:* it moves the purpose out of
the first sentence (v2 house rule 2) and lengthens what's processed before consent. The round table voted 2-1
to hold it (the adopter seat wanted it as the long-run default).

## Blueprint block one as written (DISABLED: owner decision 3; the table recommends against)
Drops the question to continue and treats "don't record me" as changing nothing because storage is off. That
replaces v2's "continue only with consent". If ever adopted it needs, at least: storage provably off (a test call
then vendor-API queries showing no recording, transcript or analysis), the transcription notice still in the
first block, only counsel-confirmed one-party-consent states with known location, counsel's signature on the
exact wording, the question to continue asked after right-party confirmation, and keypad opt-out proven.
