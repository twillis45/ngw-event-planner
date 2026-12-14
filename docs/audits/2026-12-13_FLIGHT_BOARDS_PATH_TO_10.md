# Flight boards FD1-FD11: what is left between 8.6 and 10

Date: 12/13/2026. Source: the drafter's round 4 (all (a) items of `2026-12-13_FLIGHT_DESKTOP_BOARDS_SCORE_3.md` fixed or answered), plus the open items of the three score reports. The owner lowered the bar to 8/10 for this go-round, so this is the last round; nothing below is scheduled. The boards are the build spec (see the last section).

Published: canvas `Xs2NMYKQ9LpKQv4iwF2nUv`, version `1797202591-d568` (FD1..FD11). Scripts: `scratchpad/fdgen/test6.mjs` (desktop, 87 checks incl. a 72-button dead-click scan), `test-rotate.mjs` (iPad rotation), `test-ports.mjs` (ports equal the real modules). Not scored again: the drawer does not score its own work.

Tags: (a) board change, (b) owner decision, (c) needs real people.

## (a) board changes still open (all small)

1. **Travelers control sits 540 px from the blocked row it fixes (FD2).** Move the segmented 1-6 control next to the "Pick travelers first" row, or show it inline in that row. Check: distance between the blocked row's status cell and the nearest `[data-m=trav]` button is under 120 px. Red-proof fault: restore the filter-row placement and watch the distance check exceed 120.
2. **The Filters pill `inert` is redundant and was not red-provable.** With the document-level Tab trap, removing `inert` from the pill changed no assertion in the 40/40 Tab test. Either keep it as belt and braces (and say so) or add a check that bypasses the trap: set `pill.focus()` while open and assert it does not take focus. Red-proof fault: remove the attribute and watch that check fail.
3. **FD5 "Searching" never resolves.** After "Asking Duffel" the fare stays disabled. Add the two outcomes the built flow has (new price, or "no longer offered") so the board is not a dead end after the click. Check: after clicking Search again, within the same board a second state appears with a changed price or a Remove-only row; dead-click scan still 0. Red-proof fault: remove the resolve handler.
4. **Typed fares for the built airlines with no logo (FD1 Type view).** The built select offers 8 airlines plus "Another airline"; the board has logos for 4. A typed United or Spirit fare shows a blank tile. Check: every `[data-m=row]` has a non-empty tile or a text initial. Red-proof fault: pick Spirit and assert the tile node count is 0.
5. **iPad scroll position is asserted by visibility only.** The sample data fits on screen, so `scrollTop` never changes. Add a taller sample (10 drafts) on FD10/FD11 and assert the same row stays in view across rotation and that `scrollTop` is preserved or the row is scrolled into view. Red-proof fault: reset `scrollTop` on resize.
6. **Weak outlines on neumorphic chips and the Filters pill (1.04 to 1.52:1)** remain: only `[data-m=action]` buttons were raised to a 3.4:1 border (`#6E747D` on `#1E2024`, computed from hex, not rendered). Depends on (b) 8 below.

## (b) owner decisions (carried over from all three reports; none acted on)

1. **May Compare hide kept fares under a filter?** (report 1, item 1). Boards follow the built rule: filters touch drafts only, kept fares are never hidden. Confirm.
2. **Keep (several, stay on Drafts) versus Use this one (one, goes to Your money).** The built flow keeps one draft at a time and removes it from the list; the boards tick several and keep them in one tap. Is multi-keep wanted? (report 1, item 6 and report 3, item 15.)
3. **Kept rows in Drafts** (report 2 item 12, report 3 item 13). The board lists a kept fare as a disabled "Kept" row that still counts in "N of 6" and can answer a tab ("Suggested $683" is the already-kept Delta). Built removes kept drafts from the list and ranks over everything read. Decide: show Kept rows (board) or remove them (built).
4. **Rank an "as listed" fare against per-person fares?** (report 2 item 11, report 3 item 12). FD2's $1,298 (no traveler count) sorts last, then jumps to first at $433 after "3 travelers". No built rule found. Decide: rank it, or leave it unranked until a count is chosen.
5. **Where does "Use this one" go?** (report 2 item 13). Board: FD1 marks Chosen in place and the panel says "This is the Flights line in Your money"; FD7 is the built Choose screen, reached by a link from FD1 only through the host's own navigation, not by the click. Built: "Use this one" goes to the Choose view. Decide: navigate to FD7 on click (built), or stay on Compare with Undo (board). If navigate, FD1's Undo row verb is dropped.
6. **One Undo or two controls on Choose** (report 3 item 14). Board: one "Undo" that unchooses and shows "Let go." Built: "Undo / back to comparing" and "Use this one again / lets it go".
7. **FD6 airline names in the summary** (report 2 item 10, report 3 items 7-8). The built `emptyMessage()` and `WORDS.airlines` cannot produce names, so round 4 reverted the board to the built wording ("nonstop, the chosen airlines" in both places). Owner may approve naming in a code change (`flightFilters.js` plus its test).
8. **Does "control borders at least 3:1" apply to text-labeled neumorphic chips and the Filters pill?** (report 3 item 9). If yes every chip needs a real outline, which changes the house style.
9. **Always-visible Travelers control and per-row checkboxes versus the built chip row and per-card Keep** (cards versus rows, popover versus inline filters, tab answers). The leaders in the scan support rows; the built app has cards.
10. **"What choosing changes" aside on FD4 (one row).** Built shows it with one fare; the board drops it. Decide: follow built or keep dropped.
11. **iPad: no Bookings rail, bottom-sheet panel in portrait, two-line Drafts row in portrait** (FD8-FD11) are board inventions pending a ruling.

