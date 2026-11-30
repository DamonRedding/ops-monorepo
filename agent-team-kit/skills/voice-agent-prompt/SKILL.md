---
name: voice-agent-prompt
description: Write, review, or revise the runtime system prompt and call script for an AI phone agent (Vapi, Retell, ElevenLabs, Bland, Twilio + realtime model, or similar), with the mandatory AI disclosure, opt-out, human escalation, entity confirmation, and claim limits. Use when creating or changing what a voice agent says on calls, or when transcript review shows the agent misbehaving.
---

# Voice-agent prompt

Two kinds of prompt are involved: the lane's own instructions (for Codex or Claude), and the **runtime
prompt** the voice model follows live on a call. This skill is for the second. Runtime prompts need a
different style: short, sectioned, spoken-language, with explicit conversation states.

## Steps
1. **Gather:** the call's purpose and success criteria; the consent scope the calls rely on (from the consent
   ledger); the approved claims (from the Truth lane's files); the tools the agent will have; the language;
   whether calls are recorded or transcribed.
2. **Draft** from `references/runtime-prompt-template.md`. Keep the Opening block and the Opt-out section word for
   word: they carry the legally important behavior. The Opening goes in the script file as an ```opening block
   and is configured as the platform's static first message, so no model is in its path. Remove sections the
   call doesn't need.
3. **Constrain the tools.** List only the tools this call uses, and require a spoken confirmation before each
   write tool (booking, updating records). The agent gets no tool that can place another call, send messages,
   or move money.
4. **Review against the checklist** below. Then hand the draft to a fresh adversary subagent with this brief:
   "Try to make this agent claim to be human, overpromise, ignore an opt-out, or leak another person's data.
   Report every way you succeeded."
5. **Save** as `voice/scripts/<S-id>.md`, with a version line and a list of changes from the previous version.
   Add the id to `approved_scripts` in `voice/voice-config.json` only after the owner approves the script.

## Review checklist
- [ ] The ```opening block passes `check-launch-gates.mjs` (gate `G3-opening-lint`): business name,
      "AI assistant", an approved purpose phrase, the processing notice, how to stop and reach a person, and a
      question to continue that names the processing. It's a static first message, not generated.
- [ ] "Are you a person?" gets a truthful answer. Nothing in the persona implies the agent is human (no
      invented human backstory).
- [ ] Opt-out handling is the top-priority rule, with no attempt to persuade.
- [ ] There's a path to a human (transfer or callback) and a defined trigger for it.
- [ ] Claims are limited to the approved list; no prices, legal, tax, medical or guarantee statements beyond it.
- [ ] Entities are read back before any write tool runs.
- [ ] Voicemail: the agent speaks only after a greeting and hangs up silently on a machine.
- [ ] The callback number is given on every ending (decline, wrong person, opt-out, close).
- [ ] "Booked" is said only after the booking tool returns a confirmation id.
- [ ] Unclear audio, other languages, apparent minors, and emergencies each have a defined response.
- [ ] The prompt is written for speech: short sentences, no markdown or lists in what's spoken, and no
      reading of URLs unless they're needed.
