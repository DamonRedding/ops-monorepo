# Lawyer's review of your calling rules

*You fill this in from your lawyer's written confirmation. Keep their letter or email somewhere private; this file
records only that the review happened and what it covered. Replace each {{...}} with the real detail.
`check-launch-gates.mjs` refuses a reviewer that looks like an AI agent or a role, and refuses this review once
`voice/voice-config.json` changes (its fingerprint, the sha256, no longer matches).*

**Only a real lawyer counts.** An AI agent, or an agent playing a "lawyer" or "compliance" role, is never a lawyer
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
