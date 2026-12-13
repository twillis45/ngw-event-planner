# Mobile "Your money" money graph, second independent re-score against MN7, MN11 and the leaders

Independent check, December 13, 2026, on `origin/neu-preview` tip `f9c934fcb`. Boards read from `project/MN7.dc.html` and `project/MN11.dc.html` only. Nothing here is inherited from the builder. The prior review (`2026-12-13_MONEY_GRAPH_RESCORE.md` on `origin/score-money`) scored 7.0.

Screenshots and the measurement JSON are in `hostv2/review-artifacts/score-money2/` in the scoring worktree (`.../scratchpad/score-money2`); they are not committed. My three measuring specs (`e2e/zzScoreMoney2*.spec.mjs`) are not committed either.

## Score: 7.5 / 10. Not blessed (bar is 10+).

Up 0.5 from 7.0. The board-copy asserts, the footnote, the owner-ruled headline, the light-theme lamp, the spent line with cents and the legend capped at the well's height are all real and measured. The page now fails where it matters most for MN11: on the default over-budget plan at 360, the way-back keys are cut off and the tally is hidden, and with a long category name the legend loses a row. Both pass the 47 shipped specs.

## What was run (all on the `mobile` Playwright project, build `AUTH_BYPASS=false npm run e2e:build`)

- `moneyGraph`, `moneyBoards`, `moneyMoreSheet`, `moneyOverTheWayBack`, `groupMoneyA`, `moneyAndFoodOnABigScreen`: **47 passed, 0 failed**. `moneyHasOneOwner.spec.mjs:90` was not run (not requested; the brief says it fails on plain preview).
- My own measuring specs: 16 renders (360/390/430 x dark/light x under/over, plus a long category name at 360 and 390 dark), then two probes (way-back column geometry at 3 widths x 3 plans; legend row versus spent line at 360). Geometry is read from the DOM; screenshots were opened and looked at.
- Red-proofs (fault in source, rebuilt, spec watched failing, reverted with `git checkout`, tree clean afterward):
  1. Footnote gated off (`{false ? <p ... data-money-footnote>`): `MN7 footnote at 390` fails, "a footnote under the rows", received null.
  2. Headline copy changed to "left in $2,000 budget": `the money headline at 390 (under, dark)` fails, expected "$623 left of your $2,000 budget", received "$623 left in $2,000 budget".
  3. Light-theme lamp background set transparent: `over budget has its own tone in light` fails, "over headline is amber: its text or its lamp", expected over 60, received 0.
  The three faults were applied in one build and each failed on its own named assert.
- Not red-proofed by me: the way-back column asserts, the 11px/4.5:1 text floor, the hatch 3:1 assert (I relied on the 47 passing and did not reintroduce those faults).

## Per-element table (measured; board numbers from the board HTML)

