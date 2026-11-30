# Your calling policies

Generated from `agent-team-kit/policies/catalog.json` by `node agent-team-kit/scripts/setup.mjs --explain`. Do not edit by hand.

To change a policy, run `node agent-team-kit/scripts/setup.mjs` and follow the prompts. Every policy starts at the safe default.
Setup can make a rule stricter. Making one looser than its limit needs your lawyer's written confirmation.

Nothing here is legal advice. Where a policy points to a law, confirm it with a lawyer.

## Who gets called

### `allowed_purposes`

**Why will your agent call people? Pick from the list. Each purpose must match what people agreed to.**

- **Safe default:** `discovery-call, appointment-reminder`
- **What it does:** A batch row with a purpose that is not on this list fails the check.
- **Over weeks:** If you add a purpose, your old consent rows do not cover it. Those rows fail until people agree to the new purpose. This is on purpose.
- **For your customers, reputation, legal exposure and trust:** People get only the kinds of calls they asked for. A purpose about health, debt or legal trouble reveals private facts when someone else answers the phone. The kit treats those as out of scope until a lawyer reviews them. Confirm with a lawyer before you add any purpose.
- **Why this default:** Your two jobs (reminders and call-backs to people who asked) need exactly these two purposes.
- **Protects:** The people you call; you, from calls outside what people agreed to.
- **Limit:** No purpose about health, debt collection, legal trouble, politics, minors or emergency lines without a lawyer's review.
- **Checked by:** check-call-batch.mjs (purpose not in allowed_purposes; consent must list the purpose). The sensitive-purpose rule is not enforced in code; you and your lawyer enforce it.

### `voice/dnc.txt`

**Where does your do-not-call list come from, and who adds people who say stop?**

- **Safe default:** `Setup creates it empty, marked not synced, so no marketing call passes until you replace it with your real list and its sync date. Numbers are only ever added.`
- **Where:** voice/dnc.txt (a list, not a config value)
- **What it does:** Any number on the list fails the check. A missing file is an error, not an empty list.
- **Over weeks:** The list grows. If anyone rebuilds it from scratch and a number goes missing, the dialer refuses to dial until the number is back.
- **For your customers, reputation, legal exposure and trust:** A person who said stop never hears from your agent again. A call to a number on a do-not-call list can carry a penalty per call (confirm the amount with a lawyer).
- **Why this default:** Fail closed: no list means no calls.
- **Protects:** People who opted out; you, from repeat-call complaints.
- **Limit:** The file must exist, must carry a sync date, and may only grow.
- **Checked by:** check-call-batch.mjs (on DNC list; no '# synced' line); dispatch-batch.mjs dncDropped() (a number went missing).

### `dnc_max_age_days`

**How many days old can your do-not-call list be before a marketing call is blocked? Keep 31 or fewer.**

- **Safe default:** `31`
- **What it does:** If the list's '# synced' date is older than this, every marketing row fails. Reminder (informational) rows are not blocked by age.
- **Over weeks:** You must refresh the list at least once a month, or discovery calls stop. Reminders keep going.
- **For your customers, reputation, legal exposure and trust:** Someone who joined the national registry last week is not called. A candidate rule for your lawyer is the 31-day registry-access requirement (16 CFR 310.4(b)(3)(iv)); the kit has not verified it.
- **Why this default:** 31 days matches the candidate federal rule. Smaller is stricter and always allowed.
- **Protects:** People on do-not-call registries.
- **Limit:** Values above 31 are a config error unless a lawyer confirmed them in writing.
- **Checked by:** check-call-batch.mjs (floorProblems; per-row DNC age check, marketing rows only).

### `voice/test-numbers.txt`

**Which phone numbers may your agent call for tests? List only phones that you or your staff own.**

- **Safe default:** `Empty. Setup creates the file with no numbers; you add phones you own.`
- **Where:** voice/test-numbers.txt
- **What it does:** Test calls may go only to these numbers. A test number in a real batch fails.
- **Over weeks:** You test each new script version here first, before any customer hears it.
- **For your customers, reputation, legal exposure and trust:** A broken script reaches you, not a customer. Never list a customer's number as a test number: that would skip consent checks for them.
- **Why this default:** No test number is safe until you add one you own.
- **Protects:** Your customers, from untested scripts.
- **Limit:** A test number can never appear in a real batch.
- **Checked by:** check-call-batch.mjs (approved test number in a real batch); audit-calls.mjs --test-numbers.

