# Lodging fixes for couples and groups: independent score

December 15, 2026. Scorer is not the builder. Branch `origin/neu-lodging-fixes` (`f0c1f40d8`, 15 commits, L1 to L12b), tested as a MERGE onto current `origin/neu-preview` (`a4fa372ad`, which is ahead of the branch base `0f7849681` by the "lip only" commit). Bar this go-round: 8.0 ships; gap to 10+ recorded, not chased; safety, correctness, dead controls and false claims still must be fixed.

## Score: 7.3 / 10. Does not clear 8.0.

The money, dates, guest-note and per-person work is real and I reproduced each defect on live and the fix on the branch. Three things hold it under the bar: a couple's guest invite still prints the host's booking code and nightly rate (a correctness and safety miss in the exact finding the builder said was fixed), a rented house still shows room-block words and "Group rate ends" in places the record says were dropped, and the destination answer "No" does not stick. Each is a small fix.

| Item | Result |
|---|---|
| Merge conflicts | One, `docs/audits/INDEX.md` (two rows added at the same spot, kept both). Product code merged clean. |
| Merge build | `AUTH_BYPASS=false npm run e2e:build` passed at the merge; preview built the same way. |
| Playwright, 28 specs x desktop and mobile | Merge: 230 passed, 6 skipped, 12 failed. Clean preview, same specs that exist there: 180 passed, 6 skipped, 12 failed. The 12 failing names are identical on both (below). All L1 to L11 specs, `lodgingSpendGuard`, `lodgingCockpit`, `lodgingReachesTheAccount`, `lodgingWearsTheAppFrame`, `moneyBoards`, `theBudget*`, calendar, `tripBookings`, Next step specs passed at the merge. |
| Jest, whole suite | Merge 26 failed suites / 38 failed tests; preview 26 / 37. Same 26 suites. **One new red test on the branch:** `heroComposition` "KEEPS the slip fact" (it source-pins `compressed: !!(compression && compression.headline)`, which L7 replaced with `dateIsClose(compression)`). The builder's "26 of 29 also fail on preview" holds as a suite count but hides this test. Their own pattern matched their worktree path (`lodging-fixes`), so they ran everything. |

Failing Playwright names at the merge against the known live list: `theHostChoosesTheInvite` x8 (replaces/empty-message variants, both projects), `moneyHasOneOwner` x2, `theDesktopNextStep` sidebar (desktop), `groupMoneyA` "RK4 rain on the day" (mobile). All known. Builder's claim that `groupMoneyA` RK4 and the `theDesktopNextStep` sidebar fail identically on preview: confirmed on my preview build. Not run (outside my spec set): `noSmallCapitalsOnTheBoard`, `typeParity`, `neuOpensAndAnswer`, `theStoreHeaderAndTheCart`, `theDepthLookIsAccessible`, `theNavigationPackage`, `theSweepHoldsTheShell`, `theNewShellKeepsEveryFeature`, `everySheetKeepsTheCohesionRules`, `nothingIsUnreadableInLight`, `nothingIsLostToTheAccountRefresh`. Venue source guard `venueSourceProof` fails on preview too (builder's "not proven pre-existing" is now proven).

## How I tested

Seeds came from the audit's own driver (`zzLodgingAudit`, run unchanged against both builds, clock pinned to December 14, 2026): couple "Anniversary trip to Charleston June 10-14 for 2", budget $3,000, stay $1,480; group "Girls trip to Nashville March 6-9 for 8", budget $4,800, stay $3,200, chosen listing $2,180. Both were created through the UI, the stay was pasted, picked and saved through the UI. The probes then reuse the two events that run produced. Sizes 1440x900, 1180x820, 820x1180 and 390x844 on the branch, 1440x900 and 390x844 on live. Probes: `hostv2/review-artifacts/lodging-fixes-score/` (`zzLodgingProbe.spec.mjs`, `probes2.mjs`, `t6b.mjs`, results in `data/` and `probes2-merge.json`).

## Each claimed fix: defect on live, then the branch