| Board element | Built, measured | Status |
|---|---|---|
| Well 118 x 360, left at the 24px padding | 118 x 360 at 360, 390, 430; left 24 | Built |
| Legend beside the well, 18px gap, same height as the well | left 160, height 360 = well at all three widths (under, standard names) | Built |
| Legend never taller than the well with a long name | Legend box stays 360, but its fifth row (DJ, $400) sits at y 622.7 to 666.7 against a legend bottom of 663.2 and overlaps the "Spent so far" line (645.7 to 663.2) at 360; in the screenshot the DJ row is not visible at all (cause not isolated) | Partly (broken in one case) |
| Headline, figure first, words beneath | "$623 left of your $2,000 budget" / "$777 over your $600 budget"; figure and words left edge 26, title left edge 26 at every width | Built (per owner ruling; board mock figures not expected) |
| Dot hung in the margin | 7px lamp, left edge x = 11 at 360, 390 and 430 (figure left 26 minus 8px margin minus 7px). 11px from the screen edge, not clipped, outside the 24px gutter | Built |
| Over tone | Dark: amber figure plus lamp. Light: ink figure plus amber lamp (spec asserts lamp 3:1). Red-proofed | Built |
| Budget line over the well, spent line dashed green | present, honest scale asserted by spec (not re-measured by me except by the 47 passing) | Built |
| Hatch past the line | present over, absent under, seen in dark and light screenshots; amber on the bands, reads clearly | Built |
| Legend top: "The line · your budget", figure, "The well fills to what it should cost: $x" | present | Built |
| Spent line | "Spent so far · $300" (cents: spec passes with a $374.30 plan) | Built |
| Rows "Log a payment" / "Owed to vendors" | present, 54px plates | Built |
| Footnote | "Sized for 10–14 guests. Every band is an estimate until something is booked." (board: "12 guests"; the range comes from the sizing engine) under the rows. The same "This budget is sized for 10–14 guests." also stands under the headline, so the count is said twice | Built (ruling on "12" vs range) |
| MN11 "Start with what's still flexible — unbought, nothing committed." | "Start with what’s still flexible." (the tail is dropped; the spec asserts the short form) | Partly |
| MN11 keys beside the well, 16px gap, three keys | Beside, left 160 (gap 18 not 16). Keys are 58 to 160 px tall (board 56). At 360 the column scrolls inside the well height: scrollHeight 428 vs 360, third key cut by 75px, tally off the box (bottom 731 vs column bottom 663) | Partly (clipped at 360) |
| MN11 tally "Picked: −$141 · still $186 over" | resting text "Pick what to trim — the tally shows what is still over." exists; picked text not exercised by me | Partly |
| MN11 "Open the list" | present in the footer block | Built |
| MN11 footnote with the beer tradeoff | only "Hatched: the part past your line." | Partly |
| Places bar only at the bottom | a fixed bottom button ("Review vendor payments" / "Open your money", 52px tall) sits over the rows in the first view; the page scrolls clear of it (spec asserts, passes) | Extra element |
| "The well / Line by line" switch | present above the well, 46px | Extra element |
| More key | 44 x 44, aria-label "More" (board 40) | Built |
| Legend rows | 44px tall, swatch, name, right-aligned figure, no chevron | Built |

Tap targets measured: More 44, switch 46, legend rows 44, way-back keys 58 or more, bottom button 52. No side scroll at 360, 390, 430 in any of the 16 renders (`scrollWidth` equals viewport).

## Leaders (Mobbin, iOS, searched December 13, 2026; screens opened and looked at)

Copilot (Rent detail "$1,536.15 spent / $452 left" with a budget-line tag "$1,988" at the line; Categories list spent / bar / budget with red, amber, green state; monthly "$1,353 over" with red dot), Monarch (budget screen "Left to budget -$1,250" in a red banner; chart with the dashed line labeled "Budget $500"), Monzo (target screen: "Your spending target is £800 ... £160.67 left to spend"; average spend chart with a dashed "£1.4K AVG" line labeled at the line). Revolut and GoPay were reached in the earlier review; I did not re-open them. Mobbin shows screens, not their figures or test results.

Four properties the leaders share, and the build scored in each (10 is the bar):

| Property | What the leaders do | Built | Score |
|---|---|---|---|
| 1. One answer with its denominator in one glance | "$452 left" under the spent figure; "£160.67 left" beside the target | "$623" over "left of your $2,000 budget", one view, figure and budget together | 8.5 |
| 2. State shown by tone and by a word where the number is read | Monarch red banner plus the signed figure; Copilot "$1,353 over" with a red dot | Amber figure plus lamp plus "over your $600 budget" (dark); amber lamp plus words (light). Under has no tone, which is how Copilot reads too | 8.5 |
| 3. The budget line is labeled at the line | Copilot tag "$1,988" and Monarch "Budget $500" sit on the line | The line is unlabeled; its figure is in the legend column, level with the well top, 40 to 50px away from where the line sits | 6 |
| 4. A breakdown whose rows are the controls, readable at any length | Copilot rows: name, bar, figure, nothing cut | Standard names fine; long names wrap to 5 lines and the fifth row is lost at 360; over case cuts keys and the tally at 360, and at long names also at 390 and 430 (probe: scrollHeight 513 and 394 vs 360) | 6 |

Overall 7.5. Not a 10 in any column.

## Findings, ranked

Tags: (a) code, machine check and red-proof fault named; (b) owner ruling; (c) needs real players.

