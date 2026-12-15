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


## After the independent score (12/15/2026, 7.3 of 10)

Merged current `origin/neu-preview` first (one conflict, `docs/audits/INDEX.md`, both rows kept). One commit per defect, jest or Playwright test written first and watched failing.

| # | Defect | Before | After | Red then green |
|---|---|---|---|---|
| 1 | A couple's guest invite printed the host's booking code and nightly rate | "Inn of the Turquoise Bear · $212/night · code CONF-12345" | Place and address only. One gate, `guestsBookTheBlock` (not a rented house, not a stay for two), now governs `inviteStayLine`, the invite text's "Staying at ... code" line (`tripLines`, a second leak found by reading every builder of the same field), and the where-to-stay note (`draftLodgingNote`: no rate, code, book-by or host phone unless the guests book a real block) | `noHostOnlyValueReachesAGuest.test.js`: 6 of 8 failed with the source reverted, 8 of 8 pass |
| 2 | A rented house still read as a room block. My record said these words were dropped; that was wrong, only the hero raise and the count were gated | "A block is a phone call", "Group sales contact", "Find their group sales desk", "Final headcount due", "what the group gets told instead of nothing", Calendar "Group rate ends" | Host name and phone, no search link, "Rentals get taken", no headcount date (stay screen and Calendar), "Booking deadline" in place of "Group rate ends". Uses the existing `isHostBookedRental`; no new predicate for this | `aRentedHouseIsNotARoomBlock.test.js` red then green; `lodgingFixesR2RentalIsAHouse.spec.mjs`: rental test failed on the old build, passes now; the group-hotel control passes on both |
| 3 | Deposit and pay-by took anything | $900 on a $400 share saved; `-5` became $5; `1e3` became $13; a past pay-by accepted; "$1,000.5" in the note | `checkTypedDeposit`: digits and one decimal point, optional $ and commas, refused if more than the whole stay, saved with a warning if more than one share. `checkPayBy`: a past day is refused. Notes print cents with two places. A saved deposit above the stay is not repeated to guests | `typedStayMoneyIsChecked.test.js` (23 tests); `lodgingFixesR3TypedMoney.spec.mjs` failed on the old build (4 of 4), passes now |
| 4 | "No, it stays local" did not stick; a plan with a typed town was still asked | saved answer gone after the click | Cause found with the write log: the shell's start-up copy of the events (`CUSTOM_EVENTS_AT_LOAD`) overwrote the answer when the stay page handed over to the shell (`hostshell:customs-state` write right after `lodging:patch`). `__ngwEnterShell` now refreshes that copy from the store first. The same defect would have lost any stay-page edit made before the L6 "back to the plan" exit; that is fixed by the same change. A plan with a town and no saved answer is saved as yes, never overriding a saved no | `lodgingFixesR4TravelAnswer.spec.mjs` failed on the old build (4 of 4), passes now; L6 and L8 specs pass |
| 5 | Early steps piled on one day | 9 group steps and 7 couple steps all December 14 | Steps that did not fit are spread over the first days (at most 14), in authored order, never past the earliest step that did fit | `lodgingDatesAreHonest.test.js` "spread" tests red then green; the no-past-dates tests still pass |
| 6 | `heroComposition` "KEEPS the slip fact" | red | The old assertion pinned `compressed: !!(compression && compression.headline)`, which was the false behavior (any headline said "The date is close"), so the pin now reads `dateIsClose(compression)`. The slip fact is still asserted | passes. One other `heroComposition` test ("inline time picker wears ▸") fails on preview too |

**Jest, which of the earlier 26 failed suites are mine.** Of the 29 failing suites in my first sweep, 3 were mine (the L7 cap ran for every event; fixed in 476dde76b) and 26 are on clean preview too (checked by running those 26 files on an unmodified preview worktree; the scorer found the same 26 and one more, the pin above, which I have now fixed).

**L12c, the 390x844 hero row at y 1158.** Not reproduced as a defect. At 390x844 the dock starts at y 776. The rows I found past y 844 ("Where everyone stays", y 1119) sit inside a collapsed slide panel (height 0, overflow hidden): not visible, not tappable. The app's own scroller has 56 px to scroll (900 against 844). The visible lodging key sits above the dock, as the scorer found. I do not know which row the round-2 audit measured; if it was one of these, it was measuring a hidden element. No touch-tap check added; no inset change made.

