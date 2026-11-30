---
name: outreach-staging
description: Research, draft, compliance-check, and stage written outreach (email, LinkedIn, DMs) for the owner to review and send, logging every contact and source in the system of record. Use for any wave of messages to real people. Agents stage; they never send. For phone calls, use voice-call-staging instead.
---

# Outreach staging

Agents research, draft and stage. The owner sends. If your email tool can create drafts but can't send,
that's the safeguard working, not a gap.

## Per wave (small: 5–15 contacts)
1. **Dedupe** each contact against the system of record, including closed records and do-not-contact. Reuse
   any existing research.
2. **Research the hooks.** Every personal detail ("you wrote X", "your team runs Y") links to a source the
   person or their organization published. If a detail can't be sourced, it's `[UNVERIFIED]` and it's dropped.
   A thinner honest message beats an invented detail.
3. **Draft** with that person's actual situation in mind. If a draft would still read fine with a different
   name in it, it's a template; rewrite it.
4. **Check** each draft and record the result in `audit/<lane>/wave-NN-compliance.md`:
   - every claim is supported by the Truth lane's files, and anything stronger goes back as `route:<truth>`
   - the sender is clearly identified, there's a real opt-out, and the subject line isn't deceptive (CAN-SPAM);
     GDPR/CCPA where they apply
   - the contact's data source is recorded
5. **Stage**: create the draft, and create or update the record (person, organization, a note listing the
   sources, a task "owner to review").
6. **Stop.** Send the owner one list: contact · hook (with link) · claim-check status · draft location.

## After replies come in
Record each outcome. Objections, unmet needs and requests go to the Truth lane as `route:<truth>` +
`signal:market` notes, via the `lane-handoff` skill.
