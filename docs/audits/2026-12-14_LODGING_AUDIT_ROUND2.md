# Lodging for couples and groups: audit round 2

Date: December 14, 2026. Independent audit, read-only on product code. Branch `neu-lodging-audit-r2`, built from `origin/neu-preview` (`0f7849681`). Round 1: `docs/audits/2026-12-14_LODGING_COUPLES_AND_GROUPS_AUDIT.md` on `origin/neu-lodging-audit`. The owner's words: "identify whats missing from the lodging for group and couple trips. The workflows for both couples and groups feels off to me."

## Read this first: where this ran

The brief said this was a cloud run with no access to the owner's laptop. It was not. The sandbox was the owner's own Mac (Darwin 24.6.0, arm64, Node v20.20.2, `gh` signed in as the owner), working under `/private/tmp/...`. Cloning, installing, building and pushing all worked, but this pilot does **not** show that a cloud run works. One consequence: port 5233 was already held by another session's `vite preview` (a different audit's build), so the repo config could not start its server. I used a scratch config, `scripts/playwright.r2.config.mjs`, which is the repo config with port 5433. No product file was touched.

## Short answer

Round 1 held on every claim I could reproduce, with three narrowings (below). Round 2 adds five things round 1 did not have:

1. **"Honeymoon" and "Team retreat" are not occasions in the app.** Round 1's "never finished creating" was the app stopping at "Which occasion is it?" with "Nothing matches". It was not a harness failure. A host who types "Honeymoon in Maui" must pick "Couples Trip", and then the town "Maui" is not saved and the lodging screen says "Not a destination event".
2. **The guest invite itself carries the stay line**: house name, "$727/night", the host's booking code "CONF-12345" and "book by January 20", under a "WHERE: At home" line, for a trip to Nashville. That is what a guest sees, driven.
3. **A destination flip exists, but only in two places**, and neither is in the default shell after creation (section 3).
4. **Bookings says the stay is not entered** ("Add it under Where you're going") after the stay was booked and saved.
5. **The two round-1 timeouts have causes**: the phone one is an app defect (measured), the "Share with family" one is a harness problem (the row is inside a collapsed rail group).

neu-stay-trip's two commits are already on preview, so they cannot explain any improvement, and they did not remove the couples' group wording (section 5).

## 1. Which round-1 claims held

Every claim below was re-derived from the seeds (couple: "Anniversary trip to Charleston June 10-14 for 2", budget $3,000, stay total typed $1,480; group: "Girls trip to Nashville March 6-9 for 8", budget $4,800, stay total typed $3,200, one chosen listing $2,180), not read back from the screen. Walks: 12 at 1440x900 and 390x844 in three looks, plus 2 at 1180x820. Data: `hostv2/review-artifacts/lodging-audit-r2/data/walk-*.json`.

