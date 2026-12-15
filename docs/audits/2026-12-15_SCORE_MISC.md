# Independent score: splash, lodging, flights, money (score-misc)

## STATE AT PUSH 2 (12/15/2026 14:20; scored, two checks still pending, see "Pending")

Branch note: a local branch named `score-misc` already exists in another worktree (`spt-after`, an unrelated earlier scoring session, unpushed), so this work is on `score-misc-splash-lodging-flights-money`. Scorer: independent, did not build any of this. Commit scored (AFTER): `bafab878a` (origin/neu-preview tip at 13:10). Bar this go-round: 8.0 ships to preview.
Method per the coordinator's correction (13:21): BOARD (canvas Xs2NMYKQ9LpKQv4iwF2nUv, `.dc.html` rendered headless, dark only) next to BUILT (current preview), same viewport and theme; BEFORE/AFTER is secondary.

Done so far
- Worktrees and local builds (`AUTH_BYPASS=false npm run e2e:build`, one at a time): AFTER `bafab878a`; BEFORE splash `a0ddefb0a` (parent of `e188588a8`), lodging `0f7849681`, flights `5bbb3f63a`, money `f7e6c452c`.
- Capture spec `hostv2/e2e/scoreMiscShots.spec.mjs` (80 cells: splash 24, lodging 24, flights 24, money 8). AFTER run complete, 0 `.err`. Shots and measurements: `hostv2/review-artifacts/score-misc/shots/after-*.json` (PNGs are in the local worktree and in the composites; they are not committed, 34 MB).
- Boards rendered: WL1, LD1, LD3, FD1, FD2, FD8, FD9, MN-D, MN-IL, MN7, YP1-D, YP1-IP (`boards/`). Composites `composites/sidebyside-board-<id>-<theme>-<size>.png` and a selection of `beforeafter-*` (the full set is remade by `composite.mjs`).
- Splash leaders scan (Mobbin, web, one query, limit 6, images opened): Pinterest https://mobbin.com/screens/e389dcd5-18d6-4b85-92e6-335e8aa5029d, Threads https://mobbin.com/screens/05d0196d-44cc-4f9e-a189-d9883bb77e9b, ClickUp https://mobbin.com/screens/814e2e4d-8b9b-4bbe-8bd9-5071efa96d4b, Posh https://mobbin.com/screens/7707d14f-3802-47ff-9043-512925ef479e, Todoist https://mobbin.com/screens/3113cad1-0b34-4f0b-b082-83c1dbb3ed61, Leonardo AI https://mobbin.com/screens/f5320c0e-b16a-4c01-b66c-3c71b581ed81. Properties: (1) one mark on the exact center of the viewport; (2) the mark is small (about 40-60 px, under 10% of the width); (3) one flat ground, no copy beyond an optional "from" line; (4) transient, quiet motion.
- Board map: splash has NO board (only WL1, the 390 phone welcome); lodging step 2 "Go find some places" IS drawn (board LD1 "Go look", 390 only; no desktop or iPad lodging board); flights FD1 (1440), FD2 (1440 drafts), FD8/FD10 (820), FD9/FD11 (1180); money MN-D (1440), MN-IL (1180), MN7 (390), YP1-D, YP1-IP; NO iPad-portrait money board.

Provisional observations (opened images; numbers from the JSON), not yet scored
- Splash at 1920x1080 and 2560x1440: the splash is a fixed 1280-wide card pinned to the top of the window (y 8, about 924 high); at 2560x1440 about 500 px of empty ground sits under it. The lockup is centered inside the card, the card is not centered in the viewport. Mark is 153.6 px at 1440, 1920 and 2560 (capped), so 8% / 6% of the viewport width at 1920 / 2560. Reduced motion respected (0 running animations; 7 with motion). The leaders' marks are small and centered on the viewport.
- Lodging "Go find some places" at 1440: the three doors (Airbnb, Vrbo, Hotels) and "Paste what I copied" are not in the first viewport; a 7-item "WHAT THE HOUSE NEEDS" list is. LD1 draws the title, the three door keys and one CTA in the first screen. Right third of the page empty; "The party:" copy; bare underlined links; caps kicker.
- Flights desktop compare (FD1 vs built): structure matches the board (one row per fare, tab strip carrying answers, right panel "Flights in Your money", "Use this one" per row); departures to be listed with numbers.
- Money desktop: the first composite pointed at the wrong built screen (Your plan); fixed to use `money-page-*` shots; composites regenerated.

