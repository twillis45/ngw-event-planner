# Lodging fixes: couples and groups (builder record)

December 14, 2026. Branch `neu-lodging-fixes`, built from `origin/neu-preview` (`0f7849681`). Sources: round 1 (`origin/neu-lodging-audit`), dead-ends F4 (`origin/neu-dead-ends-audit`), round 2 (`origin/neu-lodging-audit-r2`). Owner answered "yes" to all five recommendations, so Phase 2 (L8 to L11) is built. Bar for this go-round: 8 of 10.

One commit per fix, test first. "Red" is a failing run with the fault present; "green" is the same check passing. Playwright runs went through the shared lock, desktop and mobile projects, explicit spec paths, `--retries=0`.

## Evidence key

| Run | What | Build |
|---|---|---|
| Jest | CRA jest, `src/lib/__tests__` | the tree at that commit |
| Red run A | L1 specs, then L2 to L7 and `lodgingSpendGuard` | `dist` built from preview before any fix |
| Red run B | L8 and L9 specs (16 of 16 failed) | same baseline `dist` |
| Red run C | L10 and L11 specs (10 of 10 failed) | same baseline `dist` |
| Green | all new specs + regression set | `dist` rebuilt at HEAD |

Red run A: L1 typed-stay test failed on desktop and mobile (the second L1 test, "no typed stay", passed, as it should). L2 to L7 specs: 18 failed, 3 passed (the two L5 "group trip keeps its group words" specs and the L4 mobile Next-step spec, which are checks that nothing else changed or that are too weak on mobile at baseline).

## Phase 1

| # | Commit | Before (numbers) | Change | After | Red-proof |
|---|---|---|---|---|---|
| L1 | 8fa2d8f88 | typed $3,200 + chosen $2,180 shows $5,380 and "$580 over" | `lodgingCommitted` returns 0 when the budget holds the `trip-stay` row (the row carries `category`, so the old label check missed it) | $3,200, no "over", no $580; no typed stay still counts the listing once ($2,180) | jest: 2 failed before (2180 / 5880), green after; Playwright red run A |
| L2 | cf20cbd36 | booked stage showed the stale $2,180 | `stayTotals` (`lodgingIntel.js`): total, `each` via `perHeadOf`, per night. Panel "The stay's cost" | $3,200 for the stay, $400 each (8 people), $1,067 a night (3 nights) | Playwright red run A (selectors absent); jest helper tests |
| L3 | cd45ed866 | rented-house note told 8 guests "give them the code CONF-12345", "$727 a night", "that that rate" | rental branch of `draftLodgingNote`: "We're staying at X", the typed share; `rateNoun` fixed | no host code, no whole-house rate, no "that that" | jest: 4 failed before, green after |
| L4 | 0b2561158 | "8 of 8 haven't booked a room" for a house | `isHostBookedRental`; count is beds (`roomPlan.unplaced`); Calendar "Group rate ends" and the raise skipped | no room-block words; count follows Draw lots | jest red-proof: src reverted, 5 of 6 failed |
| L5 | 530861bb6 | couple booked stage: group sales desk, final headcount, who's booked a room, what the group gets told, "Group rate ends" | one predicate, `isPairTrip`, hides or rewords each | none of those words on a couple's booked stage; group trip unchanged | spec asserts group words stay on a group trip (that half is a pass at baseline by design) |
| L6 | b9f2a670c | hero "No town yet" and the cockpit asked "Name the town" after "to Charleston" was typed; finder exits reloaded the page | `venueFor` also reads `cityHeard`; the venue field opens in place with focus and halo (`focusLanding.landOn`), "The rest of the plan" re-enters the shell without reload or splash | town shown, not asked; exits stay in session | jest: reason `no-town` with `cityHeard` cleared |
| L7 | e6d760f34, c56f49b66 | first lodging step dated before creation day; "The date is close" at 178 days; typed money dates not on the Calendar | cap lead at the creation runway in `playbookChecklist` (the one generator; the reconcile refreshes from it, so it cannot undo the cap); "close" = compressed or rush level = under 60% of the type's usual lead; `planCalendar` adds `moneyDatesFor` rows and the rate deadline | no step before today; Calendar lists refund, payment, headcount, rate ends | jest twin (dates removed -> none); Playwright red run A |

