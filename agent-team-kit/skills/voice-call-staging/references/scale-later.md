# Scale later: what the kit deliberately leaves out of a solo pilot

The round-table blueprint (`reference/voice-blueprint/blueprint.md`) was written for a team running a
production speed-to-lead dialer. Most of it over-builds a one-person pilot, and gates that don't get used stop
protecting anyone. The v3 merge round table cut these items to here, with what replaces each. Bring one back
when a reopen trigger fires — restore **that one item**, not the whole blueprint.

**Reopen triggers:** you add staff, a second campaign or state set, or go past about 30 dials a day; you enable
the standing dialer; or a zero-tolerance event happens that a cut item would have caught.

| Blueprint item | Replaced in v3 by |
|---|---|
| Per-state end-of-turn waits; 300- and 1,000-trial paused-utterance suites | Long end-of-turn wait everywhere; only an explicit yes advances a consent or commit step |
| Media-server-timer opening, two 2.0 s clocks, P95 calibration | A static first message with no model in its path, linted by `G3-opening-lint` |
| Voicemail-detection measurement program | Detection on, hang up silently on a machine; one "voicemail answers" test on your own box |
| Agent-channel-only recording, egress tap, jitter evidence | `opening.recording_mode` + `G3-recording-matches-disclosure` |
| Two-platform acceptance test against eight must-haves | One vendor checklist (below). If no vendor passes, voice doesn't launch |
| Staffed-transfer presence before every dial | v2 house rule 5: a callback is an owned task with a due time; dial only in hours you'll answer |
| Four volume ceilings with named owners | `dispatch.max_dials_per_run` and your vendor's spend cap |
| Cross-channel reserve-then-dial budget | v2's 1 per 24h and 3 per 30 days, by phone and `contact_id`; the dispatcher reserves before dialing |
| 20 and 5 phone-audio runs per scenario; LLM-judge calibration | 3+ reviewed test calls per agent version over a fixed set; **no LLM judge decides any gate** |
| The stop table's rate thresholds, canary checkpoints, economics stop | Zero-tolerance halt only: any dial to a revoked/DNC number, a human claim, a missed disclosure or an out-of-window dial stops dispatch (`voice/KILL`) |
| Carrier-propagated correlation IDs, pinned-manifest release CI | The dispatcher's `correlation_id` + script and config hashes in the approval |
| Signed-webhook dead-letter queue, P99 suppression latency | End-state review and same-day opt-out → DNC; the next batch fails if it isn't done |
| Lead tiering, scoring sign-off, pre-announce text | Removed (each adds a surface) |
| Five-test live sequence | The holdout only (`pilot-design.md`) |

## Vendor checklist (one page, before choosing a platform)
- A static first message played verbatim, with no model in its path.
- Recording, transcript storage and analysis can be turned off, including the vendor's own logs; a retention
  or DPA document; a deletion API.
- Keypad (DTMF) input captured while the first message plays.
- Machine detection that can hang up without speaking.
- A read-only export of the agent configuration, so its hash can go in the approval.
- Signed webhooks.
- API keys or roles that can't dial or publish, for agent sessions, and a separate key for the owner's dialer.
- Test calls restricted to verified numbers, if available.
