# Independent score: hero, seat door, nudge, dead controls, Space/seats plate, seat drag (12/15/2026)

Scorer did not build any of this. Scored commit: `bafab878a` (origin/neu-preview, AFTER). BEFORE = `d4cd44ba4` (parent of the first 12/15 commit on neu-preview). Owner bar this go-round: 8.0 ships to preview; the gap to 10+ is recorded, not chased. Scoring only: no product code was changed.

## STATE AT PUSH (12/15 13:45, partial, pushed so the cloud session can continue)

Method set by the coordinator at 13:21: the required side-by-side is BOARD (canvas `Xs2NMYKQ9LpKQv4iwF2nUv`, rendered headless from `project/<ID>.dc.html`) next to BUILT, same viewport; BEFORE | AFTER is the secondary record. Boards draw DARK ONLY: there is no light board, so light is scored on measures and BEFORE | AFTER only.

Board map (from `2026-12-12_CANVAS_CODE_PARITY.json` and the 12/13 refresh; only these boards were read, by `read_file`):

| Item | Board(s) | Composite (hostv2/review-artifacts/score-hero/) |
|---|---|---|
| Hero (truth, size, r3 strip) | `iPad` (1180), `Main` (390), `NV1` (390 parts strip), `QE-D` (calm, 1440) | `sidebyside-board-iPad-dark-1180x820.png`, `...Main-dark-390x844.png`, `...QE-D-dark-1440x900.png` |
| Seat door "Open seating" | NO BOARD draws this ask over a lit key | BEFORE/AFTER only (`beforeafter-seatask-*`) |
| Nudge door "Open the nudge" | NO BOARD | `beforeafter-nudge-*` |
| Calm blocked by late "N late" | NO BOARD (QE-D is the calm board; my calm seed did not reach the calm hero, so QE-D vs built is NOT a like-for-like pair) | `beforeafter-late-*` |
| Dead controls r2 | NO BOARD (a behavior sweep) | not composited |
| Seats plate | `BX-seats-D`, `BX-seats-IL`, `SE1` (390), `SE3` not rendered | `sidebyside-board-BX-seats-D-dark-1440x900.png`, `...BX-seats-IL-...`, `...SE1-dark-390x844.png` |
| Space plate | `BX-space-D`, `BX-space-IL`, `SS1` (390) | `sidebyside-board-BX-space-D-dark-1440x900.png` (sheet), `...-partpage-dark-1440x900.png` (part page), `...BX-space-IL-...`, `...SS1-...` |
| Seat drag | drawn only as the hint "Tap a name, then a table, or drag." on BX-seats/SE1 | drive results below |
| Pulse / bar, Safari | pulse is a board class (`.pulse`); Safari: NOT VERIFIED (c) | none |

### Opened and read so far
iPad board vs built, Main board vs built, QE-D vs built, BX-seats-D vs built, BX-space-D (sheet and part page) vs built, SE1 vs built, and the boards NV1, iPad, QE-D, BX-seats-D, BX-space-D alone. Everything else in `score-hero/` is captured, not yet opened.

### Provisional scores (not final; /10 against board + leaders; bar 8.0)

| Item | Score | Why (numbers) | Blocking? |
|---|---|---|---|
| Hero truth + size | 7.5 provisional | One lit key on every ask measured (1 lit `.cta`, 54-58px tall, 2 themes, 4 sizes); headline 46/38/36px, steps to 31px for the budget ask at 390; no overflow at 390/820. Departures from the iPad board: board headline is left-aligned ~44px on a flat page with "Then, in order" list and "Where you stand" tiles; built is a centered card with Plan parts strip, rail tiles and Calendar column; "Then, in order" is one row, not three. Main board (390): built matches structure (left headline, lit key) but adds a subhead and "Hold to mark paid" hint and drops the Then-list. 4px horizontal scroll at 1440 and 1180 on calm and seat asks (`.app` scrollWidth - clientWidth = 4) | not yet: needs the overflow BEFORE/AFTER check |
| Seat door | 8.0 provisional | BEFORE (d4cd44ba4): 0 lit keys on "Seat your guests." (headcount stepper only). AFTER: 1 lit "Open seating", 58px (54px at 390), 4 sizes x 2 themes. No board for this ask | no |
| Nudge door | 8.0 provisional | BEFORE: 0 lit keys. AFTER: 1 lit "Open the nudge", 58/54px; strip "7 of 8" over "0 of 8" replies. No board | no |
| Calm vs late | not scored | late seed shows `14 late` three places; one reads "9 of 9" and another "8 of 8" on the same screen at 1440 (to be run through everySurfaceSaysTheSame) | open |
| Dead controls r2 | not scored | | |
| Space/seats plate | 6.5 provisional | Seats: left layers match BX-seats-D (hero "7 of 12", dials, "Still need a seat · 5", "Tables" stepper 44px+). Departures: Tables hint reads "Your number." (board "A standard round or banquet table seats 8."); the board's lit key "Spread everyone across tables" is absent (a "Keep households together" switch row sits there; at 390 the lit key reads "Open seating" ON the seating page); the floor plan has no Honoree, Door marker or Grill, only two pucks and a "Mark the door" key; dials show initials with "seated" not "of 8"; at 390 two extra bands ("Start to finish 1 of 2 done", a pill repeating "5 confirmed guests still need seats") that SE1 does not draw. Name tokens and dials are 34x34 (<44) on every size and theme. Space: the part page matches the board skeleton (hero number, "What to bring" row, "Who's helping", Add) but has no seeded helpers/borrowed rows to compare; the sheet is a full-width settings list, not the board's 2-pane | likely yes (<8) |
| Seat drag | 8.5 provisional (AFTER only so far) | Real mouse and CDP touch, dark and light, 5 viewport/input runs each: guest lands in stored plan (`table: 2`), unseated 10 to 9, survives reload, no page errors. BEFORE and over-seat runs pending | no so far |
| Pulse/bar | not scored | `litKeyPulses.spec` not run | |
| Safari fix | NOT VERIFIED (c) | needs real Safari; scores nothing | |

