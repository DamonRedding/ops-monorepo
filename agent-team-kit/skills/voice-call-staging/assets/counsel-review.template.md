# Counsel review — {{SCOPE_SHORT}}

*Filled in by the owner from licensed counsel's written confirmation. Keep counsel's letter or email with it
(in a private location if it's privileged; this file records only that the review happened and what it
covered). `check-launch-gates.mjs` refuses a reviewer that looks like a simulated seat, an agent or a model,
and refuses the review once `voice/voice-config.json` changes (hash mismatch).*

**What this is not:** a debate or round table among agents (the `lane-debate` skill, or the v3 round tables
behind this kit) may contain a simulated "counsel" or "compliance" seat. That is a model arguing a position. It is never counsel
and can never be entered here.

```counsel-review
reviewer: {{FULL_NAME_OF_LICENSED_ATTORNEY}}
bar_admission: {{JURISDICTION_AND_NUMBER}}
firm: {{FIRM}}
reviewed_at: {{ISO_DATE}}
voice_config_sha256: {{SHA256_OF_voice/voice-config.json}}
scope: {{PURPOSES, CALL TYPES, STATES/COUNTRIES, RECORDING/TRANSCRIPTION, SCRIPTS BY ID}}
```

## Questions counsel answered (link each to counsel's written answer)
- Consent standard and the exact form wording that captures it: {{answer}}
- Informational vs marketing classification for each purpose: {{answer}}
- Opening disclosure wording (and as a voicemail fragment, if the agent can reach voicemail): {{answer}}
- Recording and live transcription: which states, what notice, whether notice-and-continue suffices: {{answer}}
- Calling window, attempt limits and any state-specific limits: {{answer}}
- Retention periods for consent evidence and for call content: {{answer}}
- Vendor contracts: data use, model training, sub-processors, deletion: {{answer}}