Not yet done
- BEFORE runs (background script `scratchpad/sm-before-run.sh`; results land in `shots/before-*`): splash, lodging, flights, money.
- BEFORE|AFTER composites; reading every composite; measurements (contrast, tap targets from the JSON `small` arrays); money numbers agreement (`agree` and `moneyHits` in `after-money-*.json`); the known-red spec run (`PWSLOTS=3 PWWORKERS=2` while load < 6) on the AFTER build.
- Lodging 12/14 rulings in code (partly read: `TRAVEL_QUESTION = 'Is anyone traveling in?'` in `src/lib/destinationAsk.js`; the stay page says "You collect these yourself, through your own payment app. This app does not take or track payments." at `LodgingCockpit.jsx:3332`; no new lookup found by grep of the cockpit; the paste-unfurl lookup predates the ruling).
- Final scores, corrections table, ranked fixes, bless verdict.

Resume (from a checkout of origin/neu-preview at `bafab878a`, node_modules linked)
```
cd hostv2 && AUTH_BYPASS=false ./scripts/pwslot.sh npm run e2e:build
SM_TAG=after SM_OUT=$PWD/review-artifacts/score-misc/shots PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test e2e/scoreMiscShots.spec.mjs --project=desktop --retries=0 --reporter=line
# SM_TAG=before in a worktree at a0ddefb0a (-g splash), 0f7849681 (-g lodging-), 5bbb3f63a (-g flights-), f7e6c452c (-g money-); copy scoreMiscShots.spec.mjs, flightsBuildKit.mjs, lodgingFixesSeed.mjs, oneValueKit.mjs into its e2e/
BOARD_DIR=<dir of the canvas project/*.dc.html> node review-artifacts/score-misc/composite.mjs
```
Use `~/.local/node20/bin/node` (the brew node is broken: missing libsimdjson).

## Scores (AFTER `bafab878a`; owner bar 8.0)

Every composite named below was opened and read. Boards are drawn in the dark look only, so light is measured and viewed on the built screen without a board.

| Item | Board | BEFORE | AFTER | Bless at 8.0 |
|---|---|---|---|---|
| 1 Splash, wide screens | none (only WL1, the phone welcome) | 4.5 | **6.5** | FAIL |
| 2 Lodging (step 2 "Go find some places", booked stage) | LD1 (step 2), LD3 (on the books), phone only | 4.5 | **5.0** (step 2 4.5, booked 5.5) | FAIL |
| 3 Flights (first screen, desktop compare, iPad) | FD1, FD2, FD8, FD9 | not captured (queue) | **8.1** (desktop 8.3, iPad 8.0, phone 7.8) | PASS, conditional on the rerun below |
| 4 Money (desktop, iPad, phone; numbers agree) | MN-D, MN-IL, MN7, YP1-D, YP1-IP; none for iPad portrait | not captured (queue) | **7.8** | FAIL (narrow) |

Overall bless verdict at 8.0: **FAIL** (splash, lodging and money are under 8.0; flights passes).

### 1 Splash (6.5; BEFORE 4.5)
Leaders (Mobbin web, query "app launch splash screen with centered logo wordmark and tagline", 6 screens opened; URLs in the first section): Pinterest, Threads, ClickUp, Posh, Todoist, Leonardo AI. Four properties and the built result:

| Property | Leaders | Built (measured) | Result |
|---|---|---|---|
| One mark centered on the viewport | exact center | lockup centered in its frame (dx 0); the frame is a 1280-wide card pinned at y 8: at 1920x1080 the card centers 70 px above the viewport center, at 2560x1440 250 px above (about 500 px of empty ground under it); at 1440x900 10 px | FAIL at 1920 and up |
| Small mark, little copy | mark 40-60 px, no copy or one "from" line | wordmark 153.6 px at 1440, 1920 and 2560 (capped: 8% of the width at 1920, 6% at 2560; 75% of the card), caps 15 px, tagline 28 px, glow behind the type | brand choice, not a defect; departs from every leader |
| One flat ground | flat | gradient with text glow in both themes (the splash is dark in light theme too: ink rgb(238,240,244) on rgb(13,16,20)) | departs |
| Reduced motion, contrast, clipping | quiet | 0 running animations under reduced motion (7 with motion); caps rgb(168,189,201) on the dark ground is about 9:1; nothing clipped, no scroll at all six sizes; phone 390x844 unchanged (72.5 px mark, 16 px left edge) | PASS |

