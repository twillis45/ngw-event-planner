# Flights desktop boards FD1-FD6: independent score

Date: 12/13/2026. Reviewer did not draw the boards and did not receive the drawer's report; "drawer's claim" below means what the board titles, board copy, and the brief say. Boards read from artifact `Xs2NMYKQ9LpKQv4iwF2nUv`, version `1797194590-27cb`. Built flow read at `hostv2/src/FlightsCockpit.jsx`, `src/lib/flightFilters.js`, `src/lib/flightRanking.js`. Screenshots and raw numbers: `hostv2/review-artifacts/flights-desktop-score/` (FD1-FD6 PNG, `measure.json`).

## Bottom line
**No board reaches 10. Best overall is 7.** Layout, type scale, and contrast are good. The defects are in behavior: FD1/FD3/FD5 let a filter hide kept fares (the built flow never does), FD3's hidden fare is the cheapest one while the "Cheapest" tab says $655, FD6 shows a filter result the built filter code cannot produce, FD2 has no way to reach Compare, and the commit action became two steps behind a link that is not a button.

## What was and was not verified
- **Canvas display.** `canvas.json` at the served version registers FD1-FD6 on page `trip-flow` (1440x900, `is_interactive: true`, y=3228 and 4248). NOTE: my first read of `canvas.json` returned a stale 81 KB copy that did not list them; a second read (91 KB) did. I could not open the live canvas (owner-only link, no sign-in here), so **on-canvas pixels are not confirmed**. I rendered the `.dc.html` files directly in headless Chromium at 1440x900 (the shared `support.js` is not available outside the canvas; the boards still render, no page errors).
- **Interactivity.** The component script is `renderVals() { return {}; }`. Only native checkboxes respond. Tabs, Select, Filters, Use this one, Keep 3 fares do nothing, and "3 checked" is static text. "is_interactive: true" overstates this.
- **Mobbin leaders.** I did not independently view the five linked screens: a search returned unrelated screens and the linked pages need a Mobbin sign-in. The four properties are scored from the scan's written description. Uncertain.

## Scores (0-10; columns are the scan's four properties)
| Board | A. Fare is a row | B. Sort tabs carry the answer | C. Filters quiet, never loud above first fare | D. One short action, price beside | Overall |
|---|---|---|---|---|---|
| FD1 Compare | 8.5 | 6.5 (Cheapest says $655; the hidden fare is $612) | 7 | 6.5 (Select is short but commits nothing) | 7.0 |
| FD2 Drafts | 8.5 | 8 | 7.5 | 7 (one bar action; 24 px boxes; contradictory copy) | 7.0 |
| FD3 Filters | 7.5 (popover covers rows) | 6.5 | 6 (invented option, 36 px chips) | 6.5 | 6.5 |
| FD4 One fare | 8.5 | n/a (hidden, says why) | n/a | 6 (Selected + Use this one for the only fare) | 7.0 |
| FD5 Expired | 8 | 7 | 7 | 7 (Search again clear; expired fare still "Selected") | 7.0 |
| FD6 Zero results | n/a | 5 ("No match" x4) | 6 | 7 (Reset filters clear) | 5.5 (scenario impossible) |

