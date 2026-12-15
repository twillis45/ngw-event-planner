# Lodging for couples and groups: what is missing, what is off

Date: December 14, 2026. Independent audit, read-only on product code. Branch `neu-lodging-audit`, built from `origin/neu-preview`.

The owner's words: "also need to identify whats missing from the lodging for group and couple trips. The workflows for both couples and groups feels off to me."

Short answer: the owner's feeling is right, and it has three distinct causes. (1) The lodging cockpit is one hotel-block, group-sales workflow wearing two faces; a two-person anniversary trip gets "who sleeps where", "what the group gets told" and "Find their group sales desk". (2) A group renting a house gets a hotel-block frame (guests book their own rooms), a Money page that counts the stay twice, and nothing about who pays what. (3) Three of the four group-ish trip types a host would actually type (bachelor weekend, bachelorette weekend, family reunion) get no lodging at all.

## How this was done, and what I did not do

- Drove the real app, local e2e build, neu shell (`?neu=1`), through the real one-sentence create flow, at 1440x900, 1180x820 touch, 820x1180 touch and 390x844 touch. Spec: `hostv2/review-artifacts/lodging-audit/scripts/zzLodgingAudit.spec.mjs`. Data: `hostv2/review-artifacts/lodging-audit/data/walk-*.json` (every screen's text and control labels). The final run (run 3) captured 30 steps per walk; 8 walks plus a rotation test.
- Couple scenario: "Anniversary trip to Charleston June 10-14 for 2", budget $3,000, stay total typed $1,480. Group scenario: "Girls trip to Nashville March 6-9 for 8", budget $4,800, stay total typed $3,200. Expected values below are derived from those seeds, not read back from the DOM.
- Real property data and listings are mocked: the pasted Airbnb link resolves through a mocked unfurl route (fixture, not a live listing); the couple's hotel cards were pasted Google Hotels text.
- Nothing was bought, sent, charged or created. No credentials. No payment calls.

## Stage 1. What the leaders do (structural properties)

Evidence is Mobbin (iOS screens and flows, opened as images) plus web search. Mobbin has no screen for a deposit and balance schedule on a stay; I looked and found only unrelated installment screens, so there is no leader benchmark for that, and I say so rather than invent one.

### Group trips (6 to 12 people)

- **G-P1. A shared shortlist where every invited member votes and comments per option.** Vrbo comments and votes: https://mobbin.com/flows/4def9a42-eaa2-4899-a1d0-3774db06aee4 . GroupMe poll: https://mobbin.com/flows/e0a30e5d-907f-4d2e-96b8-4606c99f25ec . Polarsteps travel buddies: https://mobbin.com/flows/9492cf76-86c8-49f5-a82a-3d013f83bc9b . Tripadvisor collaborators: https://mobbin.com/flows/0165a217-f89c-49f4-bf4b-db929b19cf74 . Google Maps shared list: https://mobbin.com/flows/a9e6ee32-f145-4883-83cf-c6f0dabdfe88 .
- **G-P2. Cost is a per-person amount with a pay-by date, not a trip total.** Airbnb price breakdown: https://mobbin.com/screens/ef0e240d-a5d2-465c-bf1c-c34833b1a0c8 . Partiful cost per person: https://mobbin.com/screens/778c4f5b-6491-477b-82b6-10583cb4e5b7 . Wise split: https://mobbin.com/screens/2e45a42f-2609-4eb0-adb0-43d9f78bc064 . Splitwise (equal, exact, percent): https://mobbin.com/screens/b6edb734-1356-4e15-80e7-8d270d471d81 . Vipps: https://mobbin.com/screens/29371741-5017-4565-8630-4f2a93ed380b . Web: Airbnb launched split payments in 2017 (organizer pays a share, others get 72 hours, unpaid shares cancel and refund). That is from 2017 and 2018 sources; current in-app behavior is unconfirmed.
- **G-P3. Party-versus-capacity fit is explicit and room by room.** Booking.com "won't accommodate your entire group": https://mobbin.com/screens/d633d3b9-3a67-46da-8a5a-e7a1f3f01f7e . Vrbo compare stays: https://mobbin.com/screens/accca64c-ac77-4b11-bc62-b2503d061287 .
- **G-P4. The booking record carries the logistics everyone needs** (confirmation number, address, check-in and check-out times, host contact, cancellation date). Tripadvisor: https://mobbin.com/screens/b8fde94c-e6f3-4836-b357-0eaaf7608ba7 . Trip.com: https://mobbin.com/screens/5def65c6-c26b-4a3d-adee-083b6d448839 . World of Hyatt: https://mobbin.com/screens/da3decc9-dd5e-409d-8bec-e36ba950c17f . Peerspace: https://mobbin.com/screens/6df3bc20-42be-4261-820f-913be728c301 . Turo: https://mobbin.com/screens/45244c12-06c8-42db-9fbb-bb50cf516f46 .

### Couples trips (2 travelers)

- **C-P1. One decider, few fields, an honest all-in price.** The Airbnb breakdown above; the 2026-08-01 scan covers Vrbo and Expedia compare.
- **C-P2. The occasion or special request is captured at booking, and is said to be "not guaranteed."** Vrbo: https://mobbin.com/screens/f8b24c72-30e9-4bac-8f33-6e1a08f49d7c . Expedia: https://mobbin.com/screens/587a4ebf-b643-4566-8155-da30eb5d04ea . Booking.com: https://mobbin.com/screens/e12ea2c7-7914-4fa2-b20b-6a8aa33a0ab4 . Agoda (has "I'd like honeymoon arrangements"): https://mobbin.com/screens/61bce76d-69fc-485c-8f1c-769665ceb4f6 . Pattern analog, OpenTable occasion chips: https://mobbin.com/screens/dbfc591d-b452-4772-a773-a66c72b351ad . Web: Hotels.com, Vrbo and Expedia all state requests are not guaranteed. Zola honeymoon funds are a gift registry, out of scope.
- **C-P3. A confirmation view with check-in and check-out times, address, cancellation deadline and a way to reach the property.** The same Tripadvisor, Trip.com and Hyatt screens as G-P4.
- **C-P4. The cancellation or refund date is prominent.** Trip.com shows "free cancellation before" at the top of the confirmation.

## Stage 3. (1) The MISSING matrix

Scope column is against the owner's rulings: we do not search or scrape listings; nothing is bought in the app; booking happens on the provider's site; hosts type or paste; licensed lookups only where the owner allowed one (flights, through a licensed API in test mode). **For lodging the owner has decided nothing about a licensed lookup**, so none is assumed.

| Capability | Couples | Group | Built app (proof) | Leaders | Scope |
|---|---|---|---|---|---|
| Lodging exists for the trip type | yes | partial | Anniversary -> Couples Trip (destination). Girls/group trip -> Group Trip (destination). **Bachelor, Bachelorette, Reunion -> not destination: no Travel door, cockpit says "Not a destination event"** (run-1 type walk `walk-type-*.json`; honeymoon and team retreat did not finish creating in the driver, so unknown) | all lead with a trip, not a type | IN SCOPE. Owner decision Q1 |
| Occasion or special request (anniversary, honeymoon, late check-out) | needed | n/a | **No.** Booked form fields, driven: quote type, amount, confirmation, web address, contact name, phone, email. Nothing for an occasion (`group/couple-*-19-lodging-booked`, controls list) | C-P2 | IN SCOPE as a note the host types and a request text the host copies. Sending to the property is OUT (nothing sent) |
| Check-in and check-out time, property address, door code, arrival notes | needed | needed | **No** (same controls list; source grep also empty) | G-P4, C-P3 | IN SCOPE (host types) |
| Per-person share of the stay | low | essential | **No on lodging.** Candidate card shows "$273 each" (2,180 / 8, rounded) but the booked stage shows no per-person figure and no "who owes" (`group-1180x820-19`) | G-P2 | Tracking a typed share: IN SCOPE. Collecting money: OUT. Owner decision Q2 |
| Deposit amount, and a pay-by date per person | no | needed | **No.** Only three plain date fields (refund closes, next payment due, final headcount due) and the picked-stage "Group rate ends" | G-P2; no leader screen found | IN SCOPE as typed fields. Owner decision Q2 |
| Commitment before booking (firm yes, deposit paid) | no | needed | **Playbook asks for it, cockpit ignores it.** Checklist step: "Ask each person for a firm yes ... until the deposit is paid" and "Put the money plan in writing before anyone books"; cockpit lets you Pick and enter a code with no such gate (`group-1180x820-28`, `-17`) | G-P2 | IN SCOPE |
| Shared shortlist, votes, comments | decider is both | needed | **Partial, not driven.** Guest "Where would you rather stay?" vote and a host-side tally exist in code (`InviteV2.jsx`, `lodgingIntel.js`); host-side comments and co-host votes do not. Needs a backend public code, so not driven | G-P1 | IN SCOPE. Not verified |
| Plan shared with co-hosts | n/a | needed | **No.** Every cockpit screen says "Saved on this device only." (opened, `group-390x844-11`) | G-P1 | Owner decision Q5 |
| Capacity versus party | simple | explicit | **Yes for a house, no for hotels.** Group card: "Sleeps 10, 2 spare" (opened, `group-390x844-15`). Couple hotel cards: "Sleeps not known yet", "0 of 4 musts" (`couple-1180x820-16`) | G-P3 | IN SCOPE |
| Rooms and beds for a hotel (how many rooms, king or two queens) | bed type | who shares | **Partial.** Room plan has a room counter and names; per-room hotel rates give no total until rooms are stated (source), and there is no bed type | G-P3 | IN SCOPE |
| Cancellation date prominent | needed | needed | **Partial.** Typed on the booked stage only. Hero and Calendar do not carry it (see section 3, finding D2) | C-P4 | IN SCOPE |
| Rental versus hotel-block framing | n/a | needed | **Wrong for a house.** See G2, G4 | Booking.com room blocks vs Vrbo | IN SCOPE |

## Stage 3. (2) Workflow critique

### A. Couples (anniversary trip)

Step sequence as driven: type the sentence, Next step hero ("Open the plan"), hero row "Sort where you are staying", cockpit "Name the town", "Use this town", paste hotel cards, shortlist, pick, booking code and "group rate ends", total and money-safe dates, room plan, back to Money, Who's going, Calendar, Checklist, Days.

Leaders' order (C-P1..P4): pick one, capture the occasion, confirm with logistics and the cancellation date. This app's order skips occasion and logistics and spends its effort on group machinery.

Off points, each with its screenshot (all in `hostv2/review-artifacts/lodging-audit/`):

- **C1. The town is asked three times.** The host typed "Charleston". The hero still says "Where it happens: No town yet / Add your address" (`couple-1440x900-03-plan-after-calm.png`, opened), then the cockpit's first screen is "Name the town. ... Use this town" (`couple-1180x820-11`), then "The venue address isn't set yet ... Add the venue address" stays pinned on every stage including "On the books" (`couple-1440x900-19-lodging-booked.png`, opened). The first prompt is honest ("nothing here was guessed") but it is a click that carries no information.
- **C2. Group vocabulary on a two-person trip.** Booked stage, driven at all four sizes: "WHO TO CALL: A block is a phone call, not a checkout", "Find their group sales desk", "IF THE FIRST ONE FILLS ... what the group gets told", "WHO'S BOOKED A ROOM: Add the guest list", "Final headcount due", "WHAT THE GROUP GETS TOLD: Hi everyone". Room plan shows "1 room" and "On the books, still need a room: 2" (`couple-1180x820-22`). The Who's going panel does supply Sam and Jordan, so the room plan fills in (credit: that link works).
- **C3. The trip's own timing is off.** The trip is 178 days out. The hero says "The date is close." The three lodging checklist steps ("Book the place to stay", cancellation policy, search the listing's address) are dated Sat, Dec 12, two days before the run date, so a new couple's first lodging step is already late (`couple-1440x900-05-checklist.png`, opened; `couple-1180x820-28`). The step labels are long research prose with vendor names (AvantStay, Kayak, Via) rather than a sentence a couple would act on.
- **C4. Hotel cards are honest but thin.** Pasted Google Hotels results arrive with no link, "Sleeps not known yet", "0 of 4 musts", "no amenities listed"; the pick screen says "this one came back without a link, so it's a phone call" (`couple-1180x820-16`, `-17`). That is true and good. But a couple is then asked for a "Group rate ends" date.
- **C5. Who's going is a passport form.** "Traveler 1 / Traveler 2": ID name, birthday, passport, allergies, diets, emergency contact (`couple-1180x820-26`; `couple-1440x900-07`, opened). Nothing about the occasion, bed, or who decides. The one place a couple would say "it's our anniversary" does not exist anywhere in the app.
- **C6. What works.** Money after saving: stay $1,480, "$1,520 left of your $3,000 budget". Derived from the seed: 3,000 - 1,480 = 1,520. Matches (`couple-1180x820-25`). Checked, no defect.

