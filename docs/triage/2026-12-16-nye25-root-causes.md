# NYE party for 25 (restaurant private room): findings grouped by root cause

Date: 12/16/2026. Triage only: no code was changed, no fix was written.
Source log: `hostv2/review-artifacts/walkthrough-nye25/ISSUES.md` and
`handoff/2026-12-16-nye25-live-walkthrough.md` on `origin/neu-nye25-issues` (178 findings, #1-#178).
Code read: `origin/neu-preview` at `cebda9bfe` (12/16/2026). `src/App.js` is frozen and was not edited.

## How to read this

Three levels of evidence are used. Every claim says which.

- **Probe**: I bundled the real module from this worktree with esbuild and ran it in Node (scratch files, not committed).
  Four probes ran: the intake parser, `venueFor` / `venueKindOf`, `playbookChecklist` / `playbookRisks` /
  `playbookDayOfChecklist` on a restaurant-room NYE event, and `normalizeCategory`.
- **Read**: I read the code at the cited `file:line`. The behavior is inferred, not run.
- **Hypothesis**: a likely cause I could not confirm. Marked as such.

Not available and not claimed: screenshots (none were read), the live app, Playwright runs, jest or vitest runs.
The log gives no exact intake sentence, so probe 1 uses a reconstruction: "New Year's Eve party for 25 on Dec 31
at 6 PM in Alexandria, VA, renting a private room at a restaurant".

Severity: #1-#102 carry the severity as logged (S1 wrong or misleading, S2 broken or clipped, S3 polish, OK, Env).
#103-#178 have no severity in the log. The owner's readable view assigned them one and I do not have it, so they are
marked **severity unassigned**. I did not invent any.

Superseded, not acted on: #60, #88, #91, #92, #152 (each has a correction in the log).

## 1. The modules the owner named: do they exist?

| Named | Exists? | Where (verified) |
|---|---|---|
| `eventPlan` | Yes | `src/CommandCenter.jsx:2154` (`export function eventPlan(event, ctx)`). hostv2 imports it: `hostv2/src/HostShellV2.jsx:63`. Not in `src/App.js` only; the frozen file also uses it. |
| `selectEventNextAction` | Yes | `src/CommandCenter.jsx:3127` (inner at `:3284`); used by `src/lib/exhaleGate.js`. |
| `renderDecision` | Yes, but it is a closure inside the shell, not a module | `hostv2/src/HostShellV2.jsx:3497` (`const renderDecision = (nd, opts) => ...`). Its inputs are built in `src/lib/decisionND.js` (`boardDecisionND :27`, `foodDecisionND :122`, `blockerDecisionND :165`). |
| `decisionFor` | Two different functions share the name | `hostv2/src/HostShellV2.jsx:3713` (the shell's ND builder for an action) and `src/lib/playbooks/serviceStyles.js:81` (builds a caterer-question decision row). Do not conflate them. |
| `askKit` | Yes | `hostv2/src/parity/askKit.jsx` (atoms: Eyebrow, BigValue, GuideLine, SettledRow). Guarded by `hostv2/src/parity/check-parity.mjs`. |
| "venue type" | Exists in two vocabularies (the core finding of root A) | `src/lib/venueFor.js:104` (kind is `home` or `venue`) and `src/lib/knownFacts.js:72-110` (`KIND_WORDS`, `placeKindOfName :92`, `venueKindOf :99`: restaurant, bar, hotel, hall, park, beach, office, backyard, courthouse, home). |
| playbooks | Yes | `src/lib/playbooks/index.js` (7,453 lines), data in `src/lib/playbooks/data/*.js`. NYE: `data/newYearsEveParty.js` (271 lines). |
| checklist and calendar templates | Checklist rows come from the playbook `tasks` through `playbookChecklist` (`index.js:2027`); calendar rows from `src/lib/planCalendar.js` `calendarItems :109`. There is no separate calendar template file. |
| risk catalog | `playbookRisks` (`index.js:3717`) plus the shared risks in `sharedSafety.js` / `sharedCommon.js` gated by `safetyFactsFor :3801` and `commonFactsFor :3819`. |
| hiring roles | `playbook.vendors` (authored per playbook) read by `buildVendorPlan` (`src/lib/vendorPlan.js:63`). A second, unused-by-Hiring roster exists: `src/lib/vendorCategoriesByType.js` (`CURATED_VENDORS`). |
| budget lines | `src/lib/hostSpending.js:266` (a literal list passed to `moneyCategories`) and `playbookBudgetCategories` (`index.js:5496`). |
| status/tile logic | The part registries: `src/lib/partPaths.js` (FOOD, VENUE, MONEY, VENDORS, CALLS parts), `partPathsB.js` (DATE, SPACE, SEATING), `partPathsDay.js` (DAY), `guestPath.js` (GUESTS), read by `hostv2/src/partPathFor.js:178` (`sectionRowStatus`). |
| invite fields | `src/lib/inviteCard.js`, `src/lib/inviteDesign.js`, `src/lib/hostNameFor.js`, `hostv2/src/InviteV2.jsx`. |

## 2. Summary: the owner's nine roots against the code

All nine roots are real. Three corrections and one addition:

1. **Root A is not "not modeled". It is "modeled in four playbooks and read through the wrong reader everywhere else."**
   A restaurant private room already exists as data: four playbooks have a `venue` decision with the option
   "Restaurant private room" (`anniversary.js`, `engagementParty.js`, `holidayParty.js`, `retirementParty.js`) and use
   `standsDownWhen: { id: 'venue', in: ['Restaurant private room'] }` to retire host-cooking and caterer calls.
   `newYearsEveParty.js` has no `venue` decision and no venue gate on any task, risk, run-of-show beat or vendor.
   Worse, three places ask a question of `venueFor(event).kind` that it can never answer (probe, section 3A).
2. **Root E is mostly already built.** `src/lib/taskLead.js` has the "was this ever reachable" rule
   (`taskWasReachable :148`) and the label "due now" for a window that closed before the plan existed (`taskDueLabel :249`).
   What fails is that the rule is restated in five places and not all of them use it (section 3E).
3. **Root G is partly by design and partly a real gap.** The plan pull runs on sign-in and on tab visibility only,
   throttled to 30 seconds (`HostShellV2.jsx:2872-2890`). There is no push or poll for guest replies.
4. **New root J (vendor category matching and template bleed).** Not in the owner's list. One verified cause
   explains #75, #116, #144, #145, #150: `normalizeCategory("Rideshare / car service staging")` returns `rentals`
   (probe), so a ride service inherits the rentals paperwork. See 3J.

Findings by primary root (full table in section 9; every number 1-178 appears once):

| Root | Primary count | Findings (primary) | Also touches (secondary) |
|---|---|---|---|
| A | 42 | 1-2, 7-8, 11-12, 18-22, 25, 27, 29, 31-32, 35, 37, 47, 49, 52, 54, 66, 68, 71, 78-80, 86, 96-98, 106, 111-112, 114, 119, 121, 128, 130, 154, 164 | 10, 58, 62, 72, 101, 133 |
| B | 16 | 74, 76, 85, 101, 104, 109, 115, 122-123, 127, 129, 141, 153, 163, 165, 175 | 144, 178 |
| C | 23 | 3, 9-10, 14, 17, 48, 53, 56, 59, 61-63, 65, 67, 69, 73, 99-100, 107, 110, 137, 157, 161 | - |
| D | 8 | 4, 64, 77, 82, 103, 118, 172, 178 | 66, 85 |
| E | 6 | 6, 26, 43, 45, 138, 169 | 30, 47, 86 |
| F | 16 | 15-16, 23, 28, 30, 34, 38, 41, 102, 105, 125-126, 135-136, 159-160 | 19 |
| G | 6 | 55, 89, 132, 146, 158, 176 | - |
| H | 4 | 58, 134, 142-143 | 176 |
| I | 14 | 13, 24, 40, 46, 72, 81, 87, 93, 113, 117, 133, 151, 162, 168 | 35, 78 |
| J | 7 | 75, 84, 116, 144-145, 148, 150 | 130 |
| SUP | 5 | 60, 88, 91-92, 152 | - |
| NE | 31 | 5, 33, 36, 39, 42, 44, 50-51, 57, 70, 83, 90, 94-95, 108, 120, 124, 131, 139-140, 147, 149, 155-156, 166-167, 170-171, 173-174, 177 | 100 |

## 3. Roots

### 3A. Restaurant private room not modeled (and content not gated by what the host already said)

Findings (primary): 1, 2, 7, 8, 11, 12, 18-22, 25, 27, 29, 31, 32, 35, 37, 47, 49, 52, 54, 66, 68, 71, 78-80, 86, 96-98, 106,
111, 112, 114, 119, 121, 128, 130, 154, 164. Secondary: 10, 58, 62, 72, 101, 133.

The sub-causes are different enough to fix separately, so A is split.

**A1. Intake drops the clause and the venue kind has no owner.**
- Intake: `src/lib/smartParseEvent.js:915-920` handles "at a restaurant downtown" but not "renting a private room at a restaurant".
  Probe 1: `venue:""`, `venueKind:""`, `unusedClauses -> ["renting a private room at a restaurant"]`. Reproduces #1 and the honest box in #54.
- Kind default: `src/lib/venueFor.js:104`, `kind = ev.venueKind || (ev.recordKind === 'host_event' && !name ? 'home' : 'venue')`.
  Probe 1: an unnamed host event reads `kind: home`, `displayLine: "At home in Alexandria, VA"`. That is the invite WHERE in #2:
  the app silently assumes a home. It is an invented answer, which the owner's honesty rule forbids.
- Two vocabularies for one concept. Probe 1 on "Harbor Grill, Birch Room, 110 King St, Alexandria, VA" with `venueKind:'venue'`:
  `venueFor().kind = "venue"` but `venueKindOf().kind = "restaurant"` (`knownFacts.js:99`, from a name regex).
- Four reads that can never be true, because they compare `venueFor().kind` (only `home` or `venue`) to a kind it never returns:
  `src/lib/playbooks/index.js:3807` (`foodHeld`, `=== 'restaurant'`), `:3825` (`hostsSpace`, `['restaurant','hotel']`),
  `src/lib/placeIntelligence.js:59`, `:74`, `:256` (`=== 'outdoor'`). Probe 3 shows the effect: on the Harbor Grill event the
  common risk "Cleanup falls on you at the end of the night" (`r_common_cleanup`) is still listed, although `hostsSpace` was written to drop it for a restaurant.
  The same `venueFor().kind` check at `HostShellV2.jsx:17726/17734` is a fifth place that compares against `'home'` only.

**A2. Playbook content has no venue gate.** `choiceShown :1300`, `standsDown :1381` and `decisionRelevant :1405` are the
gate vocabulary (`whenChoice` with `in`, `not`, `any`, `season`; `standsDownWhen`; `whenKids`; plus `whenCountry` and `whenMode` for travel).
There is no `whenVenue`. Probe 2: `playbookChecklist` on the restaurant-room NYE event returns 18 rows including neighbors,
wave prep, midnight station, pour crew, bottles out, collection check, confetti (#25, #27, #31, #32). `playbookDayOfChecklist` returns
"The neighbors already know", "The midnight station is staged", "The overnight setup is findable" (#49). `playbookRisks` returns
12 rows including neighbors noise, ice, running late, cleanup (#112). The run-of-show (#37, #96-#98) and the day's "You run this" at 3:00 PM
are authored the same way. `itinerary.js` carries its own copy of the `choiceShown` predicate (its comment says to keep them together), so a gate has to land in both.

**A3. A restaurant is an alias of "caterer", so the whole caterer model leaks.** `src/lib/decisionND.js:121` maps
`restaurant -> 'The restaurant serves it'` with `value: 'caterer'` (`:147-155`). `foodApproach` (`index.js:1574`) then reports
`usesCaterer`, which: raises the caterer questionnaire (`serviceStyleDecisionsFor`, `serviceStyles.js` -> "How is the food served?",
Drop-off, Pickup, Food truck; #29, #35, #80, #164), injects the per-head caterer line "Catering - the caterer provides the food"
(`index.js:6913`; #78, #79, #119) at the generic caterer band, and keeps the grocery and supplies lines (#18, #21).
The estimate widens because the caterer band replaces a cheaper shopping estimate (#79 is the direct result).

**A4. Hiring has no Venue role, so Booked can never complete.** `VENUE_PART` step `booked` (`src/lib/partPaths.js:147-174`)
is done only when a vendor whose category matches `/venue/i` is booked (`venueBooked :147`). `buildVendorPlan` offers roles only
from `playbook.vendors` (`vendorPlan.js:63-70`). NYE's list (`newYearsEveParty.js:200-204`) has rideshare, late-night food drop and
morning-after cleaning, no venue. The Booked button "Book the venue" (`partPaths.js:174`) therefore opens a roster that cannot book a venue (#66, #71, #128, #154).
`vendorPlan.js` already has the pattern for a derived role: "a full-service venue is the caterer" (`:100-103`) and the destination roles (`:84-91`).

**A5. No money lines for a room.** `hostSpending.js:266-273` passes a fixed list (Catering, Bar / Beverage, Supplies, Rentals,
Crab order, Lodging) to `moneyCategories`. No room fee, minimum, deposit, service charge, tax or tip (#20, #52, #101). The budget
choices (`budgetChoices.js`) and the supplies trim (`budgetRecovery`, #21) read the same shopping model (#7).

**A6. Place rows are home or venue only.** `placeIntelligence.js` sections (`venue, arrival, parking, rain, loadIn, contact, rules`) are the "Check the space" rows (#11).
The intake and Space copy "Your address / Where is your place?" is the home branch (`ASK_KINDS`, `:21`; #8). The venue type is re-asked after
a save (#68, `venueConfirmed` not carried through `setVenue`/`confirmVenue`, `venueFor.js:382-484`; read, not run).

Two places already compute the same thing:
- Venue kind: `venueFor().kind` vs `knownFacts.venueKindOf().kind` (A1).
- Catering category: `vendorQuestions.categoryKey` (`:180`, substring map) vs `vendorAccountability.normalizeCategory` (`:892`, alias words). See 3J.
- Where the event is, for the invite: `inviteCard` WHERE vs `venueFor().displayLine` (#133; read, not run).

Proposed fix at the source (one paragraph). Make `venueKindOf` the single reader of venue kind and have `venueFor` expose it
(`venueFor(event).placeKind`), keeping `kind` (`home`/`venue`) for the home carve-out. Repoint the four dead comparisons at it.
Teach intake to read "private room at a restaurant" as `venue = "Restaurant"` with `placeKind: restaurant` and a `room` field, instead
of listing it as unused; when a host event has no venue and no answer, ask the venue question before the invite exists rather than defaulting to home.
Add one gate, `whenVenue: { kind: [...] }` or `{ not: [...] }`, to the existing vocabulary (`choiceShown` and `itinerary.js`), apply it to tasks, risks,
run-of-show beats, day-of rows, vendors and supplies, and tag the NYE rows that assume a home (neighbors, midnight station, pour crew, bottles, confetti, bedding, couch).
Register the "Restaurant private room" venue decision once through `DECISION_INJECTORS` (`index.js:178`, `injectedDecisionsFor :317`) so
every playbook gets it, instead of authoring it type by type (4 of about 45 have it). Add a Venue role to `buildVendorPlan` for any non-home venue,
a room/minimum/deposit/service/tip line set to the money categories (data-driven from the Venue vendor's agreed price, minimum and deposit),
and a restaurant branch in the food approach that raises the venue's own questions (minimum, deposit, final-count date) and no caterer service-style call.

Failing tests that would reproduce it (proposed names, not yet written):
- `src/lib/__tests__/aRestaurantRoomIsHeardAndKept.test.js`: `parseSmartEventText(<sentence>)` returns a venue and kind (red today: `venue ""`).
- `src/lib/__tests__/theVenueKindHasOneReader.test.js`: for "Harbor Grill ..." `venueFor` and `venueKindOf` agree on restaurant; a grep ratchet that no file compares `venueFor(...).kind` to anything but `home`/`venue` (red on the five reads above).
- `src/lib/__tests__/aRestaurantRoomRunsNoHouseParty.test.js`: NYE at a restaurant room has no neighbors, midnight station, pour crew, recycling, confetti, bedding task or risk (red today, probe 2 and 3).
- `src/lib/__tests__/aRestaurantRoomCanBeBooked.test.js`: `buildVendorPlan` for a non-home venue offers a Venue role and `venueBooked` turns true once it is booked.
- `src/lib/__tests__/aRoomHasItsMoneyLines.test.js`: with a Venue vendor with minimum and deposit, `hostSpending` categories include them.

Cheap or large: A1 (reader, intake clause, five dead reads) is **cheap and safe** and unblocks the rest. The gate vocabulary and tagging the NYE rows
is **medium**. The food/caterer split (A3), the money lines (A5) and the Venue role (A4) are **large**, because each changes numbers a host sees.
Turning on `hostsSpace` also changes every restaurant or hotel event's risk list: intended, but it needs a before/after on the existing playbook tests.

### 3B. False or self-reported status

Findings (primary): 74, 76, 85, 101, 104, 109, 115, 122, 123, 127, 129, 141, 153, 163, 165, 175. Secondary: 144, 178.

Owning module: the part registries (`partPaths.js`, `partPathsB.js`, `partPathsDay.js`, `guestPath.js`), `workstreams.js`, `hostSpending.js` / `shoppingSpent.js`, and the shell's vendor hero.
Evidence, item by item:
- Bought books the estimate as spend (#76, #101): `shoppingSpent.js:51-86` already separates `total` from `firm`
  (`estimated = total - firm`), but the toast reads the total: `HostShellV2.jsx:10236` ("Bought ... spent is now $X") and After shows each line
  "$650 of $650 est.". The split exists; the host-visible figure picks the wrong side. Note: the owner ruled on 12/2/2026 that a ticked line counts as money spent
  (`shoppingSpent.js` header). The honesty rule of 12/16 conflicts, so the owner decides which figure is the headline.
- Seats green on a table count (#123): `SEATING_PART` step `tables` is `done: s.hostTables || s.seated > 0` (`partPathsB.js:181`); the `seated` step exists only when
  `confirmed > 0` (`:185`). With zero RSVPs, touching the table stepper completes the section. Space has the same hidden gate: `tables` done is `s.tables.host` (`partPathsB.js:113`), true only after the host taps + to accept the number the app already showed (#122).
- "Everyone's locked in - confirms, times, and paperwork all set" (#74, #129): a hand-written ladder on vendor status and deposit only
  (`HostShellV2.jsx:28365-28381`, copy duplicated in `VendorsPartPage.jsx:150-166`), via `isVendorSettled` (`workstreams.js:160`). It does not read overdue vendor promises from `vendorAccountability`.
- Reach-out logged with no send (#141): `logVendorContact` (`HostShellV2.jsx:5424-5434`) records "Noted - you reached out" when the mail link is pressed, not when anything is sent.
- "Deposit paid" is a one-tap answer (#165): `serviceStyles.js:56`, options `['Deposit paid', 'Deposit due', 'No deposit or minimum']`, stored in `foodChoices`, not tied to a payment (`vendorDepositOwed`, `workstreams.js:156`, is the real ledger).
- Confirm helper (#127), Checklist green by tapping (#104), Hire/DIY toggle turns Booked green (#115), vendor confirmation does not move status (#153): all are a local mark standing for an event (read, not run).
- Header chip "Inside your budget" with an amber dot (#163): a status word and a dot color from two rules. The status-word and dot work merged today (section 6) covers dots; this chip needs checking against it first.

Two places already compute the same thing: the vendor hero copy exists twice (above); "handled" exists as sections (`shellHandled`, `HostShellV2.jsx:7064`) and as plan parts (`planPartsProgress`), see 3I.

Proposed fix at the source. A status derives from something that happened, so each registry step that today reads a host tap reads a recorded fact instead:
spend headline reads `firm` and names the estimate separately; the `tables` steps count a table answer only with a seated guest or an explicit "this is my number" that
the page asks for; the vendors hero reads `isVendorSettled` plus overdue promises from `vendorAccountability` in one function used by both the sheet and the part page; `logVendorContact`
records on "Mark it sent" and not on the mail press; "Deposit paid" is removed from the call (the payment ledger owns it); Confirm-helper marks "told", not "confirmed", until a reply; the Checklist tick for steps with a real-world act says "I did this" and
does not turn the tile green on an unsent invite (the invite step reads `invitesOut`).

Failing tests (proposed): `src/lib/__tests__/spentNeverCountsAnEstimate.test.js` (a ticked estimate-only line gives `firm 0`, headline 0);
`hostv2/test/aSeatsPartIsNotDoneWithoutASeatedGuest.test.mjs` (zero confirmed, table touched: not done); `hostv2/test/everyoneIsLockedInReadsOverduePaperwork.test.mjs`;
`hostv2/test/aReachOutIsLoggedWhenItIsSent.test.mjs`; `src/lib/__tests__/noCallOffersDepositPaid.test.js`.

Cheap or large: the vendors hero (one function, two callers), the "Deposit paid" option and the seats `done` rule are **cheap and safe**. Spend honesty is **cheap in code, needs an owner decision** (12/2 ruling). The Checklist/Confirm-helper semantics are **large** (they change what green means and every tile count that reads them).

### 3C. Layout shifting under the next tap, and clipped or overflowing layout

Findings (primary): 3, 9, 10, 14, 17, 48, 53, 56, 59, 61, 62, 63, 65, 67, 69, 73, 99, 100, 107, 110, 137, 157, 161.

There is no single module: the cause is repeated, not shared. What is shared:
- The "Decided - Undo" receipt is rendered in the flow above the next button and removed by timer, which moves the button (#63, #56, #110, #137).
  `HostShellV2.jsx:6722-6733` (cleared on `setTimeout` 6000 ms or 0), `:11358` (7000 ms), rendered at `:14911` and `:15524`. Read, not run: the 1 s disappearance in #63 is the receipt row collapsing; confirm by measuring.
- Stored text cut mid-value (#59, #62, #67): a suggestion list re-rendering during typing; hypothesis, needs a reproduction.
- Clipping, overflow and overlap (#3, #9, #14, #17, #48, #53, #61, #73, #99) are per-component CSS in `hostv2/src/styles.css` and the `neu-*.css` files.

Existing guards: `hostv2/e2e/noSidewaysScroll.spec.mjs` and `nothingTappableIsClipped.spec.mjs`. They did not catch #14 (Guests after adding a name) or #9, so their route lists need these screens.
No existing guard measures movement under a tap.

Proposed fix at the source. Reserve the receipt's space (a fixed-height slot, or overlay it) so the primary button never moves when it appears or leaves; put the dangerous action (Skip, #161) away from the repeated action; keep a typed value in local state until blur so a list re-render cannot cut it.
Failing tests (proposed): `hostv2/e2e/nothingMovesUnderTheNextTap.spec.mjs` (record the primary button's box, settle a decision, wait 2 s, assert the box is unchanged; Risks, Checklist, Guests questions, Next step);
add the Guests-after-add and Venue-search screens to `noSidewaysScroll.spec.mjs` and `nothingTappableIsClipped.spec.mjs`; `hostv2/test/aTypedVenueIsNotCutByTheSuggestionList.test.mjs`.
Cheap or large: the receipt slot is **cheap and safe**; the clip fixes are **cheap per item** but numerous (about 12 components); the typed-value race needs a repro first.

### 3D. Dead ends and wrong routes

Findings (primary): 4, 64, 77, 82, 103, 118, 172, 178. Secondary: 66, 85.

- #172 and #178: the risk `r_impaired_driving` has `target: 'rides'` (`newYearsEveParty.js`), which routes to the Getting-around view (`HostShellV2.jsx:21442`).
  That view returns "This is a local event - nobody's coordinating travel" when `travel.relevant` is false. `rides` means the destination ground-transport call in `DESTINATION_TASKS` (`index.js:1907`) and also the sober-ride day-of row (`index.js:3910`); the risk's target has no surface for a local event. Verified by reading both ends, not run.
- #4: `Check and share invite` calls `askToKeep('invite')` for a draft (`HostShellV2.jsx:14260`), which opens Settings with `keep: true` (`:13050`); with accounts off that page offers no sign-in, so the tap looks dead. Hypothesis: the deployed build with accounts on may not show it. Check on the deployed preview before fixing.
- #66: "Book the venue" opens the name editor (see A4).
- #77, #103: no inline budget edit on Money; the budget is reachable only from the Next step pick.
- #82, #118: Dietary needs completes only through a small "That's everyone - noted" button below the fold.
- #64: Return key navigates to Calendar after a sidebar tap (keyboard focus owner not found).

Two places already compute the same thing: a risk's `target` and a task's `target` use one vocabulary (`'none'`, `'rides'`, `'list'`, `'food'`) resolved by `src/lib/stepTarget.js` / `taskRoute.js` / `routeResolver.js`; the destination-only surface does not declare that it needs a destination event.

Proposed fix at the source. A target that resolves to a surface which does not apply to this event (a local event with `rides`) falls back to the real action: the day-of "everyone has a sober way home" row or a rides step that
exists for a local event. Put the check where targets resolve, so a route can never land on a "nothing here" page. Give the budget a tap target on Money that opens the same sheet the Next step uses (one component, one route).
Failing tests (proposed): `src/lib/__tests__/noRiskRoutesToAPageWithNothingOnIt.test.js` (every risk and task target, on a local event, resolves to a surface with at least one action); `hostv2/e2e/theBudgetOpensFromMoney.spec.mjs`; `hostv2/e2e/aDraftInviteTapDoesSomething.spec.mjs` (accounts on and off).
Cheap or large: the route fallback is **cheap and safe**; the budget tap is **cheap**; #4 needs evidence first.

### 3E. Date and time logic

Findings (primary): 6, 26, 43, 45, 138, 169. Secondary: 30, 47, 86.

The rule exists and is correct where it is used. `taskWasReachable` (`taskLead.js:148`) says a window that closed before the plan existed is not the host's miss; `taskDueLabel` (`:249`) prints "due now" for it; `planRunway.js:43` uses `taskWindowClosed && taskWasReachable`.
Probe 3 on the NYE event created today, 15 days out: `t_model` reports `reachable false`, `dueIn -6`, label "due now" (correct). The finding is the other places:
- The same reachability rule is written five times: `taskLead.taskWasReachable :148`, `playbooks/index.js:4883` (decision board `wasReachable`, written with a different formula), the shell's `dueChip` (`HostShellV2.jsx:15397-15412`), `ChecklistPartPage.jsx:64`, `planRunway.js:43`.
- `dueChip` applies reachability only `if (a.taskId != null)` (`:15403`). A decision-backed or vendor-backed action (no `taskId`) falls through to `timeStatusLabel(a.dueInDays)` and prints "6 days late" (#6, "Whose midnight is it") or "7 days late" on the day (#45, "No late-night food drop booked yet"). Hypothesis consistent with the code; not run in the browser.
- The date printed for an unreachable task is still event minus lead (Dec 10, #26, #86, #169). The label is right; the date is a date in the past that the host could never meet.
- #30 "Rest of this week" lists Mon Dec 21 on Wed Dec 16: `calendarToday` defines the week as the next six days (`planCalendar.js:258-262`), the heading says "this week" (`CalendarSheet.jsx:178`). By design; the label is wrong.
- #138 reply-by Dec 24: `proposeReplyBy` (`replyBy.js:93`) is grounded: the playbook's `t_headcount` is T-4 plus 3 chase days = 7. Honest and by design; whether 7 days is right for a restaurant room is an owner call. A restaurant's own final-count date (root A) would be the real driver.

Proposed fix at the source. One exported function (in `taskLead.js`) answers "how do I say this item's timing" for any action with a due offset, task or not, and returns the date to show (the later of the computed date and the creation date for an unreachable item) and the words; `dueChip`, the decision board, the checklist, the runway, and the Next step all call it. Re-word "Rest of this week" to "Next 7 days" or move the window to the calendar week (owner choice).
Failing tests (proposed): `src/lib/__tests__/aPlanMadeLateIsNeverCalledLate.test.js` (a decision-backed and a vendor-backed action on an event created inside the window say "due now", never "N days late"); `src/lib/__tests__/oneReachabilityRule.test.js` (the five readers agree on a fixed fixture); `src/lib/__tests__/anUnreachableStepShowsNoPastDate.test.js`; `hostv2/e2e/theCalendarWeekMatchesItsWords.spec.mjs`.
Cheap or large: the `dueChip` `taskId` guard is **cheap and safe**. Consolidating the five copies is **medium**. The reply-by default is an **owner decision**.

### 3F. Copy and grammar

Findings (primary): 15, 16, 23, 28, 30, 34, 38, 41, 102, 105, 125, 126, 135, 136, 159, 160. Secondary: 19.

No single owner: the copy lives in the file that computes it. Located:
- #16 "Go with the restaurant serves it": `goWithLabel` (`partPaths.js:492`) treats "The restaurant serves it" as a noun phrase; the option label (`decisionND.js:121`) is a clause. Fix the data (a noun-phrase label, or an explicit button text on the option) rather than widen the grammar rules.
- #41 missing space: `HostShellV2.jsx:17299-17300`, a JSX expression followed by a line break and text. A one-token fix.
- #105 "at twenty guests": a literal in the authored label (`newYearsEveParty.js:162`), not derived from the count. #126 "Flute count to the full headcount" (`:195`) against a computed 30 for 25: authored text, same class.
- #125 "Have the a screen ...": the prefix is added to a label that already starts with "a" (the rewrite was not located; `playbooks/index.js:1441` `taskLabelFor` is the candidate; hypothesis).
- #23 rows start mid-sentence: the `altToDIY` strings (`newYearsEveParty.js:200-204`) are continuations ("Guests order their own ...") shown under a heading that adds "or".
- #30 and #160/#159/#136/#135 are labels that say something other than what the code does (see 3E and the log); the correct copy depends on decisions above.
Proposed fix at the source: fix each string where it lives, and add a guard that is already the project's pattern: `placeholderWords` in `hostv2/scripts/singleSourceCensus.mjs` (merged today for "Not set") shows the form; add a `copyLint` fact for double articles, lowercase-start authored `label`/`item` fields and digit-word literals in playbook data.
Failing tests (proposed): `src/lib/__tests__/theRestaurantCallButtonReadsAsASentence.test.js` (extends `theCallButtonReadsAsASentence.test.js`); `src/lib/__tests__/noPlaybookLabelHasADoubleArticle.test.js`; `hostv2/test/theCountsNoteHasItsSpace.test.mjs`.
Cheap or large: **cheap and safe** throughout (one string each), except the guard, which is small.

### 3G. Stale host view

Findings (primary): 55, 89, 132, 146, 158, 176 (the empty full form).

- #132, #146: the plan pull runs on sign-in and on `visibilitychange`, at most once every 30 s (`HostShellV2.jsx:2872-2890`); nothing polls or subscribes for guest replies or vendor confirmations. Whether a real tab switch fires the pull is unmeasured; the simulator may not. Hypothesis: partly an artifact of the walk, partly a real gap (a host watching RSVPs on one screen).
- #89, #176 and #158: a second view of the same record reads a stale copy (full form vs panel; Space sheet's helper column). Read, not run; each view needs to read the event from one store at render.
- #55: the sidebar keeps the earlier sample while a new plan is created (a draft that is not in the list yet).
Proposed fix at the source: a pull on reply-relevant surfaces (Guests, Hiring) when opened and on an interval while open, and views read the event from the one shell state, not a copy taken at open.
Failing tests (proposed): `hostv2/e2e/aReplyShowsWithoutAReload.spec.mjs` (needs a mocked API; the log's check was live); `hostv2/test/theFullFormShowsWhatThePanelSaved.test.mjs`.
Cheap or large: view-reads-one-store is **cheap**; pull-on-open is **cheap**; push/poll is **large** (server cost) and is an owner decision.

### 3H. Privacy defaults

Findings (primary): 58, 134, 142, 143. Secondary: 176.

- The host's account email goes out as `reply_to` on every invite and nudge email, with no choice: `HostShellV2.jsx:24814`, `:24844`, `:24857`, `:30819` (four copies of the same expression `session.user.email`). Verified by reading.
- The host's name is a first of three sources: `hostNameFor` (`hostNameFor.js:15`) and a second copy, `hostSignName` (`vendorDetailsMessage.js:118`), which also omits `event.host`. Whether the profile or event name holds the email address (why "Hosted by <email>" and "it's <email>" appear) was **not** located. Hypothesis: `profile.name` or `event.hostName` is seeded from the account email. Needs a look at the profile writer.
- The hashtag suggestion is built from `e.hostName` first word (`eventHashtag.js:35`): the privacy-leaning default in #176. Verified by reading.
- #143: the vendor confirmation send goes to the host's real email (`backend/app/routers/vendor_brief.py`; read the route, not the file).
- #58: typed venue text goes to OpenStreetMap while the API is blocked; a third-party call (`src/lib/addressSuggest.js` or `addressLookup.js`; not opened). Results are not biased to the event town.
Proposed fix at the source: one function for the visible host identity (extend `hostNameFor`, delete `hostSignName`), which returns a name or nothing and never an address; `reply_to` is opt-in per host; ask a display name at the first send, not at account creation; label the third-party lookup before the first call.
Failing tests (proposed): `src/lib/__tests__/aHostIsNeverNamedByAnEmailAddress.test.js`; `hostv2/test/noInviteGoesOutWithoutAReplyToChoice.test.mjs`; `src/lib/__tests__/oneHostNameReader.test.js`.
Cheap or large: **cheap and safe** for the reader and `reply_to` (four lines plus a setting); the display-name ask is **medium** (new field).

### 3I. Counts that disagree

Findings (primary): 13, 24, 40, 46, 72, 81, 87, 93, 113, 117, 133, 151, 162, 168. Secondary: 35, 78.

- Two ledgers: sections (`shellHandled` `HostShellV2.jsx:7064`, via `sectionRowStatus` `partPathFor.js:178`) and plan parts (`planPartsProgress`, `src/lib/planProgress.js`). The owner already named the two units (12/5/2026); the contents still disagree: a part counted "handled" while its section tile is open (#40).
- Calls (#87, #113, #168, #93): the header counts open calls; the body renders "Every call is made." when `!row && !engineLead` (`NeuCalls.jsx:137`) and the open calls are the last chips in a scroll strip (`:110-120`). Two lists, read, not traced.
- Checklist counts (#24), Guests "0 of 5" (#13, `guestPath.js:24-34`: the `answers` step has no `done`), 26 vs 25 (#78), Booked denominator (#117), market vs venue (#72), the invite WHERE vs venue line (#133), "$20 over" with no cause shown (#151), skipped vs have-it (#162).
Proposed fix at the source: one reader per number, named in the existing census (`singleSourceCensus.mjs` HOMES) so a second computation fails the ratchet. Start with the Calls count and the sections-vs-parts pair.
Failing tests (proposed): `hostv2/e2e/theCallsHeaderAndBodyAgree.spec.mjs`; `hostv2/test/aSectionIsHandledOnlyWhenItsPartsAre.test.mjs`; `src/lib/__tests__/theChecklistCountsAddUp.test.js` (done + open = total).
Cheap or large: each is **cheap**; the sections-vs-parts reconciliation is **medium** and depends on 3B.

### 3J. Vendor category matching and template bleed (new root)

Findings (primary): 75, 84, 116, 144, 145, 148, 150. Secondary: 130.

Probe 4 (`vendorAccountability/playbooks.js` `normalizeCategory`):
`"Rideshare / car service staging" -> rentals`, `"Rideshare" -> other`, `"Morning-after cleaning" -> other`, `"Private room" -> other`, `"Venue" -> venue`.
The cause is the alias list for `rentals` (`playbooks.js:878`) containing the single word `staging`, which matches the NYE roster entry. That gives a ride service the rentals promises:
delivery window, pickup window, final inventory list (`playbooks.js:398-400`) and a certificate of insurance. `transportation` (`:879`) has no `rideshare` or `car service` alias.
A second matcher with different rules, `vendorQuestions.categoryKey` (`:180`), builds the question set (`vendorQuestions.js:324-325` has the same delivery/pickup questions for rentals); I did not probe it.
#150 ("Book Demo Rideshare" for a food role) is the same family: a vendor is matched to a role by category loosely (`vendorFitsRole`, `vendorPlan.js:34`).
Proposed fix at the source: add `rideshare`, `car service`, `ride` to `transportation`, remove or qualify `staging`; keep one category matcher (let `categoryKey` call `normalizeCategory`); make a role carry its own `categoryKey` so a roster entry never depends on word matching.
Failing tests (proposed): `src/lib/__tests__/aRideServiceIsTransportation.test.js` (every `vendors[].category` in every playbook normalizes to a key that makes sense; a table assertion, red today for the rideshare entry); `src/lib/__tests__/oneVendorCategoryMatcher.test.js`.
Cheap or large: **cheap and safe** (alias edit plus a table test over all playbook rosters). This is the one fix I would do first: it is small, verified, and not restaurant-specific.

## 4. Overlap with work merged to `origin/neu-preview` today (do not redo)

Commits read from `git log origin/neu-preview --since=2026-12-15` and `git show --stat`:

| Merged today | What it changed | What it means for this list |
|---|---|---|
| Status-word single source (`bce655f85`, `5eb42e4dc`, `23b7c2fa6`, `890511538`) | One ink role per STATUS word, one dome dot recipe, done check dome; `hostv2/e2e/everyDotIsTheOneDot.spec.mjs`, `anAmberTileWearsOneAmber.spec.mjs`, `neu-dot.css`, `singleSourceCensus.mjs` `dotColorDeclarations` | Visual only. Does not touch status **derivation** (`partPaths*.js`), so root B is not redone. #163 (amber dot on "Inside your budget") may already be covered: check against `anAmberTileWearsOneAmber` first. |
| One selected recipe (`f79133ac6`, `262923b2e`, `87758fb9d`, `a88635a40`) | Selected rail tile weight, rail contrast, `selectedInk` token, `focusKeepScroll` | Visual. Relevant only to #55 if the sidebar fix touches the rail selection. |
| Row words (`1d6c81d77`, `d026ae757`, `ac1bab6b1`; `src/lib/partPath.js` `emptyLine`; census fact `placeholderWords`) | An unanswered row says its own question or nothing; "Not set"/"Not yet" literals 59 -> 57. The handoff says both Playwright specs were **never run** | Root F copy for empty rows is done in Make it yours only. Do not retype "Not set" literals: the ratchet fails. New row fixes should use `step.ask`. |
| Key names (`81c26a093`, `383d07908`, `4119f705f`, `0e271723f`; `partPathFor.js` `partPath` routes a container label to the part's act) | The lit key names the next work (Guests, Food approach, Vendors) | Overlaps D only for labels. Does not change routes to dead pages (#172, #178). Any new step label in a part registry must go through `partPath`. |
| Couples meals (`9d011c5f5`, `cebda9bfe`; `couplesMealsAreHonest.spec.mjs`) | Trip meals tell the truth; trips stop leaking party words | Trip-only. Not the restaurant-room food model (A3). Same pattern to copy (a per-shape meal truth), not code to reuse. |
| `09d3756df` (NYE named for what it is, curly apostrophe) | `eventName.js`, `smartParseEvent.js` | The event name is already right in the live pass. Intake work in A1 touches the same `smartParseEvent.js`: rebase on it. |
| `74597b131` One `<Ref>` recipe | copy that names a place opens it through the shell's own door | Use `Ref` for any new "Book the venue" reference. |

The 12/15 `neu-single-source-sweep` and the census (`hostv2/scripts/singleSourceCensus.mjs`, `hostv2/test/singleSourceBaseline.json`, `singleSourceRatchets.test.mjs`) are a ratchet: a fix that adds a second copy of a fact fails it. Register new single homes there (venue kind, host name, due-label, spend figure) as part of each work package.
Known baseline state from the row-words handoff: 48 vitest files fail in a fresh worktree before and after; do not read a red run as new breakage without diffing.

## 5. Dependencies between roots

- A1 (one venue reader, intake) blocks A2, A3, A4, A5, A6; A2 and A4 can start against the existing `venueKindOf` and need no wait.
- J is independent and should land first (it is a prerequisite for the Venue role looking right, A4).
- A4 (Venue role) closes #66, #71, #128, #154, and with them D's #66; the Venue tile (#12) cannot finish without it.
- B (spend honesty) waits on an owner decision (12/2 vs 12/16 rules). B (seats, vendors hero, Deposit paid) is independent.
- I depends on B for the sections-vs-parts pair; the Calls count and the checklist arithmetic are independent.
- E is independent. The decision-board hunk in `playbooks/index.js` collides with A2/A3 (same file).
- C is independent but shares `HostShellV2.jsx` and the CSS files with everything else.
- H and G are independent. G's push/poll piece depends on a server decision.
- F fixes each land in the file of their owner; no ordering, except #16 which belongs with A3 (`decisionND.js`).

## 6. Suggested work packages (parallel, disjoint files)

Rule used: a file belongs to exactly one package. Two shared files cannot be avoided and are handled below.

| WP | Root(s) | Files touched (exclusive) | Depends on | Size |
|---|---|---|---|---|
| WP-1 Vendor categories | J, #84, #148, #150 | `src/lib/vendorAccountability/playbooks.js`, `src/lib/vendorQuestions.js`, `src/lib/vendorPlan.js` (`vendorFitsRole`, Venue role slot), `src/lib/vendorEstimator.js` (the hardcoded "venue options narrow" note, #72) | none | cheap |
| WP-2 Venue kind and intake | A1, A6 | `src/lib/venueFor.js`, `src/lib/knownFacts.js`, `src/lib/placeIntelligence.js`, `src/lib/smartParseEvent.js`, `src/lib/eventFromSentence.js`, `src/lib/heardClauses.js` | none | cheap to medium |
| WP-3 Venue-gated content | A2 | `src/lib/playbooks/index.js` (**exclusive**: gate vocabulary, `safetyFactsFor :3801`, `commonFactsFor :3819`, injector registry `:178`, decision-board reachability `:4883`), `src/lib/itinerary.js`, `src/lib/playbooks/data/*.js` (all data files, including NYE copy fixes #105, #126, #23), `src/lib/dayOfCopy.js` | reads `venueKindOf` (exists) | medium |
| WP-4 Restaurant food and room money | A3, A5, #16, #19, #165 | `src/lib/decisionND.js`, `src/lib/playbooks/serviceStyles.js`, `src/lib/hostSpending.js`, `src/lib/budgetChoices.js`, `src/lib/budgetRecovery.js`, `src/lib/budgetEstimator/*` | WP-3 for the one `index.js` hunk (`foodApproach :1574`, `fa-catering :6913`): sequence after WP-3 | large |
| WP-5 Status registries | B (seats, Space, vendors hero, reach-out), I (Calls, Guests count, sections vs parts) | `src/lib/partPaths.js`, `partPathsB.js`, `partPathsDay.js`, `partPath.js`, `guestPath.js`, `src/lib/workstreams.js`, `hostv2/src/partPathFor.js`, `hostv2/src/VendorsPartPage.jsx`, `hostv2/src/NeuCalls.jsx`, `hostv2/src/SeatingPartPage.jsx`, `hostv2/src/SpacePartPage.jsx` | none (needs owner call for "confirmed" semantics) | medium |
| WP-6 Spend honesty | B (#76, #101), I (#162) | `src/lib/shoppingSpent.js`, `hostv2/src/NeuBoughtBar.jsx`, `hostv2/src/NeuMoneyHead.jsx`, `hostv2/src/AfterPage.jsx` / `NeuAfterPage.jsx` | owner decision | cheap |
| WP-7 Layout stability | C | `hostv2/src/styles.css`, `hostv2/src/neu*.css`, `hostv2/e2e/noSidewaysScroll.spec.mjs`, `nothingTappableIsClipped.spec.mjs`, the new `nothingMovesUnderTheNextTap.spec.mjs` | none | medium |
| WP-8 Dates | E | `src/lib/taskLead.js`, `src/lib/timeStatusLabel.js`, `src/lib/planCalendar.js`, `src/lib/planRunway.js`, `src/lib/replyBy.js`, `hostv2/src/CalendarSheet.jsx`, `hostv2/src/ChecklistPartPage.jsx` | none (its `playbooks/index.js:4883` hunk is handed to WP-3) | cheap to medium |
| WP-9 Privacy | H | `src/lib/hostNameFor.js`, `src/lib/vendorDetailsMessage.js`, `src/lib/eventHashtag.js`, `src/lib/inviteSend.js`, `backend/app/routers/vendor_brief.py`, `src/lib/addressSuggest.js` | none | cheap to medium |
| WP-10 Routes and dead ends | D | `src/lib/stepTarget.js`, `src/lib/taskRoute.js`, `src/lib/routeResolver.js`, `hostv2/src/NeuVenuePage.jsx`, `hostv2/src/NeuMoney*.jsx` | WP-1 and WP-3 for #66 | cheap |
| WP-11 Stale views | G | `hostv2/src/MeaningPartPage.jsx`, `hostv2/src/NeuSpaceSheet.jsx`, `hostv2/src/NeuShellRail.jsx`, `hostv2/src/eventPool.js` | none (push/poll: server decision) | cheap, push is large |

Shared files that cannot be split:
- `hostv2/src/HostShellV2.jsx` (about 31,000 lines) is touched by WP-5 (`:28365-28381`), WP-6 (`:10236`), WP-7 (`:6722-6733`, `:14911`, `:15524`), WP-8 (`:15397-15412`), WP-9 (`:24814`, `:24844`, `:24857`, `:30819`), WP-10 (`:21442`, `:14260`), WP-11 (`:2872-2890`) and the F fix at `:17299`. The hunks are at distant lines, so branches merge cleanly, but the file is one conflict risk. Rule: each package edits only its listed hunk and merges in the order WP-9, WP-6, WP-8, WP-5, WP-10, WP-11, WP-7.
- `src/lib/playbooks/index.js` is owned by WP-3 alone; WP-4 and WP-8 hand it their hunk.

Ordering that gives value fastest: WP-1 first (one verified cause, cheap), then WP-2 and WP-3 together, then WP-5/WP-8/WP-9 in parallel, WP-4 last.

## 7. Cheap and safe vs large (summary)

Cheap and safe (a string, an alias, a guard, a few lines): the `staging` alias (J), the five dead `venueFor().kind` reads (A1, turns on intended behavior, needs a before/after), the missing space (#41), the "Deposit paid" option (#165), the `reply_to` default (H), the `dueChip` `taskId` guard (E), the vendors hero single function (B), the Seats `done` rule (B), the receipt slot (C), "Rest of this week" label (#30), the route fallback for `rides` (D).
Medium: the `whenVenue` gate and tagging NYE rows (A2), consolidating the five reachability copies (E), the calls count and sections-vs-parts (I), host display name (H), layout fixes across about 12 components (C).
Large: the restaurant food model (A3), the room money lines (A5), Confirm-helper and Checklist semantics (B), reply push or poll (G).

## 8. Findings I could not place, and why

| # | Why |
|---|---|
| 5 | Result card omits the date: I did not find which component builds the reveal rows (`HostShellV2.jsx` around `:14240`); no screenshot. Needs evidence. |
| 57 | Simulator tap did not focus the input (4 tries). Needs a real finger or a real keyboard before it is a defect. |
| 67 | Stored name cut after typing: a race is a guess; needs a reproduction. Listed under C. |
| 83 | The log says "Not reproduced". |
| 156 | Helper name "Demo Helper" saved as "Demo Guest": a possible data bug; I did not trace the helper add path (`pickOrNew.js` is the candidate). |
| 3, 13, 6, 133, 72 | Placed on a hypothesis (marked in the table). |
| 120, 131, 93 | Design parity against the canvas artifact: not a defect in this triage; owner's design track. |
| 51, 100, 174 | The empty pre-event After: a design call, not a defect. |
| 134 | The code that puts an email into the name was not found; see 3H. |
| 4 | Possibly an artifact of the accounts-off local build; check the deployed preview. |

## 9. Every finding, 1 to 178

Codes: A-J are the roots above. `SUP` is superseded (not acted on). `NE` is "not a defect or needs evidence" (the note says which).
The first code is the primary root; a second code is a secondary effect. Severity is as logged; #103-#178 are "unassigned" because the log has none.

| # | Sev | Root | Note |
|---|---|---|---|
| 1 | S1 | A | restaurant clause unused by the parser (probe) |
| 2 | S1 | A | no venue name -> venueFor defaults kind to home (probe) |
| 3 | S2 | C | kicker runs together; likely edit-affordance glyphs; unverified |
| 4 | S2 | D | draft + accounts off: askToKeep opens Settings; check deployed |
| 5 | S2 | NE | reveal card omits date; no owner found; needs evidence |
| 6 | S2 | E | "N days late" on a decision-backed action skips reachability (hypothesis) |
| 7 | S1 | A | plan estimate has no room, minimum or per-head menu line |
| 8 | S2 | A | "Your address / Where is your place?" is a home-only ask |
| 9 | S2 | C | button label clipped at both edges |
| 10 | S2 | C,A | title clipped by width; venue never split into name and room |
| 11 | S2 | A | Check-the-space rows are home/venue only (placeIntelligence) |
| 12 | S2 | A | tile cannot finish: Booked needs a Venue role; otherwise by design |
| 13 | S2 | I | Guests "Your answers" step count (guestPath); hypothesis |
| 14 | S2 | C | page shifts sideways after adding a name |
| 15 | S3 | F | seat chip shows first name only |
| 16 | S3 | F | goWithLabel on "The restaurant serves it" |
| 17 | S2 | C | double border behind option row |
| 18 | S1 | A | restaurant is an alias of caterer; grocery, supplies, styles remain |
| 19 | S1 | A,F | caterer band swings estimate; "Food: Sparkling wine" copy |
| 20 | S1 | A | money categories literal list has no room/minimum/deposit/tip |
| 21 | S2 | A | recovery trims supplies the restaurant normally covers |
| 22 | S1 | A | hiring roster and altToDIY authored for a home party |
| 23 | S3 | F | altToDIY text starts mid-sentence |
| 24 | S2 | I | checklist 2 of 19 vs 15 open + 2 handled |
| 25 | S1 | A | home-party and caterer tasks on a restaurant event (probe) |
| 26 | S2 | E | due date shown is event minus lead (Dec 10); label "due now" is right |
| 27 | S1 | A | home-party calendar items (probe) |
| 28 | S3 | F | back link says Sections |
| 29 | S1 | A | caterer style questionnaire after restaurant chosen |
| 30 | S2 | F,E | "Rest of this week" is the next six days by design |
| 31 | S1 | A | pourers/music-down tasks for staff-run room (probe) |
| 32 | S1 | A | recycling/confetti/whole-house tasks (probe) |
| 33 | OK | NE | logged OK |
| 34 | S3 | F | "Plan for this" shown twice |
| 35 | S1 | A,I | Next step asks food call though Food says restaurant serves it |
| 36 | OK | NE | logged OK |
| 37 | S1 | A | The Day agenda is a home-host timeline |
| 38 | S3 | F | tile word "Fewer" unclear |
| 39 | Env | NE | environment (API blocked on purpose) |
| 40 | S1 | I | sections ledger vs plan-parts ledger |
| 41 | S3 | F | missing space, HostShellV2.jsx:17299-17300 |
| 42 | OK | NE | logged OK |
| 43 | S2 | E | "10 steps before tomorrow" while lead item is 2 days late |
| 44 | S2 | NE | limit of the walk, not a defect |
| 45 | S2 | E | 7 days late as lead item on the day (vendor-backed action) |
| 46 | S2 | I | two counts for one list |
| 47 | S2 | A,E | 3:00 PM home-host prep is the lead on the day |
| 48 | S2 | C | Up-first card floats over the checklist |
| 49 | S1 | A | home items in Before guests arrive (probe) |
| 50 | OK | NE | logged OK |
| 51 | S3 | NE | design call: empty pre-event After |
| 52 | S2 | A | After money has no room fee, deposit or tip line |
| 53 | S2 | C | After header wraps and crowds |
| 54 | OK/S1 | A | honest "Didn't make it into the plan" box; confirms #1 |
| 55 | S3 | G | sidebar shows the previous sample while a new plan is created |
| 56 | S2 | C | "Confirmed" line disappears and input jumps |
| 57 | S1? | NE | simulator tap did not focus input; needs a real device |
| 58 | S2 | H,A | typed venue text goes to OSM; results not biased to the event town |
| 59 | S2 | C | stored or rendered cut; see #67 |
| 60 | S1? | SUP | corrected at #76 block (sequencing effect) |
| 61 | S2 | C | page header clipped behind cards |
| 62 | S1 | C,A | guest card carries the cut-off number; see #67 |
| 63 | S2 | C | receipt line collapses, button moves ~40px |
| 64 | S3 | D | Return key goes to Calendar instead of accepting the pick |
| 65 | S2 | C | mis-tap after shift; no confirm on destination toggle |
| 66 | S2 | A,D | Book the venue reopens the name editor; no Venue role to book |
| 67 | S1? | C | typed text interrupted by suggestion re-render; needs repro |
| 68 | S3 | A | venue type re-asked after it was answered |
| 69 | S3 | C | "110" renders "1 10" (type feature) |
| 70 | OK | NE | logged OK |
| 71 | S1 | A | no Venue role in the hiring roster (NYE vendors list) |
| 72 | S1 | I,A | market vs venue readers; "venue options narrow" hardcoded |
| 73 | S2 | C | vendor sheet opens with blank column |
| 74 | S1 | B | Everyone's locked in ignores overdue paperwork |
| 75 | S2 | J | rideshare card normalizes to rentals (probe) |
| 76 | S1 | B | Bought books the estimate as spend |
| 77 | S1 | D | no inline budget edit; Budget tap does nothing |
| 78 | S2 | A,I | "caterer" wording; 26 vs 25 guests |
| 79 | S2 | A | restaurant choice maps to caterer band, widens range |
| 80 | S1 | A | caterer-phrased menu questions for a restaurant |
| 81 | S3 | I | progressive follow-ups (MAX_OPEN) hide the total |
| 82 | S2 | D | step completion hidden; see #118 |
| 83 | S3 | NE | not reproduced |
| 84 | S3 | J | Not needed adds a Contract-not-on-file alert |
| 85 | S2 | B,D | Seats step blue with nothing to do until a real RSVP |
| 86 | S1 | A,E | home/caterer checklist; Dec 10 date |
| 87 | S1 | I | Calls header "2 open" vs body "Every call is made" |
| 88 | S2 | SUP | corrected at #109 block (Risks do go down) |
| 89 | S2 | G | saved answers not shown in the full form |
| 90 | OK | NE | logged OK |
| 91 | S2 | SUP | corrected by user at #92 block (reskin = design parity) |
| 92 | S2 | SUP | corrected by user at #92 block (reskin = design parity) |
| 93 | S2 | I | settled calls raised, open calls missing; root of #87/#113 |
| 94 | S3 | NE | not a defect (no iPad board) |
| 95 | S2 | NE | needs a design board |
| 96 | S1 | A | The Day agenda is a home party |
| 97 | S1 | A | Day starts 3:00 PM "You run this" for a room the restaurant sets |
| 98 | S2 | A | Before guests arrive is all home tasks |
| 99 | S3 | C | dial labels overlap ring dots |
| 100 | S2 | C,NE | column uses a third of the iPad; pre-event After is a design call |
| 101 | S1 | B,A | After lines "spent" = estimate; no room fee line |
| 102 | S3 | F | keyboard hint shown on a touch iPad |
| 103 | unassigned | D | Money goes green only via the Next step budget pick |
| 104 | unassigned | B | Checklist green by tapping; invite never sent |
| 105 | unassigned | F | authored "at twenty guests" literal, NYE data line 162 |
| 106 | unassigned | A | house assumptions in after-party tasks |
| 107 | unassigned | C | Guests headline does not use iPad width |
| 108 | unassigned | NE | honest gate: needs a real send |
| 109 | unassigned | B | Hiring flips amber with no reason shown |
| 110 | unassigned | C | card height changes move the primary button |
| 111 | unassigned | A | Risks ignore the "Adults only" answer (general gating gap) |
| 112 | unassigned | A | house-flavored risks |
| 113 | unassigned | I | Calls: open calls are off-screen chips; first paint lies |
| 114 | unassigned | A | countdown default is a TV; no restaurant-staff option |
| 115 | unassigned | B | Hire/DIY local toggle turns Booked green |
| 116 | unassigned | J | rideshare vendor carries rentals paperwork |
| 117 | unassigned | I | Booked denominator changes after DIY |
| 118 | unassigned | D | Dietary step completes only via a small bottom button |
| 119 | unassigned | A | food estimate is a shopping model, not a per-head room menu |
| 120 | unassigned | NE | design parity vs canvas; separate track |
| 121 | unassigned | A | bedding and countdown screen in What to bring |
| 122 | unassigned | B | Space green after a tap that accepts our estimate |
| 123 | unassigned | B | Seats green on a table count with zero RSVPs |
| 124 | unassigned | NE | correct behavior; the "why" line is a copy gap |
| 125 | unassigned | F | "Have the a screen..." double article |
| 126 | unassigned | F | label says full headcount, quantity is 30 for 25 |
| 127 | unassigned | B | Confirm helper marks Confirmed with no reply |
| 128 | unassigned | A | no venue or private-room role; Venue cannot go green |
| 129 | unassigned | B | Everyone's locked in beside an amber paperwork alert |
| 130 | unassigned | A,J | calendar carries caterer/rideshare paperwork and couch step |
| 131 | unassigned | NE | design parity (uneven); separate track |
| 132 | unassigned | G | host not updated after guest reply until reload |
| 133 | unassigned | I,A | invite WHERE drops the venue name; second reader of the place |
| 134 | unassigned | H | host email is the visible identity (reply_to, Hosted by) |
| 135 | unassigned | F | "Saved as typed" reads like an error |
| 136 | unassigned | F | Post an update card contradicts the page state |
| 137 | unassigned | C | banner shifts layout under the next tap |
| 138 | unassigned | E | reply-by Dec 24 is grounded (T-4 + 3); owner call; restaurant driver is A |
| 139 | unassigned | NE | by design (sign-in hidden in local build) |
| 140 | unassigned | NE | by design and honest (mailto handoff) |
| 141 | unassigned | B | reached-out logged though nothing was sent |
| 142 | unassigned | H | message says "it's <email>" |
| 143 | unassigned | H | vendor reply goes to the host's real email |
| 144 | unassigned | J,B | rideshare paperwork; no status after reach-out |
| 145 | unassigned | J | COI asked of a rideshare role |
| 146 | unassigned | G | vendor confirmation shows only after reload |
| 147 | unassigned | NE | logged OK (contrast #123) |
| 148 | unassigned | J | skip clears one item, not the template |
| 149 | unassigned | NE | logged OK |
| 150 | unassigned | J | one vendor reused for any role; wrong CTA |
| 151 | unassigned | I | over budget by $20 with no figure for the cause |
| 152 | unassigned | SUP | corrected at #153 block (Hiring can go green) |
| 153 | unassigned | B | vendor confirmation does not move the vendor status |
| 154 | unassigned | A | Venue Booked unreachable on the free plan |
| 155 | unassigned | NE | honest time-gate on the reply-by date |
| 156 | unassigned | NE | possible data bug (helper name swapped); needs trace |
| 157 | unassigned | C | inputs need the label tapped; Saved lines do not echo |
| 158 | unassigned | G | helper group stale until the sheet reopens |
| 159 | unassigned | F | what-if prints "Picked:" and applies nothing |
| 160 | unassigned | F | correct, but no warning that a gate reopens |
| 161 | unassigned | C | Skip is the big left button; undo toast ~2 s |
| 162 | unassigned | I | skipped and have-it give the same cost |
| 163 | unassigned | B | chip says Inside your budget with an amber dot (overlap) |
| 164 | unassigned | A | caterer questionnaire for a private room |
| 165 | unassigned | B | "Deposit paid" is a one-tap answer, serviceStyles.js:56 |
| 166 | unassigned | NE | by design: Bought needs real purchases |
| 167 | unassigned | NE | estimate shown and labeled |
| 168 | unassigned | I | same as #87 |
| 169 | unassigned | E | Dec 10 first item; plan dated backwards from the event |
| 170 | unassigned | NE | by design: needs a real payment |
| 171 | unassigned | NE | logged OK |
| 172 | unassigned | D | safety risk routes to a Getting-around page with no action |
| 173 | unassigned | NE | logged OK |
| 174 | unassigned | NE | by design: After waits for the date |
| 175 | unassigned | B | tile dot gray while the panel says All covered |
| 176 | unassigned | G,H | full form empty after panel save; hashtag from first name |
| 177 | unassigned | NE | real-world dated tasks, not defects |
| 178 | unassigned | D,B | drive-home risk dead-ends; "I've covered this" is self-attested |

## 10. One-off check (what I did not verify)

Not run: the live app, any screenshot, jest, vitest, Playwright, the invite or vendor email paths, the deployed preview, `marketFor` and the hiring market (#72), the helper add path (#156), where the email becomes the host name (#134), the second category matcher `vendorQuestions.categoryKey` on the rideshare string, and the reveal rows (#5). Claims marked "read" are inferred from source; only four probes (intake, venue kind, restaurant-room checklist/risks/day-of, `normalizeCategory`) were executed.
