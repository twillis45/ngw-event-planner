# Mobile "Your money" money graph, third independent re-score against MN7, MN11 and the leaders

Independent check, December 13, 2026, on `merge-money6` (== `origin/neu-preview` tip `9605acdcd`; the worktree HEAD is one audit-doc commit ahead, no source change). Board read: `project/MN7.dc.html` only (it has no basis line and no label on the line; the headline, basis line and label are owner rulings, not board elements). Prior scores: 7.0 (`origin/score-money`), 7.5 (`origin/score-money2`). Nothing here is inherited from the builder.

Screenshots, geometry JSON and my two measuring specs are in `hostv2/review-artifacts/money-rescore-3/` (not committed). Live preview was not re-opened; everything is the local `AUTH_BYPASS=false npm run e2e:build` bundle of this tip, Chromium `mobile` project.

## Score: 8.0 / 10. Not blessed (bar is 10).

Up 0.5 from 7.5. Both owner-item gaps from the second report are closed in the sense that the words and the label exist and measure well. Neither is closed to a 10: the basis line is as heavy as the words above it, and the label sits on a band seam and hides part of the hatch when over budget, with the budget figure still away from the line.

| Property (second report's columns) | Round 2 | Round 3 | Why |
|---|---|---|---|
| 1. One answer with its denominator in one glance | 8.5 | 9.0 | "$623 / left of your $2,000 budget" plus "Based on what everything should cost, not what you've paid yet." in the first view. The "est." gap is closed in words. Held below 10 by density (see corrections). |
| 2. State by tone and by a word where read | 8.5 | 8.5 | Unchanged and re-seen: amber figure plus lamp (dark), ink figure plus amber lamp (light), "over your $600 budget". |
| 3. Budget line labeled at the line | 6.0 | 7.5 | "your budget" chip at the line, 12.5px, 6.19:1 dark / 6.28:1 light, aria-hidden, never blocks a tap (pointer-events none). Still no figure at the line (the $2,000 / $600 stays in the legend, which is below the fold on the over layout). Over budget the chip straddles a band seam and masks hatch. |
| 4. Breakdown readable at any length | 6.0 | 7.5 | Over at 360: all three keys fully visible, no mid-word break, a long name ends in an ellipsis ("Lakesid..."), no side scroll at 360/390/430. Shipped checks now exist for column overflow (moneyGraph.spec.mjs:312) and for the covered legend row (:340); I did not red-proof them. Long name under budget at 360 not re-rendered by me. |
| Overall | 7.5 | 8.0 | |

## What was run

- `AUTH_BYPASS=false npm run e2e:build`, then through `pwlock.sh` on ports 97xx (config copy edited with sed, reverted with `git checkout`): `groupMoneyA`, `moneyAndFoodOnABigScreen`, `moneyBoards`, `moneyGraph`, `moneyMoreSheet`, `moneyOverTheWayBack` on the `mobile` project: **100 passed, 0 failed** (round 2 had 47; the new ones are the basis-line and label asserts, 12 of each).
- `npx vitest run` in `hostv2`: **38 failing files / 43 failing tests**, matching the stated baseline counts. I did not diff test names against a stored baseline of that exact count; my older local baseline files hold 42 and differ by one `theBudgetIsADial` test (CSS token assert, unrelated to money). Not caused by this change as far as I can tell (it asserts budget-dial CSS and a ' left' string); not proven.
- My measuring specs (`zzScoreMoney3.spec.mjs`, `zzScoreMoney3b.spec.mjs`, copied into the artifacts folder, removed from `e2e/`): 20 renders (360/390/430, dark and light, under and over, plus a long category name over, and budgets near and just past the expected cost) and 16 geometry renders. Screenshots opened and looked at: 360 under dark, 360 over light, 360 long-name over dark, 360 near-over crop, 390 over dark.
- Pixel contrast: label crops measured with PIL against the page color (6.19 dark); DOM color math for the basis line (6.19 dark / 6.28 light, same as the line above it).
- Not run by me: red-proofs. The brief said do not edit source, so no fault was reintroduced this round; the builder's specs are unproven as guards until the faults below are watched failing.

## Corrections table (builder claim -> measured)

| Builder claim | Measured |
|---|---|
| Basis line is in the same secondary text tier, no new color tier | True for color (identical to the words line). But it is also the same **size and weight** (15px / 600, line-height normal) with **0 px gap** from the line above: "left of your $2,000 budget" bottom 186.2, basis top 188.2 (2 px). At 360 it wraps to **two lines (36 px)**, so the headline is three stacked 15px semibold lines under a 46px figure. It reads as one dense paragraph, not as a footnote to the figure. |
| Contrast of the line and label >= 4.5:1 | True. Basis 6.19:1 dark, 6.28:1 light. Label 6.19:1 dark, 6.28:1 light, 12.5px. |
| Well top still fine | Well top 324.2 px at every width and height tried (41.5% of a 780 screen, 38% of 844), under the spec's 60% cap. The basis line pushed it down by its 36 px; well bottom is 684 px, so on a 667 or 640 tall screen the bottom of the well is below the fold. |
| Label is aria-hidden | True (inside an aria-hidden wrapper). It also has pointer-events none, so it does not block a band tap. |
| Over budget the label overlaps a band and sits on an opaque background | True and measured: at 360/390/430 over, the chip (83 x 17.5 px, 70% of the well's 118 px) overlaps the "Everything else" and "Photographer" bands and the hatch, its bottom 7 px above the line. It covers **no band text** (the phone well draws no text in bands). Opaque background is exactly the page color (dark `rgb(30,32,36)`, light `rgb(230,233,237)`), so it reads as a notch cut out of the hatch across a band seam. Near budget (line above 82%) the label flips below the line and sits on the top band (Food). Under budget it sits in the empty top of the well, over no band. |
| Label at the line fixes the leaders' property 3 | Half. Leaders put the **figure** at the line ("Budget $500", "$1,988"). The label says only "your budget"; the figure ($2,000 under, $600 over) is in the legend: beside the well under budget, but **below the well, off the first screen, when over** (seen at 390 over, y about 700 to 770 of 844 and under the bottom button). |
| No-budget fallback has no basis line | Covered by the shipped test (`moneyGraph.spec.mjs:386`), passing. I did not render that plan myself. |
| Est. honesty closed | In the first view, yes: the basis line says what the figure is based on. The footnote ("Every band is an estimate until something is booked.") is still below the fold: top 824 under (behind the fixed button at 844 tall), 1266 to 1303 over. |
| Tally reachable at 360 | Over at 360, the resting tally "Pick what to trim — the tally shows what is still over." is cut by the bottom button in the first view; scrolls clear. The picked tally text ("Picked: -$x . still $y over") was not exercised by me. |

## Judgments asked for

- **Does the basis line read too heavy or dense on a phone?** Yes, somewhat. The words are correct and the color tier is right, but giving the basis the same 15px semibold as the answer's words, with no gap, makes the headline block three heavy lines. The owner's rule was one secondary tier, not one size. A 13px regular line (same color) with a 4 px gap keeps the honesty and gives back about 6 px; the rest of the gain is the hierarchy. This is a polish defect, not a truth defect.
- **Is the label-on-band overlap acceptable?** Acceptable for legibility (no text covered, 6.2:1, opaque, aria-hidden, no tap blocked), not at 10. Over budget it cuts a notch across a band seam and hides roughly 83 x 17 px of the hatch, the one mark that says "the part past your line". Moving it above the well is an owner call; a cleaner version is a label that does not overlap any band (outside the well on the line's extension, which the line already pokes out 14 px past).
- **Owner-item gaps closed?** "Budget line label": closed as a label, open as a figure at the line. "Est. honesty": closed in the first view (words); the footnote is still the below-the-fold backup.
- **Reads as a verdict?** No. "over your $600 budget" is a state; "Based on what everything should cost" is a basis, not a grade.

## Findings, ranked

(a) code (each with a machine check and a red-proof fault):

1. **Basis line is as heavy as the words above it.** Check: at 360, 390 and 430, in both themes and states, basis font size is strictly less than the words line (target 13px) and at least 11px, weight below 600, gap above it at least 4 px, color ratio at least 4.5, and the well top at 360 is no lower than 318. Red-proof: restore the shared class (same 15px/600, 0 gap) and watch the size-and-gap assert fail. This also needs the owner to accept 13px; the facts are measured, the taste is theirs.
2. **Label hides hatch and straddles a seam over budget.** Check: over, at three widths, the label rect has zero intersection with every `.neu-wq-band` and with `[data-money-past]` (today: 2 bands and the hatch, `bandHits`/`pastOverlap` in `geom.json`); under and near budget keep the existing no-collision asserts. Red-proof: the current build fails it; restoring the in-well position after a fix must fail it too.
3. **The budget figure is not at the line when over.** Check: over at 360/390/430, the text "$600" (or the legend's budget figure) is inside the first viewport, or the label itself carries the figure. Red-proof: keep the legend below the well and watch the in-viewport assert fail.
4. **Add a spec for the picked tally text.** Check: click the first key, `[data-money-tally]` reads "Picked: -$200 . still $577 over" and is inside the column box. Red-proof: break the `overBy - savedBy` term (use `overBy`) and watch the figure assert fail.
5. **Red-proof the round-3 guards that no one has failed on purpose.** The basis (`moneyGraph.spec.mjs:374`) and label (`:392`) tests, and the column-overflow (`:312`) and covered-row (`:340`) tests, have not been seen failing in this review. Red-proof: gate the basis off (`left < 0 ? ... basis: undefined`), and set the label's `z-index` to 0 under the legend, each in its own build.

(b) owner:

6. Keep the basis at 15px/600 (as built) or drop it to the 13px regular line (finding 1).
7. Label position: inside the well (as built, over bands) or on the line's overhang outside the well (finding 2); and whether the figure goes on the label (finding 3).
8. Extras not on MN7 still stand: "The well / Line by line" switch, the fixed bottom button over the first view, the footnote below the fold; MN11 gap 18 where the board says 16 and the flexible line without "unbought, nothing committed".

(c) real players:

9. Does "$623 left of your $2,000 budget / Based on what everything should cost, not what you've paid yet." read as an estimate, not cash in hand? Does the unlabeled-figure line ("your budget") read as the budget, or as a stray tag?
10. Does a host on a 667-point-tall phone find the bottom of the well and the keys without a scroll surprise (well bottom at 684 now)?

## What I could not verify

- Real iOS Safari and real devices; all of this is Chromium on the `mobile` project at 3x.
- The live preview (`events.noguessworksystems.com/hostv2-next/?neu=1`); I measured the local build of the same commit, not the deployed bundle.
- Red-proofs (none run, by instruction not to edit source).
- A long category name under budget at 360 and 390 this round (only long-name over was rendered); the picked tally text; touch scrolling of the way-back column; light-theme long names.
- The vitest failing-name set against a stored baseline of exactly 38 files / 43 tests (counts match; names not diffed).
- Mobbin leaders were not re-opened; the leader properties are the second report's.
