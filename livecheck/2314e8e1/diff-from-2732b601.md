# 2314e8e1 vs 2732b601 (#340 import duplicate, #341 honest lock), live 20:24 EST 2026-11-28

## Regressions
None. run.cjs 0 failing steps; every probe log identical to 2732b601 except the two expected below.

## Expected changes, verified live
- **#340:** import-flow — existing "Ada Pine" (no email) + imported "Ada Pine, email": 2 rows → 1 row with the email,
  390/1194/1440 (was 2 on 2732b601). Matches the preview's "1 already on your list".
- **#341:** lock-341 — headcount 40 never locked: "Planning for 40", The count "After Dec 9" (was "✓ Locked at 40");
  guestCountLocked:true still "✓ Locked at 40". Both apps, 390/1194.
- (_inv4 log differs only because 2732b601's held my earlier failing probe attempts; now 12/12 ok.)

## Also on this build
- Guests end to end (guests-e2e/notes.md): questions → Names → invite → Replies → Nudge → count → locked, one current
  step throughout, both apps. Findings: "How many of your 1 are kids?"; signed-out send had no "sent another way"
  (owner: allow it).
- Workflow baseline for the 9 old sections (workflow/).