1. **(a) Over budget at 360: the way-back column clips its own contents.** The column is `overflow-y:auto` at the well's 360px height (`.neu-wq-wayscol`, `neu-vp-money.css:167`). At 360 with the ordinary plan its content is 428 tall, the third key ("Skip or trim canopies") is cut mid-line, and the tally is out of view; `overflow-wrap:anywhere` breaks "photographer" as "photogra / pher" at 176px wide. Long vendor names make it worse at every width: scrollHeight 581 at 360, 513 at 390, 394 at 430, with the second key 279 to 313px tall (seventeen lines at 360). The board's keys are short, single-line ("Trim or swap the beer"). Check: at 360, 390 and 430 over, every `.neu-wq-way` and `[data-money-tally]` has bottom at or under the column's bottom with no scrolling, and no key text breaks inside a word. Red-proof: use the long-name plan, or narrow the column by 40px. The shipped `MN11 over budget` spec checks only `col.b <= well.b` and key height at least 44, so it cannot see this.
2. **(a) Long category name at 360: the largest band's legend row vanishes under the spent line.** DOM: DJ row 622.7 to 666.7, spent line 645.7 to 663.2, legend bottom 663.2; screenshot shows no DJ row. The shipped test "a long name wraps whole" checks only `cut` flags and `legend.h <= well.h`, both of which pass. Check: each `[data-leg-band]` bottom at or above the spent line top, and `elementFromPoint` at each row's centre returns that row. Red-proof: the `LONG` plan at 360. Not checked: whether the same overlap exists at 390 (rows end at 650; the spent line top was not measured there).
3. **(b) "est." honesty relies on the footnote, which is below the fold.** The headline lost "(est.)" by owner ruling. The headline figure is budget minus the expected cost ($2,000 minus $1,377), not budget minus money spent ($300 spent), so "$623 left" can be read as cash left. The in-view qualifier is "The well fills to what it should cost: $1,377"; the footnote "Every band is an estimate until something is booked." is after the rows and under the bottom button until scrolled (not in the first view at 390x844 in my screenshots). Ruling needed: keep, or put a short qualifier next to the figure.
4. **(b) The budget line has no label at the line** (leader property 3). Moving the figure to a tag on the line is a design change the board does not show.
5. **(a) The same sentence appears twice.** "This budget is sized for 10–14 guests." under the headline and "Sized for 10–14 guests." in the footnote (screenshots). Check: the guest-count text occurs once. Or ruling (b) on which stays; the board has only the footnote.
6. **(b) Extra elements not on the boards:** the "The well / Line by line" switch and the fixed bottom button that sits over the rows in the first view (the page scrolls clear, spec-proven). Also the MN11 flexible line drops "— unbought, nothing committed", legend rows have no chevron, the MN11 gap is 18 where the board has 16, and the footnote omits the beer tradeoff.
7. **(a) The spec would pass these defects.** Add the two checks in findings 1 and 2 to `moneyGraph.spec.mjs` before more building.
8. **(c) Needs real players.** Whether "$623 left of your $2,000 budget" reads as cash in hand or as a prediction; whether the unlabeled line is understood; whether a host finds the hidden tally and the third key by scrolling inside a 360px column (nested scroll on a phone is a known trap).

Reads as a verdict? No. "over your $600 budget" is a state, the keys are imperatives about what to trim ("Do the DJ yourself instead of DJ Example"), and the legend's "should cost" is the only normative word. No grade, no "bad", no red alarm. The amber figure is a tone, not a judgment.

## What I could not verify

- Real iOS Safari; everything here is Chromium on the `mobile` project.
- The cause of the invisible DJ row (finding 2); only the overlap in the DOM and its absence in the pixels.
- Whether a thumb can scroll the clipped way-back column (the column is scrollable by CSS; I did not touch-drive it).
- Tally text once keys are picked ("Picked: −$x · still $y over"); I did not click a key.
- The 390 long-name overlap with the spent line; light-theme long names; 430 long under case geometry beyond legend height.
- Budget line weight (board 2px) and band corner radii: not re-measured this round.
- `moneyHasOneOwner.spec.mjs:90`: not run.
- Revolut and GoPay were not re-opened; Mobbin gives screens, not their numbers or their usability results.
- Real hosts' comprehension (finding 8).