| Round-1 claim | Verdict | Evidence |
|---|---|---|
| Money counts a group stay twice ($5,380, "$580 over") | **Confirmed** | All 6 group walks that read Money show $5,380 and "$580 over" (dark, light, plain, 1440, 1180, 390). Expected from the seed: $3,200. Saved event: `budget = [{trip-stay, 3200}]` and one chosen option priced $2,180. The "Expected costs" list prints both "The stay $3,200 Added by you" and "Lodging $2,180". The false "$580 over your budget" also appears on the Who's going screen. Cause read in code: `src/lib/hostSpending.js` line 233 (`lodgingCommitted_`) and line 272 (`Lodging` row) add to the `trip-stay` row from `src/lib/tripBudget.js`. Opened: `group-1440x900-neu-light-13-money.png`. |
| Guest note says "The rate is $727 a night", exposes the host's code | **Confirmed, and wider than round 1 said** | Group note text contains "The rate is $727 a night" and "give them the code" (all 6 group walks; $212 for the couple's hotel). The same figure and the code are on the guest invite itself (section 2, N2). |
| "8 of 8 haven't booked" never updates after Draw lots | **Narrowed** | I did not reproduce the "8 of 8" wording: in count mode the card read "Add the guest list and this tracks who still needs a room." What I did reproduce is that the line does not change after Draw lots (real names route, section 2: "1 of 1 still need a room" before and after). The Next step wording after a pick was not re-captured (my walk reads Next step before the pick). |
| Typed refund and payment dates never reach the Calendar | **Confirmed** | Seeded saved dates: refund 2027-02-01, payment 2027-01-15, rate ends 2027-01-20. Group Calendar rows: Jan 5, Jan 20, Jan 30, Feb 4, Feb 24, Feb 27, Mar 4, Mar 5, Mar 6. Feb 1 and Jan 15 are absent. Jan 20 is present, but I did not read its row text, so I cannot say whether it is the typed rate-ends date or an unrelated checklist step; treat that one date as unresolved. Couple Calendar: no stay dates at all. |
| Bachelor, Bachelorette, Reunion get "Not a destination event" | **Confirmed, with the town and overnight facts** | The created event has `cityHeard: "Nashville"` and `guestsStayOvernight: true` but no `isDestination`, and the cockpit says "Not a destination event." (3 of 3). |
| Couples see group-sales wording | **Confirmed on preview, including neu-stay-trip's commits** | All 6 couple walks (three looks, two sizes) still show "Final headcount due", "Find their group sales desk", "WHO'S BOOKED A ROOM", "WHAT THE GROUP GETS TOLD". New "Your stay: with people · Charleston" wording is present (section 5). |
| The typed town is asked again | **Confirmed** | Hero says "Where it happens · No town yet", then the cockpit asks "Name the town... Use this town" ("Proposed from what you typed... nothing here was guessed"). |
| No occasion field; no check-in/out time, address, door code | **Confirmed** | Booked form controls: quote type, amount, booking code, web address, contact name, phone, email. Opened: `couple-1440x900-plain-dark-08-lodging-booked.png`. |
| No per-person share or deposit on the booked stage | **Not re-driven** | Not re-checked beyond Who pays for what, which defaults to "Everyone covers their own costs" and does not read the stay total. |
| Every screen says "Saved on this device only" | **Narrowed** | `LodgingCockpit.jsx` lines 426-429: the line is device-only when the event is not tied to an account; when signed in it shows the shell's sync words and calls `cloudSaveEvent`. I had no credentials, so I only drove the signed-out state. |

## 2. What round 2 added

- **N1. Honeymoon and team retreat.** The typed sentence stops at "Which occasion is it? Nothing in your words named one". The picker's full list has no Honeymoon and no Retreat; searching "honeymoon" prints "Nothing matches" (opened: `r2type-honey-02-picker-search.png`; list in `data/r2-probe-occasions.json`). The picker does offer "Group Trip" and "Couples Trip". Driving the real picker:
  - Honeymoon in Maui, picked "Couples Trip": `cityHeard` null, `isDestination` unset, rail has "Where you're going" but no Travel door, and the cockpit says "Not a destination event" (`data/r2-type-honey.json`).
  - Team retreat in Austin, picked "Group Trip": `isDestination: true` (basis "travel-language"), cockpit works, "Your stay: with people · Austin, TX".
  - Seeding was not needed.
