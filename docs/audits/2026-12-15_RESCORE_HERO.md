# Independent re-score: hero, seat and nudge doors, seat drag, Space/seats plate (12/15/2026)

Scorer did not build any of this. Scoring only: no product code changed. Owner bar this go-round: 8.0 ships to preview; the gap to 10+ is recorded, not chased; safety, correctness, dead controls and false claims fail regardless.

SHA scored: **`6322a30bf`** (origin/neu-preview when I started; contains `neu-hero-r3-fixes` `ae3488d92` and `neu-seat-drag` `bafab878a`). My own build: `AUTH_BYPASS=false npm run e2e:build` in my worktree at that SHA (built 15:32). Preview has since moved (`ac16b2098`, trip workflows); I did NOT rebuild, so nothing below speaks for `ac16b2098`. PREVIOUS = the partial first score `origin/score-hero-seats` (`4825b2c5a`, scored `bafab878a`); its BEFORE numbers were reused, no BEFORE build this round.

Side by side (owner rule): every composite below is canvas BOARD (dark only) next to BUILT, same viewport, rendered headless from the artifact `Xs2NMYKQ9LpKQv4iwF2nUv` (the local board files were sha256-matched against the artifact's file list for iPad, Main, QE-D, NV1, BX-seats-D/IL, SE1, BX-space-D/IL, SS1 before use). Script `hostv2/scripts/rescore-hero.mjs`; composites and `measures.json` in `hostv2/review-artifacts/rescore-hero/`. I opened and read: iPad, Main, QE-D (calm top and calm entry), BX-seats-D, SE1, BX-space-D (sheet and part page), the built seat ask 1440, built nudge 390, built late 1440 and 390, built calm entry, the over-seat shot at 390. Not opened (captured only): the other viewports and all light-theme shots, BX-seats-IL, BX-space-IL, SS1 composites.

Leaders: this repo's own named set (`2026-07-13_PER_SCREEN_AUDIT_VS_LEADERS.md`): Linear / Partiful / Apple for the next-step hero, AllSeated for seating. I did not re-scan them live this session; the leader column is judgment against their known properties, so it is weaker evidence than the board column.

## Scores (of 10; bar 8.0)

| Item | Board | Leaders | PREVIOUS | NOW | Bless at 8.0 |
|---|---|---|---|---|---|
| 1 Hero truth and size | 7.0 | 7.5 | 7.5 prov. | **7.5** | **FAIL**: "9 of 9" and "8 of 8" both visible on the late screen (false claim); 4px sideways scroll at 1440 and 1180 on calm and seat asks (not new) |
| 2a Seat door ("Open seating") | no board | 8.0 | 8.0 prov. | **8.0** | PASS |
| 2b Nudge door ("Open the nudge") | no board | 8.0 | 8.0 prov. | **8.0** | PASS |
| 3 Hero r3 fixes (nudge door, "N late" over calm, strip "7 of 8") | no board | 8.0 | not scored | **8.0** | PASS (late-row link is 32px tall, below 44) |
| 4 Seat drag, all surfaces | hint only | 8.5 | 8.5 (Seats page only) | **8.5** | PASS |
| 5 Space/seats plate | 6.5 | 6.5 | 6.5 | **6.5** | **FAIL** |
| 6 Dead controls r2 | no board | 8.0 | not scored | **8.5** | PASS (252 of 252 run pass across desktop and mobile; I did not red-proof them) |
| 7 Calm over late | QE-D 7.0 | 8.5 | not scored | **8.0** | PASS |
| 8 Pulse | no board | 8.0 | not scored | **8.0** | PASS (litKeyPulses 4 of 4; "bar" not defined in my brief, nothing separate scored) |
| 9 Hero honesty (18 of 96) | n/a | n/a | 18 of 96 open | R1 and R2 closed, R3 not run (section 8) | PASS for R1 and R2; the audit's C3 check is itself wrong (section 8) |
| 10 Safari | NOT VERIFIED (c) | | | | scores nothing |

## 1. Hero truth and size

- One lit key on every ask: 1 lit `.cta`, 58px (54px at 390), contrast 13.5 to 15 (two themes, four sizes). Headline 46 / 38 / 36px; 31px for the budget ask at 390; contrast 13.5 to 15.
- The pay ask's hold-key is not a `.cta` to my probe (0 found, caveat carried from the first score); the screenshot shows it lit.
- Board vs built (iPad, Main): the board is a left-aligned ~44px headline on a flat page with "Then, in order" and "Where you stand"; the built hero is a centered card with a Plan parts strip, rail tiles and a Calendar column, and the "3 days late" tag sits tight under the subhead. On Main the structure matches (headline, lit key) but the Then-list is gone and a "Hold to mark paid" hint is added.
- Calm: the entry screen (ring, name, date, dots, lit "Open the plan", "Everything else can wait.") matches the left half of QE-D; the right pane ("When you're ready", "Then, in order") is absent, which is honest because nothing is open. The calm top ("Quiet until Feb 5.", "See what's below") is a different layout from any board.
- **Sideways scroll**: `.app` scrollWidth minus clientWidth = 4 at 1440 and 1180 on the calm top, the calm entry and the seat asks and the Seats page. BEFORE had it too (first scorer's `measures.json`: calm 4, seatask 4, seats 4 at the same sizes), so it is pre-existing, not introduced. It is gone on nudge, budget, space and the part page in this build (the first scorer's BEFORE had 4 there). I could not find the element: my last probe did not render and I did not finish it.
- **"9 of 9" vs "8 of 8"** (late screen, 1440 and 1180): both are drawn and visible: "Plan parts 9 of 9" (`neu-dn-line`) and an "8 of 8" in a `pill-note` (the Watching/status pill path in `HostShellV2.jsx`). At 390 only the "8 of 8" is visible. On the calm and seat screens both agree. Still open.
- Seat ask: "3 confirmed guests still need seats" is said three ways in one card (kicker, headline, subhead "0 of 3 confirmed guests are seated"). And "Nothing else is waiting." sits under a "Waiting on others 5 replies" tile. The tile is arguably the same ask family, but a host reads it as a contradiction.
- Tap targets under 44px (measured): "See all 14 in your checklist" 200x32 at 1440 on the late hero; "Open your checklist" 158x32 at 1440 on the 3-late screen; seat name tokens 34x34 on every size and theme (Tia, Jon, Ada, Dee, Ray, Bo ...). The seat and nudge keys (58/54) and the steppers are fixed since round 3.

## 2 and 3. Doors, nudge, late, strip

- Seat ask: 1 lit "Open seating" (58px; 54px at 390) at 4 sizes x 2 themes. Strip reads "7 of 8" with one amber bead over the open ask. Nudge ask: 1 lit "Open the nudge"; strip "7 of 8", "0 of 8 invited have answered". Screens opened: seat 1440, nudge 390.
- `everyAskHasADoor` 68 passed, 1 skipped (the calm def 6 case skips when the hero is no longer calm; it does not pass); `theSeatAskHasADoor` 28 of 28; `noHeroDeadEnds` 13 of 13.
- Calm over late: I built a seed that REACHES calm (cookout 60 days out, every question answered: "Quiet until Feb 5.", `says.quiet` true; at 20 days also calm). With two booked vendors whose arrival order conflicts (10 days out) the hero is not calm: "10 days ... 14 late, still worth doing", a "14 late" list, and the Calendar, the "Today's session" tile and the rail all say 14 (read from the page). At 20 days, 3 late, consistent. `theCalmHeroCountsWhatIsLate` 2 of 2. The earlier "Quiet until ... over 14 late" is closed.

## 4. Seat drag, every surface (script `hostv2/scripts/rescore-hero-drive.mjs`, real mouse and CDP touch events, made-up plans)

Matrix: 1440 mouse, 1180 mouse, 1180 touch, 820 touch, 390 touch (dark); 1440 mouse and 390 touch (light). Every row: the guest lands in the stored plan, the unseated count drops 8 to 7, survives a reload, no page errors.

| Surface | Result |
|---|---|
| Seats page tray to plate | lands, persists, 7 of 8 unseated, all 7 runs |
| Seats page tray to floor puck (1100 and wider) | lands, 5 of 5 runs |
| Sheet "Who sits where", List row | lands, persists, row reads "Table 2 1 seated", all 7 runs |
| Sheet, Floor plan puck | lands, all 7 runs |
| Over-seating (2 seats a table, a third dragged on) | lands on both surfaces, no refusal text; sheet says "3 seated where 2 fit" at every size; the Seats page table list at 1440 and 1180 says "Over by 1"; the Seats page at 820 and 390 has no "Over by" text, only the dial "3 of 2" and an `is-over` class (screenshot opened) |
| Tap a name, then a table | Seats page and sheet both land, 5 of 5 |

Corrections to my own harness: the first drive run grabbed the wrong name on the sheet at 1440 floor and at 390 touch because it measured the source before scrolling the table into view. That was my harness, not the app; it is fixed (both ends are measured together) and the second run is what is reported. In my seed both ends were on screen at once on every size (`bothOnScreen` true); a long guest list on the sheet was not tried, and the builder says the sheet has no edge auto-scroll. The "earlier probe could not confirm Over by N" was a seed with 8 seats a table; with `seatsPerTable: 2` it reads as above. Not verified: the Guests part reading the same count (my text probe grabbed the wrong text); I only confirmed the Seats page and the stored plan agree.

## 5. Space/seats plate (6.5, unchanged: no commit since the first score touched these files)

Seats (BX-seats-D vs built, SE1 vs built, opened): left layers match (hero "7 of 12", dials, "Still need a seat · 5", Tables stepper). Still missing: the lit "Spread everyone across tables" key (a "Keep households together" switch sits there, and at 390 the lit key reads "Open seating" on the seating page itself); the floor plan has two pucks and a "Mark the door" key but no Honoree, Door or Grill; the Tables hint reads "Your number." where the board reads "A standard round or banquet table seats 8."; dials read "4 seated" not "4 of 8"; at 390 two extra bands the board does not draw ("Start to finish 1 of 2 done", a pill repeating "5 confirmed guests still need seats"). The hint line now reads "Drag a name onto a table, or tap a name, then a table." (an improvement toward the board). Name tokens 34x34. Space (BX-space-D sheet and part page, opened): the part page matches the board's skeleton (hero number, "What to bring", Who's helping, Add) with no seeded helpers to compare; the sheet is a full-width settings list, not the board's two panes. No lit key where the board draws "Confirm Rae" (my seed has no helper, so that one is not comparable).

