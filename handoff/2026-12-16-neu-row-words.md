## 2026-12-16 · neu-row-words · what an unanswered row says

Branch `neu-row-words` from `origin/neu-preview`. Owner, 12/16 02:31 and 02:32: "Not yet" says nothing, make the fix systematic.

**Changed**
- `src/lib/partPath.js`: new `emptyLine(step, s)`, the one empty-state line. A step's `ask` is its second line while it is not done and has no `sub`; no ask, no line. `partPath` calls it for every step of every part.
- `hostv2/src/MeaningPartPage.jsx`: the four rows declare `ask` (the existing `MEANING_FIELDS[].ask`, plus new `MEANING_TAG_ASK` "What should guests tag?"); the "Not yet" literals are gone, so the lede at `HostShellV2.jsx:14362` reads "Next: Who it's for" with no trailing value.
- `hostv2/scripts/singleSourceCensus.mjs` + `test/singleSourceBaseline.json`: new fact `placeholderWords` (59 literals in 20 files before, 57 in 19 after). The baseline write skips the raise check for a fact that has no baseline yet; existing facts are unchanged except two CSS counts that lowered (`neu-lodging.css` 7 to 5, `neu-shop.css` 69 to 68), which were already lower in the tree.
- Tests: `test/anUnansweredRowAsksItsQuestion.test.mjs` (unit), `e2e/anUnansweredRowAsksItsQuestion.spec.mjs` (1440 and 390, dark and light, plus a loop over every door in `sectionDirectory`), `e2e/makeItYoursHasItsPage.spec.mjs` line 111 updated (it asserted "Not yet").
- `docs/audits/2026-12-16_ROW_WORDS.md` + INDEX row: the exhaustive census and what was left.

**Not changed, by design** (see the audit): statusLegend labels, Venue, Date, Money, Food, Hiring, Guests path values (no `ask` text on those steps, several pinned by existing tests), invite rules, vendor questions.

**Owner decisions**: the board MK3 draws "Not yet" on unanswered rows; the eyebrow "Open" and the key "Open" are one word for a state and an action (recommendation in the audit).

**Crops**: `hostv2/scripts/rowWordsCrops.mjs <distBefore> <distAfter> <outDir>`; images go to `hostv2/review-artifacts/row-words/` and are deleted after review.

### FROZEN 12/16 03:15 — DONE versus NOT RUN

**DONE (verified by vitest, no browser)**
- Census, exhaustive over `hostv2/src` and `src/lib`: placeholder literals **59 in 20 files before, 57 in 19 after** (`placeholderWords` fact; baseline written at the lowered 57). Full per-surface table in `docs/audits/2026-12-16_ROW_WORDS.md`.
- Shared helper `emptyLine` in `src/lib/partPath.js`; Make it yours rows use it.
- Unit: `test/anUnansweredRowAsksItsQuestion.test.mjs` 3 tests. RED on `origin/neu-preview` code (2 of 3 failed), GREEN on this branch (3 of 3).
- Ratchet: `singleSourceRatchets.test.mjs` 14 of 14 green. RED-PROOF: reintroducing `'Not yet'` in MeaningPartPage failed both the unit test and the ratchet ("hostv2/src/MeaningPartPage.jsx 0 -> 1"), then restored.
- Neighbor vitest (all of `hostv2/test` and `src/lib/__tests__`): 48 failing files before and after, identical set apart from the two new tests, so nothing new broke; the 48 are pre-existing in this worktree (for example `auditsIndexCheck`, `aPartHandsOver`).
- Crops: BEFORE (origin/neu-preview build) and AFTER were captured at 1440 and 390 dark by `hostv2/scripts/rowWordsCrops.mjs`, opened and read: before shows four "Not yet"; after shows the four questions (Who is it for? / Why does this one matter? / What’s the one moment that has to happen? / What should guests tag?). The PNGs were deleted per instruction; re-run the script to regenerate.

**NOT RUN**
- Both Playwright specs: `e2e/anUnansweredRowAsksItsQuestion.spec.mjs` (new; includes the loop over every door in `sectionDirectory` via `sectionLabels`) and `e2e/makeItYoursHasItsPage.spec.mjs` (line 111 edited). Neither has ever executed; the queue never reached them. Selectors, the 44px and button assertions, and the all-doors loop are therefore unproven and may need fixing. Red against the preview in a browser is not shown (the unit red is).
- Light theme in a browser; neighbor Playwright specs (everyPartSaysWhy, planListsMatch, everyStatusDotIsADome, part-page specs).
- Resume: `AUTH_BYPASS=false npm run e2e:build`, then `PWSLOTS=2 scripts/pwslot.sh npx playwright test e2e/anUnansweredRowAsksItsQuestion.spec.mjs e2e/makeItYoursHasItsPage.spec.mjs --retries=0`.
