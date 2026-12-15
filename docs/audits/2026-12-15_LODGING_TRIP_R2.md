# Lodging and trip workflows, round 2 (builder record, branch `neu-lodging-trip-r2`)

Builder: built from `origin/neu-preview` at ebc0ba4d5 after the independent re-score (lodging 6.5, trip workflows 6.5, bar 8.0). A builder does not score its own work; the re-score owes a fresh pass. Local build only, no real accounts or keys, no live Duffel or payment call. Each item is its own commit, pushed to `origin/neu-lodging-trip-r2` (fast-forward only).

## Item 1: the red specs the merged builds left (8d1793370)
| Spec | Verdict (evidence) | Fix |
|---|---|---|
| Redesign check 5 "one recipe for every state" (3 vs 1, 8 cells) | The SPEC was wrong. Its color stripper handled only rgb() and hex, so a `color()`/`oklab()` shadow counted as a different recipe. With the dome spec's stripper the five lodging dots hash to 1. Hash dump kept in the failure message. | Spec uses the full stripper. |
| Check 11 `test.fail` (4 light cells "Expected to fail, but passed") | The build was fixed (light "here" blue 4.97:1, plan-r2). | Line deleted; plain test. |
| `lodgingFixesL6Town:15`, `L11Arrival:8` ("Where it happens handled") | The SPECS were stale. Both seeds are trips and `sectionDirectory` VOICE names the trip tile "Where you’re going". | Specs assert "Where you’re going handled" (no alternation, nothing weakened). |

Red-proof: removed one dot's shadow, check 5 failed with two distinct hashes; renamed the tile back to "Where it happens", L6 and L11 failed; restored. 92 specs green on the repaired build.

## Item 2: booked and weigh stages (d34348ad3), spec `lodgingBookedAndWeighAreTouchable`
Before (measured, 12 of 12 cells red): caps panel titles ("ON THE BOOKS" and 9 more on booked, 2 on weigh), "Add the fees" 73x18, "Add the terms" 81x18, "Why this order?" 28 tall, three occasion chips 32 tall, labels not above their fields (deposit, share-due, check-in, check-out). After: 12 of 12 green at 1440, 1180 and 390, dark and light.
Fixes are shared, not per screen: `Panel` sets an all-caps label in sentence case once for every stage; `.lc-row-form .lc-field-label` takes the whole row (label above its field, never on the previous field's line); one tap-area rule in `neu-lodging.css` for `.lc-pv-gap-a`, `.lc-why-sum`, `.lc-link` and `.chips .chip`. The spec opens every folded section before measuring (the occasion chips live in one).
Red-proof: removed each of the three fixes in one build; caps, 44px and label failures all returned.

## Item 3: Go look first screen (01ad6d353), spec `lodgingFindFirstScreenHoldsThePaste`
- 390: paste field now ends y 714 of 844 (was 955 in this seed; the re-score read 931). The paste key is also inside the first screen. The venue line and notice moved BELOW the paste (still on the page, still one key from the editor); this is the re-score's own suggested fix.
- 1440: chose FILL over collapse. The venue notice and the needs list (real data: the shared must-have reader, "6 of 20") moved into the right column; the doors and paste sit higher (paste y 703 to 560). Collapsing to one column would have put the doors lower and thrown away the two-column win the re-score credited. Known remainder: about 110px of blank between the notice and "What you brought back" beside the paste field.
- Red-proof: put the notice back above the doors and out of the right column; 4 dark cells failed (paste ends 1008, notice before the paste, notice not in the right column).
- Composite (opened and read): `hostv2/review-artifacts/lodging-trip-r2/sidebyside-lodging-step2-390.png` (BOARD LD1 | before | after), `...booked-390.png` (BOARD LD3 | before | after), `...step2-1440.png`, `...booked-1440.png`; script `composite.mjs`, capture `e2e/lodgingTripR2Capture.spec.mjs`. Still not the board: no plate, no fact-built title, doors and paste are two sections. At 390 the booked "before" already had labels above fields (the mis-pairing was a 1440 defect).

## Item 4: trip copy (partly done)
Done: `tripCopyTerms.json` now bans "Seat your guests / N guests still need seats / are seated", "N vendors / Open vendors / Your vendors / vendor you booked", and "Final headcount still not locked"; the `invite` rule's blanket "(?! others)" carve-out is replaced by one that spares only "delete it or invite others" (the Co-hosts sentence), with red-proof cases (a real "Invite others to your trip" is caught). Fixed at the shared source `src/lib/tripCopy.js` (`passNothing`, `waitingBookings`): the Pass line and the Next step "Waiting on others" tile word.
NOT done (the spec is red on these by design, honestly known-red): "Seat your guests" and the seating raise (`surfaceRegistry` seating title, ask), "Open vendors" (`phaseProgress` CUE_ACTIONS has no event), the shared risk triggers in `playbooks/sharedCommon.js` ("A vendor you booked cancels", "Final headcount still not locked"), and the old known-red (Couples 390 "Guests" label, Group "Space, seats", "party", "Open the guests"). Each needs the event passed to a table that has none; that is a cascade and was not attempted blind.
Unresolved: Couples 1440 "Guests" on the Guests door. My own walk on this build found no "guests" on any Couples 1440 screen, so I cannot reproduce the re-score's line 246; the spec and walker are the same code, so run-to-run difference (timing of the plate) is the likely cause, not proven.
(b) owner: what a Group Trip calls seating (the surface exists: "Space, seats & helpers"), and whether trips get the seating raise at all.

## Item 5: no module builds a Google search or travel URL (test only)
`hostv2/test/noModuleBuildsAGoogleSearchUrl.test.mjs` pins the four existing builders (cvbIntel, stepTarget, flightSearch, lodgingIntel) at today's count; a new module or a higher count fails naming the file; red-proof cases inside. NOT removed: all four are host-facing links and their replacement is an owner decision (b). Maps, calendar, voice and meet links are not counted.

## Regression and what is not verified
Neighbor run (13 spec files, desktop, one invocation): 237 passed, 5 failed. Failing names: tripCopyLeak x4 (Couples 1440 and 390, Group 1440 and 390: the open copy leaks above, red by design) and lodgingCockpit:377, which MY sentence-case change broke (the spec matched the caps label "WHAT THE PLAN WOULD PICK"); the spec now matches case-insensitively and the file is 20 of 20 green. None of the known-red names (theDesktopNextStep, everySurfaceSaysTheSame S2, doneLooksDone, railSelectedIsClear, etc.) were in this run, so none were compared. hostv2 vitest: the new guard and singleSource ratchets pass (13 tests); 45 other files fail for reasons outside these changes (not compared to a baseline). Not verified: real devices, other Playwright projects, light-theme composites (no light board exists), the other trip walk cells after the copy change, jest (`src/`) suites.
