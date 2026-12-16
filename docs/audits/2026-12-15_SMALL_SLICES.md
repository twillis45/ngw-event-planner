# Small slices: a graph whose slices are too small to draw (12/15/2026)

Builder record, branch `neu-small-slices`. Owner report 12/15 19:31, one line, no screenshot: "graph can't be represented with the slices this small." A builder does not score its own work; this is the record for a board.

## What was reproduced, and what was not

The owner's exact picture was **not** reproduced as an invisible slice. The money well (`MoneyWell`, `PartsKitV2.jsx`) already folds a sixth and later line into "Everything else", and the plan itself adds Rentals, Drinks and Supplies lines, so a $25 tip on a $12,000 plan lands inside "Everything else" and draws as a thin band, not as nothing. What the build measured, before the fix, at 1440, 820 and 390 (the well is 344px of inner height at every width, so the heights do not change with the viewport), dark and light:

| Case (budget, lines) | Thinnest band painted | Result before |
|---|---|---|
| $25 tip of $12,000, plan has its own lines | 3.44px (Everything else, $137) | thin sliver; the tip is inside the fold and is listed nowhere |
| $60 and $120 lines of $12,000 | 3.09px (Drinks $146 / Favors $120) | sliver under 1% of the well |
| 14 lines, twelve of them $20 to $75 | 3.78px | the twelve fold into one $716 band; the fold lists names only, no amounts |
| one line 97% of a $6,000 plan | 6.88px | drawn |
| single line | 12.72px | drawn |
| four equal lines | 60px each | drawn |
| over budget, a $12 line | 15.13px | drawn |
| a $0 line; a refund (negative) | not a band | omitted from the well and the legend (est > 0 only) |
| three lines of $1,000.40 (sum 100.4%) | 19.94px | drawn; bands sum to the true share |

Failures that did reproduce, all in the well, at all three widths and both themes (36 of 36 red, then 12 of 12 on the sparse plan):

1. A band under the 5.5px floor (the floor is 2% of the 306px fill, 6.1px): 3.1 to 5.2px in nine cases.
2. The picture's spoken label ("Your budget $2,000; $2,523 expected; $0 spent") names no slice, so VoiceOver gets none of the lines (every case).
3. "Everything else" shows only the folded lines' names when tapped, never their amounts, and no way to open a folded line.

Other graphics, found by reading the code and proved in a unit test (not rendered): the guest ring (`ringGradient`) subtracts a 2 degree gap from every arc, so one guest in 200 (1.8 degrees) draws as nothing; the money bar (`moneyBar`) and the over-budget bar (`budgetOverPanel`) draw a $25 spent of a $12,000 budget at about 0.2% of the width; the flat headcount bar and the flat money bar are flex values with no floor.

The canvas boards MN7 and MN11 (the only two in `hostv2/review-artifacts/money-graph-canvas/`) draw four even bands and no small slice, so there is no board rule for a small value; the rule below is this audit's, for a board to accept or change.

## Inventory of proportional graphics in `hostv2/src` and the shared kit

| Graphic | File | Slices | Small-slice behavior |
|---|---|---|---|
| Money well (bands, MN7/MN11) | `PartsKitV2.jsx` `MoneyWell` | up to 5 (6th+ fold) | fixed by the rule (height) |
| Money bar, the head and the flat sheet | `NeuMoneyHead.jsx`, `HostShellV2.jsx` (`data-mbar-seg`), `moneyBar` in `src/lib/moneyFigures.js` | 3 (spent, booked, estimated) | fixed at `moneyBar`, the one place |
| Flat money bar | `PartsKitV2.jsx` (`partbar`) | 3 | fixed (flex through the rule) |
| Over-budget bar | `HostShellV2.jsx` (`bop-bought`, `bop-still`), `src/lib/budgetOverPanel.js` | 2 + the over overlay | fixed at `budgetOverPanel` |
| Guest ring | `NeuGuestsPair.jsx` `ringGradient` | up to 4 arcs | fixed (degrees through the rule) |
| Headcount bar | `src/guestsKit/GuestsPage.jsx` | up to 5 | fixed (flex through the rule) |
| Single-fill bars (bought, cart, paid of cost, plan switcher, hero `--fill`) | `NeuBoughtBar`, `NeuOneAtATime`, `HostShellV2` `neu-vc-bar`, `PlanSwitcherSheet`, `.bar i` | 1 | not a slice problem: a fill of 0 is empty, a fill of 1% is the plan's honest state; not changed |
| Budget dial | `NeuBudgetDial.jsx` | 1 value on a ring | not a slice graph |
| Over-bar (`neu-over-bar-in`, `-past`) | `HostShellV2.jsx` | 2, `flex: max(1, round)` | already floors at 1; open (see below) |