L7 note: the first cut capped leads in `eventFromSentence`, and the Playwright run showed the checklist reconcile restoring the early leads. The cap moved into `playbookChecklist`, with a jest test that runs the reconcile.

## Phase 2

| # | Commit | Change | Red-proof |
|---|---|---|---|
| L8 | e0b8dc2b6, c56f49b66 | Bachelor, Bachelorette, Reunion: a typed town counts as "yes, people travel"; with no town the create page's Travel row reads "Is anyone traveling in?" (unanswered, not "Local event"); the stay page asks it instead of "Not a destination event"; yes opens the cockpit, no keeps the plan local and says so. One mechanism: the plan's `isDestination`, written through the existing travel row (`fIsDestination`) | jest: typed town failed (undefined) before; Playwright red run B |
| L9 | 746500520 | `stayTotals` also returns the typed `deposit` and `payBy`; fields "Deposit each person puts down" and "Each person's share is due by"; the share is `stayTotals.each` (`perHead.js`), not recomputed; line in the guest note of a rented house; page line: "You collect these yourself, through your own payment app. This app does not take or track payments." No payment control, no payment-service names or links | jest: 4 of 5 failed with src reverted |
| L10 | 54b1ea327 | `occasionRequest.js`; typed occasion, request wording, caveat "A request, not guaranteed. The front desk decides.", copy through `copyToClipboard` (`src/lib/clipboard.js`); open for two people, folded on a group trip; nothing is sent | jest blank-note twin; Playwright red run C |
| L11 | bf291c1b3 | `lodgingArrival.js`: check-in, check-out, address, arrival notes (typed only); host contact is the stay's existing contact; the address fills the plan's place (`venueAddress`) only when the host has none, and clearing takes back only what it wrote; all ride in the guest note | jest blank twin; clear-address Playwright twin; Playwright red run C |

## Round 2 additions (L12)

| Finding | Commit | Result |
|---|---|---|
| N2 guest invite shows the host's code and the whole-house rate | b1151ee72 | `inviteStayLine` is the one stay line a guest reads: a rented house shows the place and typed address only; a room block keeps rate, code, cutoff. jest red (function absent) then green |
| N2 "WHERE: At home" for a trip | b1151ee72 | `venueFor` says "At home in" only when the plan is not a destination. jest red (seed with `venueKind: home`) then green |
| N4 Bookings says "Add it under Where you're going" after the stay is saved | b1151ee72 | `tripBookingLines` read `event.lodging` as a list; it is an object. vitest red (2 failed) then green |
| "twoOfYou reads guestCount but the saved field is guestEstimate" | b1151ee72 | `isPairTrip` reads either |
| N5 phone: the hero row that opens lodging sits under the tab dock at 390x844 | not fixed | Needs the live phone layout driven; the dock reserve variable exists (`--neu-dock-reserve`) but I did not trace why the row sits outside the scroller's extent. Open |
| Round 2 d: destination toggle after creation for these three types | not built | L8 asks at creation and on the stay page. A visible place in the default shell to change it later does not exist; adding one is a design choice. Owner question |
| Round 2 e: honeymoon and team retreat are not occasions; "Honeymoon in Maui" with Couples Trip says "Not a destination event" | not fixed | L6 (cityHeard) and L8 do not cover it: "Maui" is not heard as a town at all (`cityHeard` null) and Couples Trip is not one of the three types L8 asks. Open |

## Reconciliation with the unmerged trip branches

The coordinator's first message called `origin/neu-stay-trip` unmerged; the later correction says it is already on preview in a newer implementation, and merging it would regress preview. I tried the merge on a temp branch first: one conflict, the inline "plan for two" test, which my L5 had already replaced with the shared predicate. I dropped that merge (it never left my machine); nothing from `neu-stay-trip` is on this branch.

| Source | Finding | Read from | Verdict |
|---|---|---|---|
| `neu-stay-trip` 330d472b5, 9754eb2a9 | "Your stay" / "We're staying at", and the planned-stay paragraph for two | preview `LodgingCockpit.jsx` already carries `tripSaid` and `twoOfYou` | already on preview; this branch keeps it. My L5 does NOT add a second predicate: the cockpit's one two-person test is `isPairTrip` (`lodgingIntel`), and the booked-stage strings that bypassed the old rule now read it |
| `neu-trips` 4cd2b0f80, acfc6e0ca, tests `aTripIsNotAParty`, `aCouplesTripAbroadAsksOnce` | trip checklist and The Day wording; couples abroad asks once | `git cherry` marks 4cd2b0f80 and 4666b8b6c as present on this base; both test files exist and pass here (15 tests) | already present; no cherry-pick needed. The roll-back commit `3e2cebb39` ("roll back to the last build that loaded") is in my base's history and removed audit docs and a test, not this code |
| `neu-trip-budget` | `tripBudget.js` | L1/L2 read the `trip-stay` row it writes | reused, nothing added |

