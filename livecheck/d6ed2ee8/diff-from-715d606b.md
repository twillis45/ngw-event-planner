# Live d6ed2ee8 (#345, #347, #354, #350, #337), compared with 715d606b (#338 + #336)

Live at 7:33 AM EST, Nov 29. Read-only and signed out; every write aborted. Covers hostv2 and hostv4 at the five sizes. run.cjs ran with `EXTRA_QS='&guests=old'` and had 0 failing steps.

## Regressions
None.

## Expected changes
- **The signed-out Send sheet now offers "I already sent it another way"** (owner: "Yes, allow it"). This is in signedout-kit at 390 and 1194, dark and light, and in guests-e2e. It closes the to-build item from the e2e review.
- **Per-guest link (#347), guest side (perguest-347, mocked payload): 12/12.**
  - Her own link greets "Hi Rosa", fills her name and sends the guest token. A typo'd name keeps the token.
  - The shared link, a malformed token and an unknown token get no greeting and no token.
  - "Bring a friend" shares the plain link, with no g=, token or reply=.
- **friends-345: 4/4.**
- **leave-kit-338: 5/5.** "‹ Your plan", then Your money opens.
- **What's new: Version 2026.11.29.5.** The first entry is still "A new Guests screen".
- **guests-e2e: Nudge isn't offered after a reply.** This follows from the new path above, not a change to the Guests page (GuestsPage.jsx is unchanged between the two builds):
  - The probe now presses "I already sent it another way" instead of faking an app send. Its made-up guests have no email or phone.
  - Replies shows "1 of 3" with no chevron, and there's no Nudge button. The rule is `replies: invitesSentAt && toNudge ? nudge : invitesSentAt && noReach ? reach : null`, and both are empty here.
  - **Question for the build session (not a regression):** after "sent another way", the 2 who haven't replied have no next step on Replies. There's no nudge and no "add how to reach them". Is that intended?
- **Controls counts:** a few fewer on the e2e screens (ctl 47→43, 29→26), because the Nudge button is gone.

## Not covered (signed-in only, batched)
The real sends and server checks for #345 and #347:
- the email link carries &g=;
- a typo'd reply lands on her row;
- the one-time invite;
- the nudge naming the plan;
- the email time and failed-send text.

## No change
All other probes are identical to 715d606b. sheets-esc still has the same 13 known BAD lines.
