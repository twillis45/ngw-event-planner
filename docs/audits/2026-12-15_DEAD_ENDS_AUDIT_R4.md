# Dead ends, round 4: close the audit (12/15/2026)

Branch `neu-dead-ends-r4`. Owner, 12/15 13:01: "i need all of the dead end screens to be done. For this audit list where are the gaps." This round closes the gaps G1 to G6 left by round 3 and fixes what it found. Nothing here is scored by its author.

Definitions: 1 to 4 as rounds 1 and 2. 5: an ask names a job and offers no control that goes where the job is done (a stepper, chip or Done does not count unless the answer IS that value). 6: the hero or strip says something the rest of the screen contradicts. 7: two sources for one fact.

## Gap table

| Gap | Status | What closed it, or what is left |
|---|---|---|
| G1 all 110 screens accounted for | **closed with reasons, partly open** | `scripts/r4coverage.mjs`, machine count: **110 of 110 accounted for**: 58 reached by a crawl and 8 by a route walk (66 reached and read back, measured), 36 with a recipe written from code and NOT RUN (tag a: not measured against defs 1 to 7), 8 with a reason (3 tag b owner, 5 tag c real device or third party). Reasons: `data/reasons.json`. The 36 tag-a screens are open work: run the recipe, then measure. |
| G2 four never-triggered asks and the not-isolated asks | **closed for 12 of 14, 2 open** | Seeds in `scripts/zzR4Seeds.mjs`, cases in `e2e/everyAskHasADoor.spec.mjs`. Triggered as the hero: conflict ("Confirm early access or adjust arrival time."), catering count ("Fix the catering count."), vendor confirm ("Confirm your caterer."), reconfirm ("Reconfirm your caterer.", +3 days), flights ("<guest> lands after the event starts."), lodging, diet, rain (matrix), plus the 9 round-3 asks. Not triggered: the bundle ask "Untangle your vendors." (needs 2 or more conflicts; one conflict shows its own title), travel-in ("Is anyone traveling in?", Reunion/Bachelor only, outranked by the food calls in the matrix), lock-count, an ask over a late checklist step and "Ask X about insurance" (seed `r4-insurance` is outranked by late vendor tasks). Those four are OPEN. |
| G3 crawls at 4 sizes, 3 looks, depth 3 until queueLeft 0 | **open** | Not run this round: the shared machine sat at load 8 to 20 for three hours and the owner time-boxed the finish. `scripts/crawlchain.sh` holds the 12 configs, ready. queueLeft is unmeasured for all 12; no cap result to report. |
| G4 drag, hold and long-press paths | **closed (inventory), 2 owner calls** | `e2e/everyDragAndHoldHasATap.spec.mjs`: every source file that binds a gesture must be listed with its tap or key alternative, a stale entry fails, a scanner red-proof, and hold key paths asserted from source. Holds are never pressed. (b) HoldToConfirm swallows a bare assistive click while HoldToSend takes click detail 0; whether a money hold may be confirmed that way is the owner call. (b) the AllSectionsSheet long-press hand-off has no tap alternative. The runtime pressing of each alternative (part 2 of the spec) is NOT written. |
| G5 detector looseness and tap targets | **closed for the detector, tap targets measured** | `answersAsk` allow-list (count: field, chip, stepper or "Lock N in"; option: not a field, not a stepper; field: a field or a non-chip non-stepper), a red-proof test, and a 44 px probe on every ask at 820x1180 neu light and 390x844 neu dark (all passed on the current build). NOT done: asserting that the seat and nudge steppers change the real guest count (the steppers were removed from the seat ask by round 3). |
| G6 earlier fixes stay fixed | **closed, one skip turned into a guard** | Seat, seat-one, rsvp-nudge x4 looks and the parts strip x3 pass on the branch build. The calm-over-late test had been silently skipping; it now reads +10, +20 and +60 days and fails when none is calm. |

## Findings

| # | Def | Finding | Tag | State |
|---|---|---|---|---|
| F-R4-1 | 6, 7 | The shell dropped a vendor CONFLICT and a CATERING COUNT from the hero: `isVendorConfirmAction` (HostShellV2.jsx ~6109) matched on route shape (vendorId, no vendorSection), so the 2026-07-18 record-only demotion swallowed them. The hero said "All quiet" over a critical conflict while `eventPlan().nextActions[0]` ranked it first (two pickers disagreed). | (a) code, check, red-proof | **Fixed**: exclude askKind 'conflict' and 'catering-count'. RED: `data/red-run-1.log` (vendor-conflict x4 and catering-count x4 door cases and both def-6 cases failed, hero said something else). GREEN: `data/green-run-3.log` (139 passed; earlier `green-run-2.log` had the default-dark conflict door and the F-R4-2 strip as additional reds, resolved by naming the top-bar cta and recording F-R4-2). |
| F-R4-2 | 6 | With the vendor conflict or the catering count open, the parts strip says "Plan parts 9 of 9" (neither job belongs to a part that counts it as open). | (a) code | **Open, red-recorded**: both def-6 cases use `test.fail()` so the suite stays honest and flips the day the strip is fixed. Not fixed this round. |
| F-R4-3 | 5 | In the default look the conflict ask's door ("Open vendors") sits in the top bar outside the hero. | (a) | Recorded by label (case names its cta), same convention as the round-3 goto cases. |
| F-R4-4 | 5 | HoldToConfirm swallows a bare assistive click (HoldToSend does not). | (b) owner | Not changed (it moves money). |
| F-R4-5 | 5 | The long-press hand-off on All sections has no tap alternative. | (b) owner | Not changed. |
| F-R4-6 | 7 | A caterer with status Inquired (not booked) shows "Plan parts 8 of 9" under a calm hero: the 2026-07-18 ruling demotes it. | (b) owner | Not changed. |
| F-R4-7 | 5 | `sheet:invite-check` opens only when invite gaps exist and the guests-kit door is off; not shown reachable. `overlay:round-two` appears nowhere in source (grep). | (b) owner | Keep or retire. |

## Failing names against the known-red list

Final run on the merged build (everyAskHasADoor, everyDragAndHoldHasATap, everySurfaceSaysTheSame, one pwslot call, `data/green-run-3.log`): **139 passed, 3 failed**. The 3 failures are everySurfaceSaysTheSame S2 count at 1440x900, 1180x820 and 820x1180 ("Plan parts 7 of 8" vs "3 of 12 sections done"), on the known-red list (parts vs sections, owner call). No other name failed; the 2 F-R4-2 def-6 cases pass as expected failures (`test.fail`). The other names on the known-red list were not run (their specs were not in this invocation).

## What was not verified

No screenshot was opened this round (the checks are DOM and engine reads). The 36 tag-a screens were not driven. G3 crawls did not run. The gesture spec's runtime half does not exist. Real devices (camera, QR, flights lookup) are tag c by rule.

## Resume

`handoff/2026-12-15-neu-dead-ends-r4.md`.