## The small slice rule

Every slice that holds money (or a guest) is drawn at least 2% of its graphic's extent. What the small slices gain is taken from the larger slices in proportion to their size, so the slices still add up to exactly the extent their total earns: a bar or well ends where its total ends and the budget line stays where its figure stands. Nothing in a graphic computes an amount: the legend, the picture's spoken label (now every slice by name and real amount) and the folded list print the figures the one money reader gave them. More than five lines still fold into "Everything else", and picking it lists every folded line with its real amount, each a 44px row that opens that line. A zero or negative line is not a slice: it is not drawn and not listed in the picture or the legend (the Line by line view and the vendor list carry it), which keeps the legend a legend. The rule lives in one function, `sliceExtents` in `src/lib/sliceFloor.js`, called by every graphic above.

Maximum distortion: a lifted slice is drawn up to 2 points of its extent larger than its share (in the well, 6.1px of 306px) and the larger slices together give up the same amount in proportion. With the well's cap of five bands at most four slices are lifted, so the biggest band is drawn at most 8 points of the fill (24px) shorter than true, and only when four lines are each a fraction of a percent. A slice of 2% or more is never moved by the rule, so ordinary plans draw as before (moneyGraph.spec.mjs and its 18 and 16px phone gaps stay green).

## Proof

- Unit, `hostv2/test/aSmallSliceIsStillDrawn.test.mjs` (9 tests): red-proof by setting `SLICE_FLOOR` to 0, 5 of 9 fail; green with 0.02.
- Spec, `hostv2/e2e/smallSlices.spec.mjs`: 10 data cases plus 3 sparse ones, at 1440, 820 and 390, dark and light. Red before the fix (36 of 36, then 12 of 12), green after. After the fix, on the rebuilt bundle (merged with `origin/neu-money-r2`): `smallSlices.spec.mjs` and the composite 100% green; the neighbor run (moneyGraph, moneyLabelClearsLegend, moneyKeyReservesItsHeight, planMoneyFigureIsTheMoneyScreens, moneyHasOneOwner, everyStatusDotIsADome, planListsMatch) was 227 passed, 45 skipped, 1 failed: `moneyHasOneOwner.spec.mjs:90`, the known red. The e2e red-proof is the pre-fix build; the floor-removed red-proof is the unit test (floor 0).
- Side by side (owner rule), `hostv2/review-artifacts/small-slices/composite-1440.png` and `composite-390.png`: BOARD (MN7) | BUILT before | BUILT after, script `hostv2/e2e/smallSlicesComposite.spec.mjs` (`SS_TAG=before`, then `after`).
- Single source: `test/singleSourceRatchets.test.mjs` green, baseline untouched, no new hex.

## Open

- The two flat bars the rule does not reach: `neu-over-bar-in`/`-past` (flex floored at 1, not 2%).
- The well still folds at six lines; the fold is the pre-existing rule, left alone.
- The owner's own picture: not seen. If it was a different graphic or a different plan, a screenshot would settle which.
- Not rendered: the guest ring, the money bar and the headcount bar are proven by unit test only.
- `src/lib/__tests__/moneyResearch2026.test.js` fails on `origin/neu-preview` with or without this branch (a census count of 11 where 10 is expected); unrelated.
