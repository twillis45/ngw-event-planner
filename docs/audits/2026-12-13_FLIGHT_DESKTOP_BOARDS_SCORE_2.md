# Flights desktop boards FD1-FD7 (revised): second independent score

Date: 12/13/2026. Reviewer is a second agent: not the drawer, not the first reviewer. I did not receive the drawer's report; "drawer's claim" below means the board titles on the canvas, the board copy, `canvas.json` flags, and the drawer's own test script (`fdgen/test-interact.mjs`, read only). Prior report scored against: `2026-12-13_FLIGHT_DESKTOP_BOARDS_SCORE.md` (best 7.0, FD6 5.5). Scan: `2026-12-13_FLIGHT_COMPARE_DESKTOP_SCAN.md`.

Screenshots and raw numbers: `hostv2/review-artifacts/flights-desktop-score-2/` (FD1-FD7 PNG plus state shots: FD1-after-choose, FD1-two-left, FD1-none-left, FD2-after-keep, FD2-picked-travelers, FD3-only-american, FD3-2plus, FD5, FD7-booked). Scripts: `scratchpad/rev2/` (`measure.mjs`, `inter.mjs`, `filt.mjs`, `rank.mjs`, `pop.mjs`, `words.mjs`; raw output `measure2.json`).

## Bottom line

**No board reaches 10. Overall 8.0 (mean of seven boards; range 7.5 to 8.5). Best: FD1 and FD5 at 8.5.** All five main defects and all twelve ranked fixes from the first report are fixed or closed except where noted in the corrections table. What is left is smaller: an invisible unchecked checkbox (1.04:1), a popover that hides tabbable controls, an un-choose that has no label, a ghost panel when the last fare is removed, and FD2 putting more above the first fare than the leaders do.

## What I did and did not verify

- **Live canvas.** I could not open the canvas in a browser (owner-only link). I did read the live artifact `Xs2NMYKQ9LpKQv4iwF2nUv` through `list_files`: version `1797195391-18d5`; `project/FD1..FD7.dc.html` and `project/canvas.json` have the **same sha256 as the local copies I rendered**. So the file bytes are the live bytes. On-canvas pixels (the canvas frame, zoom, pan) are still not confirmed. FD1-FD6 are registered on `trip-flow` with `is_interactive: true`; FD7 `false`.
- **Runtime.** `support.js` is not in `pub2/`; I used `fdgen/rt/support.js` (byte-identical to `out2/support.js`), served over HTTP on port 9461 because `file:` fails to fetch. I cannot confirm it is byte-identical to the canvas's runtime; no page errors on any board.
- **Mobbin.** I could not open the five linked screen IDs from the scan. A new search (`flight search results list with cheapest fastest sort tabs`, web, limit 6) returned and displayed six leader screens: Kiwi.com, Navan, KAYAK for Business, Perk, Expedia, Mindtrip. I judged against those, not the exact five links. Findings: Kiwi and Navan tabs carry "$625 · 2h 58m" answers under the name (same as FD1); Perk and KAYAK put a checkbox on each row and keep one compare control (same model as FD2); Expedia and Mindtrip keep filters as small pills or a sidebar with counts, nothing loud above the first fare; Mindtrip rows are one line.
- **Real people.** Not tested. Every "a first-time host would" statement below is a reading, not a result.
- **Contrast.** Computed from CSS (text color blended onto the nearest opaque ancestor background, gradient sampled at its first stop). Icons and glyphs excluded.

## Scores (0-10; columns are the scan's four properties)

