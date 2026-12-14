# Flights route line, status chip and dark logo tile: independent score (December 14, 2026)

Reviewer is not the builder and changed no product source. Code: `origin/neu-flights-routeline` at `fc98887a0`. Before: `origin/neu-preview` at `dc57d77c2` (live). The branch forks from `c74f6308b`, so the live tree differs from it only in the guest-invite calendar files; neither touches flights. Both built in their own worktrees with `AUTH_BYPASS=false npm run e2e:build`; everything ran in headless Chromium (Playwright), not WebKit. Evidence: `hostv2/review-artifacts/flights-routeline-score/` (screenshots, `metrics/*.json`, `scripts/`). Prior independent score on the build before this change: 8.7 (`2026-12-14_FLIGHTS_TOP_OF_SCREEN_SCORE.md`).

## Score

**Overall 8.2 / 10. Clears the 8.0 bar, narrowly. The iPad landscape row growth is acceptable at 8.0.**

What earns it: the first-fare top did not move at any size (223 at 1440x900 and 1180x820, 245 at 820x1180, 306 / 325 / 347 on Drafts), the fourth Compare price is still in view at 1180x820 (bottom 699 of 820), every one of 264 route legs I measured has from-code, a plane that points the right way, to-code, and no clipped or ellipsized part, the dark logo tile is flat white with a 6:1 edge on all 204 bundled logos and the light theme is pixel-identical to live, and every owner ruling spec still passes.

