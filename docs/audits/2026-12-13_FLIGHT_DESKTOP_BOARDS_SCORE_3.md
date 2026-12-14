# Flights desktop boards FD1-FD7 (round 3): third independent score

Date: 12/13/2026. Reviewer is a third agent: not the drawer, not the first or second reviewer. I did not use the drawer's report or its ports; every number below was measured or re-derived by me. Checklist: the ranked list in `2026-12-13_FLIGHT_DESKTOP_BOARDS_SCORE_2.md` (8.0: FD1 8.5, FD2 7.5, FD3 7.5, FD4 8.0, FD5 8.5, FD6 8.0, FD7 7.5). Leaders: `2026-12-13_FLIGHT_COMPARE_DESKTOP_SCAN.md` (A fare is a row, B sort tabs carry the answer, C filters quiet, D one short action with the price beside it). Only FD1-FD7 scored; the FD8+ iPad boards the drawer is adding were ignored and not touched.

Screenshots: `hostv2/review-artifacts/flights-desktop-score-3/` (FD1..FD7 initial, FD1-chosen, FD1-two-left, FD1-zero-kept, FD1-zero-typing, FD2-checkbox-zoom, FD2-picked-travelers, FD2-after-keep, FD3-popover-keyboard, FD3-only-american, FD3-2plus, FD5-after-search, FD6-filters-click, FD6-after-reset, FD7-undo, FD7-booked). Scripts and raw output: `scratchpad/rev3/` (`survey.mjs`, `suite.mjs`, `supp.mjs`, `sweep2.mjs`, `fd7.mjs`, `fd5.mjs`, `real.mjs`, and their `.out` files).

## Bottom line

**No board reaches 10. Overall 8.6 (mean of seven; range 8.0 to 9.0). Best: FD1 and FD4 at 9.0. Lowest: FD7 at 8.0.** Six of the second report's (a) items are closed and verified (1 checkbox, 3 Undo label, 5 noise, 6 FD2 top, 7 FD7 single return, 9 tab caption); items 2 (popover), 4 (zero kept), 8 (dead controls) and 10 (airline names) are closed only in part. Of the drawer's round-3 claims, "40 Tab presses never leave the popover" is false, click-outside focus return and "shows the built Find view" are half true, and "booked form fields are invented" is false (they are the built fields; the board dropped the rest). Two new defects the second report could not see appear now that FD7 is interactive: the Booked screen is a dead end with no save, and FD1's empty state offers a typed-total field with nothing to commit it.

| Board | A. Fare is a row | B. Sort tabs carry the answer | C. Filters quiet | D. One short action, price beside | Overall |
|---|---|---|---|---|---|
| FD1 Compare, 4 kept (+ chosen, + zero kept) | 9.5 | 9.5 | 9 (none present) | 8.5 | **9.0** |
| FD2 Drafts, tick and keep | 9 | 8.5 | 8 | 8 | **8.5** |
| FD3 Drafts, filters open | 8.5 | 9 | 8.5 | 8 | **8.5** |
| FD4 One kept fare | 9 | n/a | n/a | 9 | **9.0** |
| FD5 Expired fare | 9 | 9 | n/a | 8.5 | **9.0** |
| FD6 Zero results | n/a | n/a | 8.5 | 8 | **8.5** |
| FD7 Chosen (+ undo, + booked) | n/a | n/a | n/a | 8 | **8.0** |

Per-property means: A 9.0, B 9.0, C 8.5, D 8.4. The score is lower than a clean "9" on three boards for specific, measured reasons listed below; none of them is a matter of taste.

## What I did and did not verify

