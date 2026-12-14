# Flights top of screen (F30-F35): independent score (December 14, 2026)

Reviewer is not the builder. Code: `origin/neu-flights-top` at `a839caf4c`; before = `origin/neu-preview` at `71ae62833`, each built in its own worktree (`AUTH_BYPASS=false npm run e2e:build`). Everything ran in headless Chromium (Playwright), not WebKit. Evidence: `hostv2/review-artifacts/flights-top-score/` (`metrics/*.json`, nine screenshots read, `scripts/` holds my specs and the run scripts). Baseline: `2026-12-14_FLIGHTS_BUILD_SCORE_2.md` (8.3).

## Score

**Overall 8.7 / 10. Clears the 8.0 bar. Delta from 8.3: +0.4.**

The top of Compare and Drafts is measurably higher and every number below is read from the page. Two defects are new and the builder's own spec cannot see them: the header's Tab order no longer matches what is on screen, and an expired fare that is not the focused one no longer shows where to type a total. Neither is a safety, correctness or false-claim problem, so neither blocks the 8.0 bar. They are why this is not 9.

Not run, so unscored: light theme, real Safari, a real iPad, screen readers (see the end).

### Grid against the leaders' named properties (0-10; my judgment over the measured inputs)

Leader properties used (Google Flights, Kayak, Skyscanner desktop result pages, and the boards FD1-FD11): result list above the fold, sort and filter directly over the list, one visible action per row, price the largest type, no banner between the controls and the first result. The FD1 board draws Back, dots and "Compare 3 of 5" on one row, then the title, then the tab strip, then 88px rows, with no counter at all.

| Dimension | Before | After | Measured |
|---|---|---|---|
| Result list above the fold, Compare | 6.5 | 9 | 1440x900 first fare top 429 to 223 (47.7% to 24.8%), price bottom 54% to 31%; 4 of 4 prices in view at 1440, 1180 and 820 (1180x820 was 3 of 4) |
| Result list above the fold, Drafts (10 pasted) | 5.5 | 8 | 1440x900 first fare top 544 to 306 (34%), first price bottom 41.8%, 6 of 10 prices in view (was 3); 1180x820 top 325 (39.7%), 4 in view (was 3); 820x1180 top 347 (29.4%), 6 in view (was 5) |
| Sort and filter placement | 8.5 | 8.5 | unchanged: tabs over the list, quiet Filters pill |
| Choosing action | 8.5 | 8.5 | unchanged; targets all 44px or more |
| Price is the largest type | 8 | 8.5 | counter is 20px on one line (was 52px); prices 26px rows, 28px on 1440 Drafts, 34px panel |
| Header (Back, pill, dots, menu) | 7 | 7.5 | one row, no overlap at 1024 to 1440 and 820, each hit at its center, ring on every stop; but Tab order is Back, menu, pill (below) |
| Expired fare | 6.5 | 8 | row 249 to 90 (1440), 268 to 109 (1180x820), 341 to 161 at 1024x768 where the live prices were off screen and now both are in view; but the typed-total cue is gone from the row (below) |
| Drafts bar and notes | 7.5 | 7.5 | Keep bar (64px, sticky) still covers one row at 1440 and 1180, two at 1024 and 1100 |
| Phone 390x844 | unchanged | unchanged | first fare 511 (Compare), 704 (Drafts), hero 66px, no number moved (6 of 6 identical) |

## Corrections: builder claims against measured