## When they get called

### `window`

**What hours may your agent call, in the time zone of the person called? Keep it inside 09:00 to 20:00.**

- **Safe default:** `09:00-20:00`
- **What it does:** A row scheduled outside the window fails. The dialer also checks the window at the moment of each dial.
- **Over weeks:** A narrower window means fewer rows pass each run. The time zone in each row decides the local hour, so a wrong time zone in your CRM calls someone at the wrong hour.
- **For your customers, reputation, legal exposure and trust:** Nobody gets a call at dinner or at night. 09:00-20:00 is stricter than the 8 a.m. to 9 p.m. federal solicitation window (47 CFR 64.1200(c)(1)). Some states are narrower; confirm with a lawyer.
- **Why this default:** A kit house rule, stricter than the federal window. Narrower is always allowed.
- **Protects:** The people you call.
- **Limit:** Nothing can go outside 08:00-21:00, even with a lawyer's confirmation. Wider than 09:00-20:00 needs a lawyer's written confirmation.
- **Note:** The end time is not included: a call at 20:00 fails.
- **Checked by:** check-call-batch.mjs (floor; per-row scheduled time); dispatch-batch.mjs (re-check at dial time); audit-calls.mjs (after the call).

### `max_attempts_24h`

**How many times may your agent call the same number in 24 hours? The safe value is 1.**

- **Safe default:** `1`
- **What it does:** A row fails if the number already got this many calls in the 24 hours before the scheduled time. Unanswered calls count.
- **Over weeks:** A reminder and a discovery call to the same person share this limit. If you call to remind, you cannot call again that day.
- **For your customers, reputation, legal exposure and trust:** Nobody feels chased. Repeat calls are the most common reason people report a caller. This is a kit house rule, not a quote of the law.
- **Why this default:** A kit house rule: one call a day is enough to reach someone without chasing them.
- **Protects:** The people you call; your reputation.
- **Limit:** Values above 1 are a config error unless a lawyer confirmed them in writing.
- **Note:** 0 blocks every call, because every number already has 0 or more attempts.
- **Checked by:** check-call-batch.mjs (floor; attempt count); dispatch-batch.mjs (re-check at dial time); audit-calls.mjs.

### `max_attempts_30d`

**How many times may your agent call the same number in 30 days? The safe value is 3.**

- **Safe default:** `3`
- **What it does:** A row fails if the number already got this many calls in the 30 days before the scheduled time. Unanswered calls count.
- **Over weeks:** A customer who books every week needs 4 or 5 reminders a month. Once the limit is reached, the next reminder fails. To call them more often, a lawyer must confirm a higher number, or you remind them by another channel.
- **For your customers, reputation, legal exposure and trust:** A lead who never answers gets at most 3 tries a month, then rest. This is a kit house rule; confirm with a lawyer before you raise it.
- **Why this default:** A kit house rule: a few tries a month, then rest.
- **Protects:** The people you call; your reputation.
- **Limit:** Values above 3 are a config error unless a lawyer confirmed them in writing.
- **Checked by:** check-call-batch.mjs (floor; attempt count); dispatch-batch.mjs (re-check at dial time); audit-calls.mjs.

## What consent each call needs

### `written_consent_required_for`

**Which call types need written consent? Marketing must stay on the list. Does your form say, in writing, that you may call with an AI voice?**

- **Safe default:** `marketing`
- **What it does:** A row of a listed call type passes only if its consent row has consent_type 'written'.
- **Over weeks:** Discovery calls are probably marketing. When unsure, the kit labels a call marketing. So your web form must capture written consent that names AI voice calls from your business. Old leads without that wording fail.
- **For your customers, reputation, legal exposure and trust:** Only people who agreed in writing get sales-type AI calls. The kit reads the TCPA as requiring prior express written consent for telemarketing calls with an artificial voice (FCC ruling, Feb 2024; 47 CFR 64.1200(a)(2)). That is a pointer, not advice. Confirm with a lawyer, including your form wording.
- **Why this default:** The kit's reading of the TCPA, a pointer for your lawyer to confirm.
- **Protects:** The people you call; you, from per-call liability.
- **Limit:** 'marketing' must stay on the list unless a lawyer confirmed otherwise in writing. Adding 'informational' is stricter and always allowed.
- **Checked by:** check-call-batch.mjs (floor; per-row consent_type); audit-calls.mjs.