BEFORE (opened, `beforeafter-splash-1920x1080-dark-rm.png`): wordmark pinned left in the card, glow in the empty right half. The fix is real inside the card. Owner-left-as-is quick-cut (no period drop) not scored. Corrections: the builder's "centered" is true of the card, not the viewport; the doc's "fits wide screens" holds at 1440 only. No board exists, so the builder's "designed from the phone's grammar" cannot be checked against one.

### 2 Lodging (5.0; BEFORE 4.5)
12/14 rulings, verified: typed share and deposit only, nothing collected: PASS (the stay page: "You collect these yourself, through your own payment app. This app does not take or track payments.", opened in `after-lodging-group-d1440-dark.png`; no payment control or service name found by grep). Ask "Is anyone traveling in?": the string exists (`TRAVEL_QUESTION`, `src/lib/destinationAsk.js:9`, read by `createRows.js:68`); I did not drive the create page, so UNVERIFIED in a browser. Occasion note copyable: code path exists (`copyToClipboard` import, an "An occasion to mention to the hotel" disclosure on the booked stage); I did not open it or press copy, UNVERIFIED. No lodging lookup: PASS by grep (the paste-unfurl lookup predates the ruling). Co-host sync: not built, as ruled.

Against LD1 (step 2, 390; `sidebyside-board-LD1-dark-390x844.png`) the built step is a different screen. Board: stepper "1 of 5", title "Go look", one raised card holding "Airbnb and Vrbo open on Santa Fe, Jun 17-21, for 10.", three door keys (Airbnb, Vrbo, Hotels town only) and one primary "Paste what I copied", then "What you said matters" chips. Built: a flat page whose heading is "Go find some places." and whose first screen at 390 and at 1440 is the venue warning and a seven-row "WHAT THE HOUSE NEEDS" checklist; the three doors and the paste box are below the fold at 1440 (the doors exist: `lodgingCockpit.spec` asserts them, 477-pass run). The two lodging rounds changed nothing here: BEFORE and AFTER step 2 are identical (same text, same 15 undersized controls).

Owner's 12/15 complaint about step 2, confirmed on current preview and measured: (1) wrapped step label: NOT reproduced at 390, 820, 1180 or 1440 in these seeds (the five-step strip "The town / Go look / Weigh them / The pick / On the books" stays on one 12-px-high row at 390; at 1440 it is a vertical list); it may need a longer town name or a narrower width than I drove; (2) bare text links: "Change the venue" 104x12 and "Add the venue address" 129x12 are underlined text at 12 px tall (44 px target fails); (3) caps kicker "WHAT THE HOUSE NEEDS"; (4) "The party:" copy ("The party: your place"); (5) wasted width: at 1440 the content column is 642 px in a 1390 frame, the right 400 px is empty at every size 820 and up. 15 controls under 44 px on step 2 at 820 and up (chips 32 px high, links 12 px), 2 at 390. A redesign is on `neu-lodging-find`; not scored.

Booked stage vs LD3: the board is rooms as trays, a count of rooms still needed, two lit rows (free cancellation, next payment) in raised plates; the built booked stage is the host's cost block (verified numbers: $3,200 for the stay, $400 each for 8, $1,067 a night for 3 nights; $3,200 / 8 = $400 and / 3 = $1,066.67, so the figures agree) and typed fields, with no tray, no raised plates. New defect found, not in any record: the typed-field labels do not sit with their fields at 1440. "Each person's share is due by" is set on the same line as the deposit input, so it reads as that input's second label while its date input wraps to the next line; "Arrival notes" is orphaned at the end of the Address line with its field below (`after-lodging-group-d1440-dark.png`). Booked stage 44 px targets: 4 under 44 (the "Change it" link 57x12, three occasion chips 32 px high).