## Corrections to the first score

| First score said | Now |
|---|---|
| Over by N could not be confirmed | Confirmed (above), with the seats-per-table seed |
| Calm seed did not reach the calm hero | New seed reaches it; QE-D entry compared |
| Tap targets 32-34px: steppers, nudge/seat keys | Keys and steppers are fine; remaining under 44: seat tokens 34, two late-row links 32 |
| 4px scroll "on calm and seat heroes" | True, and BEFORE had it; gone on nudge, budget, space |
| Seat drag BEFORE and over-seat pending | Over-seat done; no BEFORE build run |

## Ranked fix list

1. (a) "9 of 9" vs "8 of 8" on the late screen: one parts counter for the strip and the pill. Check: `everySurfaceSaysTheSame` extended to read every "N of M" on the late seed; red-proof by re-splitting the source.
2. (a) The 4px sideways scroll on calm and seat screens at 1440 and 1180: assert `.app` scrollWidth equals clientWidth on those seeds; red-proof by restoring the offender. I did not find the element.
3. (a) Seat tokens and the two late-row links to 44px: `everyTapIsFortyFourSquare` on the Seats page and late hero; red-proof by shrinking one.
4. (a) Seats plate: lit "Spread everyone across tables" in place of the switch and the "Open seating" duplicate on the seating page; Honoree, Door, Grill on the floor; "of 8" dials; hint copy. Check: a board-parity spec on BX-seats-D text.
5. (b) "Nothing else is waiting." over a "5 replies" tile: owner call on whether that tile counts.
6. (b) Show "Over by N" on the Seats page below 1100 (today only the dial "3 of 2").
7. (c) Real iPad touch drag, a long list on the sheet (no auto-scroll), Safari.