- **Live canvas.** I cannot open the canvas in a browser (owner-only artifact). I called `list_files` on `Xs2NMYKQ9LpKQv4iwF2nUv` (version `1797197271-887b`): the **full sha256 of `project/FD1..FD7.dc.html` equals my local copies, all seven**. `canvas.json` differs from the local copy (full hash), which is expected: the drawer is adding FD8+ boards. I did not read the live files; hashes are the comparison. On-canvas pixels (frame, zoom, pan, scrim) are not confirmed. `support.js` is not a file on the live artifact (the runtime comes from the artifact type), so I cannot say my local `support.js` (`3ab73b3f...`, same as the second reviewer's copy) is byte-identical to the canvas runtime. No page errors on any board.
- **Registration.** From the local `canvas.json`: FD1-FD7 are on page `trip-flow`, all `is_interactive: true` (FD7 was `false` in round 2). Judged against that.
- **Not tested:** real people; screen readers (keyboard and DOM only); hover and pressed states; the Mobbin screens (not reopened, I used the scan as written); widths other than 1440x900.
- **Contrast.** Computed from CSS in the page (text color blended onto the nearest opaque ancestor, gradient sampled at its first stop). Icons and glyphs excluded.
- Playwright was run through `pwlock.sh`; the lock queued for 15 minutes behind other jobs; one run at a time.

## Corrections (drawer claim -> measured)

| # | Claim | Measured |
|---|---|---|
| 1 | Unchecked checkbox border at least 3:1 vs row (was 1.04); disabled differs from enabled | **True.** Unchecked: 2 px solid `#9AA0A8` on row `#1E2024` = **6.19:1** (FD2, FD3). Disabled: 2 px dashed `#6B717A` = 3.32:1, fill `#16181B`, `cursor:not-allowed`; different border style and color from enabled. Checked 6.21:1. Zoom: `FD2-checkbox-zoom.png`. |
| 2a | FD3 popover: rows, tabs, etc. inert | **True, with one exception.** Popover open: 23 of 24 other controls sit under `inert` (nav, tabs, travelers, Reset, checkboxes, See kept fares, Keep). The one not inert is the **Filters pill** (the trigger). Hit test at each row checkbox returns the popover; a mouse click on a covered checkbox changes nothing. `role=dialog`, `aria-modal=true`, `aria-label=Filters`. |
| 2b | Focus enters on open | **True.** On load (popover open) and on every reopen by click or Enter on the pill, focus is on "Any 6". |
| 2c | Esc and Done close and return focus to the Filters pill | **True.** Esc: closed, active element is the pill. Done: same. |
| 2d | Click outside closes and returns focus to the Filters pill | **Closes, but focus goes to `<body>`, not the pill** (click at 1200,700). Partly false. |
| 2e | 40 Tab presses never leave the popover | **False.** 40 Tab presses left the popover **4 times** (FD3, FD2 and FD6 alike): after "Done" focus goes to the document (browser chrome), then to the **Filters pill** (not inert), then back in. 40 Shift+Tab: also 4. Sequence tail: `...Layovers 4h or less, Reset, Done, body, Filters(1), Any 6`. It does not reach any hidden row, which was the real round-2 defect, so this is minor. |
| 3 | FD1 chosen row button reads "Undo" (accessible name "Undo choosing American"); exactly one "Chosen" tag | **True.** After choosing row 1: button text `Undo`, `aria-label="Undo choosing American"`, a `<button>`. Frame text has exactly one "Chosen" (the pill at x=878,y=193). Choosing a second row moves the choice (one at a time); clicking Undo clears it and the label returns to "Use this one". |
| 4 | FD1 with zero kept fares: no stale panel or kicker, shows the built Find view | **Half true.** No `[data-m=panel]`, rail says "Not started", no "0 kept: ·" kicker. But it is **not the built Find view**: it renders only the bottom block of it (see below). |
| 5 | FD4: "Lowest total" chip and one-row change list removed | **True on the board, and consistent with the built chip rule** (`FlightsCockpit.jsx` line 235: `lowest = opts.length > 1 ? ... : null`, so the built flow also shows no chip with one fare). The built flow **does** show the "What choosing changes" aside with one row (`opts.filter(...).map`, no length guard); the board drops it. That is a simplification, not a built behavior. Panel text names the fare: "If you use Delta, 7:05a -> 9:20a, Flights becomes $1,366". |
| 6a | FD2 first fare row y at most 260 (claim 249) | **True: 249.** (Round 2: 320.) |
| 6b | FD2 intro one short sentence; longest text node (the drawer's script returned -Infinity) | **Measured: longest text node in the frame is 12 words**: "These are drafts: none counts toward your total until you keep it." The 24-word travelers sentence is gone. |
| 6c | FD2 travelers = one segmented 1-6 control that unblocks a blocked row | **True.** One "Travelers 1 2 3 4 5 6" control (6 buttons, 44 px each). Picking 3 turns "$1,298 as listed" into "$433 per person, listed $1,298 for 3 travelers", the row's checkbox becomes enabled ("Keep JetBlue $433"), and the "1 fare is blocked" note drops. The control stays visible after a pick. |
| 7 | FD7 Undo is a real `<button>` | **True** (it was `<a href>` in round 2). One return control only; "Use this one again" is gone. After Undo the board shows "Let go. Delta is no longer the Flights line." and a "Back to comparing" link (`<a href=FD1.dc.html>`). |
| 7b | "I booked it . add my code" form fields are INVENTED | **False; the opposite problem.** "Confirmation" (placeholder "Confirmation number"), "Note" ("Who is on which booking") and "typed by you" are the built labels (`FlightsCockpit.jsx` lines 592-598). Nothing there is invented. What the board does is **drop** everything that makes the form usable (see FD7 section). |
| 8 | No dead buttons on any interactive board; FD2 Reset does nothing with no filter | **One dead enabled button remains: FD2 "Reset".** I clicked all 118 enabled, hit-testable controls on the seven boards, each on a fresh load, comparing the frame DOM and checked state. Unchanged: FD2 Reset (also after picking travelers, so it does not reset travelers either), plus three idempotent no-ops that are not dead (clicking the already-previewed row, the already-active FD2 Cheapest tab, the already-active "Any" chip). FD5 "Search again" works (round 2: dead). Links: every board has five `<a href="#">` (four rail items, "Find a fare"), FD7 also "Delta's own site": they go nowhere. |
| 9 | FD6 summary names airlines where built copy says "the chosen airlines" | **True in the summary, not in the message, so the board now says two things.** Summary: "Showing 0 of 6 read (nonstop, Southwest)." Message: "...nonstop and the chosen airlines. Without "nonstop", 1 shows; Without "the chosen airlines", 2 show." The message is the built `emptyMessage()` output verbatim (confirmed below). The summary wording is new, so it changes built copy (`WORDS.airlines`). |
| 10 | Filter and tab claims | **All true when re-run with the real modules** (below). |

## Independent re-runs against the built code

`rev3/real.mjs` copies `src/lib/flightFilters.js`, `flightRanking.js`, `airlineMarks.js` (only the import extension edited), reads each board's own `DRAFTS` and `KEPT` arrays straight out of the HTML with `new Function`, and calls the real `passes`, `applyFilters`, `emptyMessage`, `rankDrafts`. Not the drawer's port.

- **FD6 combination** (stops nonstop + airlines Southwest): `applyFilters` returns `[]`. `emptyMessage` = "No options with nonstop and the chosen airlines. Without "nonstop", 1 shows; Without "the chosen airlines", 2 show." Identical to the board. The counts are real: dropping nonstop leaves Southwest d5; dropping Southwest leaves the nonstop d2 and d4.
- **Layover boundary:** d1 layovers `[241, 105]` fails `noLong`; d6 `[240, 100]` passes; a synthetic 240 passes and 241 fails. 4h00m inclusive, 4h01m excluded. FD3 default "Showing 5 of 6 read (layovers of 4h or less)" matches.
- **Counts:** nonstop = d2, d4; 1 stop or fewer = all 6; 2+ = none; American d1, d3; Delta d2; JetBlue d4, d6; Southwest d5. The FD3 chips (Nonstop 2, 1 stop or fewer 6, 2+ 0) and the "Only American" result (1 of 6, d3 $688, every tab $688, Fewest stops "$688 . 2 stops") match. Three-filter zero message ("2 or more stops" + American + layovers) matches the real function.
- **Sort-tab answers.** `rankKept` / `rankDrafts` (real) versus the board:

| Board | Suggested | Cheapest | Fastest | Fewest stops | Match |
|---|---|---|---|---|---|
| FD1 (4 kept) | $683 . 6h 55m | $655 . 16h 20m | $703 . 6h 35m | $683 . Nonstop | yes, all four |
| FD2 (6 drafts) | $683 . 6h 55m | $641 . 15h 5m | $703 . 6h 35m | $683 . Nonstop | yes |
| FD3 (5 shown of 6 read) | $683 . 6h 55m | $683 . 6h 55m | $703 . 6h 35m | $683 . Nonstop | yes; real `reason` string is "Cheapest of 5 shown, 6 read", board caption "Tabs rank 5 shown of 6 read" |
| FD5 (Delta expired) | $703 . 6h 35m | $655 . 16h 20m | $703 . 6h 35m | $703 . Nonstop | yes |

Row orders after clicking each FD1 tab equal the real `rankKept` order (Suggested de, jb, am, sw; Cheapest am, de, jb, sw; Fastest jb, de, sw, am; Fewest de, jb, am, sw). Prices never change on a tab click (view only). Clicking the active FD1 tab clears the sort (rows back to added order, 0 pressed); FD2's active tab does nothing, a small inconsistency. With 2 kept the FD1 strip disappears; with 2 kept the "Lowest total" chip is shown, as built.

## Measurements (1440x900, Chromium)

| Check | Result |
|---|---|
| Overflow / clipping | None on any board. Document 1440x900; no element outside the frame; no clipped text. |
| Largest type | Prices are the largest type on every board that has one: FD1/FD4 panel total 34 px, row prices 28 px, FD7 total 40 px, page title 24 px, smallest text 12 px. FD6 has no price. |
| Text contrast | **0 text nodes under 4.5:1 on all seven boards**, including the disabled "Keep 0 fares". |
| Control borders, checkbox | 6.19:1 unchecked, 6.21:1 checked, 3.32:1 disabled (all at least 3:1). |
| Control borders, other controls | **Fail 3:1 where a boundary exists**: "Use this one" 1.98:1 (`#4A4F57` on its row); stops chips and airline chips 1.52:1; Filters pill, traveler segments, Done, Layovers chip 1.04:1 (neumorphic fill, no border); "Keep N fares" 1.02:1. All carry a text label, so WCAG 1.4.11 does not strictly require a boundary; the owner bar I was given does. |
| Tap targets under 44 px | **None**, on any board (checkboxes measured by their 44 px label). |
| One-line action labels | All action labels one line (Use this one, Undo, Remove, Search again, Keep N fares, Reset, Done, I booked it). My wrap detector flagged "Filters" and two airline chips; the screenshots show one line each (the icon box sits on a different baseline), so those are false positives. |
| Tab order | FD1: tabs, then per row body, Use, Remove: commit is one stop from the row. FD2: tabs, Filters, six traveler buttons, Reset, four enabled checkboxes, See kept fares, Keep. Natural reading order. FD3 popover: see 2e. |
| Real buttons | All commit, remove, tab, chip, Keep, Reset, Undo controls are `<button>` or labeled `<input>`. No cursor-pointer div or span. Links are rail, back, "See kept fares", "See the other 3 pasted options" (to FD2), "Back to comparing" (to FD1), "Delta's own site". |
| Text volume | Frame words: FD1 270, FD2 282, FD3 313, FD4 134, FD5 281, FD6 107, FD7 134. Longest node 17 words (the source line), FD2 12. |

## Invented versus built

**Kept as built, verified:** "Fares you are comparing / None yet. Found fares and totals you type show here." / "Type a total" / the Google, Kayak and Skyscanner footnote; step names; emptyMessage wording; Layovers 4h or less (4h00m passes); stops chips with counts; traveler chips 1-6 only when a count is missing; "per person . listed $X for N travelers"; "as listed"; airline tile wherever an airline is named; Kayak labels as a gray source tag ("Kayak marks it Best"); sort chips only with 3+ kept, view only; "Lowest total" only with 2+ fares; "Prices can change before booking"; "You book on the airline's site, not here"; the Booked form labels and placeholders; "Not chosen" list; "I booked it . add my code".

**Invented, round-3 state:**
- Compare and Drafts as full-width rows (built: cards); per-row "Use this one" with price beside it (built: "Use this one . Flights becomes $X" below each card); right-hand "Flights in Your money" panel and its preview-on-focus model.
- Tab strip with per-tab answers (built: plain chips).
- Drafts: checkboxes, "N checked / Keep N fares" bar, "Kept" row state, "See kept fares (N)", kept drafts still listed (built removes kept drafts from the list: `!opts.some(...)`), blocked row with "Pick travelers first", the "Travelers 1-6" segmented control shown at all times (built shows its chip row only while some draft lacks a count, with a longer sentence).
- Filters as a popover with "Only <airline>" buttons (built: inline panel; stops chips always visible above it). "Reset" always visible (built shows "Clear filters" only when a filter is active).
- "Tabs rank 5 shown of 6 read" caption (wording is the real `rankDrafts` reason text, placement is new).
- FD1 Undo toggling on the chosen row (built: "Chosen" toggle, no verb).
- FD6 summary naming the airline set ("nonstop, Southwest").
- FD7: one Undo that both unchooses and shows "Let go. Delta is no longer the Flights line." plus a "Back to comparing" link (built: two controls, "Undo / back to comparing" and "Use this one again / lets it go"). FD4 omits the one-row change list the built flow shows.

**Dropped from the built flow, now visible because the boards are interactive:**
- **FD7 Booked** (`FlightsCockpit.jsx` 590-612): built has Confirmation, Note, "typed by you", **Save my code** (disabled until typed), a facts list (Route, Dates, Airline and travelers, Fare you chose), **Change or cancel . opens <airline>'s site**, "The airline or the booking service handles changes and refunds...", and the "Your money . Flights . $X for N" line. The board shows the two inputs and "typed by you" and nothing else.
- **FD1 zero kept:** built Find view has the "Read from your plan" tag and plan sentence, the flying-to and from fields, **Find fares**, the Search on Google/Kayak/Skyscanner buttons, the paste box, then the "Fares you are comparing" block. The board shows only that last block and the footnote.
- FD1 "Type a total" opens one field ("Total, per person") with no airline selector and **no Add button**; nothing can be committed.

## Interaction results (what I ran)

- **FD1:** choose, move, undo, four tabs, active-tab toggle, remove to 2 (strip gone), to 1, to 0: all as described in the table above. The panel at load previews **Delta**, the middle row, while the Cheapest tab puts American first: nothing says why.
- **FD2:** 3 ticked at load, Keep 3 fares. Untick all gives "Nothing checked" and a disabled Keep. Tick two and Keep: the rail goes "1 fare kept" to "3 fares kept", "See kept fares (3)" agrees, three rows read Kept (disabled, dashed box), the page is still Drafts. So **more than one fare is kept at once, and the host stays on drafts.** The bar count equals ticked boxes at 0, 2, 3.
- **FD3:** layover chip toggles 5 of 6 and 6 of 6 and the tab answers change with it ($683 vs $641); Only American 1 of 6; 2+ stops zero message; popover behavior in the table.
- **FD4:** Use this one turns to "Undo" with one "Chosen".
- **FD5:** Search again acts: the row text becomes "Asking Duffel" and the button reads "Searching" and is disabled (it never resolves; the board is static, which is honest). Typed total enables "Type a total instead", which re-ranks (Cheapest $650).
- **FD6:** Filters opens the popover; Reset restores 6 rows ("Showing 6 of 6 read").
- **FD7:** Undo to "Let go" plus Back to comparing; "I booked it" to the stripped Booked screen. I could type in both inputs; there is no control to save or leave except the dead "Find a fare".

## As a first-time host

- **Understandable in one sentence?** FD1, FD4, FD5: yes, "Use this one" on the row you want. FD2: yes now, "tick the ones to keep, then Keep N", on one 12-word sentence; the only extra to explain is Travelers, which a host meets only when one row is blocked, but it sits at the top, away from that row at the bottom ("Pick travelers first" is at the row's end, the control is 540 px above). FD3, FD6: yes, "Nothing shows with these filters" plus a Reset.
- **One clear commit model?** Two, and they are different verbs: **Keep** (tick several, shortlist, stay on drafts) and **Use this one** (pick the single line for Your money). The boards keep them apart cleanly, but nothing says "Keep" feeds "Use this one"; a first-timer meets "See kept fares" (a link to Compare) as the bridge. That is learnable, not proven.
- **Decorative?** "Chosen" pill plus the Undo button next to it is one message told twice (pill is the state, button is the verb; acceptable). The step dots. "Kayak marks it Best" beside an app order that disagrees (as before). Not decorative: the tab answers, the panel total.
- **What is still missing for 10:** the Booked and empty states are not finished flows; the focus trap is leaky; Reset can be pressed to no effect; control outlines are weak; no real-person test; no screen-reader test; the canvas pixels are unconfirmed.

## Ranked remaining fixes

Tags: (a) drafter can do now (board change), (b) owner decision, (c) needs real people.

1. **(a) FD7 Booked screen: finish it or do not mark it interactive.** Add the built "Save my code" (disabled until a field has text), the facts list, "Change or cancel . opens Delta's site", and a way back. Check: click "I booked it" on FD7; assert a `<button>` named /save my code/ exists and is `disabled` with both inputs empty, becomes enabled after typing one character, and `dl` contains Route, Dates, Airline, Fare you chose; every `input` on the board has an enabled commit button after typing. Red now (no button, no dl). Red-proof fault: delete the Save button; the check must fail.
2. **(a) FD1 zero kept: give "Type a total" a commit, and show the built Find controls (or name the board as a fragment).** Check: remove all four rows, click "Type a total", fill 650, assert an enabled `<button>` adds a row (`[data-m=row]` count 1), and the text contains "Find fares" or the search doors. Red now (typed value has no button). Red-proof fault: remove the Add handler.
3. **(a) FD2 Reset: hide it when no filter is active (as built "Clear filters"), or make it clear travelers too.** Check: for every board flagged interactive, click each enabled non-idempotent `<button>` and assert the frame DOM changes (the `sweep2.mjs` check; current result: 1 dead, FD2 Reset). Red now. Red-proof fault: restore the always-visible Reset.
4. **(a) Complete the popover focus trap.** Make the Filters pill `inert` while the popover is open or loop focus inside it; after click-outside return focus to the pill. Check: with the popover open, 40 Tab and 40 Shift+Tab presses leave `document.activeElement` inside `[data-m=pop]` every time (never `body`, never the pill); after Esc, Done and click-outside, `activeElement` is `[data-m=filters]`. Red now (4 exits per 40; click-outside lands on body). Red-proof fault: remove the loop or the pill's `inert` and watch the count go above 0.
5. **(a) Default preview: make the right panel start on the first row in the order the host sees, or say why.** Check: on load, the row with `aria-pressed=true` is `[data-m=row]:first-child`, and the panel airline equals that row's airline. Red now (Delta previewed, American listed first). Red-proof fault: restore `focus: 'de'`.
6. **(a) Strengthen the single primary action's outline** ("Use this one" 1.98:1) to at least 3:1; and decide chips (item 9). Check: computed border color of every `[data-m=action]` against its parent background is at least 3:1. Red now (1.98). Red-proof fault: revert to `#4A4F57`.
7. **(a) Make FD6's summary and message use the same airline words.** If the owner approves names (item 8), update both. Check: the summary text contains `INIT.f.airlines` names and the message contains the same names. Red now (summary names Southwest, message says "the chosen airlines"). Red-proof fault: revert one.
8. **(b) Owner: may the app say "Southwest" instead of "the chosen airlines"?** It is built copy (`WORDS.airlines` in `flightFilters.js`). Naming is clearer for a first-time host; it needs a code change and test update, not only a board edit.
9. **(b) Owner: does "control borders at least 3:1" apply to text-labeled neumorphic chips and the Filters pill (1.04 to 1.52:1)?** WCAG does not require it where a label identifies the control; the bar as given does. If yes, every chip needs a real outline, which changes the house style.
10. **(a) Replace `href="#"` links on interactive boards** (rail, "Find a fare", "Delta's own site": six per board) with non-link text or mark them as out-of-scope chrome; a link that goes nowhere reads as broken. Check: no `a[href="#"]` on a board flagged interactive. Red now (5 or 6 per board). Red-proof fault: add one back. Lowest priority.
11. **(a) Make the active-tab click the same on FD1 and FD2.** FD1 clears the sort, FD2 does nothing. Check: click the active tab on both and compare. Red now. Low priority.
12. **(b) Owner: rank an "as listed" fare (FD2 $1,298) against per-person fares?** Still unresolved from round 2. Today it ranks last, then jumps to first at $433 after a pick, with its count (3) different from the others (2).
13. **(b) Owner: should Drafts list a kept fare as a disabled "Kept" row and let it answer a tab ("Suggested $683" is the already-kept Delta)?** Built removes kept drafts from the list and ranks over everything read.
14. **(b) Owner: one Undo that also unchooses (board) or two controls (built)?**
15. **(c) Real people:** do first-timers read "Keep" and "Use this one" as two steps; do they notice the Travelers control or look for the blocked row's fix at the row; do they find a row click previews; does a leaky tab order matter to a keyboard user; is the Booked screen understood without Save. And confirm the seven boards on the live canvas in a browser.
