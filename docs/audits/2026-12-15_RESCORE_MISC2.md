# Independent re-score: lodging redesign, trip workflows, dead ends R4 (rescore-misc2)

Scorer: independent, built none of this. Branch `rescore-misc2` (fast-forward only). SHA scored: `ebc0ba4d583786271fa4dedfa53771e2c3c4cbd9` (`origin/neu-preview`; contains 47acde047 lodging, ac16b2098 trip, a00539421 dead ends, 890511538 plan-r2 dots). Bar this go-round: 8.0 ships to preview; gap to 10+ recorded, not chased; safety, correctness, dead controls and false claims fail regardless. Local build only (`AUTH_BYPASS=false npm run e2e:build`), `pwslot.sh` with `PWSLOTS=3 PWWORKERS=2`, project `desktop`, `--retries=0`. Nothing was paid, sent or deleted; no live Duffel or payment call. The only outside requests were three public airline and rail help pages (no plan or personal data) to check the phone numbers.

Method (owner side-by-side rule): BOARD (canvas Xs2NMYKQ9LpKQv4iwF2nUv; only LD1 and LD3 exist for lodging, dark, 390; PNGs from `score-misc/boards`) next to BUILT, same viewport and theme, by `hostv2/review-artifacts/rescore-misc2/composite.mjs`. Every composite named below was opened and read. Measures come from my own specs, not the builders': `e2e/rescoreMisc2Lodging.spec.mjs`, `rescoreMisc2Trip.spec.mjs`, `rescoreMisc2Hero.spec.mjs` (data in `review-artifacts/rescore-misc2/data/`).

## Scores (bless at 8.0)

| Item | Board | PREVIOUS | NOW | Bless at 8.0 |
|---|---|---|---|---|
| A Lodging (step 2 Go look; booked stage) | LD1, LD3 (390 dark only) | 5.0 (step 2 4.5, booked 5.5) | **6.5** (step 2 7.5, booked 5.5) | FAIL |
| B Trip workflows (Couples Trip, Group Trip) | none | none | **6.5** | FAIL |
| C Dead ends R4 (hero honesty) | none | none (R3 builder-scored only) | **7.0** | FAIL (a false "All 9 done" still sits under a critical ask) |

### A Lodging: 6.5 (PREVIOUS 5.0)
Acceptance list, each measured (JSON in `data/lodging-*`), step 2 at 1440x900, 1180x820, 390x844, both themes:

| Acceptance item | Result |
|---|---|
| Step label one line | CLOSED: "Step 2 of 5 · Go look", 1.0 line at all 6 cells |
| Doors and paste above the fold | CLOSED at 1440 (door bottom 537, paste 749 of 900) and 1180 (door 516, paste 749 of 820). 390: door 639-687 of 844 (above the fold, but in the lower third under the venue line and the notice card); the paste field ends at 931, below the fold (builder admitted it; the spec asks only 1000px and wider) |
| Requirements as editable rows with "N of M" | CLOSED: "7 of 20 · from your event", top 3, "Show all 7". Below the fold at every size (not in the first screen at 1440) |
| Venue notice card with 44px key | CLOSED: calm card, amber dot, "Add the venue address" key 44px or taller |
| Sentence case, no caps kicker | CLOSED on step 2 (0 uppercase elements). STILL OPEN on the booked stage: "ON THE BOOKS", "THE STAY'S COST", "GETTING IN" are caps (read in `shots/now-lodging-booked-1440x900-dark.png`) |
| "The party:" to "The venue:" | CLOSED (0 "The party" on find, weigh, booked; "The venue:" shown) |
| Wide two-column with "What you brought back" | PARTLY: two columns from 1000px, but the right column holds the venue line and an empty "Nothing yet" note, then is blank down the page at 1440 (`now-lodging-find-1440x900-dark.png`); the needs list sits below the left column |
| 44px controls | CLOSED on find (0 under 44 at 6 cells) and town (0). Weigh 5 under 44 ("Add the fees" 73x18, "Add the terms" 81x18); booked 3 under 44 at 1440 and 1180 (104x32, 103x32, 82x32 occasion chips); 0 at 390 |
| Shared dome dots on keys | PARTLY: five 44px keys hold `.neu-light`; but the builder's own check 5 now FAILS at all 8 sizes and themes ("one recipe for every state", 3 hashes, expected 1) because `everyStatusDotIsADome.spec.mjs` exists on this build and the spec compares against it. The dome spec itself passes on its own screens |

