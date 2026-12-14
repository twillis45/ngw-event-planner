# Flights iPad boards FD8-FD11: independent score

Date: 12/13/2026. Reviewer is not the drawer and not the FD1-FD7 reviewers. I did not receive the drawer's report; "drawer claim" below means the board titles, the board copy, and what `fdgen/test-rotate.mjs` asserts. I read that script, then wrote and ran my own.

Screenshots and scripts: `hostv2/review-artifacts/flights-ipad-score/` (board shots `FD*-mine.png`, rotation, 640-high stress; built-app shots `real-*.png`). Scripts: `scratchpad/ipadscore/{m1,m2,m3,real,real2,real3,real4,real5}.mjs` with raw output beside them (`*.out`).

## Bottom line

**No board reaches 10. Overall 7.0 (FD8 7.0, FD9 7.0, FD10 7.0, FD11 7.0).** What the boards do well: every fare price is in the first viewport at both orientations on the four initial states, price is the largest type (28 px), text is at least 6.19:1, tap targets on the main controls are 44 px or more, and rotation of the board itself loses nothing. What keeps them under 10, in order of weight:

1. **The boards are not the screen an iPad will show in landscape.** The built shell puts a 318 px sidebar beside the page at 1024 and up, so the Flights column is 780 px wide, not 1132 px (FD11) or 820 px (FD9). FD9 and FD11 never draw that sidebar. The rows designed at 820 px will have about 468 px once the 288 px side panel is beside them.
2. **In portrait the action is not in the thumb zone.** On FD8 all three live "Use this one" buttons sit between 18% and 45% of the screen height (lower 60% starts at 40%: one button of three qualifies), and the pinned bottom sheet at y 1025-1152 carries no commit. 422 px (36% of the screen) between the last row and the sheet is empty.
3. **Hostile heights break the popover and the footers.** The frame is `height:100vh; overflow:hidden`. At 1180x640 and 820x640 the Filters popover's Done button ends at y 697-701, off screen, and the popover does not scroll; on FD8/FD9 at 640 high "Type another total" and "See the other 3 pasted options" are cut off with no way to scroll to them.
4. **Control borders are 1.6-2.0:1** (Use this one and Search again 1.98:1, filter chips about 1.6:1) against the 3:1 bar.
5. **The built app does not match the boards in ways that matter on an iPad** (drafts at 1180x820 put the first fare's price at y 1715 on an 820 px screen; Compare shows 2 of 4 prices), and one built defect is a rotation defect: Filters chips drop focus to the page body on any re-render, including rotation (measured below).

## What I did and did not verify

- **Live canvas.** I could list the live artifact `Xs2NMYKQ9LpKQv4iwF2nUv` (owner-only; I cannot open it in a browser). The sha256 of `project/FD8.dc.html`, `FD9`, `FD10`, `FD11` on the canvas equals the local copies in `fdgen/out5/` and `fdgen/pub2/project/` (4f27f866..., ffa4e727..., fb6db540..., 1a0db673...). I did not find `support.js` in the listing, so I used the local runtime (`pub2/project/support.js`, same hash as `out5/support.js`: 3ab73b3f...). **Canvas pixels are not confirmed**: I rendered the files, not the canvas.
- **Browsers.** Headless Chromium only (Playwright, `hasTouch: true`, `tap`). WebKit was not run. Neither is a real iPad: no Safari toolbars, no on-screen keyboard, no safe-area insets, no split-view resize, no `100vh` quirk.
- **Built app.** I served the existing `hostv2/dist` (built after `FlightsCockpit.jsx` last changed; it contains "Keep this one") with `vite preview` on ports 94xx and drove the real Flights screen. Everything under "built" is that bundle, in Chromium.
- **Not run:** the drawer's `test-rotate.mjs` itself, the typed-total rotation case on the boards (my rotation runs focus a live fare, so the Delta input is gone; the drawer says it covered "812"), scroll-position preservation on the boards (their lists do not overflow at 820x1180 or 1180x820, so there is no scroll to preserve), real keyboard, real Safari, real people.
- **My own measurement mistakes, not board defects.** My first rotation check reported "focused row behind the panel" on FD8/FD9 at 1180: it compared vertical position only, and in landscape the panel is beside the rows (row right edge 844, panel left 868). Ignore those two FAIL lines in `m2.out`. My "Keep reachable" FAIL on FD10/FD11 with the popover open is the scrim doing its job (the popover is modal and the bar is inert); with the popover closed Keep is hit-testable at every size tried. My "same draft DOM node" assertion in `real.out`/`real2.out` was wrong (filtering replaces the first draft); the section-level mount flag is the valid one.

## Measured: first viewport, at 820x1180 and 1180x820 (boards, initial state)

| Board | Prices in first viewport | First fare price y | Primary action (size, edges, thumb) | Largest type | Overflow |
|---|---|---|---|---|---|
| FD8 portrait | 4 of 4 ($655, $683 struck, $703, $729) | 216 px | "Use this one" 120x44, one line, 40 px from right, top at 186/399/506 px (18%, 36%, 45% of 1180); "Search again" at 293 | $ 28 px (h1 24) | none |
| FD9 landscape | 4 of 4 | 212 px | same buttons, 348 px from right edge (rows are 820 wide, panel 288 at x 868), tops 182-502 (25-64% of 820) | $ 28 px | none |
| FD10 portrait (popover open) | 5 of 5 dimmed behind the popover | 299 px | "Keep 3 fares" 151x52, 38 px from bottom, 44 px from right, top 1090 (92%): thumb zone | $ 28 px | none |
| FD11 landscape (popover open) | 5 of 5 dimmed | 249 px | "Keep 3 fares" 151x52, 34 px from bottom, 40 px from right, top 734 | $ 28 px | none |

- Nothing covered at the initial states (`elementFromPoint` on each center). Checkbox inputs are 24 px but wrapped in a 44x44 label; the Filters pill is 120x44, travelers 44x44, sort tabs 191x54.
- FD8 sheet: top 1025, bottom 28 px from the bottom edge, list ends at y 603. **Void of 422 px.** FD9: rows end at 599 of 820 (221 px unused under the list).
- On FD8 the focused fare's sheet says "If you use JetBlue, 8:30a to 10:35a, Flights becomes $1,406 / $703 per person x 2 travelers" and has no button. The commit stays on the row at the top. The sheet is information, not action.
- The sheet's "Type a total for this fare" input measures 154x17 (portrait) and 120x17 (landscape) as an element, inside a roughly 43 px box. I did not verify the box is one tap target.
- Text contrast (computed, text on nearest opaque ancestor): lowest 6.19:1 (gray 12-13 px text) on FD8 and FD10. Unchecked checkbox border 6.41:1. Struck-through $683 excluded.
- **Control borders (needs 3:1):** Use this one / Search again 1px rgb(74,79,87) on rgb(30,32,36) = **1.98:1**; filter chips 1px rgb(58,62,69) = about 1.6:1; sort tabs and Remove have no border (text controls). Keep is a raised shadow button with no border.

## Measured: rotation on the boards (own spec, `setViewportSize`, tap)

Rotating P to L to P (FD8, FD10) and L to P to L (FD9, FD11):

| After rotation | Result |
|---|---|
| FD8/FD9: tapped JetBlue; focused fare, sort tab, active element, "no overflow" | kept both ways; panel moves between sheet (top 1051) and side (x 868, w 288) |
| FD10/FD11: popover open, 3 checked, travelers 2, bar "3 checked" | kept both ways |
| Popover anchor to the Filters pill | dx 0, dy 3 px at both orientations |
| Popover closed, Keep reachable and no row behind the bar | yes at 820x1180 and 1180x820 |
| Tap Keep after rotating | bar returns to "Nothing checked" (works) |
| No horizontal or vertical page overflow | none at either orientation |

Why this passes: the board is one DOM with two media-query layouts (`@media (max-width:999px)`), so nothing can reset. The drawer's rotation test could not fail this way; it proves the CSS, not React. What it did not test: the pinned frame at the heights below.

**Stress (hostile heights and split-view widths)**

| Viewport | FD8 / FD9 | FD10 / FD11 |
|---|---|---|
| 1180x640 | rows fit; **"Type another total", "See the other 3 pasted options", the source line and the samples note are cut off** (below the frame, which is `overflow:hidden`, with no scroll) | bar fits (544-616); **popover bottom 705, Done bottom 697: off screen; popover does not scroll**; popover covers the bar |
| 820x640 | list scrolls inside (199 of 425 px: about 2 rows visible); sheet 485-612; fine | only 3 of 5 rows in view; **Done off screen (bottom 701)**; list scrolls (281 of 538) |
| 700x1024 | portrait layout, no overflow, sheet 815-996 | popover and bar fine; no clipping |
| 507x1024 | no overflow; list scrolls (438 of 479) | **the travelers "6" chip and "Reset" are clipped at the right edge** (control row wider than 451 px) |

Tapping outside the popover at 820x640 closed it (one point tested), so a user is not trapped, but "Done" is the labeled way out and it is off screen. `height:100vh` is used by all four boards; on iPad Safari the visible height is shorter than `100vh` while toolbars show, so the 820 px landscape frame will be clipped at its bottom edge by more than the 640 test removes. I cannot measure that without a real iPad.

## Answer from the code: what survives a layout change in the BUILT app

State model, all in React `useState` at the top of the one `FlightsCockpit` component (`hostv2/src/FlightsCockpit.jsx`):

- Kept fares `opts` line 91, saved through `patch` (lines 130, 142, 175, 193); typed total for a new fare `newAir`/`newTot` 103-104; retyped expired total `retype` 108; pasted text `pasted` 94.
- Drafts `drafts` 96, filters `filt` 97, traveler pick `pickedTravelers` 99, compare sort `compareSort` 100, draft sort `sortMode` 101, paste summary `pasteSaid` 102, filters panel open `filtOpen` 98, where the host is `nav` 109. Comments at 96-97 say drafts and filters are this-session only, never saved.
- **There is no "focused fare" in the built app.** Compare has no preview state; "What choosing changes" (`aside`, line 549-555) lists every fare at once. The board's "Preview JetBlue in Your money" focus model is invented.
- Layout is CSS only: `neu-flights.css` line 61 (`min-width:720px`: cards plus a 320 px side panel), line 70 (`min-width:1100px`: two-up cards), line 88 (`min-width:900px`: chip rows wrap). JS reads width once, in the initializer at line 98 (`filtOpen` starts true only if `innerWidth >= 900` at mount).

So a CSS breakpoint does not reset state; I confirmed that on the real screen. Compare at 820 to 1180 to 820 and 1180 to 820 to 1180: the `[data-neu-flights]` node is the same object after each rotation (no remount), focused "Use this one" button and sort chip kept. Drafts: travelers, price filter, "Showing 1 of 3 read" line, filters-panel open state kept; the section node is the same.

**What does not survive, measured on the built drafts screen:**

- **Focus on a filter chip is lost to the page body on any re-render**, not just rotation: focus "Up to $470", press Enter (a state change, no resize) and the active element becomes BODY; focus a chip and rotate to landscape and it is BODY. The Filters toggle and the sort chips keep focus through rotation. The code that fits this is line 360: `const Chip = ...` is declared inside the render of the drafts branch, so React sees a new component type on every render and remounts every chip. I did not prove the cause by hoisting it; I measured the symptom. A keyboard or switch user on an iPad loses their place after each chip.
- **`filtOpen` is decided at mount** (line 98): mounted in portrait it starts closed, and rotating to landscape does not open it (the "open by default" is a mount-time fact: closed at 820x1180, open at 1180x820 when mounted there). The panel is inline, not a popover, and when open at 1180 it pushes the fares down.
- Drafts, travelers, filters and typed paste are not persisted. Anything that remounts the screen (an iPadOS tab discard, a reload, a different route) loses them; a rotation by itself did not remount.

## Built vs the boards on an iPad (what the owner would see today)

**Built drafts, first viewport (fresh paste of `kayak-bwi-cun.txt`, no count on the page, nothing filtered):** at 820x1180 the first fare's price is at y 932 (849 after picking 2 travelers) with its Keep button at 900-983 and the second fare at 1146-1228, so one of three fares is in the first viewport; at 1180x820, mounted there, the filters panel opens by default and the first fare's price is at **y 1715 (1651 after travelers) on an 820 px screen**: no fare, no price, and no Keep button in the first viewport. The boards put the first price at y 249-299. This is the "main information missing from the viewport" the owner named.

At 820x1180 the built Compare is one column of cards, 372 px wide, beside a 320 px "What choosing changes" aside; sort chips are a raised 2x2 block (no answers under the names); the fourth fare's price is at y 1159 and its Use button at 1195 (below the fold); 3 of 4 fares' prices are in the first viewport. At 1180x820 the shell's 318 px sidebar and a 440 px sticky plate surround a 780 px column; cards are 212 px wide, 2-up; the action wraps to three lines ("Use this one · Flights becomes $1,310", 180x70); the first viewport shows 2 of 4 fares' prices fully (third row at y 499-531, fourth at 867). "Booked so far 0 of 2", a 28 px "0 of 2", sits above the fares. So the boards are a redesign target, not a restyle of what is built.

## Invented vs built

| Item on the boards | Built? |
|---|---|
| Fare as a full-width row with a duration line and stop dot | Invented (built is a card; line 528) |
| Four sort tabs carrying "Cheapest $655 · 16h 20m" | Invented (built chips show labels only, lines 420-422, 507-509; chips appear only from 3 kept fares, which the board respects) |
| Focus a fare, panel says "If you use X, Flights becomes $Y" | Invented (no focus state) |
| Bottom sheet (portrait) / 288 px side panel (landscape) | Invented; built has the always-on "What choosing changes" aside |
| Expired fare: type a total in the sheet | Invented placement (built does it inside the card, lines 513-526) |
| Filters popover, Reset link, "Showing 5 of 6 read (...)" | Invented as a popover; the built panel is inline (lines 379-419) |
| Travelers 1-6 segmented control, 2 selected | Built as chips only when the page gave no count (lines 376-378); board shows it as a standing control |
| Checkboxes, "Keep 3 fares", "See kept fares (1)", "You stay on these drafts" | **Invented, and the owner ruling is not built**: the built draft has a per-row "Keep this one" (line 436) and `keepDraft` (140-144) calls `go('compare')`, which leaves drafts |
| Airline tile beside every named airline | Built (lines 50-62) and matches |
| "per person · listed $1,298 for 2 travelers", "as listed" with Keep disabled until 1-6 picked | Built (lines 435-436) and matches |
| Kayak as a gray source tag; "Lowest total" chip; expired copy | Built and match |

Owner rulings checked on the boards: 4h00m passes and 4h01m fails is shown only as "Layovers 4h or less" (I did not re-run `flightFilters.js`; the FD1-FD7 reviewers did); source tag is gray; per-person text is right; sort tabs show with 4 kept fares; nothing is bought in-app; multi-keep stays on drafts (board only).

## Is the bottom sheet a good model? Is dropping the rail right? Is 288 px enough?

- **Bottom sheet.** It does not cover content in the initial state (it sits under the list with a void), does not cover Keep (FD8 has no Keep bar; the sheet is the only footer), and the keyboard is untested. The risks are real: the sheet's input is at the bottom, where iPadOS Safari's on-screen keyboard rises over it, and the frame is `100vh`, which does not shrink for the keyboard. And it holds no action for a live fare. A sheet that carried "Use JetBlue" and the price would be the thumb-zone model; as drawn it is a caption.
- **Dropping the Bookings rail.** In portrait it matches the built page (no sidebar visible at 820). In landscape it is wrong: the built shell shows a 318 px sidebar at 1024 and up, and the board gives the rows the whole width. That is an owner decision: hide the sidebar for this flow, or accept a 468 px row.
- **288 px side panel.** At the board's 820 px row, yes. In the built 780 px column the rows would be about 468 px: itinerary (136), middle (minmax) and price (150) fit, but the 120 px Use button and a 5-column `drow` would have to collapse to the portrait pattern, i.e. the landscape board is the wrong one to build from.

## Scores (0-10)

| Board | Action in viewport and reachable | Main info in viewport | Survives rotation | Four leader properties | Touch | Overall |
|---|---|---|---|---|---|---|
| FD8 Compare portrait | 6.5 (all 44x44, one line, uncovered; 1 of 3 in thumb zone; sheet has no commit) | 9 (4 of 4 prices, 28 px, first at 216) | 7 (DOM persists; 640 clips footers; 100vh; built differs) | 8.5 (row, tabs with answers, short action with price beside; filters absent, correct) | 6.5 (border 1.98:1; thumb zone) | **7.0** |
| FD9 Compare landscape | 8 (all 4 in view, 44x44) | 9 | 6 (omits 318 px sidebar; clipped footers at 640; 221 px void) | 8.5 | 7 | **7.0** |
| FD10 Drafts portrait | 8 (Keep 151x52 in the thumb zone; modal while popover open) | 6.5 (popover hides the itinerary and checkboxes of every row) | 7 (popover re-anchors; Done off screen under 700 high; 507 clips) | 8 (chips quiet, one pill; popover is loud) | 7.5 (44 px hit areas; chip border 1.6:1) | **7.0** |
| FD11 Drafts landscape | 8 | 6 (popover covers 480 of 1132 px and all five checkboxes while there is room beside it) | 7 | 8 | 7.5 | **7.0** |

Overall: **7.0.** None reaches the 10 bar. The two numbers that decide it are the landscape width the boards assume and the thumb-zone commit in portrait.

## Corrections table

| Drafter's claim (title, copy, or test) | Measured |
|---|---|
| Landscape FD9/FD11 show the iPad layout | Omits the 318 px sidebar the built shell shows at 1024+; the column is 780 px, rows about 468 px beside the panel |
| "Rotation preserves state" (`test-rotate.mjs`) | True for the board, but it is one DOM and two media queries, so the test cannot fail; its "state-reset" red-proof crashed before asserting. On the built app, rotation keeps state but drops focus on filter chips |
| "Keep still reachable at 820 high" | True with the popover closed (bottom 34 px of 820). With the popover open at 640 high the popover's Done is off screen |
| "No control under 44 px" | True for buttons and the checkbox's label; the sheet input measures 17 px high as an element; Use this one borders are 1.98:1 (not tested by the drawer) |
| "Panel is a bottom sheet" | It holds an expired fare's input or a caption; no commit, and 422 px of void above it |
| First-fare y not measured | 216 (FD8), 212 (FD9), 299 (FD10), 249 (FD11) |
| scrollTop preservation not asserted | Not assertable on the boards at these sizes (no overflow). In the built drafts, window scroll 16 to 0 on a P to L to P rotation; the inner scroller kept 167 on L to P to L |
| Built keeps drafts after Keep | `keepDraft` navigates to Compare (line 143); the board's "stay on drafts" is not built |

## Ranked remaining fixes

Tags: (a) board change, (b) owner decision, (c) real people.

1. **(b) Landscape iPad with the sidebar.** Decide: hide the sidebar on the Flights flow, or draw FD9/FD11 inside it (780 px column, 468 px rows).
2. **(a) Thumb-zone commit in portrait.** Put a "Use JetBlue" (with the price) in the sheet for the focused fare, or anchor the rows to the bottom; remove the 422 px void. Check: for the focused fare, a visible, uncovered button of at least 44x44 exists with center y at 40% or more of the viewport at 820x1180. Red-proof: restore the sheet without a button and watch it fail.
3. **(a) Control borders to 3:1** on Use this one, Search again, filter chips (or fill the control). Check: computed border color against its background at least 3:1 for every enabled button with a border on the four boards. Red-proof: set the border back to rgb(74,79,87).
4. **(a) Popover and frame at short heights.** Use `100dvh` with a vh fallback, a `max-height` and internal scroll on the popover, and let the left column scroll so footers are reachable. Check: at 1180x640 and 820x640 Done and "Type another total" are inside the viewport and tappable (`elementFromPoint`). Red-proof: remove the `max-height`.
5. **(a) Popover on landscape.** FD11 has room for the popover beside the rows or a side drawer, so the checkboxes and prices are not covered. Check: no row control under the popover rectangle at 1180x820.
6. **(a) 507 px split view.** Let the travelers/Reset row wrap. Check: no element's right edge past the viewport at 507x1024. Red-proof: restore nowrap.
7. **(a, code in `FlightsCockpit.jsx`) Hoist `Chip` out of the render (line 360).** Check: focus a filter chip, press Enter, and rotate; the active element is still that chip. Red-proof: move `Chip` back inside the render and watch it fail. Also: `filtOpen` should react to width, not read it once (line 98).
8. **(b) Build the drafts flow the board shows** (checkboxes, Keep N, stay on drafts); today's `keepDraft` leaves drafts. Owner ruled the behavior; the board and code disagree.
9. **(c) Real iPad Safari**: `100vh` vs toolbars, the on-screen keyboard over the sheet's input, split view at 1/3 and 1/2, a held thumb on the portrait Use buttons.
10. **(c) Real people** on whether a row's Use button or a sheet button reads as the commit.

## Not verified

Real iPad or WebKit; canvas pixels (live hashes match, render not seen); the sheet input's tap area; the drawer's own test; the 4h00m/4h01m layover on these boards; behavior with a hardware or on-screen keyboard; whether the Chip remount is the cause of the focus loss (symptom measured, cause inferred).