| Builder claim | Verdict | Measure |
|---|---|---|
| First fare 429 to 223 (Compare), 544 to 306 (Drafts) at 1440x900 | Confirmed | 429 to 223 and 544 to 306 from my own probe, same numbers |
| 1180x820: 429 to 223, Drafts 544 to 325 | Confirmed | 223 and 325 |
| 820x1180: 442 to 245, Drafts 557 to 347 | Confirmed | 245 and 347 |
| Counter one line, 75 to 24 (66 to 24 at 820), phone two lines 66 | Confirmed | hero 24px at all three wide sizes, 66 at 390 |
| Counter box unchanged on non-flights ("fold only on flights") | Confirmed, with a limit | Bookings find, Your checklist, Where you're going and the flights Choose view: identical box (x, y, w, h) before and after at 1440, 1180x820, 820x1180, 390 and 1024x768 (the Choose view stage reads `choose` and keeps the 75px shell counter). Lodging and Food sections were NOT measured: `?demo=lodging` has no counter on the page and my section lookup for Food never resolved, so this claim is proven for the three sections the builder also tested, not for lodging or food |
| Back, pill, dots and menu on one row, no empty band | Confirmed | no overlap, each center hit at 1024, 1100, 1180, 1280, 1440 (Compare and Drafts, 10 of 10), Back label whole ("Your plan", 107px) |
| Source line and Drafts notes move below the list | Confirmed, with a cost | Compare source line under the list (builder spec). Drafts: "Read 10 options. Skipped 4 that were ads or incomplete. Kayak listed these for 1 traveler" sits at y 1190 after 10 rows, below the last row (1180) and about two screens down. It reads correctly and sits next to the list it describes, but "skipped 4" is now off the first screen |
| F32: Drafts column as wide as Compare at 1440 | Confirmed | builder spec passed on the after build (539 of 539 in my run) |
| F34: expired row 249 to 90 (1440), 268 to 109 (1180); field moves to the panel and still works | Confirmed for height and function, narrowed for discoverability | heights exact; my own check types 6, turns to 820, types 50, turns back: focus stays in the field, value 650, Add saves `{Delta, 650}` (passes). But see item 2 below: the row no longer says where to type |
| F35: all four "What choosing changes" rows end inside 900px | Confirmed | builder spec passed; screenshot shows four rows with tiles |
| Expired row still 249px under 1024px | Confirmed | 249 at 820x1180 before and after |
| "Not touched": Choose view, Keep bar | Confirmed | Choose view keeps the 75px shell counter; Keep bar still 64px, covers one Drafts row at 1440 and 1180x820 (row 6 at 1440) |
| 21-spec Playwright set, 0 failed | Confirmed | my run, desktop and mobile: 539 passed, 0 failed, 155 skipped by the specs' own guards. The same set on plain preview: 486 passed, 3 failed with a 30 second timeout in `theIpadPartsFollowTheirBoards` (Seats, Risks, Calendar at 834x1194), a machine-load timeout in a spec the change does not touch; those 3 pass on the after build |
| Vitest 43 failing on both, identical names | NOT RE-RUN | I did not run vitest |
| Fourth Compare price at 1180x820, expired at 1024x768 (earlier open items) | Closed as a side effect | 4 of 4 prices in view at 1180x820 (was 3 of 4); at 1024x768 the expired page has both live prices in view (was none; first live price bottom 915 of 768) |
| "0 of 2" 52px against a 26px price (earlier open item) | Closed on Compare and Drafts | counter 20px, price 26px; on the Choose view and non-flights pages it is still 52px by the owner's ruling |

## New regressions the builder's spec cannot see

1. **Keyboard order no longer matches the screen (a).** Tab goes Back, then the menu (More), then the "Find a fare" pill; on screen the order is Back, pill, dots, menu. Measured at 1440 (x 364, 1364, 508), 1180x820 and 820x1180. Every stop has a visible focus ring. The step row sits after the menu in the DOM and is only moved by CSS (`position:absolute; left:168px`). Before the change the two were stacked, so DOM order matched the screen.
2. **Typing a total for an expired fare that is not the focused one has no cue (a).** With the expired fare second in the list, the row reads "Price changed or expired, search again ... Remove", the panel shows the live first fare, and no field is on screen. Tapping the row moves the panel and shows the field (that path works), but nothing says so. Before the change each expired row carried the field. My check `own 5` is green on before and red on after.
3. **Text overlap at 1024x768 on live Compare rows (a, probably pre-existing).** In the after screenshot the "Lowest total" tag, "Duffel · 3:42 PM" and "per person" overlap in the narrow row. The builder did not edit live-row CSS and the before page had these rows below the fold, so I cannot say it is new; I did not measure text overlap before.
4. Hard-coded header offsets (`left:168px; right:84px`) held at every width I tried (1024 to 1440, 820): no overlap, no truncation. Not tried: text zoom or a longer Back label than "Your plan" (the label is capped at 132px with an ellipsis).

## My own checks, red-proofed

Scripts in `scripts/` (`zzScoreTopMeasure`, `zzScoreTopChecks`, `zzScoreNonFlights`). I ran them on both builds.