## Measurements (1440x900, Chromium)
| Check | Result |
|---|---|
| Type scale | Fare price 28 px/800 in every row; panel total 34 px; page title 24 px; step counter 12 px. **Prices are the largest type; the owner's complaint is fixed.** |
| Contrast | Lowest text pair 6.19:1 on all six boards (gray #9AA0A8 on the panel). None under 4.5:1. (Estimated from computed colors; gradient buttons sampled at the first stop.) |
| Overflow / clipping | None. No element outside the frame, no scrollWidth overflow, no page scroll. |
| Action label wrapping | None: Select, Selected, Use this one, Keep 3 fares, Reset filters, Search again, Done are one line. (Sort tabs are two lines by design.) |
| Overlap | Only FD3, where the popover sits over rows by design. No other overlap. |
| Tap targets under 44 px | FD1: Filters 36, Reset 36, three text links 36, Remove this fare 36. FD2: Filters 36, Reset 36, **six checkboxes 24x24 with no label or row wrapper to enlarge them**. FD3: all of the above plus Any/2h/4h/Nonstop/Up to 1 stop chips 36, five airline checkboxes 24, five "Only" 36x36. FD5/FD6: Filters, Reset, links 36. Select (44), Use this one (52), Keep 3 fares pass. |
| Tab order FD1 | Select x4 and three links come before Use this one: a keyboard user needs 8 Tab stops after the first Select to reach commit. Built: the button is on the card. |
| Semantics | "Use this one" is `<a href="#">` (FD1/3/4), not a button: Space does not activate it. |
| Empty space | Lowest content at about y=670 (FD1), 480 (FD4), 500 (FD6) of 900; the lower third to half of each board is empty. |

## Corrections (claim -> measured)
| Claim | Measured |
|---|---|
| Boards display on the canvas (unconfirmed by drawer) | Registered in `canvas.json` on `trip-flow` at the served version; live render not confirmed. A first read returned a copy without them. |
| FD3 "live hidden count" | Static text "Showing 4 of 6 · 2 hidden"; nothing recomputes. |
| FD3 filters: layovers, airlines, stops | All three exist in code (`noLong`, `airlines`, `stops`). "2h or less" does not: code has one threshold, `LONG_LAYOVER_MIN = 240`. "Only" per airline is also new. |
| FD3 "4h 00m stays; 4h 01m hidden" | True to the built rule. Ran `passes()`: 240 passes, 241 excluded. |
| FD6 "layovers 2h or less and nonstop only hide all 6" | False under the built code. A nonstop fare has no layovers, so it passes both; ran `passes()`: true. Delta and JetBlue in the same data are nonstop. |
| FD2 "stay on the drafts" | Only the bar sentence says so. No board shows the result of Keep, and no control leads on to Compare. |
| FD2 blocked case handled clearly | Partly. Bar says "3 checked · 1 can't be kept yet" while all 3 checked fares have counts; the blocked $1,298 fare is the unchecked one. Reads as a contradiction. The built chip row (1-6 travelers) that fixes it is not boarded. |
| FD5 "struck-through price" | True (line-through on $1,366 and $683). |
| FD1 one "Use this one" | True, but it is a link, three steps of tabbing away. |

## Your specific questions
1. **Filters.** Airlines, stops, and layover (4h) are in `flightFilters.js`. "2h or less" is invented. The built filter bar is on the drafts only, never on kept fares (code comment: "kept fares ... are never touched by a filter"). Boards put it on Compare.
2. **Remove.** Reachable only for the fare in focus, after a Select: two steps against the built one. A fare hidden by a filter cannot be removed until Reset. The per-card Remove is lost on the Compare path; expired path keeps it (panel). Undo is absent in both.
3. **FD2.** Several can be checked at once and the host stays; Delta shows "Kept"; the nav says "1 fare kept". Gaps: no route to Compare, no kept count feedback, bare 24 px boxes, blocked-row copy contradiction, no traveler chooser.
4. **Select vs Use this one.** Two steps where built has one ("Use this one · Flights becomes $X" on the card). "Select" is the verb leaders use to commit, so a first-timer is likely to stop at "Selected" thinking it is done; the panel sentence "If you use this one, Flights becomes" helps. For one fare (FD4) the split is pure cost. Keyboard users are worse off (see tab order). Not a test: this needs real people.
5. **Hidden fare.** Yes. In FD1/FD3 the two hidden fares are Alaska, from $612, cheaper than every visible fare. The Cheapest tab says $655, the panel's "What choosing changes" omits Alaska, and the only cue is 13 px gray "2 hidden" and a "1" badge. Reset is a 46x36 link whose target (filters or sort) is unclear.
7. **Hierarchy.** Meets the complaint (measured above).
8. **More than a sentence.** FD2 intro (two sentences plus an instruction), FD5 panel note (three sentences), the footer notes on FD1/3/4/5/6 (up to four), FD3's popover microcopy. A first-timer can ignore most; the FD2 intro and bar cannot be ignored.

## Invented versus built
**Invented (not in the built flow):** filters on Compare; "2h or less"; airline checkboxes and "Only"; the Filters popover (built: inline expandable panel); "Sorted by ... · N hidden" summary and Reset; tab strips carrying answers (built: plain chips); Select/Selected focus state and the commit panel; panel Remove this fare; FD2 checkboxes, "Kept" row state, "Keep N fares" bar, "Pick travelers first" button; "Sorting and filters appear once you keep three" and "Add another fare to line them up"; "Hidden fares still count as kept"; "Expired · not counted" and "Your Flights line has not changed"; the Bookings side rail with statuses; the "samples" note.
**Kept as built:** per person · listed $670 for N travelers; "as listed" with no count; Kayak labels as gray source tags (FD2: "Kayak: Cheapest"), not driving order; airline tile on every surface (checked: rows, panel, change list, popover, drafts); 4h inclusive rule; sort tabs only from three kept fares (FD4 hides them); no Book action; "Prices can change before booking"; search time line; expired copy.
**Dropped from built, not boarded:** the "Chosen" state and "Use this one again (lets it go)"; the "Lowest total" chip; the per-card sort reason line; the status badge; "via" and next-day marks; sort toggle back to added order; one-click "Keep this one" that goes to Compare.

## Ranked fixes
Tag: (a) drafter can do now, (b) owner decision, (c) needs real people.

1. **(b) May Compare hide kept fares?** Built says never. If no: remove Filters from FD1/3/5/6 and drop FD6. If yes: (a) tabs must state "among shown" or count all kept, and show "2 hidden. Show" as a visible chip. Check (a): script parses FD1 and asserts the Cheapest tab price equals the minimum over every fare listed in FD1 and FD3's popover. Red now ($655 vs $612); red-proof by making a hidden fare cheaper.
2. **(a) Fix FD6 so it is true.** Use a combination `flightFilters.js` really empties. Check: run `emptyMessage`/`passes` over the board's fare data and assert zero pass and the message names the same filters as the board. Red now (nonstop passes, shown by my run); fault: restore "2h + nonstop".
3. **(a) FD2 dead end and copy.** Add "Compare 4 kept" after Keep, and make the bar count match. Check: `.cb:checked` count equals the number in "N checked" and "Keep N fares"; a button matching /Compare/ exists. Red now for the second; fault: change to two checked boxes.
4. **(a) "Use this one" becomes a `<button>` and is near the row.** Check: `[data-use]` tag is BUTTON and its tab index distance from the focused Select is 1-2. Red now (A; 8 stops). Fault: put it back after the links.
5. **(a) Tap targets 44 px** (or label wrapper) for Filters, Reset, links, Remove, chips, Only, checkboxes. Check: every interactive element height and width at least 44. Red now (about 20 elements on FD3). Fault: shrink Reset to 36.
6. **(b) Select/Use split.** Alternatives: row click focuses, button on the row says "Use this one"; or keep the split but show it once to people. Also (c).
7. **(a) Remove path for any fare.** A Remove per row (menu or link). Check: each fare row has a Remove control; red now. Fault: delete one.
8. **(a) Remove "2h or less"** (or (b) owner wants it, then code first). Check: every filter label in FD3 is in the set code supports (`WORDS`, option lists). Red now. Fault: re-add it.
9. **(a) Board the missing states:** Chosen / un-choose, "Lowest total" chip, travelers chooser in FD2 blocked case. Check: boards contain "Chosen". Red now (0 matches).
10. **(a) Shorten FD2 intro, FD5 panel note, footers to one sentence each.** Check: no text node over 25 words except the footer source line. Fault: restore the intro.
11. **(a) Make the boards truthful about behavior:** either wire tabs/Select/Filters or set `is_interactive` off. Check: clicking Select changes `aria-pressed` and the panel. Red now.
12. **(c) Needs real people:** first-timer reading of Select vs Use this one; whether hidden-count text is noticed; confirm the boards on the live canvas.

Not done: Mobbin leader screens not viewed (see above); no 1180 or 820 width boards exist, so none scored.