### `voice/consent-ledger.csv`

**Where do you record that a person agreed to AI calls? Each record needs: AI voice yes, the purposes, the source, the evidence, and the time.**

- **Safe default:** `Setup creates it with the header only. No record means no call.`
- **Where:** voice/consent-ledger.csv (records, written by your source system)
- **What it does:** A row passes only with a record that covers AI voice and the purpose, with source, evidence and time. One revocation for the phone or the contact blocks the number, unless they agreed again later.
- **Over weeks:** Opt-outs from calls become revocations here. Agents may add revocations but never add consent. If a consent record changes after a batch is prepared, the dialer refuses that batch.
- **For your customers, reputation, legal exposure and trust:** A person who says stop on one call is safe from all AI calls. You can show, record by record, why each call was allowed. Confirm with a lawyer what evidence your records must keep.
- **Why this default:** A kit house rule: no record of consent, no call.
- **Protects:** The people you call; you, with a record you can show.
- **Limit:** No call without a covering record; any revocation blocks the number.
- **Checked by:** check-call-batch.mjs (consent checks); dispatch-batch.mjs (consent unchanged since prepared; re-check at dial time).

## What the agent says

### `approved_scripts`

**Which script versions have you approved after test calls? List their ids.**

- **Safe default:** `S-discovery-v2, S-reminder-v1`
- **What it does:** A row whose script is not on this list fails.
- **Over weeks:** A changed script gets a new id. It goes on the list only after its test calls pass and you approve it. Changing this list changes the config, so your lawyer's review must cover the new config.
- **For your customers, reputation, legal exposure and trust:** Customers hear only words you approved. Your agent cannot put a new script in front of real people on its own.
- **Why this default:** The two example scripts that match the two purposes.
- **Protects:** The people you call; your reputation; your trust in the agent.
- **Limit:** Each approved script must pass the opening lint (launch gate G3-opening-lint) and your sign-off (G3-script-approved).
- **Checked by:** check-call-batch.mjs (script not approved); check-launch-gates.mjs (opening lint, sign-off), which dispatch-batch.mjs requires.

### `opening.business_name`

**What business name does the agent say in its first sentence?**

- **Safe default:** `Tidewater (example; replace it)`
- **What it does:** The opening lint fails any script whose first sentence does not name the business.
- **Over weeks:** If you rename the business, every script must change too, and the lawyer's review must cover the new config.
- **For your customers, reputation, legal exposure and trust:** People know who is calling before anything else. Calls must identify the caller (47 CFR 64.1200 as a pointer; confirm with a lawyer). A name that reveals something private (a clinic type, a debt service) needs a lawyer's review first.
- **Why this default:** A kit house rule: say who is calling in the first sentence.
- **Protects:** The people you call.
- **Limit:** Required in the first sentence.
- **Checked by:** check-launch-gates.mjs (opening lint); audit-calls.mjs.

### `opening.purpose_phrases`

**How does the agent say why it is calling? Write one short phrase per purpose.**

- **Safe default:** `the discovery call you asked for, your appointment`
- **What it does:** The opening lint fails a first sentence that uses none of these phrases.
- **Over weeks:** New phrases need a lawyer's review of the new config. Keep them short and general.
- **For your customers, reputation, legal exposure and trust:** The person hears why you call in the first sentence. The phrase may reach a family member who answers, so it must not reveal private facts. The kit does not check that in code; you do.
- **Why this default:** Two general phrases, one per purpose.
- **Protects:** The people you call, and anyone else who answers.
- **Limit:** At least one phrase must appear in the first sentence; phrases must not reveal a sensitive purpose.
- **Checked by:** check-launch-gates.mjs (phrase present). Sensitivity: not enforced.

### `opening.recording_mode`

**Does Retell record your calls, only transcribe them, or neither? Type recorded, transcribed or off (neither), to match your Retell settings.**