| Board | A. Fare is a row | B. Sort tabs carry the answer | C. Filters quiet | D. One short action, price beside | Overall |
|---|---|---|---|---|---|
| FD1 Compare, 4 kept | 9 | 9 (all four answers match `rankDrafts`) | 9 (none present; nothing loud) | 8 | **8.5** |
| FD2 Drafts, tick and keep | 8 (unchecked box nearly invisible) | 8.5 | 6.5 (first fare at y=320 under title, two sentences, six 44 px chips, tabs, Filters) | 7.5 (bar action, not beside the price) | **7.5** |
| FD3 Drafts, filters open | 7 (popover covers rows, leaves stubs) | 7.5 (tab ranks over shown, never says so) | 7.5 | 7.5 | **7.5** |
| FD4 One kept fare | 9 | n/a (hidden, correct) | n/a | 7.5 ("Lowest total" and a one-row change list are noise) | **8.0** |
| FD5 Expired fare | 9 | 8.5 (recomputed without the expired fare; matches code) | n/a | 8 | **8.5** |
| FD6 Zero results | n/a | n/a | 8.5 (real combination, real counts, Reset) | 8 | **8.0** |
| FD7 Chosen | n/a | n/a | n/a | 7.5 (Undo and "Use this one again" are two controls for one outcome; board is not interactive) | **7.5** |

Per-property means across scored boards: A 8.4, B 8.4, C 7.9, D 7.8. Overall 8.0.

## Measurements (1440x900, Chromium, every board)

| Check | Result |
|---|---|
| Type scale | Fare price 28 px/800 on every row (FD1, FD2, FD3, FD5); panel total 34 px; FD7 total 40 px; page title 24 px; sort-tab text 13 px; smallest text 12 px. **Prices are the largest type.** |
| Contrast, text | Lowest pair 6.19:1 (12 px "Not started"); 0 text nodes under 4.5:1 on all seven boards, including the disabled "Keep 0 fares" (rgb 154,160,168). |
| Contrast, controls (not text) | **Unchecked checkbox `#1B1D20` on row `#1E2024` = 1.04:1; disabled box 1.09:1.** Fails 3:1 for a control boundary (WCAG 1.4.11). Checked box 6.21:1. "Use this one" outline `#4A4F57` on `#23262B` = 1.84:1 (the label carries it). |
| Overflow / clipping | None. No element outside the frame, no scroll overflow, no clipped text, document 1440x900 on all boards. |
| One-line action labels | Use this one, Chosen, Search again, Remove, Keep N fares, Reset, Done, Undo, I booked it: one line. Sort tabs two lines by design. |
| Tap targets under 44 px | **None on any board** (checkbox measured by its 44x44 label; chips 44; Remove 44; Only 44). The visible checkbox is 24 px inside the 44 px label. |
| Overlap | FD3 only: the Filters popover (480x462 at x=360, y=315) sits over rows by design. Hit test with the popover open: 4 of 5 row checkboxes return the popover, yet all 4 stay in the tab order. `role=dialog`, no `aria-modal`, **Esc does not close it**. |
| Tab order | FD1: row body, Use this one, Remove, next row: commit is one Tab stop from the row (was 8). FD2: traveler chips, tabs, Filters, Reset, checkboxes, See kept fares, Keep N. FD3 reaches the hidden checkboxes after Done. |
| Real buttons | All commit, remove, tab, chip, Keep, Reset controls are `<button>` or labeled `<input>`. Links: sidebar `href="#"`, "See kept fares (N)" and FD7 "Undo" (`href=FD1.dc.html`). **Undo is an action coded as a link.** No cursor-pointer div or span. |
| Text volume | FD1 270 words, FD2 311, FD3 335, FD4 143, FD5 283, FD6 138, FD7 144. Longest single node 24 words (the "page did not say how many travelers" sentence). |

## Independent re-runs against the built code

Run in `scratchpad/rev2/` against copies of the repo modules `src/lib/flightFilters.js`, `flightRanking.js`, `airlineMarks.js` (only the import extension edited), with the board's own sample fares read straight from the board HTML (not the drawer's port).