### 3 Flights (8.1; BEFORE not captured)
Leaders reused from `2026-12-13_FLIGHT_COMPARE_DESKTOP_SCAN.md` (Mobbin, Kiwi.com, KAYAK, Expedia, Navan, Perk; mobbin_urls cited there). Four properties vs built at 1440 (`sidebyside-board-FD1-dark-1440x900.png`): (1) a fare is a row: PASS, one full-width row per fare with route line and price right; (2) sort tabs carry the answer: PASS in content (Suggested $683 6h 55m, Cheapest $655 16h 20m...) but boxed cells, not the flat underline the board draws; (3) quiet filters: nothing loud above the first fare (first row at y 223 of 900 at 1440 and 1180, 245 of 1180 at 820; phone compare first row y 511, phone drafts first row y 704 of 844: weak); (4) one short action with the price beside it, detail in a panel: PASS ("Use this one" per row, "Flights in Your money" panel at the right, $1,366 = $683 x 2).
Departures from the board with numbers: extra header line "Booked so far 0 of 2" and a "Four found" kicker the board lacks; the sort strip is four bordered cells; "Remove" and "Type another total" are bright underlined 16-17 px links where the board has small ununderlined blue; at 820 the chosen-fare panel is in flow under the list (board: pinned bottom sheet) and the "What choosing changes" list appears above it; dark logo tiles are white squares. Tap targets: 0 controls under 44 px in all 24 cells. No sideways scroll. All dollar figures match the seeds ($683, $655, $703, $729; for two $1,366, $1,310, $1,406, $1,458).
Open red: `flightsTopOfScreen.spec.mjs:235` (iPad portrait Compare keyboard order) failed once on the AFTER build: Tab reached "Back to ...", "Find a fare", "More" and then a fourth stop "Back to Your plan" in the header band (y < 70). It is not on the known-red list. A single-test rerun is queued (`sm-suite-rerun.log`); if it fails again it is an extra or duplicated Back control and the flights item drops below the bar.

### 4 Money (7.8; BEFORE not captured)
Boards MN-D (1440), MN-IL (1180), MN7 (390); none for iPad portrait (820 is scored against the same plates only). Departures, with numbers: the middle plate adds a "The well / Line by line" toggle and a "Review vendor payments" ask key above the well that the boards do not draw; the board's rows "Log a payment" and "Owed to vendors" are kept; "Expected costs" gains "Not in this total $4-$12" rows below; the budget line label is set rotated ("your budget $2,000", read on the well's right edge) and butts into the legend column at 1440, 1180, 820 and 390 (visible in all four composites); on the phone the sticky "Review vendor payments" key sits over the lower half of the "Log a payment" row at rest (`sidebyside-board-MN7-dark-390x844.png`); the desktop and iPad sidebar tile grid is clipped by the Search row at its last row (shared shell). Well 118x360 as the board. Controls under 44 px in the money card and plates: 0 in every cell.
Numbers agree (`after-money-*.json`, `agree`/`moneyHits`, seeded plan: $2,000 budget, vendors $250 and $400, $300 deposits): page headline $623 = $2,000 - $1,377; the well says $1,377 expected; the legend sums to $1,377 (204 + 231 + 250 + 292 + 400); Expected costs plate sums to $1,377 (250 + 400 + 204 + 146 + 146 + 231); spent $300 and $1,077 still to pay; owed to vendors $350; phone hero "$623 left · $1,377 expected, $727 of it est. · $300 spent". Every figure agrees on every surface that states it, on all four viewports and both themes. Limit: at 1440, 1180 and 820 neither the hero (Next step) nor the Your plan tile carries a money figure, so there the single-source rule is only exercised between the page, the well, the legend and the plate; only the phone has a hero figure to compare. The builder's "desktop/iPad parity" is therefore parity of the page, not of tile and hero.