- **N2. Guest invite.** Driven as a guest on `?rsvp=<code>` with the host's saved event. Group: "WHERE At home / Nashville, TN" then "STAY House in Nashville · 4.86 · 4 bedrooms · 6 beds · 3 baths · $727/night · code CONF-12345 · book by January 20". Couple: "WHERE At home / Charleston", "STAY Inn of the Turquoise Bear · $212/night · code CONF-12345 · book by January 20". Derived from seed: the group's typed total $3,200 over 3 nights is $1,067 a night and $400 each; the invite shows the stale candidate's $727. Opened: `group-1440x900-neu-dark-guest-invite.png`. I did not click any reply control.
- **N3. The real "Yes, I'll list names" route (gap 2).** Driven in the app, group, 1440x900. After "Yes, I'll list names" the host must answer three more questions (plus-ones, kids, reply-by date) before the Guests kit offers "Add names". Typing one name there moved the screen to a per-name view; the room plan then showed "1 room... Alex" and "1 of 1 still need a room", and the same line after Draw lots. Findings: the route works, it is four steps deep for a host who came for a room plan, and a partial list replaces the headcount of 8 with 1. I typed one name, not all eight (the per-name screen took over after the first); the eight-name room plan was seeded in round 1 and is not re-driven here. Opened: `group-1440x900-neu-dark-10-names-after-yes.png`, `r2names-04.png`. Data: `data/r2-names-real.json`.
- **N4. Bookings disagrees with the cockpit.** Group and couple Bookings, after the stay was booked and saved with code CONF-12345: "The stay: Where you're staying. Add it under Where you're going", "Booked so far 0 of 2".
- **N5. The two timeouts (gap 5).**
  - *Phone hero click, 390x844: app defect.* Measured on load: the hero's lodging row is at y 1158 to 1176; the tab dock starts at y 776. The only scroller (`DIV.app`, scrollHeight 975, clientHeight 844) tops out at scrollTop 131, which leaves the row at y 1097 to 1115, still below the dock top. A touch tap at the row's reported position hit nothing (page stayed on Next step). In the walk the row sat at y 807 to 825 under `BUTTON.shell-tab` (neu) or `DIV.content` (plain); the click timed out at 8,000 ms (the Playwright message was truncated in my log, so I did not capture its exact wording). Same result on the `mobile` project. Data: `data/r2-timeouts.json`; opened: `group-390x844-neu-dark-03-after-hero-click.png`.
  - *Share with family, 1440 and 1180: harness problem.* The row exists (`data-side-section="family"`) but its rail group `.srail-g` is `display: none`, so it is not visible; round 1's helper waits for a visible rail row. The row is on the "Your plan" page's list (found after "Your plan"), and works at 390 and in the plain look. Co-hosts sits in the same hidden group. The Travel door is hidden the same way at desktop in the neu look (the door step failed in 4 of 4 neu desktop walks and worked in the plain look and at 390).
- **N6. Rotation on every stage (gap 7).** 10 stages for each trip (town, looking empty, looking typed, after read, shortlist, picked, booked, typing the total, room plan, room plan drawn), 1180x820 to 820x1180 and back, touch. Measured each time: typed text kept and focused field kept in 20 of 20 stages; no horizontal overflow; no control off the right edge; no container as tall as the viewport that clips its content. The page scrolls inside `DIV.app`, not the document (probe: scrollHeight 1715 against 820 landscape, 1838 against 1180 portrait; geometry identical before and after the turn, `data/rotprobe.json`). Limits: a viewport resize, not a real device turn; no soft keyboard. My first "last control reachable" check flagged the looking stages (covered by `SECTION.lc-panel`); it scrolled the document, not `DIV.app`, so I treat it as a measurement artifact and do not report it as a defect. The probe above (looking stage, one rotation each way) is the check that stands; I did not repeat it on the other stages.
- **N7. Light and plain (gap 6).** Light theme (`&theme=light`) and the plain look (`?elegant=1` without `neu=1`), group and couple, 1440x900 and 390x844, walked end to end. Money, wording and dates are identical to dark. No light-specific or plain-specific lodging defect found. The plain look reaches the lodging door through its rail, which the neu desktop look cannot (N5). Opened: `group-1440x900-neu-light-13-money.png`.
- **N8. Co-host and family flows (gap 4).** See section 4.

## 3. Can a host flip a bachelor, bachelorette or reunion plan to a destination trip? (gap 3)

I crawled Date & time, Venue, Guests & invite, Space, Checklist, the command search, and Settings for the plan, and read the code. Two paths exist:

1. **At creation, one tap on the Travel row.** "What I heard" shows "Travel: Local, or folks traveling in?" on every one of these sentences. Tapping it sets "Destination event" and adds "Getting there: Driving or flying?". Driven: the bachelor plan then has `isDestination: true` and its lodging cockpit opens ("Name the town"). Without the tap the saved plan has no `isDestination`. The sentence names a town ("Nashville") but the row is not pre-answered.
2. **After creation, only in the old shell.** `HostShellV2.jsx` lines 19226-19233: a "Destination event: yes / no" button in the Space sheet, reached with `?shell=old&parts=old`. Driven both ways: "no" to "yes" on a fresh bachelor plan (`isDestination: true`, toast "Marked as a destination event. Lodging, transport, and travel decisions are now in your plan."), and "yes" to "no" on another. The new-shell Space page, the command search ("destination", "travel", "stay", "lodging") and Settings have no such control.

