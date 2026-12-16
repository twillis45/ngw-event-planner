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