| Audit defect | Live (reproduced) | Branch | Verdict |
|---|---|---|---|
| Money counts the stay twice | $5,380 expected, "$580 over your $4,800 budget", Lodging $2,180 plus The stay $3,200 | $3,200, "$1,600 left of your $4,800 budget", one line. Couple $1,480 / $1,520 left on both. | Fixed. Opened both money crops. |
| One lodging total on the booked stage | stale $2,180 | $3,200 for the stay, $400 each (8 people), $1,067 a night (3 nights); couple $1,480, $740 each, $370 a night (4 nights). Matches the seed. | Fixed |
| Guest note leaks code and whole-house rate as per-night | "The rate is $727 a night, give them the code CONF-12345", "that that rate", host desk phone | Rental: "We're staying at ... Each person's share is about $400 (the stay is $3,200 for 8)". No code, $727 or phone. | Fixed |
| Guest invite leaks code | `CONF-12345` and `$727` on the invite (group) and the code (couple) | **Group rental: fixed. Couple hotel: still prints "Inn of the Turquoise Bear · $212/night · code CONF-12345".** Group block keeps rate and code by design. | **Half fixed. Leak remains** |
| "8 of 8 haven't booked a room" for a house | "8 of 8 still need a room before the rate ends" | Block removed for a rental | Fixed |
| Typed money dates never on the Calendar | none | Refund Feb 1, payment Jan 15 and rate end on the Calendar | Fixed |
| First steps dated in the past; "The date is close" at 178 days | Checklist opened with Jul 9 (group) and Dec 12 (couple); "The date is close" on both | Every early step dated Dec 14; no "close" line | Fixed, but see item 6 |
| Typed town asked again; finder exits reload | "Name the town" after the town was typed; reload | Not asked; Add-the-venue and back-to-plan keep the session (a `window` marker survived both; no splash) | Fixed |
| Bachelor/Bachelorette/Reunion "Not a destination event" | all three dead-ended on live | With a town at creation: trip, cockpit opens (Nashville, Austin, Asheville). With no town: "Is anyone traveling in?" on the stay page. | Fixed at creation; see items 4, 5 |
| Couples see group-sales words | block, desk, headcount | Hidden on a couple's booked stage ("the refund window and the next payment", "Front desk", "Rate ends") | Fixed |
| Bookings contradicts stay screen | (`tripBookings` spec) | spec passes | Fixed |

## Attack results (branch)

- **No injection.** Address `12 Elm <script>window.__xss=1</script> "Q" 'a' & <img src=x onerror=...> emoji`: shown as literal text in the cockpit summary, the guest note, and the guest invite (`?rsvp=`); zero script or img elements, `window.__xss` never set. Same for arrival notes and the occasion line with `<b>`, `<script>`, quotes, apostrophe, emoji, and a 1,156-character line (no horizontal overflow). Copying the occasion text made no network request.
- **No payment surface.** No button or link with pay, charge, collect, send, request, invoice or checkout in either seed, neu or plain look. One service-name regex hit was "Squaremouth" (travel-insurance source, already on live). The only "pay" words are the typed-fields copy and "You collect these yourself, through your own payment app. This app does not take or track payments."
- **Share math:** 8 guests $400; 7 guests $457 (3,200/7); 1 guest "$3,200 each · 1 person" and a note "Each person's share is about $3,200 (the stay is $3,200 for 1)"; 0 guests no share line and no crash; no typed total, no panel and a note with no money; blank rate on the couple no NaN.
- **Deposit and pay-by are not checked.** A $900 deposit on a $400 share is accepted and goes into the guest note ("A $900 deposit is due."). `-5` becomes $5, `1e3` becomes $13, `$1,000.50` prints "$1,000.5" in the note. A pay-by of December 1 (past) shows "due December 1" and goes into the note with no warning.
- **Destination question for all three types:** no town asks once; yes opens the cockpit. **"No" does not stick**: after "No, it stays local" the saved `isDestination` is gone, and reopening asks again (the "Everyone is local." screen is only reachable if the value is forced). There is no control in the cockpit to switch back after "yes" (L12d, disclosed). A plan that already has a typed town but no saved answer (any plan made before this change) is still asked "Is anyone traveling in?", against the ruling to skip when a city was typed.
- **Rotation 1180x820 to 820x1180 and back** on deposit, pay-by, check-in, occasion, address, arrival notes: typed text kept, focus kept, field in view, no horizontal overflow, no clipping, in all 18 turns. This was a viewport resize, not a physical rotation.
- **Looks:** 32 combinations (4 sizes x light/dark scheme x neu/plain x two seeds), 7 new fields each: no overflow, no field under 44px, no new-panel text under 4.5:1. Caveat: in the neu look the scheme switch did not change the page (it renders dark), so neu light was not measured; plain light and dark were.

## Where the record is wrong or incomplete