| Check (mine) | After | Before (fault state) |
|---|---|---|
| own 1: Drafts, 10-option paste, at least 4 prices in view and clear of the Keep bar at 1440, 3 at 1180x820, 4 at 820x1180 | pass at 1440 (6 in view, 5 clear) and 1180 (4, 3); 820x1180 timed out under machine load and was NOT re-run | red: 1440 only 3 in view, 2 clear, first price y 554; 1180x820 2 clear |
| own 2: header controls do not overlap, Back whole, each hit at its center, 1024 to 1440 | pass 10 of 10 | red on before, but only because the before header is not one row, so this is not a fault proof, just a layout assertion |
| own 3: header Tab order left to right, ring on each stop | **fails** (finding 1) | before has one stop in the header row, so this is not a green-to-red proof; it was never watched passing |
| own 4: "Read N options" and "listed these for N travelers" under the last draft | pass | red (note was above the list, 336 vs last row bottom 1701) |
| own 5: expired fare second still tells where to type | **fails** (finding 2) | green on before (the field was in the row) |
| own 6: expired at 1180, type, turn, keep typing, turn back, Add counts | pass | pass |
| Non-flights box identity (before vs after JSON diff) | identical, 5 sizes, 4 states | n/a (a diff, no fault proof; the builder red-proofed "fold applied to every section") |

## Owner rulings: what I verified

Verified by my own run or measurement: counter fold only on flights (box identical on the three other pages and the Choose view); multi-keep and Drafts staying on Drafts (builder specs `flightsDraftsKeep` passed in my 539); phone unchanged (6 of 6 probes identical); iPad rotation 1180x820 to 820x1180 and back with touch (builder spec and my `own 6`: focus, sort tab, ticked drafts, traveler pick, typed total survive).

Rely on the builder's and earlier specs, which passed in my 539 run, not independently re-derived by me: layover filter 4h00m in and 4h01m out, Kayak's labels as a gray source tag, traveler count only from "N adult(s)" with Keep disabled until 1 to 6, airline tile on every airline surface, Compare sort chips only from 3 kept fares, money headline wording. This change did not touch any of those code paths (the diff is `FlightsCockpit.jsx` and `neu-flights.css`, 57 and 36 lines), so I treat them as unbroken but not re-measured.

## Not touched by the build, acceptable at 8.0?

| Item | State | Acceptable at 8.0 |
|---|---|---|
| Choose view keeps the shell counter | 75px, unchanged | Yes, owner ruling |
| Keep bar covers rows | 64px, one row at 1440 and 1180, two at 1024 and 1100 | Yes, recorded: about 0.3 points |
| Expired row under 1024px | 249px at 820x1180 | Yes: live prices are in view (46.7% of height) |
| Phone Drafts first fare | y 704 of 844, first price bottom 117% (off screen) | Yes at 8.0: unchanged, owner-held, a phone card list scrolls |

## Ranked remaining items

(a) code, each with a check and red-proof:

1. Header Tab order matches the screen. Check: my `own 3` (Back, pill, menu by x). Red-proof: today's build fails it; also reorder the DOM or give the pill a `tabindex` and watch it pass. Not yet watched passing.
2. Expired fare not in focus says where to type. Check: my `own 5`. Red-proof: green on `71ae62833`, red on `a839caf4c`.
3. Keep bar before anything is ticked: at most 56px and covers no row in the first screen at 1440 and 1180. Check: own 1 with a 56px bar limit. Red-proof: today (64px, covers 1).
4. Text overlap in live rows at 1024x768 (probe each row's text nodes for intersecting boxes). Red-proof: the screenshot `after-expired-1024x768.png`.
5. A real light-theme pass on the folded header (not run).

(b) owner: confirm the header shows two back-like controls side by side ("Your plan" and the "Find a fare" pill); decide whether the "Skipped 4 that were ads or incomplete" note may sit under the list or should stay above it; whether the shell counter should remain on flights pages at all (the FD1 board has none).

(c) real people: do first-timers find the typed-total field after the move to the panel; does a keyboard user expect the pill before the menu; does a person with one expired fare among live ones notice it needs retyping.

## What I did NOT verify

Real Safari and WebKit; a real iPad and real device rotation (the turn is two viewport resizes with touch emulation); screen readers; the light theme (dark only; the builder did not test it either); the lodging and food sections' counter box; my own `own 1` at 820x1180 (timed out under machine load); 820 and 1180 expired-row focus beyond what `own 6` and the builder's turn tests cover; text zoom; pixel diff of screenshots; vitest and jest. Method notes: the shared lock expired once (25 minute rule) while my run was queued and a second run collided on 7233, so my final runs used my own preview ports (7311, 7312) with a small config that has no web server; no process was killed by me; port edits to `playwright.config.mjs` were reverted with `git checkout` and not staged.
