# Thresholds and their provenance

Every number and policy choice the validator enforces lives in `voice/voice-config.json`, and each one carries
a `provenance` entry saying where it came from. Neither kit v2's numbers nor the round table's are evidenced
for your use case. The point of the tag is that nobody, human or agent, can mistake a guess for a rule.

```json
"provenance": {
  "window": { "source": "counsel-confirmed", "ref": "Counsel letter 2026-12-02 §2 (TX, OK)" },
  "max_attempts_30d": { "source": "pilot-default", "ref": "kit v2 house rule" }
}
```

## The four tags
| `source` | Means | Counts as confirmed? |
|---|---|---|
| `law` | A pointer to the statute or rule the value comes from, e.g. 47 CFR 64.1200(c)(1). An agent can write this on anything, so it proves nothing by itself. | No |
| `counsel-confirmed` | Licensed counsel confirmed this value for your scope; `ref` names the written confirmation. | **Yes** (with a `ref`) |
| `pilot-default` | A kit house value (v2's 09:00-20:00, 1 per 24h, 3 per 30 days; v3's 31-day DNC sync age). Deliberately conservative. | No |
| `table-addition` | A number the simulated round table invented, with no evidence behind it. | No |

## What the machine does with them
1. **Staging** (`check-call-batch.mjs`): prints the provenance of every rule in force; a value looser than
   v2's floor without `counsel-confirmed` is a config error (exit 2); nothing can widen the window past
   08:00-21:00 callee-local.
2. **Dispatch** (`dispatch-batch.mjs`, and the launch gate `G2-thresholds-confirmed`): refuses until every rule
   in force is `counsel-confirmed` with a `ref`, and refuses if counsel's review covered a different
   `voice-config.json` (hash). So changing any rule means a fresh review.
3. **Agents never edit `provenance`.** In Claude Code the file is write-denied; elsewhere the hash checks catch it.

## Values in v3 and where they came from
| Key | Default | Source |
|---|---|---|
| `window` | 09:00-20:00 callee-local | kit v2 (stricter than the federal 08:00-21:00 solicitation window; some states are narrower) |
| `max_attempts_24h` / `max_attempts_30d` | 1 / 3 | kit v2 |
| `written_consent_required_for` | `["marketing"]` | kit v2 reading of the TCPA |
| `dnc_max_age_days` | 31 | v3 (a candidate rule for counsel: the telemarketing registry-access requirement; unverified) |
| `dispatch.max_dials_per_run` | 25 | v3 pilot-default (an operational cap, not a legal one) |
| approval window | at most 24 hours | v3 (the round table proposed 4 hours; see merge/decisions.md MERGE-010) |
| `holdout_share`, sample size | set by you | `pilot-design.md`; the label DESCRIPTIVE/POWERED is computed |

The round table's blueprint (`reference/voice-blueprint/blueprint.md`) has dozens more numbers (opt-out-rate
pauses, interruption limits, canary sizes). They're all `table-addition`. Bring one in only when you need it,
tag it, and get it confirmed or treat it as a watch number, not a gate.