### Measured so far (AFTER unless noted) and in `measures.json`
Tap targets under 44px: seat name tokens 34x34 (all sizes), "See all 14 in your checklist" link 200x32 at 1440 on the late hero. Seat steppers and nudge/seat keys were not in the under-44 list (re-measured: the round-3 32px steppers are fixed). Probe caveat: the "Pay your caterer" hold-key is not a `.cta` to my probe (0 found) although the screenshots show it lit; read the screenshots for that scene.

### Runs still pending
Over-seat ("Over by N", no refusal), tap-then-table, BEFORE drag baseline (`drag-before.log`); Playwright suites through pwslot.sh on the AFTER build (known-red comparison); one-hero/everyAskHasADoor/everySurfaceSaysTheSame; pulse/bar spec; opening the remaining composites; final scores, corrections table, ranked fix list, bless verdict.

### Exact commands to resume
```
git fetch origin && git checkout score-hero-seats
git worktree add --detach <path> origin/neu-preview        # AFTER bafab878a
git worktree add --detach <path2> d4cd44ba4                # BEFORE
# symlink node_modules and hostv2/node_modules from scratchpad/verify-money; load < 8; one build at a time:
cd <path>/hostv2 && AUTH_BYPASS=false ./scripts/pwslot.sh npm run e2e:build
# boards: read_file Xs2NMYKQ9LpKQv4iwF2nUv paths project/<ID>.dc.html (saved to disk) plus support.js, in one folder
node scripts/score-hero-seats.mjs <afterRoot> <beforeRoot> <boardsDir> review-artifacts/score-hero   # ONLY=seats,space to limit
node scripts/score-seat-drag.mjs <root> <port> AFTER|BEFORE
cd <path>/hostv2 && PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test e2e/<spec> --project=desktop --retries=0
```

## FINAL AT WRAP-UP (12/15 ~15:55; supersedes the provisional table; coordinator stopped the run, a fresh re-score on branch `rescore-hero` covers the rest)

Scored commit `bafab878a`; BEFORE `d4cd44ba4`. Anything not listed as run is NOT SCORED. Suites: none run through pwslot.sh (no Playwright spec runs; stopped before any). Only my own harness runs: 2 builds (AFTER, BEFORE), ~60 scene captures x 2 builds, 12 seat-drag runs on AFTER (10 grid + 2 over-seat/tap).