What holds it under 9: the return leg reads its arrival time first (10 of 10 return legs on the owner's real Drafts paste, 4 of 4 on Compare). That is a scan risk a host can hit on a "+1" row (below), it is the builder's own admitted choice, and nobody has run a reading test. It is not a wrong number: every time is next to its own airport. I did not treat it as a correctness failure, but if a reading test shows misreads it becomes one and the score falls under 8.0.

## What the boards draw, what the build does

Read from canvas `Xs2NMYKQ9LpKQv4iwF2nUv`, files `project/FD1.dc.html` ... `FD11.dc.html`, fetched to disk and read by grep and by the row's own markup (not rendered by me).

- **Confirmed: no airplane on any of the 11 boards** (case-insensitive "plane" count 0 in FD1 to FD11; the 15 `<svg>` in FD1 are 3 chevrons and 12 airline logos). **Confirmed: no airport codes on a row**; the only codes anywhere are one "IAD → CUN" in the kicker of each board. The plane and the codes are the owner's words, not the boards.
- Board row (FD1, FD2, and by the same markup FD8 to FD11): outbound time 17px/700, then a 2px `#4A4F57` wire with the stops and duration centered ABOVE it ("9h · 1 stop CLT"), an 8px dot on the wire at 50% when there is a stop, then the arrival time; the return is one 12px text line ("Back 12:30p → 8:50p · 1 stop · 7h 20m"). "Lowest total" (FD1, FD4, FD5, FD8, FD9): a 12px pill with a 7px `#5DBE8A` glowing dot, in the price column above the price. "Chosen" with a blue dot on the same boards. FD2, FD3, FD6, FD10, FD11 (Drafts) draw no chip.
- **Matches the board:** three-column row, time pair on a 2px wire, price largest, green-dot "Lowest total" pill with the words, blue-dot "Chosen", Drafts without a chip.
- **Differs:** stops, duration and stopover sit AFTER the line on the same row, not above the wire; there is no dot on the wire at a stop (the board draws one); the return leg is a second full route line (the board draws text); the chip is beside the airline name, not above the price.
- **Adds, from the owner's words:** airport codes at both ends of each leg, a 16px plane per leg, the return plane mirrored.

## Grid against the leaders' named properties (0-10; my judgment over measured inputs)

Leader properties: Google Flights, Kayak and Skyscanner result rows put the leg's times and airport codes on one line in the order the traveler flies, stops and duration on or under that line, the price the largest type in its own column, and one badge for the cheapest or best fare. The build was not compared to live pages of those sites in this session; those are the properties as I know them and as the boards copy them.

| Dimension | Score | Measured |
|---|---|---|
| Route line, outbound (code, time, wire, plane, time, code) | 9 | every outbound leg (264 legs measured in all, out and back), 2 codes in order, plane between, transform scale +1; no part clipped, no ellipsis (scrollWidth vs clientWidth on every code, time, stops, duration, via) |
| Route line, return (reading order) | 6 | plane transform scale -1 on every return leg (right); but the left time is the arrival: "BWI 11:15p ---plane--- 5:15p CUN" for a fare that departs CUN 5:15p. On a "+1" row it reads "BWI 12:15a +1 ... 4:07p CUN". Leaders show a return leg in flying order |
| Stops and duration placement | 7.5 | one line after the route at 1440 and 820; at 1180x820 a nonstop's "Nonstop · 3h 15m" wraps under its line while "1 stop · 9h" stays beside it (right edges ragged, rows 137/148/137/122). No stop dot on the wire, so stops are text only |
| Price is the strongest element | 9 | 26px Compare and 28px Drafts at 1440 against 16px times; ratio 13.5:1 dark, 14.6:1 light; unchanged by the build |
| Cheapest badge, text and dot | 8.5 | text "Lowest total" 14.0:1 dark, 13.7:1 light; dot 8px, 7.4:1 dark, 4.7:1 light; exactly the cheapest carries it; status is in the words, the dot is `aria-hidden` and decorative, so it does not rely on color. Cost: the chip is under the airline name at 1180 and adds a line |
| Dark logo tile | 9.5 | 204 of 204 logos: padding is pure white (before: all 204 had a gray fade), 1px edge 6.04:1 against the ground (before 1.61:1 at best), sizes identical (32 or 64 by 32, logo 26px), light theme grid of 204 tiles has 0 differing pixels against live |
| Density, first fare top, no regression | 8 | top identical to live at all four sizes; Compare 1180x820 rows +31, +16, +31, +16; Drafts 1440 rows -16 to +5 (95,74,120,74,95,120,74x4 to 79,79,107,79,92,117,79x4); Drafts 820x1180 puts 7 prices in view (was 6) |
| Edge cases | 8 | 3-stop and +1 and long name hold at all sizes; a plan with no home airport draws no fare list at all (empty state), so there is no row to break; Skyscanner rows show the plan's route |
| Targets, reach, accessibility | 8.5 | no control under 44px in 56 measured screens; one covered control: Drafts "Keep" checkbox behind the Keep bar (known); screen-reader sentence per leg ("CUN to BWI, Back 10:15a → 2:55p"), not heard |
| Owner rulings kept | 9 | by the builder's and existing specs, which I ran: 399 passed, 0 failed (list below); I did not re-measure each |

## Corrections: builder claim against measured

| Builder claim | Verdict | Measure |
|---|---|---|
| Boards draw no plane and no codes on the row | Confirmed | FD1 to FD11: 0 "plane", 0 codes on a row; see above |
| Board shows stops over the wire and a dot at the stop; "Lowest total" above the price | Confirmed | FD1 markup |
| Both legs: from-code, plane, to-code; return plane opposite | Confirmed | 264 legs on the 3 wide sizes (out and back, both themes, 6 screens), computed transforms +1 outbound and -1 return, no violations; the phone has none |
| No truncation, no horizontal overflow | Confirmed | every part, 4 sizes, 2 themes, 7 screens; page overflow 0 everywhere |
| Every target 44px | Confirmed | `smallControls` empty on all 56 scenes |
| First fare top at most 330 at 1440x900, unchanged | Confirmed | 223 Compare, 306 Drafts, identical to live |
| Compare 1440 rows 105 x 4 unchanged; Drafts 95,74,120,... to 79,79,107,... | Confirmed | exact |
| Compare 1180x820 rows 106/132/106/106 to 137/148/137/122 | Confirmed | exact; fourth price bottom 622 to 699 of 820, in view |
| Drafts 1180x820 108..146 to 120..145 | Narrowed | 108..146 to 120..145 for my 10-option paste (126 x5, 145, 120 x4) |
| Return leg arrival first "is a choice a reader may prefer in time order" | Confirmed as a risk, rejected as a minor one | my check: 14 of 14 return legs read arrival then departure (below) |
| Phone unchanged | Confirmed, with one honest exception | pixel diff 390x844 light: 0 px on Compare, expired, edge, Skyscanner; Drafts light 181 px, all in the "pasted · 1:49 PM" timestamp (the clock differs between my two runs). Dark: 793 to 1616 px, all inside the 32 to 64px airline-tile column, because the tile class is shared; no other pixel moved |
| Dark tile solid white with a 1px edge, light untouched | Confirmed | 204 logos at 4x, dark and light; `logos-dark-before-over-after-4x.png` (opened) |
| "Alaska, Delta, American not legible without the white" | Not re-derived | I kept the white; I did not test a no-fill variant. Two logos (jin-air, somon-air) are weak (under 2% pixels visibly off-white) on the white tile in BOTH themes and on live: pre-existing |
| Tie rule: every fare equal to the lowest carries the chip | Accepted as honest | builder's tie spec passed in my run (American and Delta both at $655 carry it); "Lowest total" is true for each |
| Skyscanner paste rows use the plan's route | Confirmed | 3 Skyscanner rows draw BWI/CUN (their pastes give city names); the codes come from the plan, so a Skyscanner paste for a different route would show the plan's route. Not tested with a mismatched paste |
| A plan with no home airport draws no codes (untested) | Resolved: different outcome | no home airport shows the empty stage, no fare rows (my `nohome` scenes: 0 rows). A home airport with no destination list still draws BWI and CUN (from the trip's city) |
| Specs: 31 + 8 new, plus regression, 0 failed | Confirmed | my run of 19 explicit spec files, desktop and mobile: 399 passed, 0 failed, 195 skipped by the specs' own project guard (new specs are desktop-only: 31 + 8 passed). Same file set as the builder |
| Vitest 43 failed on both, identical names | NOT RE-RUN | I did not run vitest or jest |
| Red-proofs of their six faults | NOT RE-DONE | I did not reintroduce their faults; I red-proofed my own two checks |
| 16 of 32 screenshots not opened | n/a | I opened the ones listed at the end |

## Regressions or findings the builder's spec cannot see

1. **Return leg reads arrival first (a).** My check `zzScoreReadOrder` asserts that each leg's left-to-right times are departure then arrival. Compare: 4 of 4 return legs fail ("Delta back: reads 2:55p then 10:15a, flies 10:15a then 2:55p"). Drafts: 10 of 10 fail, including the +1 row ("reads 12:15a then 4:07p"). Plain judgment: a host scanning "BWI 11:15p ... 5:15p CUN" for the way home sees a departure from BWI at 11:15p unless they notice the left-pointing plane and the "Back" after the line; a "+1" arrival at the left reads like a next-day departure. Mitigations present: the left plane, "Back", and the screen-reader sentence in flying order. Every leader draws the return in flying order. Not a wrong number; a scan risk. Not tested on a person.
2. **Return meta is after the right-hand airport (b/a).** "Back · Nonstop · 3h 40m" sits at the far right of the return line, past "CUN", which is the end the trip does NOT end at. Minor, follows from finding 1.
3. **Expired row is the old text style (a, minor).** In the light 1440 screenshot the expired Delta row has "7:05a → 9:20a · Nonstop · 3h 15m" and no codes or plane, next to rows with route lines. It reads coherently (it is stale on purpose) and the "Type a total in the panel" cue is present again. Acceptable.
4. **Choose view keeps text time lines (a, minor).** The chosen fare's panel still reads "7:05a → 9:20a · Nonstop" with no codes or plane. Only the tile and chip changed there (the row is not reused). Coherent but the one place the route line stops.
5. **Chip wraps and costs a line at 1180x820 (a).** On Compare at 1180x820 the "Lowest total" chip sits under the airline name (row 148). This is part of the +16 on that row.
6. **Pre-existing, now more visible: overlapping logo tiles (a, minor).** On a "Frontier and JetBlue" row the jetBlue wide tile overlaps the Frontier tile in both builds; the new 1px edge makes the overlap a hard border. Same overlap on live.
7. **Keep bar covers a row (known).** The "Keep Frontier and JetBlue $534" checkbox at 1440x900 Drafts is under the Keep bar (my hit test). Same as prior scores.

No dead control found: every enabled button, checkbox and link on Compare and Drafts at 1440x900, dark and light, has a name; the only one covered is the Keep checkbox above.

## My own checks, red-proofed

Scripts in `scripts/`. All run through `pwlock.sh`.

| Check (mine) | After (`fc98887a0`) | Fault state |
|---|---|---|
| `zzScoreReadOrder`: every leg's left time is its departure and the right time its arrival, Compare 4 rows and Drafts 10 rows | **fails**: 4 of 4 and 10 of 10 return legs | passes on a build where I set `[lt, rt] = [dep, arr]` for every leg (`routeline-fix`, a scratch worktree, not pushed). Caveat: that patch puts the return's departure time at the home airport, which is semantically wrong; it only proves the check can pass and fail. A correct fix would also move the airports or unmirror the plane |
| `zzScoreLogos` + `logoan.py`: all 204 logos at 4x, padding pure white, edge at least 3:1 against the ground, tile size unchanged, light identical | **passes**: 0 of 204 with a gradient, min edge 6.04:1, sizes unchanged, light grid 0 differing pixels | **fails on live**: 204 of 204 padding pixels deviate from white (gradient), 204 of 204 edges under 3:1 (best 1.61:1) |
| `zzScoreRL` (measure): clipping, overflow, plane transform, targets, heights at 4 sizes x 2 themes x 7 screens | no clip, no overflow, 264 legs correct | live has no legs; heights compared above |
| `zzScoreChip`, `zzScoreMisc`: chip and route contrast, hit test | text 14.0:1 and 13.7:1, dot 7.4:1 and 4.7:1, wire 3.1:1 and 3.4:1, code and meta text 10.2:1 and 10.6:1 | not run on live |

## Owner rulings: what I verified

Ran, passed (399, 0 failed): `airlineMarksEverywhere`, `compareSort`, `flightsCompareRows`, `flightsDraftsKeep`, `flightsLogoTile`, `flightsMeasures`, `flightsPhoneUnchanged`, `flightsRotation`, `flightsRouteLine`, `flightsShortAndSplit`, `flightsStages`, `flightsTopOfScreen`, `pasteResults`, `theIpadPartsFollowTheirBoards`, `tripBookings`, `lodgingCockpit`, `lodgingReachesTheAccount`, `lodgingSpendGuard`, `lodgingWearsTheAppFrame`. These carry the layover filter (4h00m in, 4h01m out), Kayak's labels as a gray tag, the traveler count rule and Keep disabled until 1 to 6, the airline tile, sort chips only at 3 kept fares, the money headline, and more than one kept fare staying on Drafts. I did not re-derive each rule with my own measurement, and the diff does not touch those code paths (`FlightsCockpit.jsx` route legs and chip, `glyphs.jsx`, `neu-flights.css`). iPad rotation 1180x820 to 820x1180 and back (touch: sort tab, focus, ticked drafts, traveler pick, no remount) is the builder's `flightsRouteLine` rotation tests and `flightsRotation`, which passed in my run; I wrote no rotation test of my own this round, and the typed-total survival is `flightsRotation`'s.

Not run: the known-failure list (noSmallCapitalsOnTheBoard, typeParity, moneyHasOneOwner and the others) because those specs are outside the flights set; nothing I ran failed, so there is nothing to compare by name.

## IPad landscape row growth: acceptable at 8.0?

Yes. Compare 1180x820 rows 106/132/106/106 to 137/148/137/122; the first fare top is unchanged (223) and the fourth price bottom is 699 of 820 (was 622; 121 px clear). Drafts 1180x820 still has 4 prices in view and the Drafts first top is 325 as before. The cost is real, about 0.3 points of the density dimension: the stops wrap to a second line on nonstop rows and the chip drops under the airline name. 820x1180 Compare rows are unchanged at 105 and Drafts improved (7 prices in view, was 6).

## Ranked remaining items

(a) code, each with a check and red-proof:

1. Return leg in flying order. Either swap the ends so the return reads "CUN 10:15a ---> 2:55p BWI" with the plane pointing the direction of reading, or keep the mirror and move "Back" to the left of the line. Check: my `zzScoreReadOrder` (14 rows). Red-proof: red today on `fc98887a0` (4 of 4 and 10 of 10); needs a correct fix to go green, not yet watched green on a semantically correct build.
2. 1180x820 Compare: keep "Nonstop · 3h 15m" on the line and the chip on the airline line, so the rows are 122 to 126 and not 137 to 148. Check: Compare rows at 1180 at most 126 each. Red-proof: red today (137, 148, 137).
3. Choose view: draw the same route line with codes and plane for the chosen fare, or say plainly in the doc that it stays text. Check: `[data-flights-chosen]` has two `[data-route-leg]`. Red-proof: red today.
4. Drafts: Keep bar covers one row at 1440x900 and 1180x820 (known since the top-of-screen score). Check: hit test of every Keep checkbox in view. Red-proof: my `misc-drafts-dark.json` shows the covered checkbox today.
5. Skyscanner paste on a different route than the plan: show no codes or the paste's own city. Check: paste a Skyscanner text for a route other than the plan and assert the codes are not the plan's. Red-proof: not run; today it shows the plan's.

(b) owner:
- Decide whether the return leg should read in flying order (item 1). The builder asked this too.
- Whether the stop dot on the wire (the board draws it) should come back, since "line with stops" was the board's point.
- Whether the chip belongs above the price (board) or beside the airline (build).

(c) real people:
- Do hosts misread the return time order ("BWI 11:15p ... 5:15p CUN")? Five people, one row each, ask what time the return departs.
- Does a keyboard or screen-reader user get the sentence per leg in flying order?

## What I did NOT verify

Real Safari and WebKit; a real iPad and a real rotation (the turn is two viewport resizes with touch emulation); screen readers; a reading test of the route line; vitest and jest; the builder's six red-proofs (I did not reintroduce their faults); a no-fill dark tile variant; a Skyscanner paste for a route different from the plan; text zoom; any non-Latin or very long airline code on the row beyond my one long name. Screenshots opened and read: after Compare 1440 dark, after Compare 1180 dark, after Drafts 1440 light, after Drafts 820x1180 dark, after expired 1440 light, after edge (3-stop, +1, long name) 1180 dark, the 4x composite `logos-dark-before-over-after-4x.png`, and a crop of the Frontier/JetBlue row before and after. The other captured images (before and after at 4 sizes, dark and light, 7 screens) were measured from the page and pixel-compared by script, not opened. Method notes: the live build's e2e kit lacks the `theme` option the builder added; my first live light-theme pass came back dark, so I copied the branch's kit into the live worktree and re-ran live light; all numbers above come from the second run. My before/after measures share one fixture set (`zzScoreRL.spec.mjs`). No port was remapped; no process was killed.