So: there is a path at creation (undiscovered by default), and a hidden old-door path after. In the default shell after creation there is none. Opened: `r2flip-bach-02-space-sheet.png`, `r2probe-30-old-door-toggle-on.png`.

## 4. Guest-side and co-host flows (gap 4)

Driven: the guest invite (N2), the Co-hosts sheet and the Share with family sheet at the plain look. Not driven (need a server and an account): a real co-host session, the family page, the helper page, the guest lodging vote.

- **Guest invite:** shows the Stay line described in N2 when `event.lodging.hotelName` is set. The guest "Where would you rather stay?" vote appears only if `lodgingOptions` exist (`InviteV2.jsx` lines 305-320, 1438); the preview page is stated to keep replies "on this phone".
- **Co-hosts sheet:** "Invite someone to plan this event with you... they can see and change this plan", gated by "Sign in and keep this plan first". I stopped at the gate.
- **Co-host permissions in code:** `src/lib/cohostRoles.js` guards money (`totalBudget`, `budget`, `costSplit`, vendors), run of show and owners. `lodging` and `moneyDates` are in none of the three prints, and `LodgingCockpit.jsx` has no role check; its `patch()` writes the store directly (line 182). The client refusal (`cohostRefusal`) runs only in the shell's `patchEvent` (`HostShellV2.jsx` line 11152). Saving a stay total in the cockpit also writes the `trip-stay` budget row, which the money guard covers; the code, deadline and typed dates are unguarded. Read in code; not driven.
- **Family link:** "They'll see: when and where, how replies stand, the day's schedule, the checklist, and who's been hired. They won't see: guest names or contact details, any money, or your notes." The stay is in neither list; `family_view.py` uses stay data only to scrub addresses from other text. A family member sees no stay line. Read in code and in the sheet text; the page itself needs a server.
- **Helper link:** jobs only; no lodging field in `HelperLinkV2.jsx`.

## 5. Branches not merged into preview

| Round-1 finding | Status | Evidence |
|---|---|---|
| Couples see "Your stay" instead of "The party" | **Solved on preview, from neu-stay-trip** | `neu-stay-trip`'s two commits (`330d472b5`, `9754eb2a9`) are already on preview: every added line is present in `origin/neu-preview:hostv2/src/LodgingCockpit.jsx` (preview commit `0f7685ff5`, "stay screen for a trip"). The cherry-pick was a no-op. So the requested second build equals the preview build I drove. The couple walks show "Your stay: with people · Charleston · Change it". |
| Couple's booked stage speaks group-sales words | **Still open on preview AND on the branch** | The two commits change only the "Your stay" line and one "planned" paragraph (`twoOfYou`). The six words remain in all six couple walks. Measured effect of the branch on the couple's off points: 0 of the 6 group words removed. One detail: `twoOfYou` tests `Number(event.guestCount) === 2`, but the saved field is `guestEstimate`, so only the type test (`couple`) can fire. |
| Money double count | **Still open on preview AND on every branch** | `neu-trips` and `neu-trip-budget` do not touch `hostSpending.js`, `tripBudget.js`, `roomPlan.js`, `lodgingIntel.js` or `LodgingCockpit.jsx`. |
| Calendar misses typed dates; guest note and invite; town asked again; bachelor and reunion gate | **Still open on preview AND on the branches** | Same files, same reason. |
| "Date is close" / trip steps worded for guests | **Solved on `neu-trips` only (open on preview because unmerged)** | `4cd2b0f80` adds `meta.arrivers` ("before you arrive" for two, "before everyone arrives"), a trip's start time as an arrival, and drops food-safety, power and trash rows for a pair plan; `acfc6e0ca` and tests `aTripIsNotAParty`, `aCouplesTripAbroadAsksOnce` cover it. This is the checklist and The Day, not the lodging screen. Not driven on a second build; read from the diff. |
| Travel insurance share | `neu-trip-budget` adds a sourced 4-10% line; round 1 did not raise it. |

