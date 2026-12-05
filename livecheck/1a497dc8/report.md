# v2026.12.04.18 (1a497dc8: #483 text invites one guest at a time) live check, 12/4/2026 EST

Live on hostv2 at 11:12 PM EST (build 11:09 PM EST); tag v2026.12.04.18 points at 1a497dc8. Read-only, mocked signed-in session, every write aborted. 0 message sends. Every sms: tap was caught in a capture listener and never followed.

## Regressions
None.

## #483 checklist (b483.cjs, E2E_TEST_ supper, 3 guests with 555-01XX phones): PASS, 8/8
- Your invite → Send the invite: the lit button is "Text 3 guests, one at a time".
  - It opens "Text · 3, one at a time" with 3 rows and one lit "Text".
  - Casey's Text href is sms:5550100141?&body=… with the plan's reply link (rsvp=code). (390 and 1194)
- Tapping Text (caught, not followed) records nothing: the row still reads "Not invited yet", there's no invitedAt, and 1 href was caught. (390 and 1194)
- Mark sent:
  - 390: swipe right. 1194: name → Sent.
  - Result: "Sent ✓", saved invitedVia text, "Casey Test marked sent by you. Undo".
  - Undo clears it: no invitedAt, no mark.
- 390: a swipe left on Robin marks "Skipped" and the saved plan is unchanged.
- 0 console or page errors.

Pre-fix on .17 (livecheck/26967652/_b483-pre.log): "Text 3 guests, one at a time" went to the one-guest "Text Casey Test" view, with no queue.

Known, already with the fix session: the cohosts/claim loop is still present on .18 (568 claim POSTs aborted during this run).

## What's New at 390 and 1194
"Version 2026.12.04.18 (1a497dc)"; top "Text your invite one guest at a time, and mark each one sent" (11:09 PM EST); 97 entries.

## New-shell flows at 390, 1194 and 1440 vs the .13 baseline
NO CHANGE: 30 of 30 the same, 0 errors, no sideways scroll.