1. **Couple invite leak (must fix).** `inviteStayLine` treats every non-rental as a room block, so a couple's hotel prints the host's confirmation code and nightly rate to the guest page. For two people there is no block.
2. **A rented house still reads as a block.** The record says room-block words were dropped and the Calendar "Group rate ends" skipped. On the rental seed the booked stage still shows "A block is a phone call, not a checkout", "Group sales contact", "Find their group sales desk", "Final headcount due", "IF THE FIRST ONE FILLS ... what the group gets told", and the Calendar has "Group rate ends" on Jan 20 (`planCalendar` has no rental check; only the hero raise was gated).
3. **Deposit and date inputs take anything** and the result is written into a message to guests.
4. **"No" is not persisted** and a typed town on an existing plan is still asked.
5. **Late steps pile on one day.** The cap puts 9 group steps (7 couple) all on December 14, "+9 more" on the Calendar. Honest, but not a plan.
6. **New red jest test** `heroComposition` (stale source pin), see above.
7. Seen, not on the builder's list: the booked stage still says "The venue address isn't set yet. Rooms booked now can be an hour away" after the stay is booked; the listing title ("House in Nashville · ★4.86 · 4 bedrooms · 6 beds · 3 baths") is used as the place name in the guest note, Calendar labels and invite; the address prints twice on the invite (Where and Stay); on the booked stage the "Who to call" phone box rendered tall at 1440 (opened the crop; I did not compare it to live).
8. **Not built, disclosed, still true:** L12c, L12d, L12e. "Couples trip to Maui" still asks "Name the town". The 390x844 hero stay key ("Sort lodging") is on screen above the tab bar (tabs start y 776); I did not reproduce the lower "Then, in order" row the builder measured at y 1158. "Honeymoon in Maui" and "Team retreat in Austin" did not get past "Put my plan together" in my driver on either build (30 s timeout); cause not found.

## Leaders (brief)

Airbnb's group payment feature has the organizer pay a share and others pay within a window, tracked in the trip, with a per-guest share on the reservation: https://news.airbnb.com/airbnb-makes-group-travel-easy-with-global-launch-of-split-payments/ and https://www.domino.com/content/airbnb-split-payment-group-travel/. Those pages are from 2017 and 2018; I could not confirm the 72-hour window, the 16-person cap or the date rules still apply, so treat current Airbnb split-pay as unverified (the round-2 finding stands). Booking.com orders search by destination, dates and guests, filters by budget, and offers holiday homes for groups; I found no couples-specific lodging flow: https://m.booking.com/articles/booking-holiday-home-tips.en-gb.html, https://business.booking.com/business-travel-hotels/. Properties these leaders share: one total with a per-person share shown beside it, dates that mean something, the host's own confirmation never shown to the people invited, and a different, smaller path for two. This branch now matches the first, second and fourth; it fails the third for couples. My search did not turn up group-trip planner or honeymoon-flow pages; that part of the benchmark is thin.

## Ranked fix list

| # | Fix | Tag |
|---|---|---|
| 1 | Couple (and any non-block) invite: print the place only; keep rate, code and cutoff for a real room block. Test: couple seed, invite text has no `CONF-12345` or `$212`; red-proof by reverting `inviteStayLine`. | (a) |
| 2 | Rental: remove "block", "Group sales", "Final headcount", "Group rate ends" (stay screen and Calendar) when `isHostBookedRental`. Test on the rental seed; red-proof by removing the gate. | (a) |
| 3 | Deposit and pay-by: reject non-numbers, cap at the share or warn when above it, warn on a past date; format cents. Test the five typed cases above. | (a) |
| 4 | Persist "No"; skip the question when a town is on the plan. Test: click No, reload, no question; seeded town, no question. | (a) |
| 5 | Update the `heroComposition` source pin to the new `dateIsClose` call. | (a) |
| 6 | Spread capped steps across the runway instead of one day. | (b) owner: spread or pile |
| 7 | Destination toggle after creation, "Maui" as a town for a couples trip, honeymoon/retreat as occasions (L12d, L12e). | (b) |
| 8 | Whether a couple's stay should show a guest invite at all. | (b) |
| 9 | Ask three or four real groups how they split a house and when they send the share; the typed-only share, deposit and date have no user evidence yet. | (c) |
| 10 | Real iPad turn and the neu light look. | (c) |

## Opened crops