Group-trip modules and whether the lodging screen uses them:

| Module | Used by `LodgingCockpit.jsx`? | Used elsewhere |
|---|---|---|
| `src/lib/roomPlan.js` | Yes (room plan) | only the cockpit |
| `src/lib/tripBudget.js` | Yes (writes the `trip-stay` row) | `FlightsCockpit`, `TripFlights`; and this is half of the double count |
| `src/lib/lodgingIntel.js` | Yes | shell, `InviteV2` (the Stay line), `MustHaves` |
| `src/lib/hostSpending.js` | No | `HostShellV2` (Money); adds the chosen candidate on top |
| `src/lib/datePoll.js` | No | `CalendarSheet`, `HostShellV2`, `InviteV2` (date voting exists; stay voting is the separate `lodging_pick`) |
| `src/lib/tripMeals.js`, `src/lib/workstreams.js` | No | `HostShellV2`, `FamilyViewV2`, `VendorsPartPage` |
| `src/lib/playbooks/data/groupTrip.js`, `couplesTrip.js` | No (reached through the checklist) | playbook engine |

## 6. Coverage

| Area | Drove | Did not, and why |
|---|---|---|
| Couple and group walks, dark neu | 1440, 390, 1180 | 820x1180 (round 1 did) |
| Light theme (neu) | 1440, 390 | |
| Plain look, dark | 1440, 390 | plain light |
| `mobile` project | 1 group walk at 390 (same result) | the rest: specs pin their own viewport, so results repeat |
| Honeymoon, retreat | real picker, both | |
| Bachelor, bachelorette, reunion flip | both paths | |
| Real names route | one name, in the app | eight names in the app |
| Guest invite | as a guest, both trips | reply and lodging vote (replies are not sent here, and I did not click them) |
| Co-host, family, helper | sheet text, code | a real session: needs an account and server |
| Rotation, every stage | 10 stages x 2 trips | real device, soft keyboard |
| Signed-in save state | no | no credentials |
| Money numbers | all lodging-related Money, Who's going, Bookings, Calendar, Who pays | per-person share on the booked stage |

## 7. Leaders, current (gap 8)

Round 1's Airbnb note rested on 2017 and 2018 coverage. Current evidence:

- **Airbnb split payments.** I could not find a current Airbnb help page describing guests each paying a share. The help article on scheduled payments (https://www.airbnb.co.nz/help/article/2143) covers one payer paying in installments (stay under 28 nights, check-in at least 14 days away, at least $50 remaining) and does not say several guests can each pay a share. Third-party pages say the 2017 feature no longer appears in the help center. The 2017 launch is at https://techcrunch.com/2017/11/28/airbnb-launches-payment-splitting-for-group-trips/. Verdict: the split-payment benchmark is not a current leader behavior; treat it as unconfirmed, probably removed. I did not read the page that states it is removed (a fetch failed), so this is "not found", not "proven gone".
- **Vrbo.** Trip Boards: invitees can add properties, vote on favorites, chat and comment; they need their own traveler account. https://help.vrbo.com/articles/How-do-I-get-family-and-friends-involved-with-Trip-Boards and https://vrbo.com/en-gb/why/trip-planning. This supports round 1's shared shortlist with votes (G-P1).
- **Booking.com.** The consumer site shows no room-block flow in what I found; its business arm accepts group bookings of up to 30 travelers and keeps references in one place (https://business.booking.com/en-us/faq). I could not confirm a current "sleeps" search filter.
- **Group-trip planners.** Current listings combine stay comparison, voting and cost tracking: https://apps.apple.com/app/id6759098014 (comparing stays, voting, shared costs, a room and bed planner add-on), https://apps.apple.com/ca/app/tripcrew/id6755695244 (voting, debt-simplified splits), https://apps.apple.com/app/id6759010983 (flags uncovered nights). These are app-store descriptions, not tests.
- **Couples and honeymoon.** Pilot (https://www.pilotplans.com/honeymoon-anniversary-planner) attaches confirmations and key details to the trip. A hotel guide warns a note in a booking field often never reaches guest relations and recommends a specific brief (https://whatahotel.com/blog/339/How-to-Write-the-Perfect-Special-Occasion-Request-/). Requests are generally "not guaranteed". I found no source confirming any app sends an anniversary note to a hotel itself, which supports keeping Q3 to a note the host copies.

## 8. Workflow order, per trip type (gap 10)

Rail order is the app's own, from the walks (neu rail at 1440; the plain look matches).

- **Couples Trip (anniversary, honeymoon):** Date & time, Where you're going, Who's going, Meals, Your money, Bookings, Your days, Your checklist, Calendar, Calls. The Next step hero leads with "Sort where you are staying", then the cockpit: town, look, weigh, pick, on the books. Where the order is wrong: the host is asked for the town twice (hero, then cockpit); "Who's going" is a passport form for two travelers (Traveler 1 and 2: ID name, birthday, passport expiry, allergies, diets) with no occasion; money-safe dates are typed last and reach nothing; Bookings then says the stay is missing.
- **Group Trip (girls trip, retreat):** same rail plus Space and Bookings. Order driven: Next step, town, paste a listing, pick, code, total and dates, then names. Names are optional and sit behind four questions; the room plan needs them; the Money page counts the stay twice; I did not verify how the checklist orders the address and the stay confirmation against the guest note (I read only the Calendar's date list, not its row text for those dates).
- **Bachelor, bachelorette, reunion:** the order is broken at step one. No Travel door; the cockpit says "Not a destination event" unless the host tapped Travel during creation.
- **Leaders' order (current):** shortlist with votes, then per-person cost with a pay-by date, then fit by room, then a record with logistics and the cancellation date (Vrbo Trip Boards, planner apps above); for couples, pick one, capture the occasion, confirm with logistics and cancellation date. The app does fit and a record; it lacks votes (host side), per-person share, and the occasion.

## 9. Ranked fix list

Tags: (a) code, with machine check and red-proof; (b) owner decision; (c) only real people can answer. **None of the red-proofs below was run; each is specified, not performed.**

1. **(a) Stop counting the stay twice.** In `hostSpending.js`, when a budget row `trip-stay` exists, drop `lodgingCommitted_` from "Expected". Check: seed one chosen option priced $2,180 plus `trip-stay` $3,200; Money "What it should cost" equals $3,200 plus unrelated rows, and "over your budget" is absent on Money, Who's going and Next step. Red-proof: restore the addition and watch it read $5,380.
2. **(a) Take the host's code and the whole-house rate off the guest invite and note.** Invite Stay line: no `code`, and no "$/night" unless it is a block rate. Check: seeded `lodging` with `code` and a rental pick; the guest page text contains neither "CONF-12345" nor "$727". Red-proof: put the code back.
3. **(a) A trip plan that said "Nashville" must not read "WHERE: At home".** Check: guest page for a trip with `cityHeard` has no "At home". Red-proof: clear the city.
4. **(a) Phone: the hero's lodging row must clear the dock.** Check at 390x844: `elementFromPoint` at the row's center is the row, after scrolling to the end of `DIV.app`. Red-proof: restore the original padding.
5. **(a) A Couples Trip is a destination.** Do not say "Not a destination event" for type Couples Trip or Group Trip; hear "Maui". Check: create "Honeymoon in Maui... for 2", pick Couples Trip; the cockpit does not say "Not a destination event". Red-proof: unset the flag.
6. **(a) Put the typed refund, payment and rate-ends dates on the Calendar.** Check: seeded `moneyDates` appear as ISO dates in the Calendar list. Red-proof: remove the feed.
7. **(a) Bookings reads the stay.** Check: after the cockpit saves a code, Bookings does not say "Add it under Where you're going". Red-proof: clear `lodging`.
8. **(a) Couples wording.** For two travelers, drop "group sales desk", "final headcount due", "who's booked a room", "what the group gets told". Check: the couple booked-stage text matches none of those. Red-proof: add one back. Also: `twoOfYou` should read `guestEstimate`.
9. **(a) Room plan line follows the draw.** Check: after Draw lots with names seeded, the "still need a room" count changes or disappears. Red-proof: freeze it.
10. **(a) Co-host guard on lodging.** Include `lodging` and `moneyDates` in a guarded print, or label the cockpit. Check: a co-host without the money role gets a refusal when changing `lodging.code`. Red-proof: remove the print key.
11. **(b) Owner questions**, below.
12. **(c) Real people:** do couples decide together or one decides; do eight friends book a house or rooms; which sentences do hosts type ("honeymoon" is not an occasion today); is the Travel row's default (unanswered) what a bachelor host expects.

## 10. The owner questions, re-examined

- **Q1. Destination for bachelor, bachelorette, reunion.** New evidence: a one-tap Travel row already exists at creation, and a toggle exists in the old shell; the app already saves `guestsStayOvernight: true` and `cityHeard` for these plans. Option B (ask once) is already half built, but unanswered by default and invisible afterward. Smallest change: pre-answer the Travel row when a town was heard and the sentence spans overnight, and add the toggle to the new shell. Still the owner's call.
- **Q2. Per-person cost.** Current leaders (planner apps, Vrbo boards) show per-person cost; Airbnb's guest-pays-a-share feature is unconfirmed today, so "Airbnb already splits" (round 1's option C) is weaker than it looked. A typed share (total over headcount, deposit, pay-by date) remains the conservative choice. Who pays for what does not read the stay.
- **Q3. Occasion note.** Sources agree requests are not guaranteed and often do not reach the right team. A note the host copies, labeled "not guaranteed", stands. "Honeymoon" is not an occasion in the picker today, which matters here.
- **Q4. Licensed lodging lookup.** Unchanged: nothing decided; I found no evidence that settles it. Not recommended now.
- **Q5. Co-host sync.** Evidence: co-hosts require sign-in and see and change the plan; the cockpit writes locally and `cloudSaveEvent` only when signed in; the lodging fields are not in the co-host guard. Decision needed on whether lodging is a co-host field, since today the money half is guarded and the rest is not.

## 11. What I did not verify

Signed-in saves and sync; a real co-host or family session; the helper page; the guest lodging vote and its tally; an eight-name room plan through the real route; the Next step hero after a pick (the "8 of 8" wording); per-person share on the booked stage; the second build of neu-trips (read from diff, not built); real device rotation and the soft keyboard; WebKit; plain light; Airbnb's current policy beyond the pages cited; whether any red-proof fails as I predict. Screenshots I opened: `r2type-honey-02-picker-search.png`, `r2flip-bach-02-space-sheet.png`, `group-1440x900-neu-dark-10-names-after-yes.png`, `r2names-04.png`, `group-390x844-neu-dark-03-after-hero-click.png`, `group-1440x900-neu-light-13-money.png`, `group-1440x900-neu-dark-guest-invite.png`, `couple-1440x900-plain-dark-08-lodging-booked.png`. All other findings come from the text and control dumps in `data/*.json`. Committed shots are a curated subset of 369; the rest stay local.

## 12. Environment

| Step | Time |
|---|---|
| `git clone` (private repo) | 86.9 s |
| `npm ci` | 1.9 s (warm npm cache; not a cold install) |
| `npx playwright install chromium` | 11.0 s |
| `AUTH_BYPASS=false npm run e2e:build` | 6.2 s |
| Test runs | 12 walks 3.8 min at 4 workers (plus two 1180 walks and a rotation run, 1.5 min); each other spec 15 to 60 s |

All runs completed with their summary line. Every test passed, but my specs record findings in JSON rather than asserting, so "passed" means "ran to the end"; there was no expected pass rate to compare. Differences that could change results on another machine: the owner's Mac, macOS 15 (Darwin 24.6.0, arm64); Node v20.20.2; Chrome for Testing 159 via Playwright; system timezone America/New_York with `page.clock` fixed to 2026-12-14 12:00; macOS system fonts; port 5233 busy, so port 5433.