- **FD6 combination (nonstop + Southwest):** `passes()` yields **no draft**. `emptyMessage()` returns exactly the board's string: "No options with nonstop and the chosen airlines. Without “nonstop”, 1 shows; Without “the chosen airlines”, 2 show." True. The first board's impossible "2h + nonstop" is gone.
- **Boundary fares:** d1 layover 241 min (4h 01m) fails `noLong`; d6 layover 240 min (4h 00m) passes. Default FD3 count: 5 of 6, matches "Showing 5 of 6 read (layovers of 4h or less)".
- **Other filter counts:** nonstop = d2, d4 (2); 1 stop or fewer = 6; 2+ stops = 0; airlines American 2, Delta 1, JetBlue 2, Southwest 1. Match the FD3 chips (Nonstop 2, 1 stop or fewer 6, 2+ 0).
- **FD1 sort-tab answers vs `rankDrafts`:** Suggested Delta $683 · 6h 55m; Cheapest American $655 · 16h 20m; Fastest JetBlue $703 · 6h 35m; Fewest stops Delta $683 nonstop. All four match. Row orders after clicking each tab match `rankDrafts` order. Prices never change (view-only).
- **FD2 tabs** (6 drafts): Suggested $683 · 6h 55m, Cheapest $641 · 15h 5m, Fastest $703 · 6h 35m, Fewest stops $683. Match. **FD3 tabs on the 5 shown:** Cheapest $683 · 6h 55m matches the code when the 4h 01m fare is filtered out. **FD5** (Delta expired): $703 · 6h 35m, $655 · 16h 20m, $703 · 6h 35m, $703 nonstop. Match.

## Interactions I exercised

- **FD1:** Use this one on row 1 turns the button to "Chosen" (`aria-pressed=true`), panel text becomes "This is the Flights line in Your money $1,310"; choosing a second row moves the choice (one at a time); clicking "Chosen" again clears it (no label says so). Sort tabs reorder only. Clicking the active tab clears the sort (back to added order, 0 tabs pressed). Remove drops a row; at 2 kept the tab strip disappears (3+ rule holds). **At 0 kept the right panel still shows American $1,310 "If you use this one" and the kicker reads "0 kept: · IAD".**
- **FD2:** starts 3 ticked, bar "3 checked", Keep 3 fares. Tick a fourth: "4 checked", "Keep 4 fares". Untick all: "Nothing checked", Keep disabled. Tick two and Keep: stays on drafts, three rows read Kept, "See kept fares (3)" and the rail "3 fares kept" agree (1 already kept + 2). Count equals ticked boxes at every step I tried (0, 3, 4). The $1,298 row is blocked ("Pick travelers first") until a chip is picked; picking 3 travelers makes it $433 per person and drops the note and chips.
- **FD3:** popover Only American shows 1 of 6 (d3; d1 is excluded by 4h 01m); the kept Delta row is hidden while a filter excludes it, but the kept count link stays; layover chip toggles 5 to 6; 2+ stops gives the zero message and removes the tabs.
- **FD6:** zero message, Reset restores 6 rows.
- **FD5:** "Search again" and the panel input do nothing (static). **FD7:** "Use this one again" and "I booked it" do nothing (board is flagged non-interactive; accurate).

## Corrections (drawer claim or first-report fix -> what I measured)