`hostv2/review-artifacts/lodging-fixes-score/`: `live-group-1440-money.png` ($5,380 / $580 over), `branch-group-1440-money.png` ($3,200 / $1,600 left), `branch-group-1440-booked-stage-crop.png`, `branch-group-390-booked-top.png`, `branch-phone-390-hero.png`, `branch-group-1440-hero.png`. I opened these six. Other screenshots from the runs stayed in the scratchpad and were read as extracted text, not looked at.

## Not verified

Real device or physical rotation; the neu look in light; builder specs red against preview (I compared the defects by driving the audit seeds, not by running their specs on live); Playwright names outside my 28-spec set; per-commit greens; signed-in saves; why Honeymoon and Team retreat sentences stall in my driver; the 390x844 row at y 1158; any real Airbnb, Vrbo, Booking.com or hotel page (we do not look listings up, by ruling).

---

# Re-score (December 15, 2026, after the builder's fixes)

Branch `origin/neu-lodging-fixes` at `c91c3cbea` (it now contains current `origin/neu-preview` `27d6499cb` as an ancestor, so the branch is the merge). Built one build at a time after the machine load fell under 8; Playwright through `hostv2/scripts/pwslot.sh` with `PWSLOTS=2 PWWORKERS=2`. Same two seeds as before (audit couple $1,480 stay, group $3,200 stay with a $2,180 chosen listing). Probes and results: `hostv2/review-artifacts/lodging-fixes-score/rescore/`.

## Re-score: 8.0 / 10. Clears the bar, narrowly.

All six of my findings are fixed. I found two new problems: the new validation messages are close to unreadable, and a hotel the host typed off her own confirmation still shows guests the host's code. Neither is a regression of a fixed item, but the first should be fixed before this is called finished.

| # | My earlier finding | Result | Evidence |
|---|---|---|---|
| 1 | Couple invite printed the host's code and $212 | **Fixed** | Couple invite: "STAY Inn of the Turquoise Bear" only (opened the rendered invite). Invite page text for rental and couple has no `CONF-12345`, `$727`, `$212`, deposit or phone. |
| 2 | Rented house read as a room block | **Fixed** | Rental booked stage: zero hits for block, group sales, headcount, group rate, "what the group gets told". It now says "Keep the host's number", "Rentals get taken", "everyone has a bed". Calendar: "Booking deadline" replaces "Group rate ends" (`calendarItems`). |
| 3 | Deposit and pay-by took anything | **Fixed, with a new problem (N1)** | See the table below. |
| 4 | "No" not persisted; typed town asked | **Fixed** | Click No: saved `false`; stays `false` after reload and after reopening the stay page ("Everyone is local."); a second event is still asked; "Someone is traveling in" after No saves `true`. Reunion with "Asheville" and Bachelorette with "Austin" and no saved answer: saved as yes, not asked. |
| 5 | Early steps piled on one day | **Fixed** | Group, 82 days: ten capped steps due on days -82 to -68 (Dec 14 to 28), one or two a day, authored order kept (non-decreasing). Couple, 178 days: seven steps over -178 to -164. 20 days: spread over 20 to 10 days out. 3-day runway: spread over 3 days (9, 9, 1). 0-day runway: all on the event day. No step ever falls after the event date. Past event date: leads are left uncapped (dated far in the past); the plan is already over. Late non-trip plan: still uncapped by design, disclosed. |
| 6 | `heroComposition` red test | **Fixed, and the builder's reading is true** | On live, "The date is close" printed at 178 days (I reproduced that on the first pass), so the old `!!(compression && compression.headline)` pin did pin the false behavior. The new pin is `compressed: dateIsClose(compression)`, a source-text pin like the old one, but `dateIsClose` has behavior tests (`lodgingDatesAreHonest`: 178 days false, 7 days true) and I confirmed the full jest result below. Not weaker than needed. |

### Deposit and pay-by, typed into the live field (stored value read back from localStorage)

| Typed | Stored | What the host sees |
|---|---|---|
| `250` | 250 | "$250 deposit each" |
| `-5`, `1e3`, `.5`, `1,00`, `150.456`, `Venmo $150 please` | not saved (previous value stays) | "Type the amount in dollars, like 250 or 250.50." |
| `0` | not saved | "Type an amount above zero." |
| `1,000` | 1000 | Saved; warning "more than each person's share ($400)" |
| `900` or `$900` (on a $400 share) | 900 | Saved; warning above; the guest note then says "A $900 deposit is due." |
| `3201` (more than the stay) | not saved | "more than the whole stay ($3,200)" |
| `$ 150`, `  150  ` | 150 | Saved |
| empty | cleared | Line gone |
| Pay-by 2026-12-01 or yesterday | not saved, field cleared | "That date has passed. Pick a day from today on." |
| Pay-by today, tomorrow, 2031 | saved | Note: "share in by Tuesday, December 15." |
| Pay-by `2027-02-31` forced past the date input | not saved | field empty |