- **Safe default:** `transcribed`
- **What it does:** The opening must announce what this says. 'transcribed' needs the word transcribed; 'recorded' needs recorded. The question to continue must name it.
- **Over weeks:** If you change Retell's settings, change this too, then run a test call. Launch gate G3-recording-matches-disclosure needs that proof.
- **For your customers, reputation, legal exposure and trust:** People know what happens to their words. Even with 'off', Retell transcribes speech live to detect 'stop calling'. Courts are split on that in all-party-consent states. Only a lawyer can clear it, state by state.
- **Why this default:** Transcription is how opt-out detection works, so 'transcribed' is the honest default.
- **Protects:** The people you call; you, in all-party-consent states.
- **Limit:** Must be one of the three options and must match what the opening says and what Retell does.
- **Checked by:** check-launch-gates.mjs (wording matches the mode). Match with Retell's real settings: your attestation, not code.

### `opening.callback_number`

**What phone number can people call to reach a person at your business? A person must answer it or call back.**

- **Safe default:** `+1 512 555 0100 (example; replace it)`
- **What it does:** The opening lint fails a script that never gives this number. The agent gives it on every ending.
- **Over weeks:** People call it to opt out or to ask a question. If nobody answers it, opt-outs and complaints pile up unheard.
- **For your customers, reputation, legal exposure and trust:** Every caller has a human path. An unanswered line turns a small issue into a complaint. Log every opt-out from this line in the ledger and the DNC list the same day.
- **Why this default:** A kit house rule: every call ends with a way to reach a person.
- **Protects:** The people you call; your reputation.
- **Limit:** Required in every approved script.
- **Checked by:** check-launch-gates.mjs (number appears in the script).

## What needs your approval

### `provenance.<rule>`

**For each rule above: has a lawyer confirmed this value for your business in writing? If yes, give the reference (letter and date).**

- **Safe default:** `Unconfirmed for every rule. Real calls stay blocked until each rule in force is confirmed.`
- **What it does:** The dialer refuses until every rule in force is counsel-confirmed with a reference. Launch gates also check that the lawyer reviewed this exact config (by hash).
- **Over weeks:** Any edit to voice-config.json changes the hash, so your lawyer must review it again. Batch your rule changes to keep review costs down.
- **For your customers, reputation, legal exposure and trust:** You decide what counts as confirmed, and only you write it. Your agents never edit this. Writing 'confirmed' without a real lawyer's letter removes your main safety check and leaves you exposed.
- **Why this default:** A guess must never look like a rule.
- **Protects:** You; the people you call.
- **Limit:** Only 'counsel-confirmed' with a reference counts. A 'law' tag is a pointer and does not count.
- **Checked by:** dispatch-batch.mjs (unconfirmed thresholds in force); check-call-batch.mjs --require-confirmed; check-launch-gates.mjs (config hash).

### `voice/launch-gates.json`

**Before your first real call: have you checked each launch gate and signed it with your name and the date?**

- **Safe default:** `Setup copies the template to voice/launch-gates.json, and the counsel-review template to voice/counsel/review.md. Every gate starts 'pending'.`
- **Where:** voice/launch-gates.json (status, signed_by, signed_at per gate)
- **What it does:** The dialer refuses until the gate check reports READY: consent evidence, DNC sync, opt-out test, scoped key, script approval, opening lint, recording match.
- **Over weeks:** Agents draft the evidence files. You read them and sign. A new script or a config change can send gates back to pending.
- **For your customers, reputation, legal exposure and trust:** Your signature means you looked. Signing without reading the evidence moves the risk onto you.
- **Why this default:** Nothing is proven before you check it.
- **Protects:** The people you call; you.
- **Limit:** All required gates must pass.
- **Checked by:** check-launch-gates.mjs; dispatch-batch.mjs (launch gates not ready).

### `dispatch.max_dials_per_run`

**How many real calls may one run place, at most?**

- **Safe default:** `25`
- **What it does:** After this many dials in one run, the dialer skips the rest of the rows and lists them.
- **Over weeks:** A big list takes several runs. Each run asks for your y again and re-checks every row.
- **For your customers, reputation, legal exposure and trust:** If a script goes wrong, at most this many people hear it before you can stop and look. A higher cap saves time but makes a mistake bigger. This is an operational cap, not a legal one.
- **Why this default:** A starting value small enough to review one run's calls by hand.
- **Protects:** The people you call; your reputation.
- **Limit:** None in code. Turning it on only adds failures.
- **Note:** 0 places no calls.
- **Checked by:** dispatch-batch.mjs (max_dials_per_run reached).