## (c) real people

1. Do first-timers read "Keep" and "Use this one" as two steps? Do they notice Travelers? Do they find that a row tap previews?
2. Does a keyboard user care about the popover trap order? Screen reader pass (none done).
3. The live canvas in a browser, real iPad Safari (safe-area, keyboard over the typed-total field, Split View and Slide Over widths; the open filters popover needs 705 px height).

## Build spec

The one-page build spec for FD1..FD11 (what the built `FlightsCockpit.jsx` must do, what already exists, what is new, what needs a ruling) is the last section of the drawer's round-4 report and is repeated below.

| Board | Must do (copy and behavior) | Exists in built | New | Needs ruling |
|---|---|---|---|---|
| FD1 Compare | Rows with logo, times, stops, price largest; per row "Use this one" + Remove; right panel "If you use {Airline}, {times}, Flights becomes $X" with "$N per person x 2 travelers"; tabs Suggested/Cheapest/Fastest/Fewest stops each with its answer, shown from 3 live fares; panel previews the FIRST ROW of the current sort until a row is tapped; one "Chosen" tag + "Undo" verb | Compare cards, Lowest total chip (2+ fares), Remove, sort chips (3+ fares), rank answers from `rankKept`, `Use this one . Flights becomes $X` | Row layout, side panel, tab answers on the chips, panel = first row rule, Undo verb | (b) 5, 6, 10 |
| FD1 zero kept | Built Find view in full (plan sentence, Flying to, Flying from, Find fares, 3 search doors, paste box, "None yet..." block with Type a total); Type view: Airline select + "Total, per person" + "Add to my fares" disabled until a valid total; Add returns to Compare with that fare | All of it (`view` = find, link/type, `addTyped`) | Nothing | none |
| FD2 Drafts | Rows with checkbox (2px border), tabs with answers, Filters pill, Travelers 1-6 only while a draft lacks a count, "N checked" bar + "Keep N fares" + "See kept fares (K)"; blocked row says "Pick travelers first"; Clear filters shown only when a filter is active | Drafts view, `withTravelers`, `rankDrafts`, filters | Checkboxes + multi-keep bar, Kept rows, always-on Travelers control, Clear filters label | (b) 2, 3, 4, 9 |
| FD3 Drafts, popover | Filters dialog: Stops (counts), Airlines + "Only", Layovers 4h or less (4h00m passes, 4h01m excluded), Done, Clear filters (disabled when none); real focus trap: Tab and Shift+Tab wrap inside, Esc, Done and click-outside all return focus to the Filters pill; page behind inert; caption "Tabs rank 5 shown of 6 read" | `flightFilters.js` (all counts and words), `emptyMessage` | Popover container and the focus trap | (b) 8 |
| FD4 One kept fare | One row, no Lowest total chip, panel names the fare | The chip rule (`opts.length > 1`) | Panel | (b) 10 |
| FD5 Expired | "Price changed or expired, search again."; Search again (then "Asking Duffel", disabled); typed-total input; "Type a total instead" disabled until valid; Remove | All of it | Inline in the row/panel | none (item (a) 3 open) |
| FD6 Zero results | "Nothing shows with these filters", the built `emptyMessage()` verbatim ("No options with nonstop and the chosen airlines. Without ... shows"), Clear filters; summary "Showing 0 of 6 read (nonstop, the chosen airlines)." | Yes | Clear filters label | (b) 7 |
| FD7 Choose / Booked | Chosen tag, Delta total 40 px, Not chosen list, Undo, "I booked it . add my code", note "You book on the airline's site..." Booked: Confirmation, Note, "typed by you", Save my code (disabled until text; "Confirmation saved."), facts Route / Dates / Airline / Fare you chose, "Change or cancel . opens Delta's site", refund note, "Your money . Flights . $X for two" | All of it (lines 590-612) | Single Undo | (b) 5, 6 |
| FD8 / FD9 Compare iPad | Same behavior as FD1; portrait: panel is a bottom sheet (same panel state), landscape: side panel; rotation keeps focus, typed total, sort | Cockpit state is React `useState` (unchecked) | Both layouts, rotation guarantee | (b) 11 |
| FD10 / FD11 Drafts iPad | Same as FD2/FD3 with popover open; portrait two-line row; Keep bar pinned at the bottom (38 px from edge), reachable at 820 px height; popover stays open and re-anchored to the pill | Filters, drafts | Layouts, rotation guarantee | (b) 11 |

State assumed to survive a breakpoint change (not checked in the built app): focused fare, checked drafts, picked travelers, sort, open popover, typed total, scroll position, focus. All of these are React state in `FlightsCockpit`; they survive only if the layout is CSS-only (media query) and not a different component per breakpoint.