| Claim | Measured |
|---|---|
| FD1: rows each have their own Use this one; panel previews the focused row | True. Four `<button>`s, one Tab stop from the row body. Row click and Use both set the panel. |
| Kept fares never hidden by a filter | **Mostly true.** FD1/FD4/FD5 have no filter. On drafts (FD2/3/6) a kept row (Delta) disappears when a filter excludes it and still counts in "N of 6"; Compare and "See kept fares (N)" are untouched. Built code also lists no kept draft in Drafts. |
| FD6 uses a real combination that yields zero | True; re-run above. |
| Filter set is real only (layover 4h inclusive, airlines, stops) | True. No "2h" anywhere (regex over all boards). Boundary 240 passes, 241 fails. |
| One-step Use this one, right panel is a preview | True. One button on each row, `<button>`. Panel is read-only. |
| FD2 stays on drafts, route to Compare, bar equals ticked boxes | True at 0, 3, 4 and after Keep. |
| Real `<button>` controls | True except FD7 "Undo", coded as `<a href>`. |
| Tap targets at least 44 px | True for every interactive element on all seven boards. The visible checkbox is 24 px and nearly invisible (1.04:1). |
| Chosen / Lowest total / un-choose boarded | Chosen: FD1, FD7. Lowest total: FD1, FD4, FD5. Un-choose: FD1 works by toggling "Chosen", **with no label saying so**; FD7 has Undo and "Use this one again". |
| `is_interactive: true` on FD1-FD6 | True for FD1-FD3, FD6 and most of FD5. FD5 "Search again" is dead. |
| Sort chips only with 3+ kept, view-only | True (FD1 tabs vanish at 2; FD6 zero hides them; prices unchanged). |
| Kayak labels only as a gray source tag | True: gray "Kayak marks it Cheapest/Best" under the airline; they do not drive order. (They can disagree with the Suggested tab: Kayak says JetBlue $703 is "Best", Suggested says Delta $683.) |
| Traveler count only from the N-adult line; "as listed" until picked | True: "per person · listed $1,282 for 2 travelers"; "as listed" on the $1,298 row; keep disabled until a chip is picked. |

## Invented versus built

**Invented (not in the built flow):** Compare as full-width rows with a per-row Use this one (built: cards, one commit on the card); right-hand "Flights in Your money" panel with "What choosing changes"; tab strip carrying answers (built: plain chips); focus-row model; "Lowest total" chip is built, but its row position is new; Bookings rail with statuses; FD2 checkboxes, "Keep N fares" bar, "Kept" row state, "See kept fares (N)" link, Kept rows still listed in Drafts (built removes kept drafts from the list); Filters as a popover with airline "Only" and per-chip counts in a dialog (built: an inline expandable panel); FD7 "Undo back to comparing"; the "samples" note.
**Kept as built:** `emptyMessage` wording and counts; `Layovers 4h or less` and the 4h00m/4h01m rule; stops chips with counts; traveler chips 1 to 6 only when a count is missing; per-person line "listed $X for N travelers"; "as listed"; airline tile on rows, panel, change list, popover, FD7; Kayak labels as source text; sort rule 3+ and view-only; no purchase in-app ("You book on the airline's site, not here"); "Prices can change before booking"; expired copy and typed-total input.

## As a first-time host

- **Understandable in one sentence?** FD1, FD4, FD5, FD6 yes: the row says what, the button says "Use this one". FD2 no: the host must read "These are drafts: none counts toward your total until you keep it" and then, for a count-less paste, a 24-word second sentence before the first fare. The first sentence is enough; the second is conditional on one blocked fare but blocks the whole screen's top.
- **Panel preview versus row button: one model or two?** One, by outcome: the button commits and the panel mirrors ("If you use this one, Flights becomes" turns into "This is the Flights line in Your money" the moment a button is pressed). The weak spot: with four identical "Use this one" buttons, "this one" in the panel only means "the highlighted row", and nothing but the highlight says so. Row click-to-preview has a pointer cursor but no visible cue until hovered. Judgment, not a test.
- **Decorative rather than informative:** "Lowest total" on the only fare (FD4); "What choosing changes" with one self-row (FD4); a "Chosen" pill plus a "Chosen" button on the same row (FD1); the step dots; "Kayak marks it Best" beside an app-computed order that says otherwise; lower 30 to 55 percent of FD1, FD4, FD6 is empty.
- **Missing for 10:** see the ranked list; chiefly a visible multi-select affordance, a label for un-choose, a quiet top for FD2, and a real-person read of the preview/commit model.

## Ranked remaining fixes

Tags: (a) drafter can do now, (b) owner decision, (c) needs real people.