### `kill_switch`

**To stop all calls now, create the file voice/KILL. Do you know how to do that, and to pause Retell too?**

- **Safe default:** `Off (no file).`
- **Where:** a file voice/KILL, a file KILL in the dialer state folder, or the env var VOICE_KILL
- **What it does:** While the switch is on, the dialer refuses to dial. The audit script turns it on by itself after a RED finding.
- **Over weeks:** It stays on until you remove the file. Remove it only after you know what went wrong.
- **For your customers, reputation, legal exposure and trust:** One step stops your dialer. It does not stop a batch you started in Retell's dashboard. Pause that in Retell the same hour.
- **Why this default:** Calls run only when nothing has gone wrong.
- **Protects:** The people you call.
- **Limit:** Any one of the three signals stops the dialer.
- **Checked by:** dispatch-batch.mjs (kill switch is on); audit-calls.mjs --kill (writes voice/KILL).

*Set for you, not changeable:*

### `live_confirm`

**Before real calls, the dialer asks 'Place N real call(s) now? [y/N]'. Only you answer it.**

- **Safe default:** `No. Only 'y' or 'yes' places calls.`
- **Where:** built into owner/dispatch-batch.mjs
- **What it does:** Any other answer, or no answer, places no calls. The dialer also refuses to run inside an agent session.
- **Over weeks:** Each run is a small, deliberate act by you.
- **For your customers, reputation, legal exposure and trust:** No real person gets a call without your y. Your coding agent prepares and checks; you decide.
- **Why this default:** Calls cannot be unsent.
- **Protects:** The people you call; your trust in the agents.
- **Limit:** Cannot be turned off from the config.
- **Checked by:** dispatch-batch.mjs (confirmLive; agent session detected).

