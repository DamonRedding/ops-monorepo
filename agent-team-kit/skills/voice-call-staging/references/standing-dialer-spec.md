# Standing-approval dialer: specification only — DISABLED

**Status: not built, not enabled. No code for this ships in the kit.** Enabling it would replace v2's
per-batch owner approval with a standing approval, which weakens a v2 safety gate. That is the owner's decision
(see merge/decisions.md MERGE-008), taken with counsel, and not something any lane may start.

## Why it exists at all
Speed-to-lead: calling a form lead within minutes, which per-batch approval can't do. The simulated round
tables rated the evidence for speed-to-lead weak (the "21x / 100x" figures cite no study), so the default is
scheduled micro-batches through `dispatch-batch.mjs`, plus a human call from the owner when a lead is hot.

## The minimum it would have to meet if the owner ever enables it
- Runs outside every agent session (a deployed service), and is the only holder of the dialing credential.
- Imports `check-call-batch.mjs`'s `checkBatch` and the dispatcher's per-row checks; reimplements nothing;
  fails closed on any error.
- A standing approval signed by the owner scopes: campaign, purposes, script hashes, agent-config hash,
  `voice-config.json` hash, state allowlist, daily dial cap, daily spend cap; it expires within 7 days.
- Every launch gate READY, with counsel's written review covering the dialer's own scope.
- Kill switch checked before every dial; a kill-switch test recorded within the last 24 hours.
- An evidence row written before each dial (reserve, then dial), and outcomes polled to the end state.
- Agents can't write the approval or reach the key.

## Conformance tests it would have to pass (write them when, and only when, it's built)
Revocation between approval and dial blocks the dial · kill switch mid-run stops the next dial · a config or
agent-config hash change refuses · a backdated `scheduled_at` fails · an opt-out end state blocks the next
attempt · the daily caps hold under a crash-and-restart · a lead outside the state allowlist is never dialed.
