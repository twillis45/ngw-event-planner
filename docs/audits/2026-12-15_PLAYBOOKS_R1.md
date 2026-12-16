# Playbooks round 1: the matrix, and the food gaps for trips and caterers (12/15/2026)

Builder record, branch `neu-playbooks-r1`. A builder never scores its own work. Evidence: `hostv2/scripts/playbookMatrix.mjs` (loads the real playbooks, taxonomy, door list and food readers through Vite SSR; writes `2026-12-15_PLAYBOOK_MATRIX.json`). The committed JSON is the BEFORE run (code at origin/neu-preview).

## 1. Event type x module (56 taxonomy types, 49 playbooks)

Cell: S = the playbook carries steps or asks for it, g = the shared screen only, . = absent. The cell test is a keyword read of each playbook's steps, asks, purchases and vendors (regexes in the script), so S means "mentions", not "is complete". The full 56-row table is in the JSON (`table`).

| Module | specialized | generic | absent |
|---|---|---|---|
| Guests | 43 | 13 | 0 |
| Food / Catering | 49 | 7 | 0 |
| Lodging / Stay | 31 | 1 | 24 |
| Flights / Travel | 8 | 3 | 45 |
| Rides / Rental | 27 | 2 | 27 |
| Money | 23 | 33 | 0 |
| Seating | 23 | 31 | 2 (both trips) |
| Day-of | 49 | 1 | 6 |
| Invite | 37 | 19 | 0 |
| Vendors | 47 | 9 | 0 |
| Insurance | 7 | 0 | 49 |
| Gifts | 18 | 0 | 38 |
| Calendar | 0 | 56 | 0 |

Consistency findings (8): seven taxonomy types have no playbook (Product Launch, Town Hall, Training / Workshop, Award Ceremony, Networking Event, Wellness Retreat, Other), so they get only the shared floor; Wellness Retreat is a travel type with food and no stay-aware food ask. Group Trip has 0 purchases and 0 vendors, so its Food and Vendors cells are the shared screens. Couples Trip asks `trip_kind` (cruise, all-inclusive, city) and no food reader takes the answer.

## 2. FOOD x STAY TYPE (trips), before

What the app could record: only "How are guests staying?" (four answers) and Couples Trip's `trip_kind`. The only stay fact any food reader took was the kitchen (true for a rental, false for a room block).

| Stay | Recordable | Feeds food | Gap | Evidence |
|---|---|---|---|---|
| All-inclusive resort | Couples only (trip_kind) | no | large | answer stored, no reader takes it; meal plans offered are the same three |
| Hotel | yes (room block) | kitchen only | small | no breakfast, dinners-out or per-person food question |
| Airbnb / rental / house | yes | kitchen only | small | no who-cooks, groceries or cost question |
| Cabin or campground | no | no | large | host cannot say it |
| Cruise | Couples only | no | large | same as all-inclusive |
| Hostel | no | no | large | |
| With family or friends | no | no | large | no hosting contribution question |
| Day trip | no | no | large | |
| Mix of stays | "Guests book on their own" | no | large | kitchen reads null |

## 3. CATERING x SERVICE STYLE, before

42 of 49 playbooks involve a caterer (a caterer answer or a Catering vendor). Styles named by the options of their food calls, count of playbooks: drop-off 11, potluck 15, buffet 8, plated 8, passed 7, dessert 7, stations 5, family-style 4, BBQ 4, food truck 3, bar 2, full service 1, pickup 0, boxed lunches 0. 18 playbooks with catering name no style at all (Watch Party, Game Night, Fish Fry, Crab Feast, Conference, Team Retreat, Fundraiser / Gala and others). Only Wedding and Sweet 16 ask a catering style, and Friendsgiving, Thanksgiving and Dinner Party ask their own; every other caterer pick is one yes-or-no (hire or not), usually "Drop-off catering".

The caterer record (`vendorQuestions.js`) is ten status lines, all "Not tracked yet" unless a count is held. Add-ons not captured at all: guarantee date, deposit and minimum, allergen labeling, rentals, chafing and equipment, serviceware, tasting, leftovers. Dietary, staff, setup time and service style exist as lines with no answer control.

## 4. What a host sees (browser)

The before/after capture (`hostv2/e2e/playbooksR1Capture.spec.mjs`) could not get a Playwright slot in time (9 runs queued, load 7 to 12). See the handoff for what was and was not rendered.

## 5. Gaps ranked (severity x reach), tagged

| # | Gap | Tag | Check |
|---|---|---|---|
| 1 | Trips cannot record most stays; food ignores the stay | (a) | `test/stayAndServiceTables.test.mjs` loops every stay |
| 2 | Caterer path is one yes/no; no style, no style-specific asks | (a) | same file loops every playbook x style |
| 3 | All-inclusive and cruise still offer a meal plan | (a) | meal plans offered is empty for meals:'all' |
| 4 | Per-person food budget does not reach Money | (b) | money graph is off limits this round; hook in the table |
| 5 | Caterer record has no answer controls (guarantee, deposit, tasting, leftovers captured only as new calls now) | (a) partly | add-ons count in the matrix |
| 6 | Seven types without a playbook; Wellness Retreat has a trip voice gap | (b) | |
| 7 | Whether an all-inclusive trip gets a food plan at all: DEFAULT chosen, yes but only the exceptions (dinners out, food needs, drinks and tips) | (b) confirm | |
| 8 | 14 style options is long at 390; owner may trim | (b) | |
| 9 | Real hosts' stays and caterers beyond these lists | (c) | |
