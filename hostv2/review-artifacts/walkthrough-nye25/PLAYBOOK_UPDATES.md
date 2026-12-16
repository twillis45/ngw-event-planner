# Playbook updates: venue, restaurant, ride, delivery, party bus

Source: second iPhone pass, 2026-12-16, findings #199-#214 in ISSUES.md, plus a
read-only code survey. ASCII only. Paths are under `demo/`.

## What the four walks showed

| Walk | Text typed | What the plan did |
|---|---|---|
| NYE, private room at a restaurant, 25 | "...private room at a restaurant, Dec 31" | Same plan as an at-home NYE. "Where is your place?", 9-item shopping list. |
| NYE at home, 15 | "NYE at home for 15" | Identical shape to the restaurant plan. |
| Birthday dinner for 10 at a restaurant | guided form plus "dinner at a restaurant" | Home shape: address question, 6 food items, 16-item shopping list. |
| Night out with a party bus, 12 | "night out with a party bus for 12" | Read as a Birthday. No transport booking anywhere. |

Root cause, confirmed in code: the plan only knows `home` or `venue`
(`src/lib/venueFor.js` lines 103 and 468). The restaurant branches in
`playbooks/index.js` (lines 3652, 3670) test `kind === 'restaurant'`, which
`venueFor` never returns, so they never fire.

## Where each thing goes (answers to "where would it go")

| Host need | Home today | Slot that exists | Slot to add |
|---|---|---|---|
| Restaurant name, address | Venue sheet, `HostShellV2.jsx:17640`, name-or-address only | `venueFor` reader | A stored `venueKind` (restaurant, bar, hall, rooftop, home) |
| Restaurant phone, site, contact | Legacy `App.js` writes `venuePhone`, `venueEmail`, `venueContact`; hostv2 does not | `venueContact` free text on Space place-notes | Venue sheet fields, read through `venueFor` |
| Reservation (OpenTable, Resy, direct) | Nowhere | None | One `reservation` record: `{ provider, confirmationNumber, link, partySize, time, depositNote }` on the event, read through `venueFor` |
| Minimum spend, room fee, deposit | Playbook purchase rows only | `index.js:6247` | Surface on the venue sheet, feed Money |
| Rideshare (Uber, Lyft) | Advice text; role "Rideshare / car service staging" in NYE (`newYearsEveParty.js:201`) | Role row exists | Light-handoff link per UX_07: "Open Uber", "Open Lyft" |
| Delivery (DoorDash, Grubhub) | Role "Late-night food drop" (`newYearsEveParty.js:202`); only Instacart exists (`lib/doItForMe.js:777`) | `orderLinks` builder | Same builder, new links labeled by destination |
| Party bus, charter | Roles exist only for bachelor and bachelorette | `bachelorParty.js:117`, `bacheloretteParty.js:123` | Add the row to NYE, birthday and a new night-out type |

## Rules these must follow (read, not guessed)

- UX_07 CTA truthfulness: a link that leaves the app is a light handoff and is
  labeled with the destination ("Open Uber", "Search OpenTable"). Never a
  primary button, never "Book". Copy actions say "Copy". Record-only says
  "Mark" or "Record". The app does not book, so it must not say it does.
- UX_08 source of truth: a reservation the host typed is user-entered and
  shown as theirs. Do not show it as confirmed by the restaurant.
- No OpenTable, Resy, Uber, Lyft, DoorDash or Grubhub integrations exist, and
  none are claimed. Only links.

## Systematic changes, in order (each is one reader, no one-offs)

1. **Venue kind is stored, then read once.** Add `venueKind` to the venue
   sheet and make `venueFor` return it (restaurant, bar, hall, other, home).
   `knownFacts.venueKindOf` stays as the inference fallback when the host has
   not chosen. Update the `venueSourceProof.test.js` baseline in the same
   commit. This revives the dead branches at `playbooks/index.js:3652, 3670`.
2. **Creation reads the venue words.** "at a restaurant", "private room",
   "at home", "party bus" set `venueKind` and the type at parse time, the same
   path the parser already uses for occasion, headcount and date. Show the
   result in "What I heard" so the host can correct it. Move the "I read this
   as a birthday because you said party" caveat above the button.