1. **(a) Make the unchecked checkbox visible (FD2/FD3/FD6).** 1.04:1 today; a multi-select list whose select control cannot be seen loses property A. Check: script computes the border or fill of every `input.cb:not(:checked)` against its row background and asserts at least 3:1, and asserts the disabled box is distinguishable from enabled. Red now (1.04). Red-proof fault: put back the `#1B1D20` inset fill with no border.
2. **(a) Fix the Filters popover (FD2 opens it too, FD3 shows it).** Make the rows behind inert or move the filters inline; Esc closes; `aria-modal`; no row stubs peeking out. Check: with the popover open, every focusable not inside it has `inert` or `tabindex=-1`, `elementFromPoint` at no visible control returns the popover while that control stays focusable, and Esc removes it. Red now (4 hidden tabbable checkboxes; Esc fails). Red-proof fault: delete the `inert`.
3. **(a) Label un-choose in FD1.** "Chosen" is a toggle with no verb. Use "Chosen · Undo" or a separate Undo like FD7. Check: the pressed `[data-m=action]` accessible name matches /undo|let it go/i and clicking it clears the choice. Red now (name is "Chosen"). Red-proof fault: revert the label.
4. **(a) FD1 zero-kept state.** Remove the ghost panel (American $1,310 "If you use this one") and the stray "·" in "0 kept: · IAD". Check: remove all four rows; the panel is absent (or shows an empty message) and the kicker has no leading separator. Red now. Red-proof fault: restore the `KEPT[0]` fallback.
5. **(a) Cut noise on FD4 and FD1.** No "Lowest total" chip when one fare is kept; no "What choosing changes" list with one row; one "Chosen" signal per row. Check: FD4 text has no "Lowest total" and no change list; FD1 after choosing has exactly one "Chosen" per row. Red now (both). Red-proof fault: re-add the chip.
6. **(a) Quiet the top of FD2.** Replace the six 44 px chips above the tabs with one "How many travelers?" control that sits on the blocked row, or fold it into the first sentence's line; shorten the two sentences to one. Check: first fare row top at or under 240 px at the default state and no text node over 20 words. Red now (320 px; 24 words). Red-proof fault: restore the chips row.
7. **(a) Collapse FD7's two returns.** One control (button, not link) that returns to Compare; keep "I booked it" as the one primary. Check: exactly one of Undo or "Use this one again" exists, and it is a `<button>`. Red now (two; one is `<a>`). Red-proof fault: re-add the link.
8. **(a) Wire or flag the dead controls on interactive boards (FD5 "Search again", FD7 both buttons).** Check: for every `<button>` on a board flagged `is_interactive`, a click changes DOM or `aria-*`. Red now (3 dead). Red-proof fault: remove one handler.
9. **(a) Say what the tabs rank over on filtered drafts.** Mirror the built wording ("of 5 shown, 6 read") or a visible count beside the strip, so FD3's Cheapest $683 is not read against a hidden $641. Check: when the summary shows "N of M", the strip caption includes the same N and M. Red now. Red-proof fault: delete the caption.
10. **(a) Name the chosen airlines in FD6's summary.** "nonstop, Southwest" instead of "the chosen airlines" (the built `WORDS` text says the latter, so this changes built copy: also (b)). Check: summary text contains the airline name set in `INIT.f.airlines`. Red now.
11. **(b) Rank an "as listed" fare against per-person fares?** FD2 puts the $1,298 as-listed fare in Cheapest and Suggested next to per-person totals, and after a pick it re-ranks to $433 first. I could not find the built rule for this case. Owner: rank it, or leave unranked until a count is chosen.
12. **(b) Should Drafts list a kept fare as a "Kept" row and hide it under a filter?** Built removes kept drafts from the list; the board keeps them and counts them in "N of 6".
13. **(b) What happens after "Use this one"?** FD1 stays put and marks Chosen; FD7 is the Chosen screen but nothing boards the move between them (and FD7 is static).
14. **(c) Needs real people:** does a first-timer read "Use this one" and "If you use this one" as one model; do they notice a click on the row previews; do they find "Chosen" is un-doable; is the 24-word travelers sentence skipped; is the checkbox column discovered. Plus confirm the boards on the live canvas.

Not done: no 1180 or 820 width boards exist, so none scored; keyboard testing was Tab order only (no screen reader); no hover-state screenshots.