The stored value always matches the line the cockpit and the guest note print. One wart: after a refusal the field keeps the refused text while the previous good value is still stored and printed (the error is shown beside it). The guest note prints the stored value, so there is no mismatch in what guests read.

### Guest-facing surfaces (the guest-surface scan ran the real draft functions: invite text, guest brief, guest update, helper brief, recap, trip details, lodging note, getting-here note, thank-you, RSVP chase, day-before; plus the invite page)

| Trip | Host-only values on a guest surface |
|---|---|
| Rented house (airbnb link) | none. Invite and text print the place only; the lodging note carries the share, the typed deposit and pay-by (the owner's ruling) and no code or rate. |
| Couple (type), and a group of 2 | none. Invite and note: the place only. |
| Hotel the host told us is a block | rate, code and book-by on the invite, the invite text ("Staying at ... · code ...") and the lodging note. This is the builder's open owner question: guests book with that code. |
| Group hotel typed off the host's own confirmation (`from` "typed off the confirmation", 8 guests, no block answer) | **still prints "$727/night group rate · code CONF-12345 · book by January 20"** (N2 below). |

The family-plan and helper-link pages show "The plan didn't load" and "This link isn't live anymore" without the server; I could not drive them. Jest reads of the helper brief and recap are clean. Note: my seed gave the desk phone and the host phone the same digits in the jest scan, so a host-phone leak cannot be separated from the hotel desk number there; the invite-page probe used different numbers (host 555-0199, desk 555-0142) and neither appeared.

### Regression by names against clean preview

Playwright, 29 specs (the earlier 28 plus `nothingIsLostToTheAccountRefresh`), desktop and mobile: branch 237 passed, 6 skipped, 14 failed; clean preview `27d6499cb` 187 passed, 6 skipped, 14 failed. The failing (file, title, project) sets are identical: `theHostChoosesTheInvite` x8, `moneyHasOneOwner` x2, `theDesktopNextStep` sidebar, `groupMoneyA` RK4 (mobile), `nothingIsLostToTheAccountRefresh` "Put this back" and "Replace matching events" (desktop). All are on the known live list. The new specs (L7 Dates, R2 rental, R3 typed money, R4 travel answer, both projects) passed: 16 of 16. Jest, whole suite: branch 26 failed suites / 37 failed tests; preview 26 / 37; same suites, same test names (`heroComposition` now matches preview). I did not run the other known-live names (`typeParity`, `noSmallCapitalsOnTheBoard` and the rest).

## New problems

- **N1. The new validation messages are nearly unreadable.** "That is more than each person's share ($400)..." and "That date has passed..." are 11px grey text on an amber chip: measured 2.19:1 in the neu look and 1.32:1 in the plain look, light and dark. The screenshot shows it. The errors are the point of the feature; they need to clear 4.5:1. (a) Code with a contrast check, red-proofed by reverting the color.
- **N2. A hotel typed off the host's own confirmation still shows guests the host's code and rate.** `guestsBookTheBlock` cannot tell a block from a confirmation, because the app records the field as "Booking code" for both. Builder's open question; I rank it as the owner decision (b): add one question ("Did you set up a block guests book into?") and gate on it.
- N3 (carried, not new). The booked stage still says "The venue address isn't set yet. Rooms booked now can be an hour away" after the stay is booked.
- N4. Account sign-in refresh: the fix reseeds the shell's start-up copy before it mounts; I did not drive a real sign-in, so whether a refresh can overwrite the saved "No" is not tested. `nothingIsLostToTheAccountRefresh` fails identically on preview, so it does not speak to this.

## Opened in the re-score

`hostv2/review-artifacts/lodging-fixes-score/rescore/re-couple-invite.png` (couple invite: place only) and `re-group-deposit.png` (warning chip and the passed-date message, low contrast). I opened both. The scan and probe outputs were read as text.

## Not verified

Real sign-in refresh; family-plan and helper-link pages (need the server); a real device or rotation (this pass re-ran no rotation, because the new fields are unchanged since the first pass); neu light look; the other known-live failing names; builder specs red-proofed against live (I compared defects by driving the seeds on both builds in the first pass, and did not re-run the fixes against reverted code this pass).
