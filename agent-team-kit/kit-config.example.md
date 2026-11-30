# kit-config.md — EXAMPLE (fictional project)

> This example shows the shape of a filled-in config. "Tidewater" is invented. Replace everything.

## Project
- **Name:** Tidewater · **Repo:** `sam/tidewater` · **Agent tool:** Codex (CLI + app) · **Voice platform:** Retell AI (hosted MCP)
- **One line:** Scheduling and client reminders for independent dog groomers (1–3 person shops).
- **Stage:** working prototype, 0 paying users, 4 groomers testing it for free.
- **Owner:** Sam (solo, about 15 hours a week). Only Sam sends, dials, publishes, deploys, signs, and spends money.
- **Stack:** TypeScript, Next.js, Postgres, Stripe (test mode), a voice-agent platform with an MCP server.

## Lanes
| Lane | Type | Slug | Prefix | Route label | Why it exists |
|---|---|---|---|---|---|
| **Harbor** | Truth | `harbor` | `HARBOR` | `route:harbor` | Owns who we serve and what we build next |
| **Keel** | Build | `keel` | `KEEL` | `route:keel` | The only lane that commits code |
| **Sounding** | Verify | `sounding` | `SOUND` | `route:sounding` | Tests what shipped against ACs and groomers' real jobs |
| **Bell** | Voice | `bell` | `BELL` | `route:bell` | AI phone agent for discovery calls with groomers who booked one. Different system of record (voice platform + consent ledger), and the highest-risk channel |

*Not chosen:* **Edge** (onboarding is 2 screens; Harbor owns it for now; revisit at launch). **Outward** (Bell
covers outreach for now; Sam sends any emails by hand). **Side** (no second beneficiary).

## Truth files (owned by Harbor; read-only for the other lanes)
`audit/harbor/personas.md` · `audit/harbor/positioning.md` · `audit/harbor/domain-evidence.md`

## Per lane (abridged; Bell shown in full)

### Harbor (Truth)
Mission: turn what we know about groomers into ranked, atomic, testable issues. Success: issues Keel builds
without questions. Not: the number of issues. Axes: fit to "fewer no-shows" × friction today. R1:
`domain-evidence.md`. R2: an adversary review on anything about reminders or consent.

### Keel (Build)
Mission: ship Harbor's issues meeting their ACs, CI green. Invariants: no live Stripe keys (enforced by: keys
only in Sam's env, and CI fails if `sk_live` appears in the repo). Validation: unit tests, typecheck, lint, E2E
smoke.

### Sounding (Verify)
Mission: reproduce and route what's broken or confusing. Routing: bug → `route:keel`; spec/UX → `route:harbor`.

### Bell (Voice)
- **Mission:** hold short discovery calls with groomers who asked for one, and bring what we learn back to Harbor.
- **Success:** booked, completed conversations, and lessons routed to Harbor. **Not:** calls placed.
- **Premises:** calls go only to people who filled in the "book a call" form (consent text v3, which covers AI
  voice); the purpose is `discovery-call` (marketing, so written consent); English only; US only.
- **Write surfaces:** `audit/bell/**`, `voice/**` (except adding consent), unpublished agent drafts on the voice
  platform, CRM notes.
- **Invariants:**
  1. *No dialing contacts.* Why: a call can't be taken back, and penalties are per call. Enforced by: lane sessions
     use a Retell key with Call = No Access, so Retell refuses every call they try; the dialing key lives only in
     Sam's password manager and reaches only the dispatch command; test calls only via `codex --profile
     voice-test`, with a prompt on every call.
  2. *Every batch passes `check-call-batch.mjs`.* Why: consent, DNC, hours and attempt limits are mechanical,
     so a machine should check them. Enforced by: Sam dispatches only with `dispatch-batch.mjs`, which refuses if
     the DNC list lost a number or the batch's consent rows changed, re-checks every row at dial time, and asks
     Sam to type y before dialing.
  3. *Disclosure in the first sentence; never claim to be human.* Why: honesty, the EU AI Act, and state laws
     (UT, ME); the FCC has proposed the same. Enforced by: the script checklist, the adversary review, and the
     transcript review.
- **Ask first:** new purposes, states or countries; recording; any consent-wording change; publishing an agent.
- **Axes:** fit × likelihood the call happens. **Validation:** validator passes; 3+ test calls reviewed per agent version.
- **Roster:** voice-lead · script-author · transcript-reviewer (parallel) · held: compliance-researcher (trigger: a new state or purpose).
- **Failure mode:** treating call volume as progress; editing data so a batch passes.

## voice-config.json (first draft; every value tagged `pilot-default` until counsel confirms it)
`{"window":{"start":"09:00","end":"20:00"},"max_attempts_24h":1,"max_attempts_30d":3,"written_consent_required_for":["marketing"],"allowed_purposes":["discovery-call"],"approved_scripts":[]}`

## Tool registry (draft)
| Capability | Tool | Tier | Lanes |
|---|---|---|---|
| Issues | `gh` | R1 | all |
| CRM read / notes | crm MCP: `search_people`, `create_note` | R0 / R1 | Harbor, Bell |
| Voice: edit draft agent | voice MCP: `update_agent_draft` | R1 | Bell |
| Voice: read transcripts | voice MCP: `get_call_transcript` | R0 | Bell, Harbor |
| Voice: test call to an approved number | voice MCP: `create_test_call` (voice-test profile only) | R2 gated | Bell |
| Voice: call a contact / publish / campaign | voice MCP | **R3: disabled** | Sam only |
| Payments | Stripe | **R3: disabled** | Sam only |

## Labels
`route:harbor` `route:keel` `route:sounding` `route:bell` · `signal:market` · `priority:p0..p2` · `size:S/M/L` · `persona:owner-groomer`

## Domain invariants (AGENTS.md)
1. No live payment keys in any agent session, because test mode is the safety net for a solo developer.
2. No client card data stored, because Stripe holds it; we keep only Stripe ids.
3. Personal data from `voice/` stays in `voice/`; everywhere else, refer to people by `contact_id`.

## Needs counsel before the first real batch
Consent text v3 wording · marketing vs informational classification · recording and transcription (all-party states) · voicemail policy.

## Objections still standing (recorded dissent)
- *Four lanes may be too many for 15 hours a week.* Held anyway, because Bell stays parked until Harbor's
  first wave lands, and Sounding can share a session with Keel early on.

## Launch order
1. Bootstrap (prompt 01) → merge. 2. Harbor. 3. Keel after Harbor's wave 1. 4. Sounding after Keel's first
merges. 5. Bell after counsel signs off on the consent wording.