Dot contrast (3:1), measured as the lit dot's computed color against its key: done 7.15 and here 6.21 on dark; done 4.99 and here 4.97 on light. The light "here" blue was 2.16 in the builder's note; now 4.97 (CLOSED, by the plan-r2 dot fix 890511538). The builder's `test.fail` ratchet on check 11 therefore reports "Expected to fail, but passed" at 4 light sizes: the line must be deleted. Unlit "open" dots read 1.28:1 on dark keys (17.2 on light); they are the future steps and carry information (not scored down; recorded).

Board comparison (`sidebyside-board-LD1-dark-390x844.png`, `-light-`): the board is one raised plate with a fact-built title ("Airbnb and Vrbo open on Santa Fe, Jun 17-21, for 10."), three equal door keys and one lit "Paste what I copied", then three need chips. Built: same job in a flat page; the doors and paste are two sections ("Open a search site", "Paste a link or results page") with the venue line and a notice card above them. Closer than before (the first score found a seven-row checklist and no doors above the fold), still a different screen. Departures: no plate, no fact-built title, doors not grouped with paste, back key is "The rest of the plan", the step row is a dot strip under a text label rather than the board's one row. No light or wide board exists (owner item).

Booked stage vs LD3 (`sidebyside-board-LD3-dark-390x844.png`): unchanged in kind; board is rooms as trays and two lit rows; built is the cost block and typed fields. The label mis-pairing is STILL OPEN at 1440: "Each person's share is due by" sits on the deposit input's line, between two inputs, and reads as the deposit's second label (`now-lodging-booked-1440x900-dark.png`). The builder said it is not fixed; I confirm it is not.

