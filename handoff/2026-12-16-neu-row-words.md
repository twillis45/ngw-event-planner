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