*You do this (setup can't do it for you):*

### `agent_key_scope`

**Give your coding agent a Retell key with Call set to No Access, and keep your dialing key only in your password manager.**

- **Safe default:** `Agent key: Restrict permissions on, Call = No Access. Dialing key: never on disk in the repo.`
- **Where:** your Retell dashboard (API key settings) and .codex/config.toml
- **What it does:** Retell itself refuses any call made with the agent key. Send tools for Gmail and Twenty are denied in the agent config.
- **Over weeks:** If you ever give Codex the dialing key, every other check can be skipped. Keep the two keys apart.
- **For your customers, reputation, legal exposure and trust:** Your agent cannot dial or send by mistake. This is the main reason you can trust it with the prep work.
- **Why this default:** If your coding agent cannot dial or send, a mistake in its work cannot reach a real person. Only you hold the dialing key.
- **Protects:** The people you call; you.
- **Limit:** Not changeable inside the kit.
- **Checked by:** Retell (key permissions); check-tool-gates.mjs (deny rules); launch gate G1-retell-key-scoped (attest).

## Your Retell agent

### `retell.agent_id`

**Which Retell agent places your calls? Copy its id from the Retell dashboard (it starts with agent_).**

- **Safe default:** `agent_... (example; replace it)`
- **What it does:** The dialer asks Retell to use this agent for every call.
- **Over weeks:** Set once. If you build a new agent in Retell, put its id here and test it before real calls.
- **For your customers, reputation, legal exposure and trust:** The wrong agent means the wrong words reach your customers. Test calls show which agent answers.
- **Why this default:** There is no safe default: only you know your agent's id.
- **Protects:** The people you call; your reputation.
- **Limit:** None in code. Turning it on only adds failures.
- **Checked by:** retell-adapter.mjs checkSettings() (must be set).

### `retell.agent_version`

**Which version of that agent did you test and approve? Type its version number from Retell.**

- **Safe default:** `0`
- **What it does:** Every call uses exactly this version of the agent.
- **Over weeks:** When you publish a new version in Retell, calls keep using this one until you test the new one and change this number.
- **For your customers, reputation, legal exposure and trust:** Customers hear only the version you tested. A change made in the Retell dashboard does not go live by accident.
- **Why this default:** 0 is a placeholder. Use the version you tested.
- **Protects:** The people you call; your trust in the agent.
- **Limit:** Must be a pinned version number, never 'latest'.
- **Note:** Never 'latest': a pinned number means an edit in Retell cannot reach customers before you test it.
- **Checked by:** retell-adapter.mjs checkSettings().

### `retell.from_number`

**Which of your Retell phone numbers do calls come from? Type it with + and the country code, like +15125550100.**

- **Safe default:** `+15125550100 (example; replace it)`
- **What it does:** People see this number when your agent calls.
- **Over weeks:** People call it back. Make sure a call back reaches your business, or forward it to your callback number.
- **For your customers, reputation, legal exposure and trust:** A number people recognize gets answered and trusted. A number nobody answers when they call back looks like a robocaller.
- **Why this default:** There is no safe default: it must be a number you own in Retell.
- **Protects:** The people you call; your reputation.
- **Limit:** None in code. Turning it on only adds failures.
- **Checked by:** retell-adapter.mjs checkSettings() (must be set).

## Advanced (setup does not ask)

No current job needs these. Set them by hand in `voice/voice-config.json` only if a lawyer asks you to.

### `allowed_country_codes`

**Do you want to block calls outside these country codes? Example: ["1"].**

- **Safe default:** `off`
- **What it does:** When set, a number that does not start with one of these codes fails.
- **Over weeks:** A lead with a foreign number fails instead of being called by mistake.
- **For your customers, reputation, legal exposure and trust:** Calls outside the US fall under other countries' rules. The kit says: do not dial them until a lawyer confirms the rules. Note that +1 also covers Canada and parts of the Caribbean.
- **Why this default:** Off is the current kit value. It only adds failures, so turning it on is always safe.
- **Protects:** People abroad; you, from rules you have not checked.
- **Limit:** None in code. Turning it on only adds failures.
- **Checked by:** check-call-batch.mjs (only when the key is present).

### `allowed_states`

**Has a lawyer told you to call only some US states? List them here, with accepted_state_sources.**

- **Safe default:** `off`
- **What it does:** When set, a row with no state, or a state not on the list, fails.
- **Over weeks:** Every batch row then needs a state column. Rows from your CRM without a state fail.
- **For your customers, reputation, legal exposure and trust:** Some states have narrower hours or stricter recording rules. Use this only after a lawyer gives you state-by-state advice.
- **Why this default:** Off. No job needs it until a lawyer asks for it.
- **Protects:** People in states with stricter rules.
- **Limit:** None in code. Turning it on only adds failures.
- **Checked by:** check-call-batch.mjs (only when the key is present).

### `accepted_state_sources`

**How do you know which state a person is in? List the sources a lawyer accepted.**

- **Safe default:** `off`
- **What it does:** When set with allowed_states, a row whose state_source is not on the list fails.
- **Over weeks:** Guesses from an area code stop counting as a location.
- **For your customers, reputation, legal exposure and trust:** Area codes move with people. This stops a wrong guess about where someone lives.
- **Why this default:** Off, because allowed_states is off.
- **Protects:** People whose phone area code is not where they live.
- **Limit:** None in code. Turning it on only adds failures.
- **Checked by:** check-call-batch.mjs (only with allowed_states).

### `max_consent_age_days`

**Do you want to stop calling leads who agreed a long time ago? Set a number of days, or leave it off.**

- **Safe default:** `off`
- **What it does:** When set, a row fails if every covering consent record is older than this.
- **Over weeks:** Old form fills stop turning into calls. A person who agreed a year ago is not surprised by a call today.
- **For your customers, reputation, legal exposure and trust:** Fewer 'I don't remember asking' complaints. This is a stricter house option, not a legal rule.
- **Why this default:** Off is the current kit value. Turning it on only adds failures.
- **Protects:** People who forgot they asked.
- **Limit:** None in code. Turning it on only adds failures.
- **Checked by:** check-call-batch.mjs (only when the key is present).

### `require_reason`

**Must every batch row carry a reason id that explains why this person is called now?**

- **Safe default:** `off`
- **What it does:** When true, a row with no reason_id fails.
- **Over weeks:** Every batch needs an extra column. No current job needs it.
- **For your customers, reputation, legal exposure and trust:** It gives a per-call paper trail. Turn it on only if a lawyer asks for one.
- **Why this default:** Off is the current kit value. YAGNI: hidden from setup.
- **Protects:** You, with a record per call.
- **Limit:** None in code. Turning it on only adds failures.
- **Checked by:** check-call-batch.mjs (only when true).