**Corrections to the earlier record.** (a) "Room-block words dropped for a rental" was only true of the count and the hero raise; fixed in item 2. (b) "The guest invite leak is fixed" was true only for a rented house; fixed for every type in item 1. (c) "L6's in-session exit is verified" missed that the shell overwrote stay-page edits; fixed in item 4. (d) The invite is verified by jest only, not in a browser.

**Assumption to confirm.** A real group room block (a hotel, three or more people) still gives guests the group rate, the code and the book-by date, because the guests book those rooms with that code. The brief said no host-only value on any guest surface for any trip type; I read "booking code" as the host's own confirmation, and kept the block's code where guests need it. If the block code should never be shown either, `guestsBookTheBlock` is the one line to change.

## After the re-score (12/15/2026, 8.0 of 10)

| # | Defect | Change | Red then green |
|---|---|---|---|
| N1 | The deposit and pay-by messages were 11px grey on an amber chip (2.19:1 neu, 1.32:1 plain): a `lc-note` class's grey beat the amber chip's own ink | A message class that takes the existing `--honey` ground and `--on-honey` ink (7.65:1 in both themes) at 12px; no new color. A refused entry now goes back to the value still saved and the line says which: "Still using $250." / "Still using January 15." | `lodgingFixesR5MessageContrast.spec.mjs` measures computed colors (the ancestors' backgrounds composited) in plain light, plain dark, neu light and neu dark: 4 of 4 failed on the old build, 4 of 4 pass. `lodgingFixesR3TypedMoney.spec.mjs` revert test red then green |
| N2 | A hotel typed off the host's own confirmation still showed guests "$727/night group rate · code CONF-12345 · book by January 20" | New plain yes/no on the stay form, "Is this a group room block guests book with?", default No, stored as `lodging.groupBlock`. `guestsBookTheBlock` reads it: with no answer or No, guests see the place and address only (invite, invite text, where-to-stay note). A rented house and a couple are unchanged and never a block, even if Yes is clicked. The place-only note keeps the backup places. Jest seeds of earlier block tests now carry `groupBlock: true` | `noHostOnlyValueReachesAGuest.test.js` (unanswered and No fail with the gate reverted); `lodgingFixesR6GroupBlock.spec.mjs`: unanswered note has no code or rate, Yes adds them, a reload keeps Yes |
| venue | "The venue address isn't set yet. Rooms booked now can be an hour away" after the stay is booked | One condition: shown only before the stay is booked (`stage !== 'booked'`) | R6 third test red then green; `lodgingSpendGuard` still passes |

**Assumption, with the undo line.** I read "the app cannot tell a block code from a confirmation code" as: no answer means do not show it. A host who already answered the old decision "A room block I guarantee fills" is still treated as unanswered here; she is asked the new yes/no on the stay form. To flip the default back, change `lo.groupBlock === true` to `lo.groupBlock !== false` in `guestsBookTheBlock` (`src/lib/lodgingIntel.js`); an unanswered hotel then shows its block terms again and only an explicit No hides them.

**Guest-facing surfaces.** Read by searching every reader of `lodging.code`, `rate`, `deadline`, `contact` and `depositEach`: the guest invite (`inviteStayLine`), the invite text (`tripLines`) and the where-to-stay note (`draftLodgingNote`) are the only guest-facing builders. The shared plan, the helper link and the recap read none of those fields. Verified by search and jest, not by driving each page in a browser.

**Checks.** Jest full suite: 26 failing suites, all on clean preview's list. Playwright (desktop and mobile, `PWSLOTS=2 PWWORKERS=2`): all L1 to L11 specs, R2 to R6, `lodgingCockpit`, `lodgingSpendGuard`, `tripBookings` and `lodgingReachesTheAccount` pass. I did not re-run the scorer's 14 known-red names (`theHostChoosesTheInvite`, `moneyHasOneOwner`, `theDesktopNextStep` sidebar, `groupMoneyA` RK4, `nothingIsLostToTheAccountRefresh`); none of those specs touch these changes.
