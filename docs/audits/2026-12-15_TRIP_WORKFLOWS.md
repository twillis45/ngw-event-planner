# Trip workflows: built, shared or reskin (12/15/2026)

Builder record, branch `neu-trip-workflows`. A builder never scores its own work: the score below is the bar this slice was built to, not a verdict. Evidence: `hostv2/review-artifacts/trip-workflows/` (Couples Trip 1440 text and screenshots, `door-census.json`, `baseline-couples-1440-leaks.txt`).

Trip types in the registry (`eventTaxonomy.mjs`, `travel: true`): Couples Trip, Group Trip, Wellness Retreat, Team Retreat, Bachelorette Party, Bachelor Party, Elopement. A trip of several couples is a Group Trip with couple guest groups. Only Couples Trip and Group Trip get the trip voice (`sectionDirectory.isTripType`).

## Matrix (door census, code: `hostv2/scripts/tripScreenCensus.mjs`, `test/tripScreenCensus.test.mjs`)

| Trip type | Doors | Own (built for it) | Shared (right for any event) | Reskin | Missing |
|---|---|---|---|---|---|
| Couples Trip | 21 | 4 | 16 | 1 | see "Open" |
| Group Trip | 22 | 3 | 17 | 2 | see "Open" |
| Wellness, Team Retreat, Bachelorette, Bachelor, Elopement | 23 | 3 | 18 | 2 | no trip voice (owner call b) |

Before this slice, Couples Trip had 3 own, the Getting around door was a reskin of the local-event sheet, and company contacts were drawn four different ways. After: Rides and rentals and Travel insurance are own screens on the Bookings door; one contact block replaces the four.

Job coverage, Couples Trip at 1440 (read, not scored):

- Lodging: built (confirmation, booking link, who to call, refund window and payments, backup place, check-in and out, arrival notes, occasion).
- Air: built (airports, fare paste, fare cockpit).
- Ground: was one note plus pickup spots. Now built: rental, transfer, train, rideshare, parking, each with a confirmation and cost (`src/lib/tripArrangements.js`, `hostv2/src/TripArrangements.jsx`).
- Insurance: was missing. Now a record on the Bookings door.
- Who's going for two: built (passport expiry, emergency contact, allergies).

## Closed in this slice

1. Company contacts: one function (`src/lib/companyContacts.js`), one block (`hostv2/src/CompanyContacts.jsx`). Every airline, stay, booking, airport, ride and insurer shows call, email, web and map when known, a source line, a count of companies missing a phone, and a typed-entry control for each missing field. Nothing is guessed: values are typed by the host, read from the host's own booking links, or taken from a small table of official pages (Delta, Frontier and Amtrak phones read on their own sites on 12/15/2026; American, United, Southwest, JetBlue, Spirit and Alaska are site-only because no phone could be verified).
2. Google search links removed from the lodging cockpit ("Find their number", "group sales desk"). `lodgingFixesL5Couples.spec.mjs` line 22 was flipped to assert they are gone; this follows the owner rule that a search link is never a contact. Flagged for the reviewer.
3. Copy leakage: trip words live once in `src/lib/tripCopy.js` and are read at the source (door and sheet titles through `voiceLabel`, Bookings steps, the owed row, family link, pass copy, Messages empty state, venue note, Ask blurb, food, venue and bookings page titles). The banned and required terms are one file, `hostv2/e2e/tripCopyTerms.json`, walked by `tripCopyLeak.spec.mjs`.

## Open

Tags: (a) build it, (b) owner call, (c) needs something outside the code.

| Item | Tag | Check that proves it |
|---|---|---|
| Group Trip "Who's going" is the party guest page (RSVP, invite) | (a) | census row flips to own |
| Getting around sheet is shared with local events | (a) | census row flips to own |
| Flights and Lodging cockpits still draw their own contact lines instead of `companyContacts.js` | (a), top follow-up | `everyCompanyHasOneContactRecord` extended to the cockpits |
| `src/lib/cvbIntel.js:27`, `src/lib/stepTarget.js:79` build Google search links | (a) | a test that no module builds a google.com URL |
| Remaining shared-page leaks: Day screen and calendar vendor tasks (`vendorQuestions.js`, `vendorAccountability/playbooks.js`), cost-share "How the money works", risks "A vendor you booked cancels" | (a) | `tripCopyLeak` walking those screens |
| Packing, delayed or canceled flight, ticket name mismatch, split-up flights, currency and time zone | (a) | one spec each |
| A trip day-of mode (the Day screen is the party's); a trip settle-up | (a) | spec |
| `tripCopyLeak` red: Couples 390 ("Guests" label at phone width), Group Trip "Space, seats" in the space sheet, "party" on Risks, "Open the guests" on Messages | (a) | `tripCopyLeak` green at all four runs |
| Full 390 crawls (`tripWorkflowsCrawl`, `TRIP_CRAWL=1`) | (a), not run | the crawl |
| Five non-voiced travel types get the trip voice or their own | (b) | owner ruling |
| Licensed flight data (Duffel) and real-device checks | (c) | owner account and token; a phone |

## Score bar

"Push to preview at 8.0" for this slice means: builder checks green, clean merge with neu-preview, one clean build. Independent scoring and the full regression run come after, by someone else. What a 10+ needs: every (a) row above closed, the Group Trip and 390 walks run green, the cockpits on the one contact function, and real-device checks.