## Reuse

`perHead.js perHeadOf` (L2 share; L9 reuses `stayTotals.each`), `tripBudget.js withTripRow` (the `trip-stay` row L1 reads), `roomPlan.js unplaced/roomPlanOf` (L4 count), `moneyDates.js moneyDatesFor` (L7 Calendar), `focusLanding.js landOn` (L6), `clipboard.js copyToClipboard` (L10), `clock.js clock12` (L11), `venueFor` (L6, L11, invite). New files: `destinationAsk.js`, `occasionRequest.js`, `lodgingArrival.js` (each one purpose, none duplicates math).

## Not verified

- The per-commit Playwright greens for L2 to L11 were not run one commit at a time; the green is one run at HEAD. Per-commit evidence is jest.
- The guest invite page itself was not driven in a browser; L12 is jest/vitest only.
- Hero "Where it happens" is a row that reads "handled"; it does not print the address, so L11's hero claim rests on `venueAddress` being written and `venueFor` reading it (jest), not on a printed street.
- Not driven: signed-in saves, a real co-host session, soft keyboard, a real device rotation.
- `src/__tests__/venueSourceProof.test.js` fails on `TripBookings.jsx` raw venue reads (baseline 0). The file is not touched by my venue changes; I did not run the suite on a clean preview, so "pre-existing" is not proven.
- The synctest bundle (`dist-synctest`) was rebuilt at HEAD for `lodgingReachesTheAccount`.

## Failing names against the known live list

Final green at the last build (all L1 to L11 specs, `lodgingReachesTheAccount`, `groupMoneyA`, `theDesktopNextStep`, desktop and mobile, 75 expected, 3 skipped, 2 unexpected). The two unexpected are NOT mine, proved by running the same specs on an unmodified `origin/neu-preview` build: both failed there identically.

- `groupMoneyA` "RK4 rain on the day" (mobile, 30 s timeout): fails on preview too.
- `theDesktopNextStep` "the sidebar at 1440x900 is the board's" ("at the foot of the card"): fails on preview too (the known `theDesktopNextStep` failure on the live list).

The wider regression run before the last two fixes (413 expected, 14 skipped, 10 unexpected) failed only on: the same two, plus `theHostChoosesTheInvite` x8 ("her message replaces" and "an empty message falls back", both projects, both signed and unsigned variants), all on the known live list. `lodgingReachesTheAccount` crashed ("This screen stopped working") because L6 put a `useState` below the cockpit's early returns; fixed in 9792cba13, then passing.

Jest sweep (`lodging|hostSpending|aTownAnswers|aTripIsNot|aCouplesTrip|planCalendar|calendar|travelPlan|surfaceRegistry|venue|doItForMe|playbook|eventFromSentence|checklistReconcile`): 29 suites failed with my changes, 26 on unmodified preview. The other 3 were mine and are fixed in 476dde76b: the L7 lead cap ran for every event and broke "a late plan still shows the steps it never had time for", "a tight timeline is not a late host", and the structural test that reads `playbookChecklist`'s source. The cap now applies to trips only (`isDestination === true`) and sits inside the exported generator. After that the three suites and `lodgingDatesAreHonest` pass (65 tests). The 26 that fail on preview too were not investigated.

Trade-off recorded: the L7 cap is trips only. A late non-trip plan still opens with steps dated before the day it was made, by existing design.

## Owner questions still open

- Where should the destination toggle live after creation for Bachelor, Bachelorette and Reunion (the old shell has one in the Space sheet)?
- Honeymoon and team retreat as occasions; "Maui" as a destination for a couples trip.
- Licensed lodging lookup: not built (owner: no). Co-host sync: not built (ask real groups first). Co-host guard for `lodging` and `moneyDates` (round 2 section 4) is untouched.