Owner rulings 12/14 (re-checked against the rendered text): typed share and deposit only, "You collect these yourself, through your own payment app. This app does not take or track payments." present; no lodging lookup added (the only outside request in the walk was the page's own fonts; paste-unfurl predates the ruling and was not exercised); the "Is anyone traveling in?" and copyable-note rulings are covered by `lodgingFixesL8Travel` (green here) and were driven by the previous re-score.

Scoring reason for 6.5: the step the owner complained about is now a competent two-column page that meets the written list, so 4.5 becomes 7.5. The booked stage (5.5) is not redone, weigh has sub-44 links, and the builder's own spec is red on the dots. Blended 6.5. Not 8.0.

### B Trip workflows: 6.5 (no previous score)
No canvas board exists for a trip. Measured by my own walk (`rescoreMisc2Trip.spec.mjs`, every door of Your plan, 4 runs: Couples 1440 and 390, Group 1440 and 390; 23, 16, 24 and 17 doors, all reached, 0 failed). Screens and text: `shots/trip-*/*.txt` and `.jpg`.

Remaining generic-event copy, with the screen (my list is wider than the builder's; "birthday" on the Guests door is a passport birth date, "celebrating" on the stay is the occasion question, and "invite others" on Co-hosts is a co-host power: those three are legitimate and are not counted):

| Trip | Screen | Text | Verdict |
|---|---|---|---|
| Couples 390 | Your plan and every door (the plan list sits behind each door at 390) | "Guests 2 planned around B...", tile label "Guests" | leak (known-red: "Guests" label) |
| Couples 1440 and 390 | Next step "Waiting on others"; Help; Calendar | "1 vendors"; "Open vendors"; "your vendors" | leak (vendor = hire word on a trip; not in the builder's banned list) |
| Couples 1440 and 390 | Risks | "A vendor you booked cancels" | leak |
| Couples 1440 | Guests door | "Guests" (a visible label, line 246 of `trip-couples-1440/door-guests.txt`) | leak; yet `tripCopyLeak` Couples 1440 is GREEN. Same walker, same regex would match. Unresolved discrepancy: either run-dependent or a gap in the spec |
| Group 1440 and 390 | Next step and Your plan row | "Seat your guests", "5 confirmed guests still need seats" (an ask that opens seating on a trip) | leak, NOT in the builder's red list |
| Group 1440 and 390 | Space door and sheet | "Space, seats & helpers" | leak (known-red) |
| Group 1440 and 390 | Risks | "The rental is treated as a party house"; "Final headcount still not locked"; "A vendor you booked cancels" | "party" known-red; the other two are new |
| Group 1440 | Messages | "Open the guests" | leak (known-red) |
| Both | Pass | "Your vendors pay us nothing" | leak (a sales page, lower severity) |

Contact source (`src/lib/companyContacts.js`, one function; `CompanyContacts.jsx` one block). On the Bookings door of both trips: Delta shows "Call" (`tel:+18002211212`), "Website", "From delta.com, read 12/15/2026"; The Harbor Inn, Husk dinner and the sail show "Add a phone", "Add a website", and "3 companies are still missing a phone". No `google.com` or `mailto:` link anywhere in 83 walked screens; the only `tel:` link is Delta's. I opened the three official pages the table cites: Delta (`800-221-1212`, labeled "General Sales & Services", for new or existing reservations), Frontier (`602-333-5925` printed on the contact page as "Call"), Amtrak (`800-872-7245`, "1-800-USA-RAIL", "Reservations & Customer Service"). All three VERIFIED by me today. American, United, Spirit, Southwest, JetBlue, Alaska carry no phone: nothing invented. Two nits: Southwest and Alaska rows carry `verifiedOn: 2026-12-15` with site-only data (the date certifies a page, not a number; harmless but ambiguous), and a table row's "read 12/15/2026" cannot be re-checked from the code. Not closed: the Flights and Lodging cockpits still keep their own "Who to call" typed form (one record, two entry points; the stay's typed phone is read by the block, so one source holds), and `cvbIntel.js:27` and `stepTarget.js:79` still build `google.com/search` URLs (not on a walked trip screen; no test forbids a module building one).

### Three spec edits by the builder (verdicts)
1. `tripBookings` expects `tel:+15550102030` (was `tel:5550102030`): CORRECT. `phoneHref` (`src/lib/contactFormat.js:81`) returns E.164 (`+1...`) and was not touched by this slice; the slice moved the Bookings link onto `contactTargets`, which calls it, so the old digits-only expectation was stale. The new assertion is an exact `href` match plus `toBeVisible` and a 44px height check, so a dropped or malformed link fails it. Green in my run. I did not mutate the code to watch it fail (not red-proofed by me).
2. `tripCopyLeak` excludes "invite others" from the `invite` rule: a FALSE POSITIVE in meaning, but a text carve-out rather than a screen-scoped one. The phrase appears only on Co-hosts ("they can't delete it or invite others", `CohostsSheet.jsx:33,122,190`), which names a co-host power, not inviting guests. Weakening: it would equally hide a real "invite others to your trip" leak, and the `invite` rule has no case in the red-proof test (only rsvp, party, guests, replies are proved). Another co-host line (`CohostsSheet.jsx:190`, "Invite someone to plan this event with you") is not excluded and is simply not walked. Accept the edit; add the red-proof case.
3. `lodgingFixesL5Couples` line ~22 flipped to assert the Google "Find their group sales desk" and "Find their number" links are GONE and "Save who to call" is present: matches the ruling (no search-link in place of a contact; no Google scraping). Green here. Caveat: it asserts only the group-booked stay; the same ruling is not asserted for the Flights cockpit or the two `google.com/search` builders in `src`.

### C Dead ends R4: 7.0 (no independent previous)
My own seeds (`rescoreMisc2Hero.spec.mjs`: a cookout, fixed clock 12/14/2026, +10, +20 and +60 days, 1440x900 and 390x844, neu dark and light; data `data/hero-*.json`):

| Case | Hero says | Door | Strip and calendar | Result |
|---|---|---|---|---|
| Vendor conflict (+20) | "Confirm early access or adjust arrival time." with "Test DJ arrives before venue access" | "Open vendors -> Test DJ" 360x58 (1440); 314x54 (390) | "Plan parts · 9 of 9", "All 9 done" with a green dot, directly under the ask; calendar "3 late" | F-R4-1 CLOSED (no "All quiet"); F-R4-2 real |
| Catering count (+20) | "Fix the catering count." with "set for 30, but your count now comes to 8." | "Match confirmed yeses (8)", "Hold 8 plates anyway" (46px tall) | strip "9 of 9" at 1440; "3 late" | F-R4-1 CLOSED; F-R4-2 real |
| Calm over late, +10 | not calm (vendor questions listed) | | "14 late" | consistent |
| +20 | not calm | | "3 late" | consistent |
| +60 | "All quiet" ("See what's below") | | no late text | consistent |

Read `shots/hero-conflict-D-dark.png` and `hero-catering-P-dark.png`. To a host at 1440: the card says critical conflict, in the same card a green row says "Plan parts All 9 done", the sidebar tiles show a green dot or grey dots, the aside says "Nothing else is waiting" and the Calendar says "3 late". The ask leads and has a door, which is what F-R4-1 owed; but "All 9 done" is a false statement on the same card (def 6) and a host who glances at the strip reads "done". The builder recorded it as F-R4-2 and wrapped it in `test.fail`; I confirm it is real, and not limited to those two asks: at +10 and +20 the strip says "9 of 9" over "14 late" and "3 late" with the hero not calm (those heroes list vendor questions). On the 390 catering screen the strip is not shown at all, so the false claim is a 1440, 1180 and 820 and conflict-at-390 problem. Calm-over-late fix CONFIRMED at +10, +20 and +60 in my own seeds. Not scored: crawls G3 (not run by the builder), the 36 recipe-only screens.

## Prior findings: CLOSED / STILL OPEN / NEW

| # | Finding | Status | Evidence |
|---|---|---|---|
| L1 | Step 2 is a checklist, not LD1 | CLOSED in kind (doors first), PARTLY on the board's look | composites; departures listed |
| L2 | 15 controls under 44 px at 820+, bare 12-px links, caps kicker, "The party:" | CLOSED on step 2 (0 small, 0 caps, "The venue:") | JSON |
| L3 | Typed-field labels mis-pair at 1440 (booked) | STILL OPEN | booked 1440 shot |
| L4 | Booked-stage label wrap | not reproduced (as before) | |
| L5 | Booked stage 4 under 44 | STILL OPEN (3 at 1440 and 1180) | JSON |
| L6 | Light "here" dot 2.16:1 | CLOSED (4.97) | JSON; spec `test.fail` now red |
| L7 | Caps kickers on booked stage | NEW (noted for the first time) | shot |
| L8 | Weigh step undersized links | NEW | 5 under 44 ("Add the fees" 73x18) |
| L9 | Redesign spec check 5 red x8 | NEW | "one recipe for every state" 3 vs 1 |
| L10 | `lodgingFixesL6Town:15` and `L11Arrival:8` red ("Where it happens handled") | NEW, not on the known-red list | trip voice renamed the tile to "Where you're going"; the two specs were not updated. Not run on the pre-merge build, so I cannot prove the commit that broke them |
| T1 | Company contacts drawn four ways | CLOSED for the Bookings block; cockpits keep a typed form | walk |
| T2 | Google "Find their number" links | CLOSED in the cockpit; `cvbIntel.js:27`, `stepTarget.js:79` open | grep |
| T3 | Copy leaks | PARTLY: Couples 1440 spec green (disputed above), the rest red as the builder said, plus new: "Seat your guests", vendor wording | table |
| D1 | F-R4-1 hero says "All quiet" over conflict or count | CLOSED | seeds |
| D2 | F-R4-2 strip "9 of 9" over them | STILL OPEN (real, and wider) | seeds |
| D3 | Calm over late | CLOSED | +10, +20, +60 |

## Corrections to builder claims
| Claim | Verdict |
|---|---|
| Lodging "doors and paste above the fold at 390" | doors yes (y 639-687), paste no (ends y 931 of 844); the builder's note and spec say 1000px and wider only |
| Lodging light dot "expected-fail 2.16:1" | stale: 4.97 now; the expected-fail ratchet is red and must be deleted |
| Lodging "shared dome dots on keys" | the builder's own check 5 is red at all 8 cells on this build |
| Lodging "single-source" for venue words | holds on find, weigh, booked (0 "The party") |
| Trip "known still-red: Couples 390, Group 1440/390" | exactly those three failed here; Couples 1440 passed, though my independent walk reads "Guests" on the Guests door |
| Trip "verified phones only for Delta/Frontier/Amtrak" | CONFIRMED by me on each official page today |
| Dead ends "no screenshot opened this round" | now opened; the strip contradiction is visible |
| Dead ends "F-R4-2 only conflict and catering" | also under late vendor asks at +10 and +20 ("9 of 9" over "14 late") |

## Ranked fix list
1. (a) Dead ends F-R4-2: the parts strip must not say "9 of 9" or "All 9 done" while any ask leads the hero or the calendar says N late. Check: for each of the conflict, catering and calm10 and calm20 seeds the strip count is under 9 or absent. Red-proof: restore today's strip logic (the two `test.fail` cases flip, delete them as the fix lands).
2. (a) Lodging booked stage: label above its field for every `lc` field; sentence case for the three caps kickers; 44px for the 3 chips; weigh links 44px. Check: no uppercase element, no control under 44 at 390 and 1440 on booked and weigh, label box above input. Red-proof: shrink one chip, restore one inline label.
3. (a) Lodging step 2: the paste field in the first screen at 390 (or record that only the doors are required) and fill the empty right column at 1440. Check: paste bottom at most 844 at 390. Red-proof: reinsert the notice above the doors.
4. (a) Repair the builder's red specs on this build: redesign check 5 (compare the dot recipe with the dome spec, one hash), delete the `test.fail` on check 11 (4 light sizes), update `lodgingFixesL6Town:25` and `L11Arrival:30` to the trip voice. Check: those names green. Red-proof: swap one dot's shadow, restore a "Where it happens" tile on a trip.
5. (a) Trip copy: add "Seat your guests" and the vendor words to `tripCopyTerms.json`, and a red-proof case for `invite`; find why Couples 1440 passes while the dump holds "Guests". Check: `tripCopyLeak` red on each, then green after the copy fix. Red-proof: reintroduce one term.
6. (a) A test that no module builds a `google.com` URL; point `cvbIntel.js` and `stepTarget.js` at one source. Red-proof: add one builder.
7. (b) Owner: the Group Trip "Seat your guests" job (keep or give a trip word); whether the "party house" risk wording stays; a wide and a light lodging board; "link out to the host's own payment app".
8. (c) Device: the lodging two-column layout on a real iPad rotation and the 44px dot keys on a phone; the Delta call link on a real phone.

## Runs
Build: `AUTH_BYPASS=false npm run e2e:build` once, clean (5.7 s). All Playwright runs `pwslot.sh`, `PWSLOTS=3 PWWORKERS=2`, project `desktop`, `--retries=0`.
- Lodging run: `theLodgingFindScreenIsRedesigned`, `lodgingCockpit`, `lodgingSpendGuard`, `whatTheHouseNeeds`, `theStayKnowsTheParty`, `lodgingFixes*`: **145 passed, 14 failed** (2.5 min). Failing names: `lodgingFixesL11Arrival:8`, `lodgingFixesL6Town:15`, redesign check 5 x8, redesign check 11 "Expected to fail, but passed" x4 (light). None is on the known-red list.
- Suites run: `tripArrangementsAndContacts`, `tripBookings`, `tripCopyLeak`, `everyAskHasADoor`, `everyDragAndHoldHasATap`, `everySurfaceSaysTheSame`, `noHeroDeadEnds`, `everyStatusDotIsADome`: **166 passed, 6 failed** (6.4 min; the 166 include the two `test.fail` F-R4-2 cases, shown as failing marks in the list reporter). Failing names: `everySurfaceSaysTheSame` S2 count x3 (1440, 1180, 820; known-red) and `tripCopyLeak` Couples 390, Group 1440, Group 390 (known-red). `everyStatusDotIsADome` (all), `tripBookings`, `tripArrangementsAndContacts`, `everyDragAndHoldHasATap`, `noHeroDeadEnds` all green.
- Vitest (`hostv2`): `everyCompanyHasOneContactRecord`, `tripArrangements`, `tripScreenCensus`, `tripBookingsLines`: 4 files, 33 tests passed.
- My capture specs: lodging 36 cells plus hero 20 cells (44 passed), trip walk 4 (passed).

## Not verified
Real devices; the other viewport projects (tablet, mobile) of the named specs; the rest of the known-red list (not requested for this run); the Flights cockpit contact lines; the pre-merge state of `L6Town` and `L11Arrival` (so who broke them); a mutation run of the `tripBookings` tel assertion; the guest invite page; the 36 recipe-only dead-end screens and G3 crawls; whether the weigh, pick and town steps match any board (none exists); `lodgingFixesL8Travel` typed-town path in my own browser (the spec is green).

Files: `hostv2/review-artifacts/rescore-misc2/` (`composite.mjs`, `sidebyside-board-LD1-*`, `LD3-*`, `shots/`, `data/`), `hostv2/e2e/rescoreMisc2*.spec.mjs`.