| Item | Score /10 | BEFORE | AFTER | Columns (leader properties) |
|---|---|---|---|---|
| 1 Hero truth + size | 7.5 | not scored separately | 7.5 | one lit key: pass (1 `.cta`, 54-58px). Headline size: pass (46/38/36, steps to 31px at 390). Layout vs iPad board: departs (centered card, parts strip, rail; board is flat, left-aligned, "Then, in order" 3 rows, "Where you stand" tiles). Overflow: 4px sideways at 1440/1180 (calm, seat asks); BEFORE not compared. NOT SCORED: contrast numbers, long-label (turkey) render |
| 2 Seat door | 8.0 | ~3 (no door: 0 lit keys) | 8.0 | door: pass 4 sizes x 2 themes, 58/54px; no board; count agreement with the Seats list not run |
| 3 Hero r3 fixes (nudge door, calm over late, strip 7 of 8) | nudge door 8.0; strip 7 of 8 seen (7.5); calm-over-late NOT SCORED | nudge 0 lit keys | nudge 1 lit "Open the nudge" | late screen: "14 late" x3 but "9 of 9" and "8 of 8" both on screen at 1440 (everySurfaceSaysTheSame not run); "See all 14 in your checklist" 200x32 |
| 4 Dead controls r2 | NOT SCORED | | | no board; sweep not run |
| 5 Space/seats plate | 6.5 FAIL at 8.0 | not scored | 6.5 | structure vs BX-seats-D/SE1/BX-space-D: skeleton matches; departures: no lit "Spread everyone across tables" key; "Open seating" lit on the seating page at 390; Tables hint "Your number."; dials say "seated" not "of 8"; floor plan has no Honoree/Door/Grill; extra bands at 390; name tokens/dials 34x34 (<44) all sizes. Space part page matches board skeleton (sheet is a full-width list, not 2-pane) |
| 5b Seat drag | 8.5 (Seats page only) | NOT RUN | 8.5 | mouse 1440/1180 and touch 1180/820/390, dark+light: guest lands (`table: 2` in stored plan), unseated 10 to 9, survives reload, 0 page errors; over-seat landed, no refusal text, tap-then-table landed. "Over by N" not found in page text at check point (unconfirmed). Sheet list/floor drag NOT RUN by me |
| 6 Pulse/bar | NOT SCORED | | | spec not run |
| 6 Safari fix | NOT VERIFIED (c) | | | needs real Safari; no score |

### Corrections table (builder claims rejected or narrowed)

| Claim | Verdict | Why |
|---|---|---|
| Seats plate/sheet "rebuilt to the canvas" (SPACE_REBUILD, 54ad579d7) | Narrowed | Seats page skeleton and Space part page match; the lit "Spread everyone across tables" key, board hint copy, floor-plan Honoree/Door/Grill and dial "of 8" do not. Not at board level (6.5). |
| Seat/nudge steppers 44px | Held for steppers and keys | Not in the under-44 list. Narrowed: the name tokens and dials on the same page are 34px. |
| Seat drag works on mouse and touch (SEAT_DRAG) | Held on the Seats page (AFTER) | Driven by me with real input; guest lands in stored state. Not verified: sheet list/floor drag, real iPad/Safari. "Over by N" display not confirmed by my text check. |
| Hero count text agrees with Seats (SEAT_DEAD_END) | NOT SCORED | Not re-run. |
| Hero r3: strip reads "7 of 8" over open asks | Held for seat and nudge asks | Seen "7 of 8". Narrowed: on the late screen two different "N of N" strings show (9 of 9, 8 of 8); known S2 owner call, not re-checked. |
| Calm blocked by late rows (HERO_R3_FIXES) | NOT SCORED | My calm seed did not reach the calm hero; late screen shows the late list, but I did not run the new spec. |
| "No dead ends" | Narrowed | The Seats page lit key "Open seating" at 390 sits on the seating page itself; I did not press it to see where it goes. |

### Ranked fix list

1. (a) Seat name tokens and dials to 44px on touch (machine check: every interactive element on the Seats page >= 44 per side at 390/820/1180; red-proof: set token to 34px and watch it fail).
2. (a) The Seats page lit key: say what the board says ("Spread everyone across tables") and never "Open seating" on the seating page (check: key label on the Seats page is not a route to itself; red-proof: restore the label).
3. (a) Floor plan draws Honoree, Door and Grill as BX-seats-D does; dial reads "N of 8"; Tables hint copy (check: text assertions from the board; red-proof: revert copy).
4. (a) The late screen: one parts number everywhere (everySurfaceSaysTheSame on the late seed; red-proof: reintroduce the second source).
5. (a) 4px sideways scroll at 1440/1180 on calm and seat heroes (check: `.app` scrollWidth == clientWidth; red-proof: restore the 4px).
6. (a) "See all N in your checklist" to 44px.
7. (b) Owner: hero layout vs the iPad board (centered card + strip + rail vs flat left-aligned page with a 3-row Then list); S2 parts-vs-sections units.
8. (c) Real iPad and real Safari: seat drag by touch, the Enter and / fix after a tap, pulse; Pencil hover.

### Bless verdict at 8.0
**FAIL** for the bundle. Blocking reason: the Space/seats plate scores 6.5 against its own boards (below 8.0), with 34px touch targets on the seat tokens. Seat door (8.0), nudge door (8.0) and seat drag (8.5, Seats page) pass individually; hero 7.5 is under the bar on the overflow and board departures. Dead controls, pulse/bar and calm-over-late are NOT SCORED; Safari NOT VERIFIED (c).

### What I did not verify
Playwright suites and the known-red comparison; contrast numbers; the 820x1180 and light board comparisons (no light boards); the long-label (turkey) headline render; dead-controls sweep; pulse/bar; the sheet's drag; "Over by N" text; SS1, BX-seats-IL and BX-space-IL composites were captured, not opened; any real device.