### B. Groups (8 friends, a rented house)

Same step sequence, with a pasted Airbnb link (mocked), a pick, a typed total of $3,200, and 8 names.

Leaders' order (G-P1..P4): shortlist with votes, then per-person cost, then fit, then a record with logistics. This app does fit well (G-P3), and it never reaches per-person cost or a shared vote on the host's side.

Off points:

- **G1. Bachelor weekend, bachelorette weekend and reunion have no lodging.** One-sentence creation yields Bachelor Party, Bachelorette Party, Reunion, with `isDestination` unset, so the rail has no Travel door and the cockpit says "Not a destination event". The host typed "Nashville", "Austin" and "Asheville" and the town was heard and saved. These are the trips that need a house most (run-1 `walk-type-bach/bachelorette/reunion.json`). Whether a host can flip one to destination later: not driven.
- **G2. The frame is a hotel block; the trip is a house.** After the pick: "8 of 8 haven't booked a room yet by Jan 20" on Next step; "WHO'S BOOKED A ROOM: 8 of 8 still need a room before the rate ends"; and the hero asks to do "The room block or share group hotel options with guests" while the host is renting one house (`group-1180x820-24-next-step.png`, opened; `-22`, `-23`). In a rental the host books once; the guests book nothing. The 8 of 8 count also does not move after "Draw lots" assigns everyone a bed (`group-820x1180-23-lodging-room-plan-drawn.png`, opened: four rooms, eight names, and still "8 of 8 still need a room").
- **G3. Money counts the stay twice.** Seed: budget $4,800, stay typed $3,200, one chosen listing priced $2,180. Money shows "The stay $3,200 (Added by you)" and "Lodging $2,180", total "What it should cost $5,380", "$580 over your budget". Expected from the seed: $3,200 (the one stay). The shortfall is invented: the false "$580 over" then appears in the Next step hero ("spending is $580 over your budget") (`group-1180x820-25-money-after.png`, `-24`, both opened). Cause is two independent lodging sources added together: `lodgingCommitted()` in `src/lib/hostSpending.js` (the chosen candidate's total) plus the `trip-stay` budget row from `withTripRow` in `src/lib/tripBudget.js`. The couple does not show it only because that chosen hotel carries no price.
- **G4. The guest note speaks hotel-block to a house.** Generated text: "The rate is $727 a night - give them the code CONF-12345 when you book. Book by Wednesday, January 20 - after that that rate goes away and rooms may cost more." Derived: $727 is the whole house's nightly price (2,180 / 3 = 726.67), told to eight guests as if each books it. The booking code is the host's confirmation, not a group rate code. There is also a doubled word, "that that". The note is offered, not sent, which is honest.
- **G5. Two totals in one cockpit.** Card and pick screen: $2,180 total, "$273 each". Booked stage: typed $3,200 and a "$727 a night" line derived from the old $2,180. Nothing reconciles them, and nothing shows the per-person share of $3,200 ($400 over eight).
- **G6. Names are optional by default, and the room plan needs them.** Who's going asks "track who's coming by name?" with "No, a headcount is enough" checked (`group-1180x820-26`; `group-1440x900-07`, opened). The room plan only appears with names. I seeded the 8 names into saved state and reloaded; I did **not** drive the real "Yes, I'll list names" path, so the in-app route from there to the room plan is not verified.
- **G7. The checklist is overdue before it starts.** The trip is 82 days out. Lodging-related group steps are dated Thu, Jul 9, Sat, Aug 8 and Fri, Nov 6, 2026, all past; the first item reads "Up next · Thu, Jul 9" (`group-1180x820-28`). The hero does call it "late", which is honest, but "Up next" with a July date is not a plan.
- **G8. Commitment is a checklist step, not a gate.** The group playbook says get a firm yes and a deposit before anyone books. The cockpit lets you pick, enter a code and type a total with no mention of who has committed or paid.
- **G9. Single-device.** "Saved on this device only." on every stage while the product speaks of an organizer plus co-hosts (not driven).
- **G10. Desktop door is named "Travel".** At 1440x900 the Your plan page does show a "Travel" tile under "Keep it on track" (opened, `couple-1440x900-10-your-plan-index.png`), but the sidebar tile grid has none, and the amber tile on that page is "Going: Where you're going, Not set", even though a town was typed. (Correction to my own earlier note: the lodging door does exist at desktop; its label just does not say "stay".)

### Rotation (iPad), measured, not eyeballed

`walk-rotation.json`, 1180x820 to 820x1180 and back, on two stages. Looking stage: typed paste text preserved exactly, focus stayed on the same textarea, no horizontal overflow, last control bottom 811 (landscape) and 1171 (portrait, inside 1180). Booked stage: typed total "3200" kept and focused through both rotations, no off-screen controls. Result: no defect found. Limits: a Playwright viewport resize, not a real rotation; no soft keyboard; one stage pair.

### Phone (390x844)

All 28 steps captured for both trips. Opened `group-390x844-11/12/15` (run-2 copies, in `run2-opened/`) and `-23`: the cockpit is readable, chips wrap (five and three) without clipping, the room plan fits. On the phone the hero-row click to lodging timed out in both walks (the section door worked). I could not tell a harness problem from a defect; it is listed under what I did not verify.

## Stage 3. (3) Dead ends and honesty in lodging

- **D1. Money double count (G3).** A false claim ($580 over).
- **D2. Money-safe dates are not watched.** The booked stage says "What is watched from here: the refund window, the next payment, and who still needs a room." Saved dates in the group walk: refund Feb 1, 2027; payment Jan 15; group rate ends Jan 20 (`eventAfterLodging.moneyDates`, `lodging.deadline`). The Calendar after saving lists Jan 5, Jan 20 (a ground-transport step, not the rate deadline), Jan 30, Feb 4, Feb 24, Feb 27 and none of the three saved dates (`group-1180x820-27-calendar-after`). The Calendar's own footer says "Every date here comes from your checklist and your vendors", so a typed refund deadline is not on it. "Watched" is false as far as the Calendar goes. (Hero "by Jan 20" is the one place the rate date shows.)
- **D3. "Who still needs a room" does not move after a room draw (G2).**
- **D4. Controls that did nothing:** none found in the steps driven. Not exhaustively tested; "Add the venue address", "Open it to book" and "Find their number" were not clicked.
- **D5. False verbs:** save, book, remind, share, split: the page says "Choosing is not booking", "nothing here is sent anywhere", "Copy the note", "Read it ... then send it yourself", "Saved on this device only". Those are accurate. I found no "booked", "reminded" or "split" claim that the app does not do, with the exception of "watched" (D2).
- **D6. Numbers versus other screens.** Couple: Money 1,480 and 1,520 left match the seed; Who's going 2 travelers matches; room plan 2 names in 1 room matches. Group: Money disagrees (D1); Who's going 8 matches; room plan 4 rooms for 8 matches; WhosBooked 8 of 8 is misframed (G2).
- **D7. Date arithmetic.** Hero "The date is close." at 178 days out (couple), lodging steps already past on creation (C3, G7).

## Stage 3. (4) Ranked fix list

Tags: (a) code, with machine check and red-proof; (b) owner decision; (c) only real people can answer.

1. **(a) Do not count the stay twice.** In `hostSpending.js`, when the budget has a `trip-stay` row, let it replace `lodgingCommitted`, not add to it. Check: seed a chosen candidate of $2,180 plus a `trip-stay` row of $3,200; assert Money "should cost" equals $3,200 plus unrelated estimates and "over budget" is absent. Red-proof: restore the addition, watch it show $5,380.
2. **(a) Put the typed money dates on the Calendar and the hero.** Refund, payment, headcount, rate deadline. Check: seed `moneyDates`; assert the Calendar list contains all three ISO dates. Red-proof: remove the feed.
3. **(a) Stop speaking to two people in group-block words.** When the trip has two travelers, hide group sales desk, "what the group gets told", headcount due and "who's booked a room"; use "the two of you". Check: the couple walk's booked text must not match /group|block|headcount|who's booked/i. Red-proof: reintroduce one string.
4. **(a) Host-booked rental frame.** When the pick is a house, drop "8 of 8 haven't booked", drop "room block" from the hero, and write the guest note as "we're staying at X, here's the address, here's what each person owes". Fix "that that". Check: a rental seed's text must not contain "give them the code" or "haven't booked a room"; a block seed still does. Red-proof: swap the seed.
5. **(a) Do not ask for the town the host already typed.** Accept `cityHeard` silently, and make the hero's "Where it happens" show it. Check: after creation from "to Charleston", the hero text has no "No town yet". Red-proof: clear `cityHeard`.
6. **(a) One lodging total.** The booked stage shows the typed total, per-person share (total divided by headcount) and per night from the typed total, and the stale candidate figure goes away. Check: seed $3,200 and 8 guests; assert "$400".
7. **(a) After owner decisions Q1, Q2, Q3:** add the destination question for bachelor, bachelorette and reunion; per-person share and deposit fields; an occasion note and copyable request text; check-in and check-out time and address fields. Each gets a seeded-value check.
8. **(b) Questions for the owner.**
   - **Q1. Do bachelor weekend, bachelorette weekend and reunion get lodging?** Options: (A) make them destination by default; cost, a local reunion wrongly gets a lodging cockpit. (B) Ask once, "is anyone traveling in?"; cost, one question. (C) Leave as is; cost, the most common group-trip types have no lodging. Recommend B.
   - **Q2. Per-person cost.** Options: (A) track a typed share only (total divided by headcount, deposit amount, pay-by date); nothing collected. (B) Collect inside the app; this breaks "nothing bought or charged in the app". (C) Nothing; Airbnb already splits, and the host hands out a number. Recommend A, plus a link out to the host's payment app.
   - **Q3. Occasion and special request.** Options: (A) a typed note plus a request text the host copies (flagged "not guaranteed"). (B) Nothing. Recommend A; cost is small and it is the one thing only a couples trip needs.
   - **Q4. A licensed lodging lookup.** Nothing has been decided for lodging (flights are decided). Recommend not now; the owner's no-search rule holds.
   - **Q5. Co-host sync.** "Saved on this device only" versus a shared plan. Cost of shared: server persistence and permissions. Recommend asking real groups first (c).
9. **(c) Real people.** Do couples want one decider or both voting? Do groups settle who pays before or after the house is picked? Do eight friends book a house or rooms? Which of "anniversary", "honeymoon", "bachelor weekend" do hosts actually type, and do bachelor hosts travel? What occasion detail do couples write to a hotel?

### Fix three things (10-minute version)

- **Couples:** (1) remove the group words from the booked stage; (2) accept the typed town and show it on the hero; (3) stop dating the first lodging step in the past and stop saying "date is close" at 178 days.
- **Groups:** (1) stop double counting the stay in Money; (2) put the refund, payment and rate dates on the Calendar; (3) make the guest note and "who still needs a room" fit a rented house.

## Coverage

| Area | Drove | Did not |
|---|---|---|
| Couple walk, 4 sizes | yes, 30 steps | one step (share) timed out at 1440 and 1180; hero click timed out at 390 |
| Group walk, 4 sizes | yes, 30 steps | same |
| iPad rotation | yes, 2 stages | real device |
| Trip types | 5 of 7 sentences finished | honeymoon and team retreat did not finish creating |
| Guest invite and lodging vote | no | read in code only |
| Co-host flows | no | |
| Pasted data | Airbnb (mocked unfurl), Google Hotels text | live listings |
| Who's going "Yes, list names" | no (names seeded, then reload) | |
| Light theme, plain (non-neu) look, `mobile` project | no | |
| WebKit and real devices | no | |

## What I did not verify

Honeymoon and team-retreat typing; whether a host can flip a bachelor or reunion to destination; the real names-then-room-plan route (G6); the guest vote and its tally; co-host behavior; what "Add the venue address" does; the Who pays for what screen at 1440 and 1180 (its screen timed out in earlier runs; text read at 1180 shows "Nothing to track here yet"); Airbnb's current split payment behavior; the phone hero-click timeout (harness or defect); real keyboard and real rotation. Screenshots I opened: `couple-1440x900-03/05/07/08` and `group-1440x900-07` (run-1 copies; the same-named run-3 files are committed, same text per the walk JSON, not re-opened), `group-1180x820-24/25`, `couple-1440x900-10/19`, `group-820x1180-23`, `group-390x844-23`, and `run2-opened/group-390x844-11/12/15`. Only a curated subset of the 268 captured PNGs is committed; the rest stay local. Other findings come from the text and control dumps in `data/walk-*.json`, not from a viewed image.

## Tripped over (not duplicating the other two auditors)

The lodging cockpit is a separate page reached by full page navigation, so Next step shell state is lost on entry and "The rest of the plan" is how you get back. Not tested further.
