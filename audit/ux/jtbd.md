# Jobs to be done: the kit's end user

**Who:** a small business owner who got this kit from a friend. He wants Retell AI voice agents to call people
for him. He runs OpenAI Codex as his coding agent. He is fine with a terminal and JSON. He is not a developer or a
lawyer. Nothing in this file is legal advice.

**Situation:** he works alone or with a few staff. Calls take hours he does not have. People who asked to hear
from him wait too long, and customers forget appointments. A competitor's "AI caller" promises speed. He also
knows a bad call can cost money per call and can make a customer angry.

## Core jobs

| # | Job statement | Success feels like | Anxieties |
|---|---|---|---|
| J1 | When customers have appointments this week, I want each one to get a short reminder call, so I can stop losing slots to no-shows. | No-shows drop. Nobody complains about the calls. He spends no time on them. | "Will it call at 6 a.m.?" "Will it call the same person five times?" "Will it call someone who said stop?" |
| J2 | When someone fills in my form and asks for a call, I want an agent to call them back fast, so I can talk to them while they still care. | Leads hear back the same day. The call sounds honest. He gets a clear note of who wants a meeting. | "Is a form fill enough consent for an AI call?" "What if the agent says something I never approved?" |
| J3 | When I change what the agent says or who it calls, I want to know the change is still safe, so I can try ideas without risking a fine. | A change is a small edit. A check tells him yes or no, in plain words, before any real call. | "I do not know which edits are dangerous." "Did my agent quietly loosen a rule?" |
| J4 | When something goes wrong on a call, I want to stop every call at once and see what happened, so I can fix it before it hurts more people. | One command stops calls. A report lists who was called, what went wrong, and who opted out. | "Calls already in Retell's queue keep going." "I will not notice in time." |
| J5 | When I hand work to my coding agent, I want it to prepare everything but never dial, so I can stay the only person who decides a real call happens. | He types y and the calls go. Without his y, nothing reaches a real person. | "Can Codex dial or send by mistake?" "Did I set up the key right?" |

**Dimensions.** Functional: calls get placed, at the right time, to the right people. Emotional: he feels in
control, not exposed. Social: his customers see a respectful, honest business, not a robocaller.

**What he hires today instead:** making the calls himself, a receptionist, text reminders, or doing nothing.
"Doing nothing" wins when the setup feels risky. So the kit must lower anxiety (J3, J4, J5), not add features.

**Big hire vs. little hire.** The big hire is the first batch. Counsel review and launch gates make it slow, and
that is on purpose. The little hire is each week's batch. It must be a short routine: build, check, dry-run, y.

## How the jobs shape the policy catalog

- J1 and J2 need only two purposes. So `allowed_purposes` keeps two, and adding one is a deliberate act.
- J1 conflicts with `max_attempts_30d = 3` for customers who book every week. The catalog says so. Only counsel
  can loosen it.
- J2 is the riskiest job. A discovery call is probably `marketing`. That needs written consent that covers AI
  voice. The catalog asks him about his form wording, not about TCPA theory.
- J3 is why every policy shows a floor and the check that enforces it. He can always make a rule stricter.
  To make it looser, he needs a counsel confirmation with a reference.
- J4 and J5 are why the approval group has no "off" switch for the y/N prompt, the scoped key, or the kill switch.

## What to cut or hide from him (YAGNI)

**Hide (advanced; the tools read them, but he never needs to set them for J1-J5):**
- `allowed_states`, `accepted_state_sources`: only useful after counsel gives state-by-state advice.
- `require_reason`: no job needs a per-row reason id.
- `max_consent_age_days`: off by default. Show it only if he calls leads that are months old (a J2 variant).
- `allowed_country_codes`: off by default. Mention it once in setup, because calls outside the US need counsel.
- `default_purpose` (read by `audit-calls.mjs`): an audit fallback. Only the maintainer needs it.

**Setup, not policy (ask once, then never show again):** `retell.agent_id`, `retell.agent_version`,
`retell.from_number`, the scoped Retell key, and the deny rules in `.codex/config.toml`.

**Cut from his view:** the `provenance` tag vocabulary (`pilot-default`, `table-addition`, `law`). Show one
question instead: "Has a lawyer confirmed this value in writing? Give the reference." Also cut
`DIALER_CONFIRM=yes` from his docs. It exists for unattended runs, and the standing dialer is off (REPO-005).

**No new policies.** No job above needs a knob the kit lacks. The catalog adds no new keys.