## Not verified

Safari and real devices (nothing scored); the Guests part's own count after a drag; light-theme composites (captured, not opened); long guest lists on the sheet; a BEFORE rebuild; leaders (judgment, no live scan); the 4px element; the preview at `ac16b2098`.


## 6. Suites (Playwright through `pwslot.sh`, `--retries=0`, my build of `6322a30bf`; a run with no summary line did not run)

Slots: the free slots were 3 and up (slots 0 to 2 were held by other sessions, slot 0's port 5233 was in use by another session's preview, which I did not touch), so `PWSLOTS` was 4 to 7, `PWWORKERS` 1 or 2, not the 3 I was told. Several runs started at 1-minute load 8 to 12.

| Group | Result | Names that failed |
|---|---|---|
| everyAskHasADoor, everySurfaceSaysTheSame, noHeroDeadEnds, theSeatAskHasADoor, theCalmHeroCountsWhatIsLate (desktop) | 117 tests: 113 passed, 1 skipped, 3 failed | everySurfaceSaysTheSame:35 at 1440, 1180, 820 (S2, parts vs sections, owner call, on the known-red list) |
| heroTellsTheTruth, heroAsksSomething, heroHeadlineFitsItsCard, heroHeadlineScoreFixes, heroVoid, litKeyPulses, theCalmTopInTheDepthLook, theDesktopNextStep, aShortLandscapeFitsEveryAsk (desktop) | 201 tests: 199 passed, 0 skipped, 2 failed | theDesktopNextStep:301 sidebar at 1440 and 1180 (known-red) |
| draggingANameToATable, seatsMoreSheet, neuSeatSpreadHouseholds, tablesSeatPeople (desktop) | 39 tests: 38 passed, 1 skipped, 0 failed | none |
| aHandOpenedCardClosesOnTheFirstDone, everyKitDialogKeepsTabInside, everyDisabledControlShowsItsReason, everyDisabledControlSaysWhy, aFinishedChecklistRowIsARecord, everyDialogTakesFocusAndHasAWayOut (desktop and mobile) | 260 tests: 252 passed, 8 skipped, 0 failed | none |
| everyTapIsFortyFourSquare | desktop: 10 of 10 skipped (nothing exercised); mobile: 8 passed, 2 skipped, 0 failed | none. The spec does not cover the 34px seat tokens or the 32px late-row links I measured: it passes over them (spec gap) |
| Unit: jest calmNeverOverOverdue, heroEditorNudge, partsLedgerReadsTheOpenGuestAsks; vitest theCalmGateReadsTheOneLateCount | 23 passed (jest, 3 suites); 4 passed (vitest) | none |
| zzHeroHonestyA (from `origin/neu-hero-honesty-audit`, desktop) | 105 tests: 31 passed, 74 "failed" (soft-assert cells; see section 8) | audit spec, not on the known-red list by design |