3. **Playbooks branch on `venueKind`, not on type.** One field in the
   playbook schema (`playbookSchema.js`): `whenVenueKind`. Restaurant swaps
   the shopping list and menu sizing for: reservation, deposit or minimum,
   headcount deadline, set menu vs a la carte, cake or corkage, split the
   check. Tasks, risks and decisions use the existing `whenChoice` and
   `whenMode` gates, so no new engine.
4. **Reservation record.** One field set, one writer (venue sheet), one reader
   (`venueFor`). Invite, The Day, Checklist and Money read it from there.
   Search indexes it (see 7).
5. **Link builder.** One module, modeled on `lib/doItForMe.js orderLinks`,
   for ride, delivery and reservation search links. Each entry carries a
   label, a destination host and its UX_07 level, so `ctaNamesTheAct` and
   `ctaSourceOfTruth` can gate the whole table at once.
6. **Roles.** Party bus and venue coordinator rows added to the playbooks
   that need them through `vendors[]`, with the intake roster in
   `vendorCategoriesByType.js`. A night-out type gets its own playbook file
   (`data/nightOut.js`) rather than borrowing birthday.
7. **Search.** Two separate fixes:
   - Place lookup (`lookupAddresses`, `HostShellV2.jsx:1003`) searches the
     open web by address (OpenStreetMap, or Google Places when a key is
     set). A restaurant NAME often returns nothing from OpenStreetMap, so add a
     name-first path and keep "type it yourself" as the honest fallback.
     Do not present a lookup result as confirmed by the venue.
   - In-app search (`shellLists.js:18`, `HostShellV2.jsx:30136`) matches only
     section subtitles and a plan's `venueFor(e).name`. Add the venue name,
     address, reservation number and vendor names as their own result type,
     and add section names so "venue" finds Venue.

## Gates to extend (not new test families)

`playbookContract`, `parity` (eight sections), `playbookRegistry`,
`playbookFloor`, `ctaNamesTheAct`, `ctaSourceOfTruth`, `venueSourceProof`,
`decisionWireProof`, `typeParity.spec`. Add: every playbook that declares
`whenVenueKind` has a restaurant fixture; every link-table entry has a UX_07
level; the search index has one entry per venue field.

## Not verified

- Whether the venue field's focus failure on iPhone (#202) is a product bug.
  Needs a second device.
- Backend persistence for a new reservation record was not surveyed.
- Nothing here was built or run; this is a plan from observed behavior.

## Tile and page names should follow the playbook (owner note, 2026-12-16)

Today the names are fixed for every event type. The single source is
`PART_TITLE` in `hostv2/src/PartsKitV2.jsx:43` (food, venue, money, vendors,
calls, checklist, date, space, seating, risks, meaning), with the long titles
in their own files (for example `SPACE_TITLE` in `SpacePartPage.jsx:19`,
"Space, seats & helpers"). The tile board, the page headings, the back links
and in-app search all read these, so one change point exists.

What the walks showed: a party-bus night out still shows tiles named Venue,
Food, Hiring ("Venue / party room", "Catering", "Entertainment (clown,
magician, DJ, bounce house)", "Cake"), Space & helpers and Seats. The venue
page asks "private home, or a venue?". None of it names a bus, a route, a
reservation or a tab.

Proposed (names are proposals for the owner to rule on; each follows
UX_06 plain host language, no hospitality jargon):

| Tile | Home party (today) | Restaurant dinner / private room | Night out with a bus |
|---|---|---|---|
| Venue | Venue | The restaurant | Stops |
| Food | Food, drinks & supplies | Menu & the tab | Food & drinks |
| Hiring | People you're hiring | Bookings | Rides & bookings |
| Space & helpers | Space, seats & helpers | Table & arrival | Pickup & who's coming |
| Seats | Seats | Seating | Seats on the bus |
| Money | Your money | Tab, deposit & tip | Split & budget |
| Checklist, Calls, Calendar, Risks | unchanged | unchanged | unchanged |

How to do it without one-offs:
1. Add `ui.partTitles` (partial map, same keys as `PART_TITLE`) to the
   playbook schema (`playbookSchema.js`). Missing keys fall back to today's
   defaults, so nothing changes for the 45 existing playbooks.
2. Make `PART_TITLE` a function of the event's resolved playbook and
   `venueKind`: `partTitle(event, 'venue')`. Every reader (tile board,
   page heading, back link, search index, "What's counted") calls it. Grep
   for any remaining literal of the old names as a gate.
