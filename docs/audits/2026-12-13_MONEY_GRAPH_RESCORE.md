# Mobile money graph ("the well") re-score against canvas MN7 and MN11

Independent re-check, December 13, 2026. Branch under review: `origin/neu-money-graph` at `590015d3c` (diff against `origin/neu-preview`: `moneyGraph.spec.mjs`, `PartsKitV2.jsx` MoneyWell, `neu-vp-money.css`, `neu-money.css`, `neuTokens.json`). Boards read from the canvas files `project/MN7.dc.html` and `project/MN11.dc.html` only. Nothing here is inherited from the builder's notes.

Screenshots and per-scenario JSON measurements are in `hostv2/review-artifacts/score-money/` in the scoring worktree (`/private/tmp/claude-501/s/510490168880/scratchpad/score-money`). They were not committed (the brief limits this branch to the report).

## Score: 7.0 / 10. Not blessed (bar is 10+).

The picture itself (well, bands, line, legend column) now matches the board's geometry to the pixel and its scale is provably honest. The page around the picture does not match the board: the headline, the footnote, the spent line and every MN11 element except the hatch differ or are absent, and two elements the board does not have are present. Scored on the code, rendered and measured, not against the previous build.

## What was run

- Build: `AUTH_BYPASS=false npm run e2e:build`, preview on a local port (ports in `playwright.config.mjs` shifted by sed, never staged, reverted).
- `e2e/moneyGraph.spec.mjs`, project `mobile`: **18 of 18 pass** (360/390/430 x dark/light x under/over).
- My own measuring spec (`e2e/zzScoreMoney.spec.mjs`, not committed): 13 renders, 360/390/430, dark and light, under and over, plus zero spend, 150 guests, a very long vendor/category name (360 and 390), 2 guests / $100 budget, and a zero budget. Bounding boxes read from the DOM, screenshots read by eye.
- Money regression specs (`moneyBoards`, `moneyOverTheWayBack`, `moneyMoreSheet`, `groupMoneyA`, `moneyHasOneOwner`, `oneDoorToTheTablesAndOneMoneyWidth`) across all projects: **157 passed, 18 skipped, 7 failed**. All 7 failures are one test (`moneyHasOneOwner.spec.mjs:90`, once per project): a Playwright strict-mode violation, `getByText('Hearthstone Catering Co. marked paid in full')` resolves to the toast and to `#neu-ax-live`. No file in this diff touches either. I did NOT run it on `neu-preview`, so "pre-existing" is likely, not proven.
- Red-proofs (fault reintroduced, spec watched failing, fault reverted, source tree clean afterward):
  1. `lineOver` 6 to 0 in `neuTokens.json`: fails "the line overhangs the well by 6px each side" (received 12 vs at most 1).
  2. Spent line drawn at `pct(mf.spent * 2)`: fails "the spent line stands at the spent figure" (error 1.04 vs under 0.05).
  3. Hatch gated off (`false && ...neu-wq-past`): fails `expect(g.hatched).toBe(true)` on the over scenario.

## Per-element table (board vs built, measured)

Measured at 390x844 unless stated. Board numbers from the board HTML.