### Corrections (builder claims rejected or narrowed)
| Claim | Verdict |
|---|---|
| Splash "centered" and "fits wide screens" | narrowed: centered in a 1280 card, the card is top-pinned; off the viewport center by 70 px at 1920x1080 and 250 px at 2560x1440 |
| Splash "designed from the phone's grammar" | cannot be checked: no board; the mark is far larger than every leader's |
| Lodging "owner rulings honored" | partly verified: typed share/deposit and no-lookup and no-payment copy confirmed; "Is anyone traveling in?" and the copyable occasion note not driven by me |
| Lodging rounds improved the stay | true of the booked stage's numbers; step 2 is byte-for-byte the same BEFORE and AFTER, and the new typed-field labels mis-pair at 1440 |
| Money "parity" desktop/iPad | narrowed: figures agree wherever stated, but tile and hero carry no money figure at 1440, 1180 or 820; the rotated budget label collides with the legend at all sizes |
| Flights "no regression" | one unlisted red (`flightsTopOfScreen:235`), rerun pending |

### Ranked fixes
1. (a) Splash: center the card in the viewport (or fill the viewport) at 1920 and up. Check: at 1920x1080 and 2560x1440 the frame center equals the viewport center within 4 px. Red-proof: restore the top pin.
2. (a) Lodging step 2: put the three doors and the paste action in the first viewport at 390 and 1440 (LD1). Check: the "Airbnb" link and the paste control both start above y 844 at 390 and above y 700 at 1440. Red-proof: reinsert the checklist above them. (Branch `neu-lodging-find` is the owner's route.)
3. (a) Lodging typed fields: each label and its input one unit (label above or stacked). Check: for every `lc` field the label's box and its input share a left edge and the label is above or left on its own line. Red-proof: restore the inline wrapping.
4. (a) Lodging: 44 px for the 12-px links and the 32-px chips. Check: no control under 44 px on step 2 and the booked stage at 390 and 1440. Red-proof: shrink one chip.
5. (a) Money: the rotated budget label must not touch the legend; the phone sticky key must not cover a row at rest. Check: label box and legend box disjoint at 4 sizes; "Log a payment" fully visible at 390 scroll 0. Red-proof: restore the rotated label offset.
6. (a) Flights: rerun `flightsTopOfScreen:235`; if red, remove the duplicate Back stop. Check: header stops are exactly Back, Find a fare, More.
7. (a) Money: put the figure on the Your plan Money tile and the desktop hero, or record that they carry none; add the spec `moneyOneNumberEverySurface` over the seeded plan. Red-proof: change the tile's source.
8. (b) Owner: a splash and a desktop lodging board do not exist; a ruling on mark size (leaders 40-60 px) is the owner's.
9. (c) Real device: motion film of the splash at wide sizes (not watched), real touch on the money keys, iPad Safari.

### Runs
- AFTER build: `AUTH_BYPASS=false npm run e2e:build`, built in about 5 s each; AFTER capture spec 80 cells, 0 `.err`; BEFORE capture: splash (24 cells) and lodging (24 cells) done, flights and money BEFORE still queued.
- Playwright, desktop and mobile projects, `--retries=0`, `PWSLOTS=3 PWWORKERS=2`: theSplashFitsWideScreens, flightsMeasures, flightsCompareRows, flightsTopOfScreen, flightsRouteLine, flightsPhoneUnchanged, lodgingCockpit, lodgingFixes*, lodgingSpendGuard, moneyGraph, moneyAndFoodOnABigScreen, moneyHasOneOwner: **477 passed, 3 failed, 156 skipped** (15.9 min). Failing names: `moneyHasOneOwner:90` desktop and mobile (on the known-red list), `flightsTopOfScreen:235` iPad portrait keyboard order (NOT on the known-red list).
- Not run: jest/vitest, WebKit, the rest of the known-red specs.

### Not verified
Before-state of flights and money (not captured); light-theme boards (none exist); the create page's "Is anyone traveling in?" row and the occasion note's copy button; the real splash motion film; real devices; the guest invite page.

## Pending (resume)
- `sm-before-run.sh` still has flights (`-g flights-`) and money (`-g money-`) BEFORE runs queued; results land in `shots/before-*`; then `node composite.mjs` makes the BEFORE|AFTER composites.
- Rerun: `./scripts/pwslot.sh npx playwright test e2e/flightsTopOfScreen.spec.mjs:235 --project=desktop --retries=0` on the AFTER build.