3. Gate: a test that every playbook's `ui.partTitles` keys are known part keys
   and that no tile label is a string literal outside the registry.
4. Search (finding #205) indexes the resolved names, so "restaurant" finds
   the tile on a restaurant plan and "venue" still finds it by alias.

## Food source: restaurant is not a caterer (owner ruling 2026-12-16)
The shared food decision has three sources (cook, caterer, potluck). Add restaurant sources as their own family: dine-in at the venue, restaurant pickup, restaurant delivery. Follow-up calls attach to the source, not to a global list: caterer calls (courses, servers in the contract, service timeline, headcount date, deposit or minimum) fire only for caterer; pickup asks pickup window, who collects, how it is kept warm, the order-ahead lead time; delivery asks delivery window, who receives, and the link-out to the delivery service (UX_07 light handoff, labeled by destination); dine-in asks the venue's package, per-head price and minimum. Where the data goes: one `foodSource` value read by the decision engine and the Food page, never a string match on vendor names. See ISSUES.md #276.

## Priorities: single source, honesty first (2026-12-16, from findings #1-#362)

Method. Every finding was grouped by the one reader or writer it comes from,
not by screen. Ranked by (1) can it lose host data or record a false fact,
(2) how many screens it touches, (3) whether a gate can close the class.
Each row names the single source to build, what retires, and the gate. Per
the repo rule, a gate is done only when the fault is reintroduced and the gate
is seen failing (red-proof). No row is a one-off patch; any row that cannot
name its single source is not ready. ASCII only. Paths under `demo/`.

### P0 - stop losing data and stop recording false facts

| # | Single source to build | Findings it retires | Gate |
|---|---|---|---|
| P0-1 | **One field, one writer, merge-not-replace.** A form save writes only fields the host changed; an empty untouched input never overwrites a stored value. | #347 (Make it yours form wiped the stepper-saved moment), #348 (truncated "why", likely a save race) | Test: save form A, then form B with empty fields, assert A survives. Red-proof by restoring replace-on-save. |
| P0-2 | **Claim basis on every status write.** Every done/covered/confirmed/bought value carries `basis`: `act` (the app did it, e.g. a send), `evidence` (a typed value or a returned reply), `host_claim` (the host tapped), `inferred` (the app guessed). Only `act` and `evidence` may turn a tile green; `host_claim` shows as "You said" and counts as its own tally; `inferred` always asks for confirmation. Extends `claimBasis.js` (tier = basis, verificationStatus = settlement) rather than adding a classifier. | #353 (12 risks cleared with no evidence), #249, #112, #165, #172, #178 (Deposit paid, Locked in, I've covered this), #264 (3 DIY = covered), #267 (a test string reads Set), #272 and #306 (Got it books the estimate as spent), #356 and #358 (confirm a plan-inferred step), #339 | `claimBasisProof` test: no status setter compiles without a basis; every green read takes a basis list. |
| P0-3 | **One-tap links must confirm.** RSVP answer links land on a page that needs a POST to answer; a GET (scanner, preview) must never record a reply. Needs the backend RSVP route read before ruling. | #295 (a Yes recorded about 40 seconds after send, twice, no human action) | Backend test: GET to the answer URL changes nothing. |

### P1 - one answer to "how far along am I" (the count fix)

| # | Single source | Findings it retires | Gate |
|---|---|---|---|
| P1-1 | **`progressFor(event)` returns `{ done, total, unit, inputs[] }`.** Your plan, Next step, Checklist, section headers, toasts and "What's counted" all read it. Units are named once ("sections", "steps", "plan parts") and a header may not mix them. The denominator may not change mid-plan without a stated reason. | #240, #237, #260, #342 ("All 6 plan parts handled" beside 6 of 12), #251 (0 of 5 after 3 answers), #357 (toast and header disagree, confirms do not move 3 of 21), #362 ("3 of 3 covered" beside "isn't booked"), #269 (open calls 2 to 1 to 3), #341 | Test: every rendered count on a fixture plan equals `progressFor` output. Red-proof by hardcoding one. |
| P1-2 | **A section is done only if it can be finished.** Each of the 12 declares `finishableBy`: `now`, `date` (needs a date after today), `others` (needs guests or vendors to act). The tile shows a distinct "waiting on others / on the date" state instead of grey "Open". Optional sections are not in the 12 (Make it yours, #245, #346). | #352 (Checklist cannot finish before the party), #343 and #359 (Venue "Booked" at home), #345, #346, #249 | Test: no section lacks a finishable path on the NYE fixture. |
| P1-3 | **Adding a thing never erases a done state.** A new unbooked vendor opens a to-do on its own row; it does not reopen the section. | #360 (adding one vendor dropped Hiring green to grey, 8 to 7 of 12) | Test: add vendor, assert section state is a function of required rows only. |

### P2 - one venue kind, one food source (already designed above; ranked here)

| # | Single source | Retires | Gate |
|---|---|---|---|
| P2-1 | `venueKind` stored, read once through `venueFor` (steps 1-4 above). Add a state **"the venue provides this" / "not applicable"** that closes an item honestly. | #199-#206, #247, #262, #270, #272, #275, #278, #359 | `venueSourceProof` baseline plus a restaurant fixture per playbook. |
| P2-2 | `foodSource` includes the restaurant family (section "Food source" above). | #221, #258, #259, #269, #274, #276 | Caterer-only calls fire only when the source is caterer. |
| P2-3 | `partTitle(event, key)` from the playbook (section "Tile and page names" above). | #219 | No tile label literal outside the registry. |

### P3 - one clock, one route table, one number-source rule

| # | Single source | Retires | Gate |
|---|---|---|---|
| P3-1 | **`dueFor(step, event, now)`**: lateness and "due tomorrow" are computed against the plan's creation date and the event date, never stored text. A step cannot be late before it could have been done. | #6, #229, #234, #236 ("6 days late" on a new plan), #361 ("due tomorrow" for a Dec 31 event added Dec 16), #253 (RSVP deadline default with no basis), #338 (Calendar contradicts the plan on Dec 27/28) | Test: a plan created today has zero late steps. |
| P3-2 | **One route table (`resolveRoute`) with a destination per CTA and a test that each CTA lands where its label says.** Add stable layout: a confirmation block may not move tap targets. | #333, #351 (helper buttons open place checks), #343 (Booked opens hiring), #355 (last risk opens Venue), #252, #265, #273, #277 (layout shift mis-taps one tap from "Log a payment"), #335 | Click-through gate (real pointer, per UX rule) over every CTA on the fixture. |
| P3-3 | **Every number carries a source id and prints its inputs.** An estimate is never relabeled as spent. | #250 (+30% NYE premium has no source), #254, #263, #278, #279, #306, #248 | `*_SOURCES` registry check: no rendered figure without a registry entry. |

### P4 - discovery and handoff

| # | Single source | Retires | Gate |
|---|---|---|---|
| P4-1 | **One retailer and link table** (id, label, search URL template, item kinds). Playbook "where" values reference ids. Adds Total Wine once. Ride, delivery and reservation links join it with UX_07 levels. | #312, rides, delivery, reservation search (steps 5 above) | `ctaNamesTheAct` and `ctaSourceOfTruth` over the whole table. |
| P4-2 | **One search index** over venue fields, section names (resolved by `partTitle`) and vendors. | #205, venue lookup (step 7 above) | One index entry per venue field. |

### Order of work and why

1. **P0-1, P0-2, P0-3** first: they lose data or record things that did not
   happen, and P0-2 is the precondition for every green dot meaning anything.
2. **P1-1, P1-2, P1-3** next: with a basis on every status, the counts and
   the "finishable" rule make the plan truthful end to end. Until then an
   honest host stalls at 7 of 12 while a dishonest tap reaches 8 (the
   Risks finding).
3. **P2** next: it removes the home-party content shown on restaurant and
   night-out plans, which is the largest source of false "to do" items.
4. **P3** then: clock, routes, sources. P3-2 is cheap and removes the worst
   mis-tap hazards early; pull it forward if a slot opens.
5. **P4** last: discovery and links do not make the plan lie, they make it
   more useful.

### What this plan does not do

- It does not add integrations. OpenTable, Resy, Uber, Lyft, DoorDash and
  Grubhub stay links only (UX_07).
- It does not change the one-tap-covers behavior for risks silently: a
  `host_claim` is allowed, it is just counted and labeled as the host's word.

### Not verified (this section)

- P0-3 depends on the RSVP backend, which was not read.
- P1-2's `finishableBy` values for all 12 sections were derived from one NYE
  home plan; other types need the same walk.
- Nothing here was built or run.
