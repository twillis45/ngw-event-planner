## 2026-12-09 · neu-handoff-hiring · Hiring hands over (canvas HO3, ?neu=1)

- Owner's list item 1 (hand-offs): Hiring. `partDone.hiringDoneCopy` names each hired vendor with the page's own status word; "Nothing is still to pay up front" only with no deposit owed.
- `DoneCard` moved to `hostv2/src/DoneCard.jsx` (shared by every part page; no circular import).
- Every done card now hands over to the plan's next step: `engineFor` returns `planNext` (queue[0]) and the cards read `engine.lead || engine.planNext`. Before this, a finished part's own lead was empty, so Food/Venue/Money showed no "Next".
- Test: `hostv2/test/hiringHandsOver.test.mjs`.
