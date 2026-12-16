# Follow-up walkthrough checklist - NYE party for 25, restaurant private room

Covers what the 12/16/2026 walkthrough did NOT exercise. Companion to ISSUES.md (#1-#178).
Run after the root-cause fixes land, on the preview build, signed in.

## Ground rules (carry over)
- Real sends ONLY to the demo alias f8stopped+demo@gmail.com. One vendor at most. No payments, no $39 pass, no accounts, no deletions.
- Do not touch the account's existing plans or guests. Create a fresh plan from one typed sentence.
- Real pointer clicks only. Wait ~3s after a state change before tapping (layout shifts, #63/#110).
- For each item record: PASS / FAIL / BLOCKED, the screenshot path, and the ISSUES.md number if it is a known finding.
- A green dot counts only if the thing it names actually happened (see #104, #127, #76).

## Devices
- [ ] iPhone (390pt) live preview, signed in. The live pass was iPad only.
- [ ] iPad Pro 13-inch landscape live preview.
- [ ] One pass at 1440 desktop, since hostv2 is mobile-first but public.

## A. Re-verify the fixes (after the other session ships)
- [ ] #172 Drive-home risk: "Plan for this" leads to an action, not a dead end.
- [ ] #165 "Deposit paid" cannot be recorded without a payment event.
- [ ] #141 "Email vendor" does not log "reached out" until the host confirms a send.
- [ ] #154 Venue can be marked booked for a restaurant room.
- [ ] #20 Money shows room fee, minimum, deposit, service charge and tip lines (asked, not invented).
- [ ] #76 "Bought" does not book the estimate as spend.
- [ ] #127 "Confirm helper" does not read as the helper saying yes.
- [ ] #133 Invite and guest page show the venue NAME, not only the street.
- [ ] #134/#142 Host identity is a name, not the host's email.
- [ ] #63/#110/#137 No layout shift moves the primary button under a second tap (Next step, Risks, Guests).
- [ ] #132/#146 Host view updates after a guest reply or vendor confirm without a manual reload.
- [ ] #175/#12/#40 Tile status, panel status and the header count agree.

## B. Guests at scale (only 1 of 25 was run)
- [ ] Add 25 guests by paste and by hand (names only, names + email, names + phone).
- [ ] Plus-ones: allow, then a guest adds a plus-one on their reply. Count and seats update.
- [ ] Kids: answer "adults only", then add a guest with a child. Risk #111 should not stay.
- [ ] Reply states from the guest page: Yes, No, Maybe, change a Yes to a No after the first reply.
- [ ] Guest with dietary note on the reply: lands in Food dietary needs.
- [ ] Duplicate guest (same email twice): merge behavior (lib/guestMerge).
- [ ] Forwarded invite link reply from someone not on the list (current behavior: added straight to the list).
- [ ] Reply-by passes with 10 no-replies: what does "Replies" and the count show.
- [ ] After Dec 24 (use Demo tools date change): "The count" opens, Replies ticks, final headcount reaches Food and Money.
- [ ] Post an update to guests (alias only). Confirm the "No guest has asked for email" copy (#136).
- [ ] Nudge a non-replier (text handoff; check it does not log a send that did not happen).

## C. Seats and Space at scale
- [ ] Seats with 25 confirmed guests: tables, seat assignment, move a guest, unseat.
- [ ] Seats must not go green on a table count alone (#123).
- [ ] Space & helpers: add 3 helpers, confirm one, leave one unconfirmed; tile reflects it.
- [ ] Helper name saved as typed (#156).
- [ ] "What to bring" for a restaurant room does not list bedding or a countdown room screen (#121).

## D. Travel and lodging (not run)
- [ ] Toggle Destination event on purpose. Check the 7 travel tasks are relevant to a NYE restaurant party.
- [ ] Guest-side travel/ride flow from the invite (rides home after midnight, ties to #172).
- [ ] Lodging return-trip row: the app must not search Airbnb/Vrbo, only close the return trip.
- [ ] Toggle Destination off and confirm the tasks leave and Undo works (#65).

## E. Hiring and vendors beyond one vendor
- [ ] Add one vendor with the alias email. Vendor link page: "All good", "Something's off", and the details form.
- [ ] Confirm the vendor email arrives in the alias inbox (Gmail connector reads the alias only).
- [ ] Confirm the vendor-confirm email to the HOST address arrives (not verified on 12/16). Needs owner OK to send.
- [ ] A venue/room role exists and can hold the restaurant (#71, #128).
- [ ] Rideshare role does not ask for COI, delivery and pickup windows (#116, #75).
- [ ] Second vendor: confirm the paywall prompt appears and stop there. Do not buy.

## F. Food and Money, restaurant path
- [ ] "The restaurant serves it": menu questions are restaurant-phrased, one list, count settles (#80, #81, #164).
- [ ] Deposit or minimum recorded as due, not paid (#165).
- [ ] Per-head menu price and room minimum asked, with provenance. No invented figure.
- [ ] Shopping list shows only what the host buys. No Supplies decor/cleanup for a venue (#18, #21).
- [ ] Budget edit from Money itself (#77, #103).
- [ ] Over-budget gate: a vendor price that pushes over names the cause (#151, #160).
- [ ] "Skip" cannot wipe a whole line by one mis-tap, and Undo lasts long enough (#161).
- [ ] Spend logging: record a payment ONLY as the app's "logged payment" with a test note, no real money. If it needs a real payment, mark BLOCKED.

## G. Calendar and Messages
- [ ] Month, week and day views at 4 dates: today, 7 days out, 1 day out, event day.
- [ ] Dates are computed from creation, not backwards from the event with overdue-at-creation (#26, #169).
- [ ] "Reminders in your calendar": test only on a scratch calendar with the owner's OK, then remove. Otherwise BLOCKED.
- [ ] Messages screen on the live preview: send one message to the alias; inbound reply appears.

## H. The Day and After
- [ ] The Day for a restaurant room: no host bar build, no "pour crew", no oven staging (#37, #96, #97).
- [ ] Day-of at 5:30 PM, 6:00 PM, 11:45 PM, 12:05 AM via the Demo tools clock.
- [ ] Next step and Day agree on what is left today (#46, #47).
- [ ] After with a seeded past event: how many came, thank-yous, recap, one lesson (#44, #100, #174).
- [ ] After money reckoning includes room fee, deposit, tip (#52, #101).
- [ ] Thank-you flow (alias only): text it, email it, mark thanked.

## I. More tiles and settings never opened
- [ ] Co-hosts: invite the alias as a co-host. Check the invite copy ("Only your host sees it" is wrong with co-hosts).
- [ ] Family, Split, Ask, Settings, Stuck?, Pass: open each, record what a host sees. Do not buy the pass.
- [ ] Search (Cmd-K) finds a guest, a vendor, a task.
- [ ] Sign out and back in: the plan, guests and statuses survive (assert survival, not the write).
- [ ] Reload mid-flow on every section: nothing is lost.

## J. Cross-cutting checks
- [ ] Every CTA names its act and every glyph (arrow) appears only when it navigates.
- [ ] No white surfaces, one meaning per status color, confirmations green.
- [ ] Parity against the Dark Neumorphic canvas artifact for Space, Calls, After, and the boards not yet read (AF0-AF6, BX-*). Make it yours, Food, Money have no board located: request one before judging.
- [ ] Section count: the header "N of 12" and "What's counted" panel use one source (#40).

## Report
For each section: PASS/FAIL/BLOCKED counts, new findings appended to ISSUES.md from #179, screenshots numbered continuing from ipad/382 and a new live-iphone/ folder, and anything not checked stated plainly.