| Element | Board | Measured | Status |
|---|---|---|---|
| Screen padding / column | 24 / 342 | well left 24; rows 24-366, width 342 | Built |
| Well size | 118 x 360 | 118 x 360 at 360, 390 and 430 | Built |
| Gap, legend column | 18 / 206 | legend starts 160 (24+118+18), width 206; 176 at 360, 246 at 430 | Built |
| Band inset | 8px | band left 32, right 134 (well 24-142) | Built |
| Band corners | bottom band 0 0 20 20, others 4 | bottom 0 0 22 22 (well radius minus inset); 2px off | Built (2px) |
| Budget line overhang | 6px each side | line 18-148 vs well 24-142 | Built |
| Budget line position | center 314 from well bottom | 663.2 - 349.0 = 314 | Built |
| Budget line weight | 2px | 3px | Partly (1px) |
| Honest scale | n/a (board's own bands are not proportional) | 61.2, 44.7, 38.2, 35.4, 31.3 px for $400, $292, $250, $231, $204 = 0.153 px per dollar for all; spent line inside 5% | Built (better than board) |
| Hatch past the line | amber 135 degree, from line to top of bands | amber hatch, line to top of bands (spec asserts present only when over) | Built |
| Legend rows | swatch 14, name, figure per band | swatch, name, right-aligned figure, 46px rows, 5 of 5 bands named | Built |
| Legend top | "The line · your budget" / $ / "The well fills to what it should cost: $x" | same three lines | Built |
| Spent line in legend | "Spent so far · $374.30" | "Spent so far · $300 · $1,077 still to pay": no cents, extra clause | Partly |
| Headline | small "Your money · left" over $73, 38px / 800 | page title "Your money", then "Room left in your budget (est.)" over $623, 44px | Not built |
| More key | bare dots, 40px round | bare dots present (same as the board); size and accessible name not measured | Partly (unverified) |
| Rows | "Log a payment" / "Owed to vendors", two plates, chevrons | both present, subtitles word for word; plate 342 x 116 | Built |
| Footnote | "Sized for 12 guests. Every band is an estimate until something is booked." | absent. "This budget is sized for 10-14 guests." sits above the well; "$1,377 expected against your $2,000 budget. How we got this" below the rows | Not built |
| Places bar | four-tab bar, nothing over it | present, but a fixed bar ("Review vendor payments" / "Open your money") also sits at the bottom; at 390x844 first view it covers the "Owed to vendors" row (screenshot, not box-measured) | Partly |
| The well / Line by line switch | not on board | present above the well | Extra element |
| MN11 headline | "Over your $400 budget by" / $327 | "Expected over by (est.)" / $777, amber in dark, plain ink in light | Not built |
| MN11 flexible line | "Start with what's still flexible — unbought, nothing committed." | absent; heading is "Find a way back under" | Not built |
| MN11 list position | three keys beside the well, 16px gap | below the well, full width, vendor-swap options first ("Do the DJ yourself...") then "Skip or trim canopies" | Not built |
| MN11 tally | "Picked: −$141 · still $186 over" | exists, but resting text is "Pick what to trim — the tally shows what is still over." | Partly |
| MN11 "Open the list" | blue-edge button | present in the section, plus the bottom bar | Built |
| MN11 footnote | beer tradeoff + "Hatched: the part past your line." | only "Hatched: the part past your line." | Partly |

Tally: 11 built (counting the two 1-2px deviations), 5 partly, 6 not built, 1 extra element.

## Leaders (Mobbin, iOS, searched December 13, 2026)

Monzo (Trends, target: "85% left of target", amount "left to spend"), Copilot (Dashboard: "$577 left out of $2,927 budgeted", "$99 under" tag), GoPay (Remaining budget bar, "on track"), Revolut (Budget: "$79 left to spend", "On track"), Monarch (Budget: Budget / Actual / Remaining). Three structural properties they share:

1. **One answer with its denominator in one glance.** "$577 left out of $2,927 budgeted." Built: "$623" and the "$2,000" live in different places (headline vs legend top), and the label is "(est.)" prose. Weak.
2. **A state word at the place you read the number.** "$99 under", "On track", "Over by". Built: the over state is carried by color (amber in dark, none in light) and "Expected over by"; no word for under. Weak.
3. **A breakdown whose rows are the controls, figures right-aligned.** Built: strong. Swatch, name, right-aligned figure, 46px rows that pick a band; not visibly tappable (no chevron).

## Findings, ranked

Tags: (a) code, machine check plus red-proof fault named; (b) owner ruling; (c) real players.

1. **(b) Headline: board copy or engine-honest copy.** Board "Your money · left $73" / MN11 "Over your $400 budget by $327" versus built "Room left in your budget (est.)" and "Expected over by (est.)". The board's $327 over a $400 budget cannot be reproduced from the same figures the built page uses (built over is expected minus budget), so this is a ruling on which number is the headline, not a string swap. Builder's admitted gap: confirmed.
2. **(a) MN11 flexible line missing, list below not beside.** Check: assert the text "Start with what's still flexible" exists and that the list's left edge is at or beyond the well's right edge when over. Red-proof: remove the line / revert the layout. Admitted gaps: both confirmed. The list order also leads with vendor swaps, not unbought items; that part is an owner ruling.
3. **(a) Footnote absent.** Assert "Every band is an estimate until something is booked." is on the page, under the rows. Red-proof: delete it. Admitted: confirmed ("sized for 10-14 guests" is elsewhere and different).
4. **(a) `moneyGraph.spec.mjs` encodes the builder's copy, not the board's.** It matches `Spent so far · $` with any trailing text and never checks headline, footnote, rows or any MN11 element. It passes 18 of 18 while 6 board elements are missing. Fix: add board-copy asserts (items 1-3, 6) so the spec fails against the board.
5. **(a) Legend taller than the well.** Legend 379.5 px vs well 360 at 390 and 360; 384.5 (390) and 418.5 (360) with a long category name. Board: legend exactly the well height. Long names wrap to 5 lines at 360 (no clipping, no ellipsis, no overlap: `legclip` false in every scenario), but the legend then runs past the well's base. Check: legend bottom is at most well bottom for the standard 5-band case; red-proof: add a band or lengthen a label. Truncation risk itself: not found.
6. **(a) Light-theme over state has no tone.** Dark over headline is amber; light is plain ink (`over-360-light`). Check: the over headline color differs from the under headline color in both themes. Red-proof: force the same color.
7. **(a) Bottom bar covers "Owed to vendors" at 390x844 on first view.** Seen in `under-390-dark-view.png`; at 430x932 both rows are clear. Board shows both rows with nothing over them. Check: both rows' boxes fully above the fixed bar's top at load, 390x844 and 360x780. Not box-measured by me, so confirm before fixing.
8. **(b) The well / Line by line switch and the fixed bottom CTA** are not on either board. Keep, move, or drop. Also "still to pay" and cents on the spent line.
9. **(a) Spent line copy.** Board "Spent so far · $374.30"; built drops cents and appends "· $1,077 still to pay" (which counts unbooked estimates as owed). Match the board or rule on it (b).
10. **(c) Real players.** Does a host read "The well fills to what it should cost: $1,377" as a prediction, not money gone? Does the hatch read as "past your line"? Does the untitled swatch ramp read as a key without a chevron? None tested with people.
11. **Admitted gap "More key bare dots": not a gap against the board.** MN7's More key is bare dots with `aria-label="More"`. Not verified: the built key's accessible name, and its 40px size.
12. **Admitted gap "430 not eyeballed": now eyeballed** (`under-430-dark-view.png`, `over-430-*`): legend 246 wide, nothing clipped, both rows clear of the bar. Geometry numbers pass at 430.

Other checks run, no defect found: contrast of marks (spec asserts 3:1 for every band, budget line and spent line, passing in all 12 phone configs; the hatch's own contrast is NOT asserted and I did not measure it); no side scroll at 360/390/430; 150 guests (5 bands, same geometry); zero spend (spent line and its legend clause handled, no well break); 2 guests / $100 (4 bands, line at the right scale).

## What I could not verify

- Whether the `moneyHasOneOwner` failure exists on `neu-preview` (not run there).
- The More key's accessible name and size; hatch contrast; a one-band well (the plan model always produced 4 or 5 bands in my scenarios).
- Bottom-bar overlap by box measurement (screenshot only).
- A budget of $0: no well renders at all (page shows sections list), so there is no graph state to score.
- Real hosts' comprehension (item 10); Mobbin shows leaders' screens, not their numbers or tests.
- Real iOS Safari: everything here is Chromium (Playwright `mobile` project).
