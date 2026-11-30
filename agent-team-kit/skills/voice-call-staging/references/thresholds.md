# Thresholds and their sources

Each policy value, its floor, its default and what it causes is in `agent-team-kit/policies/POLICIES.md`. This
file explains only one thing: how the tools treat the source of each value.

## The source of each value
Every value in `voice/voice-config.json` has a `provenance` entry. The entry says where the value came from, so
that nobody, human or agent, mistakes a guess for a rule.

```json
"provenance": {
  "window": { "source": "counsel-confirmed", "ref": "Counsel letter 2026-12-02 §2 (TX, OK)" },
  "max_attempts_30d": { "source": "pilot-default", "ref": "kit v2 house rule" }
}
```

| `source` | Means | Counts as confirmed? |
|---|---|---|
| `counsel-confirmed` | A licensed lawyer confirmed this value for your calls in writing. `ref` names that confirmation | **Yes** (with a `ref`) |
| `law` | A pointer to a statute or rule. An agent can write this on anything, so it proves nothing by itself | No |
| `pilot-default` | A conservative kit default | No |
| `owner-set` | You changed this value with `setup.mjs`; a lawyer has not confirmed the new value yet | No |
| `table-addition` | A number from a simulated round table, with no evidence behind it | No |

The owner does not need these tag names. For each value, the owner answers one question: has a lawyer confirmed
this value in writing, and what is the reference?

## What the tools do with the source
1. **Staging** (`check-call-batch.mjs`) prints the source of every rule in force. A value looser than the floor
   without `counsel-confirmed` is a config error (exit 2). Nothing can widen the calling window past 08:00-21:00
   in the callee's local time.
2. **Dispatch** (`dispatch-batch.mjs`) refuses until every rule in force is `counsel-confirmed` with a `ref`.
3. **Any rule change voids the lawyer's review.** The counsel-review launch gate records a hash of
   `voice-config.json`. If the file changes, dispatch refuses until the lawyer reviews it again.
4. **Agents never edit `provenance`.** It belongs to the owner.

## Numbers that are not rules
The v3 round table proposed many more numbers (opt-out-rate pauses, interruption limits, canary sizes). All are
`table-addition`. Add one only when you need it. Tag it, and either get a lawyer to confirm it or treat it as a
number to watch, not a gate.
