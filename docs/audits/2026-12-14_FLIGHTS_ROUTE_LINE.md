# Flights: the route line and the status chip on a fare row (December 14, 2026)

Builder record, branch `neu-flights-routeline`, tracker item F37, from `origin/neu-preview` at `c74f6308b`. I built it and I do not score it. Owner ruling (his words): "the side by sides for flight list show more readable travel details and line for travel to from with airplane icon for direction and lowest total or chip with the status dot." Added to the same row on December 14: "in dark the airline logos have gradient fill of white; either make it a solid fill with edge or get rid of the fill for dark theme."

Scope: the fare row on Compare and Drafts, from 720px up (the phone's cards are unchanged on purpose), and the one tile class every airline surface shares. Not touched: the header, counter, tabs, panel, the expired row, the money wording.

## 1. What the boards draw (and what they do not)

Read from the canvas `Xs2NMYKQ9LpKQv4iwF2nUv`, files `project/FD1.dc.html` (Compare) and `project/FD2.dc.html` (Drafts) by `read_file`, and the audit's renders `FD1-board.png` and `FD2-board.png` (taken from commit `b3572fe70`, copied here as `board-FD1.png`, `board-FD2.png`; I opened both). I did not render the boards myself.

- Row of FD1 and FD2: three columns (identity, route, price). The route is: departure time 17px / 700, a 2px line `#4A4F57` with the stops and duration in 12px text centered ABOVE it ("9h · 1 stop CLT"), an 8px dot on the line at 50% when there is a stop, then the arrival time. The return leg is NOT a route line: it is one 12px text line under it ("Back 12:30p -> 8:50p · 1 stop · 7h 20m").
- No airplane icon anywhere on the row, and no airport codes on the row (the codes appear once in the kicker "IAD -> CUN, Mar 13-Mar 18"). The owner's "airplane icon for direction" and the codes are therefore NEW relative to the boards, not drawn on them. I built what he said, and say so here.
- "Lowest total" (FD1): a 12px pill, inset well, 7px green dot `#5DBE8A` with a glow, the words beside it, sitting above the price. FD1 also draws a "Chosen" pill with a blue dot `#4DA3FF`. FD2 (Drafts) draws no chip at all; its status is the "Kept" tag with a check mark and "Pick travelers first".
- 28px price, 15px airline name, a 40px white tile.

## 2. What I built

One leg is ONE line: the home airport code and its time, a 2px wire with a plane on it, the far airport's time and code, then the stops, duration and stopover in 12px type. Two legs, outbound then return.
- Every leg reads left to right in time order (round 2, owner option 1): its own origin code and departure time, the plane, the arrival time with its +1 mark, then the destination code. The return leg therefore starts at the far airport. The plane points right on both legs; the order of the codes carries the direction. The return's meta starts with "Back".
- Codes: a draft's own from/to when Kayak gave three letters, else the plan's search route (kept fares lose their route in `addPastedFare`, so Compare uses the plan's). No code is drawn when neither exists.
- The plane is a new `plane` mark in `src/glyphs.jsx` (the family: 16 grid, 1.5 stroke, round, `currentColor`), used as `<Glyph name="plane" />`. No new dependency, no emoji, no new inline `<svg>` outside `glyphs.jsx`.
- Screen readers get one sentence per leg ("BWI to CUN, 6:10a -> 2:10p · 1 stop · 9h"); the drawn parts are `aria-hidden`.
- The "Lowest total" chip now has a dot (`--neu-status-done`) next to its words; "Chosen" gets a dot in `--neu-status-now`. Tie rule (unchanged): every fare equal to the lowest total carries the chip; with a single kept fare there is none. The chip stays where the build had it (beside the airline), not above the price as FD1 draws it, because moving it would cost row height. Drafts get no chip (the board draws none).
- Tokens only; no new hex. Phone (under 720px): unchanged, text lines and a dot-less chip.
- Drafts at 1440: when the list column is over 900px the middle column is widened a little (`@container (min-width: 901px)`) so a route line and its stops fit on one line.

## 3. The dark logo tile

Reproduced first. Computed on a tile in dark: `background-color rgb(255,255,255)`, `background-image none`, `box-shadow` = `4px 4px 9px` and `-4px -4px 9px` INSET plus a 1px inset rim. So the gradient is the carve shadow the tile inherits from `.neu-fl-mark` (`box-shadow:var(--neu-carve)`), painted over the white; it is not a filter, an opacity or an image's own gradient. 4x render before: `before-tile-dark-4x.png` (white fading to gray at the edges). Read.
Decision (mine, not the owner's second option): a SOLID white fill with a 1px edge, not no fill. I rendered six logos (Delta, American, Southwest, United, Frontier, Alaska) on the dark page with no ground (`logos-on-dark.png`, read): Alaska's navy wordmark, Delta's dark-red half and American's dark swoosh are not legible without the white; the claim holds for at least three of six.
Fix: one rule, dark only, `:root[data-theme="dark"] [data-neu] .neu-fl-mark.has-logo{ box-shadow:none; background-image:none; border:1px solid var(--neu-c-edge); padding:2px; }`. The white stays the existing literal (it was already on the `.has-logo` rule; I added none). 2px padding plus the 1px border keeps the logo's 26px. Light is not touched: computed values asserted equal to before (white, carve shadow, no border, 32 by 32 or 64 wide), plus the 4x light render. The code-letter fallback tile (no logo) has the same carve but is not a white fill, so it is not the same defect; not changed.

## 4. Checks, written first

New specs (desktop project, own viewports): `hostv2/e2e/flightsRouteLine.spec.mjs` (31 tests) and `hostv2/e2e/flightsLogoTile.spec.mjs` (8 tests). On the unfixed build (the dist from `c74f6308b`) the route, chip, contrast and rotation tests failed; the logo tests failed in dark. After the fix all 39 pass. One shared-kit edit: `flightsBuildKit.mjs` `boot()` takes an optional `theme` (adds `&theme=`), backward compatible.

Each distinct fault was reintroduced and watched going red (build A, build B), then removed:
| Fault reintroduced | Check that went red |
|---|---|
| plane missing on the return leg | "each row draws both legs ... a plane on the back leg of Delta" (all 6 size/screen cases) |
| return leg mirrored again (times swapped plus the scaleX rule) | round 2 reading-order tests and "both planes point right" (see Round 2) |
| chip without a dot | "words and a dot ...", the tie test, and both contrast tests on Compare |
| truncation (clock clipped to 2.2ch with ellipsis) | "times, stops and duration ... not clipped: 7:05a" (6 cases) |
| row too tall (leg min-height 56px) | "Compare: no row grows more than 12px" (176 against 105) and the Drafts one (148 against 95) |
| carve shadow back on the dark tile | the 4 dark tile tests ("no inset shadow layer") |

Measured, all from `getBoundingClientRect` / `getComputedStyle`:
- Both legs have from-code, plane, to-code in that order; outbound plane transform is none (x scale 1), return is x scale -1; codes equal on both legs.
- Times, stops and duration present, each part `scrollWidth <= clientWidth`, no `text-overflow: ellipsis`, inside the row; every size.
- Chip: text "Lowest total" and a dot element at least 8 by 8; exactly American ($655 of four) carries it; the tie case (Delta set to $655) puts it on both; one fare alone has none.
- Every control at least 44px; no horizontal overflow; airline tile on every row; the phone has no route lines.
- Contrast, dark and light, Compare and Drafts: route text at least 4.5:1, plane and dot at least 3:1 against the ground they sit on.
- Rotation 1180x820 -> 820x1180 -> 1180x820 (touch): Compare keeps the Fastest tab, the focused fare, the focused button, no row remounted, the same planes; Drafts keeps two ticked rows, the traveler pick, the same planes.
- Tile in dark on four surfaces (Compare row, side panel, "What choosing changes", Drafts row): flat white, `background-image: none`, no inset shadow, a 1px edge at least 3:1 against its ground, `filter: none`, 32px high, 32 or 64 wide, logo 26px.

Row heights, 1440x900 (rows in order):
| Screen | Before | After |
|---|---|---|
| Compare, four fares | 105, 105, 105, 105 | 105, 105, 105, 105 |
| Drafts, owner's 10-option paste | 95, 74, 120, 74, 95, 120, 74, 74, 74, 74 | 79, 79, 107, 79, 92, 117, 79, 79, 79, 79 |

First fare top at 1440x900: unchanged (the spec asserts at most 330, passes). Other sizes, after (no assertion; reported): Compare 1180x820 106, 132, 106, 106 -> 137, 148, 137, 122 (up to +31); Compare 820x1180 105 each -> 105 each; Drafts 1180x820 108..146 -> 120..145; Drafts 820x1180 129..146 -> 126..145. The 1180 Compare rows grew because the list column there is only about 320px for the middle, so each leg's stops wrap to a second line. Not within the 12px asked at 1440, so I did not chase it; flagging.

Regression, desktop + mobile projects: `airlineMarksEverywhere`, `compareSort`, `flightsCompareRows`, `flightsDraftsKeep`, `flightsMeasures`, `flightsPhoneUnchanged`, `flightsRotation`, `flightsShortAndSplit`, `flightsStages`, `flightsTopOfScreen`, `pasteResults`, `theIpadPartsFollowTheirBoards`, `tripBookings`, the four `lodging*`: 360 passed, 0 failed, 156 skipped (project skips). A second run of the new specs plus `flightsMeasures`, `flightsPhoneUnchanged`, `flightsCompareRows`, `airlineMarksEverywhere` after the final glyph change: 95 passed, 0 failed, 89 skipped. No existing spec was changed, because the markup the existing assertions read did not change (the draft time text is kept in the screen-reader sentence, so `pasteResults` still finds "6:00a -> 12:19p" and "via CLT"). Owner rulings (layover filter inclusive at 4h00m, Kayak's labels as a gray tag, traveler count and Keep, airline tile, sort chips from three fares, money headline, more than one kept fare) are asserted by those existing specs and passed. Vitest (hostv2): 43 failed in both plain preview and this branch, the identical 43 names (counts of tests 1433 and 1396 are unstable); none is new.

## 5. Screenshots I opened (`hostv2/review-artifacts/flights-routeline/`)

Before and after, Compare and Drafts, 1440x900, 1180x820, 820x1180, 390x844, dark and light (32 images, all captured). Opened and read: board FD1 and FD2; before Compare 1440 dark; after Compare 1440 dark, 1440 light, 1180 dark; after Drafts 1440 dark (twice, once before tightening, once final), 820 light; after Compare 390 dark; the 3x route crop; the 4x tile before and after; `logos-on-dark.png`. Not opened (captured, not read): the remaining size/theme pairs, including all of the 390 Drafts and the light-theme 1180 and 820 Compare.

## 6. What differs from the board, and why

- The board has no plane and no codes; the owner asked for both. The return leg is a route line here (the board draws a text line).
- The board's route line has the stops over the wire and a dot at the stop; here the stops sit after the line so a leg is one line high; with the stops stacked over the wire, two legs would cost about 40px more per Drafts row.
- The chip is beside the airline, not above the price.
- Round 1 fixed the airports at the ends so the return read arrival time first at the left; the independent score found that fails the reading-order check on 14 of 14 return legs, and the owner ruled option 1 (time order). See Round 2.
- Drafts show no chip, as the board draws none.

## 7. Not verified

Real Safari and a real iPad (all Chromium with emulated viewports, touch emulation only); screen readers (the sentence is in the DOM, never heard); a reading test of whether the route line scans faster; the remaining screenshots listed above; Skyscanner paste codes (Skyscanner gives city names, so those rows use the plan's route); a plan with no home airport (no codes drawn, not tested); `Search again` on expired rows (not changed). The expired row is untouched and has no route line.


## 8. Round 2: time order (December 14, 2026)

Owner chose option 1 after the independent score (8.2; item 1: the mirrored return leg read the arrival time first, and a +1 row read like a next-day departure).

**What changed.** Every leg, outbound and return, reads left to right in time order: departure code and time, plane, arrival time with the +1 mark after it, arrival code. The return leg is "CUN 12:15a, plane, 4:07p BWI +1", its own origin on the left. The plane points right on both legs; the `scaleX(-1)` rule is deleted and the right-hand end no longer uses `row-reverse` (the DOM order is now the visual order). The screen-reader sentence follows the same order. Nothing else moved: chip and dot, dark logo tile, airline tile, phone text lines, Choose view, Keep bar.

**Tests, written first.** In `hostv2/e2e/flightsRouteLine.spec.mjs`: (1) the plane assertion that the return opposes the outbound is now "both planes point right, neither has a negative scale", and the "same codes on both legs" assertion is now "the return starts at the far airport and ends at home"; (2) new "reading order" tests, per leg of every row on Compare (4 rows) and the ten-option Drafts paste at 1440x900, 1180x820, 820x1180 and 390x844 (the phone keeps its text lines, so it asserts no route legs): the DOM order and the on-screen order (sorted by x) must each be departure code, departure time, plane, arrival time (+N), arrival code. Expected clocks and codes come from seed data (KEPT4's `departAt`/`arriveAt`, and the ten pasted options written out as a table), never from the DOM.
- On the round 1 build: 12 of 12 round-2 tests at 3 sizes failed (6 reading order, 6 plane direction; the plane test failed with matrix(-1,0,0,1,0,0)). At 1440x900 the on-screen order was wrong on all 14 return legs (4 Compare, 10 Drafts) and right on all 14 outbound legs; the DOM order was also wrong on the outbound right-hand end (code before time).
- After the fix: flightsRouteLine and flightsLogoTile, 47 passed, 0 failed.

**Red-proof.** Reintroduced the mirror (return legs swap which time sits at which end, plus `scaleX(-1)` on the return plane): "both planes point right" at 1440x900 Compare, and the reading-order tests for Compare and Drafts at 1440x900, all went red. Restored, rebuilt, green.

**Row heights (px, measured).** Round 2 changed no height; every row equals its round 1 value.
| Screen | before F37 | now |
|---|---|---|
| Compare 1440x900 | 105, 105, 105, 105 | 105, 105, 105, 105 |
| Drafts 1440x900 | 95, 74, 120, 74, 95, 120, 74, 74, 74, 74 | 79, 79, 107, 79, 92, 117, 79, 79, 79, 79 |
| Compare 1180x820 | 106, 132, 106, 106 | 137, 148, 137, 122 |
| Drafts 1180x820 | 108, 108, 129, 129, 108, 146, 103, 102, 129, 103 | 126, 126, 126, 126, 126, 145, 120, 120, 120, 120 |

Compare at 1180x820 is taller than before F37 (+16 to +31 px per row; the row asserts only a +12 slack at 1440, and the 1180 case was a round 1 result that round 2 did not change). First fare top is 223 at 1440x900 and 1180x820, under the 330 limit.

**Regression, desktop and mobile:** flightsRouteLine, flightsLogoTile, airlineMarksEverywhere, compareSort, flightsCompareRows, flightsDraftsKeep, flightsMeasures, flightsPhoneUnchanged, flightsRotation, flightsShortAndSplit, flightsStages, flightsTopOfScreen, pasteResults, theIpadPartsFollowTheirBoards, tripBookings, lodgingCockpit, lodgingReachesTheAccount, lodgingSpendGuard, lodgingWearsTheAppFrame: 407 passed, 0 failed, 203 skipped (new specs skip the mobile project).

**Not verified.** No new screenshots of the round 2 layout were opened (the layout test measures positions; the earlier round 1 images show the mirrored return and are stale). No reading test with a person; real Safari or iPad; screen readers. The Compare 1180x820 growth above is not fixed here.