Nothing outside the known-red list failed in the hero, drag and dead-control groups. Not run: the broader known-red names (typeParity, neuOpensAndAnswer, moneyHasOneOwner, and so on): they are outside this scope, so I make no claim on them.

## 7. Dead controls r2

The builder's fixes (a hand-opened card closes on the first Done; one Tab trap for the kit dialogs; every disabled control shows a reason; finished checklist rows are records; dialogs take focus) are covered by the group above: 252 passed, 0 failed, 8 skipped (no door at that size or look). I did not press the controls by hand and did not red-proof these specs. Open per the builder: `PartsKitV2` has no Tab trap (owner call); the calendar Done placement (owner call). Dead controls found by me this round: none; the seat-page "Open seating" key at 390 sits on the seating page itself (section 5), which I did not press, so I cannot say whether it is dead.

## 8. Hero honesty: how many of the 18 are closed

I ran `zzHeroHonestyA.spec.mjs` (copied from `origin/neu-hero-honesty-audit` into my worktree, not committed here) against my build: 96 result cells, 1,275 checks, 128 failed in 65 cells.

| Original finding | Original | Now | Closed? |
|---|---|---|---|
| R2 L1: "nothing due today" over a late row | 17 of 17 cells | 0 cells. The check records only when both are present; no cell records it. The Calendar tile now reads "Today's session 0 · 1 late" | **closed** |
| R1 C3: "Everything else can wait." over a late row in the same entry | 14 of 27 aside cells | 0 of 15 aside cells that list a late row show the wait line (it appears in 8 aside cells, none with a late row; I read the captured entry text of all 27). The spec's C3 check still reports red in 21 cells: it fires on any late row in the aside and never tests for the wait line, so it is a defect in the audit spec, not a remaining contradiction | **closed in substance; the check needs rewriting** |
| R3 R4: key below the fold at 844x390 | 2 cells | not run (R4 sits in a different audit spec file I did not run) | **not verified** |

So of the 18 contradicting states, the ones that came from R1 and R2 no longer reproduce; I cannot say how many of the 18 were R3-only. Remaining red in this run (H1 25 cells, K0 4, N0 19, L2 4, P1 13 cells) are the families the audit itself called harness or expectation errors (primary-action selector, past-plan landing, wedding parser); I did not re-triage them. Eight retreat cells timed out as in the audit (a typed sentence does not make a retreat plan). One check (L2) reads a "today" of 2027-06-06 in some cells, which is not this machine's date: a harness clock issue, unexplained.

A related source split worth the owner's eye: the calm gate vetoes on `calendarLate`, while the entry's "Then, in order" aside lists late decisions ("Resolve 6 decisions 10 days late") by its own path; that is why a calm entry can still list a late row with the wait line dropped.

## Final ranked fix list additions

8. (a) Rewrite C3 so it asserts the wait line is absent whenever the aside lists a late row (today it fails on the honest entry). Red-proof: reintroduce the wait line over a late row.
9. (a) `everyTapIsFortyFourSquare` should cover the Seats page tokens and the late-row links (it skipped the desktop project entirely).
10. (b) Run R4 (844x390 key below the fold) again; it is the one honesty item I could not verify.
