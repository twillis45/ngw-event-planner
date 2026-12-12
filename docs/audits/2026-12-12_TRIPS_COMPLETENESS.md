# Trips Completeness Audit: what is missing (12/12/2026)

Read at `origin/neu-trips` c9b94ccff (read-only detached worktree, no source edited). Sibling of the [Trips End-to-End Audit](2026-12-12_TRIPS_E2E_AUDIT.json), which asked "does each flow have a spec that asserts the outcome". This one asks "is the flow, the step and the wording there at all". Owner's concern, 12/12/2026: "We have not been comprehensive enough with trips... Any gaps, blind spots and wedges."

Evidence rules. Every file:line below was read at this commit. "Verified absent" means a case-insensitive grep over `src`, `hostv2/src` and `backend/app` (tests, fixtures and sample data excluded) found nothing, and the grep is named. Anything else is marked **hypothesis**. Nothing was run in a browser for this audit; claims about what a host sees come from reading the strings and the code that gates them.

## What to build, in order

| # | Build | Why (evidence in this file) | Size | Wedge |
|---|---|---|---|---|
| 1 | **A person-by-person money ledger for a group trip, with a "pay before we book" deadline** and a stated drop-out rule. Track each traveler's deposit against the stay and the non-lodging shared costs; one tap writes the "your share is $X by DATE" message. | The Group Trip playbook tells the host to "Collect each person's deposit within 48 hours" (`groupTrip.js:189`) but the app has no deposit-by-person ledger and no browser spec for "Who pays for what" (E2E audit F19, high). Airbnb removed split payments, so every group does this by hand. | M | W1 |
| 2 | **Let each traveler enter their own arrival** (airport, flight number, date, time) from the invite or a helper link, and turn it into "who lands when, who can share a ride". | Arrivals are host-typed only (`HostShellV2.jsx:8430-8508`); the RSVP table has no arrival field (`rsvp.py:347-350` carries only `lodging_pick` and `date_picks`). No flight number exists anywhere in code. | M | W3 |
| 3 | **Close the stay loop**: dates and a decide-by deadline on each shortlisted place, a re-check-the-price nudge, and a one-line "what we agreed" the group can find. | The shortlist, vote and booked tracking exist (section B), but an option carries no check-in or check-out of its own and its price is never re-read. | S | W2 |
| 4 | **A car and ground-transport door**: a dated rental-car search link, plus a place to record pickup, return, driver, and confirmation. | Car rental has no search door, no field and no step: only a per-guest "renting" flag (`travelPlan.js:38`). Group and couples playbooks name no car step. | S | none (gap) |
| 5 | **Documents for a trip abroad**: per-traveler passport expiry checked against the return date, visa or entry-form status, and the insurance policy. All typed by the host, nothing read. | Steps say "Check every traveler's passport" (`index.js:1914`) but nothing stores an expiry or a status, so the step can only be ticked, never answered. | M | W5 (thin) |
| 6 | **Hotel and flight "paste the confirmation, confirm the fields"**: one parser for a pasted confirmation or results page that fills airline, flight number, times, hotel, dates, total, with the user confirming each field. | Flights are two numbers and an airline (`TripFlights.jsx`); a hotel can only be saved from a Google Hotels results paste. | M | W4 (thin) |
| 7 | **Fix the wording and the test holes**: remove the "your guests" strings a couple can reach; run the Flights unit file; add a browser spec for a couples trip and for a group-trip split. | Section A voice table; E2E audit F17, F19, F25, F26. | S | none |

Items 1 to 3 are the ones with the strongest outside evidence (section D). Items 4 and 5 are completeness gaps the owner named; they have no wedge claim.

## A. Steps and wording, per trip type

### Where the steps come from

- **Group Trip** is `src/lib/playbooks/data/groupTrip.js`. It declares itself "A DESTINATION, MULTI-DAY OCCASION" (`:22`) and "authors no `lodging` decision" (`:26`), so the destination toolkit's steps and decisions are layered on top (`DESTINATION_TASKS`, `playbooks/index.js:1862-1929`).
- **Couples Trip** is `couplesTrip.js`, declared `meta.audience: 'pair'` (`:116`). A pair plan drops every step and decision tagged `forGroup` (`playbooks/index.js:2062`; test `aPairPlanHasNoGroupDestinationStepsOrEstimate.test.js`, `couplesTripDestinationDecisions.test.js`).
- **Abroad**: any destination event whose place names a non-US country (`venueCountry`) gets the `intl_t_*` steps (`index.js:1809`, `:1913-1924`). Group Trip is never asked "Are you leaving the United States?"; the country has to come in with the place. A Couples Trip is asked (`couplesTrip.js:203`) and also gets its own passport and STEP steps that suppress the shared copies (`covers:`, `index.js:2065`).
- **Friendsgiving and Thanksgiving Hosting are not trips.** They are local gathering playbooks (E2E audit F21, F22) and `isTripType` is `/trip|couple/` only (`sectionDirectory.js:72`). A destination Reunion, Wedding or Bachelorette inherits the group destination steps, not the trip voice. Bachelor and bachelorette trips have their own playbooks on purpose (`groupTrip.js:16-20`).
- **Section names** come from `VOICE.trip` in `sectionDirectory.js:74-83`: "Where you're going", "Who's going" (the couple version says "The two of you, and what you need"), "Meals & groceries", "Bookings", and no floor plan. A couple additionally loses "Space, seats & helpers" and gets "Travel & where you are staying" (`stayWords.js`).

### Host (Group Trip): the steps in order, against the real sequence

The host sees these playbook steps (quoted from `groupTrip.js`):

| Real step | Host sees | Verdict |
|---|---|---|
| Pick dates, poll | `:186` "Offer two or three date ranges and give everyone three days to answer" (guests tick on the invite; E2E F14) | Present, good |
| Who is going | `:187` "Ask each person for a firm yes. "Probably" and "I'll try" are not a yes until the deposit is paid" | Present, good wording; no ledger to prove the deposit (see C) |
| Destination | Not a step. Venue door says "Where you're going" (`sectionDirectory.js:76`) | Present but weak: nothing helps choose a destination |
| Budget | `:188` "Put the money plan in writing before anyone books: what is shared, what each person pays on their own, how the place is split, and when you settle up"; calls `money_plan`, `split_rule` (`:105`, `:119`) | Present, good |
| Lodging | `:190` "Book the place: check its cancellation policy before you pay, and pay by credit card through the booking site, never by wire transfer, gift card, or a payment app"; `:191` check the listing address against the owner | Present, good; the finding tools are section B |
| Transport in | `:192` "Send everyone the dates and the town so each person books their own flight or drive"; call `travel_booking` (`:133`). Preparation beat: "Send the arrival plan: who lands when, and which people land within about 90 minutes of each other and can share a ride" (`:226`) | Present but weak: the beat asks for something the app only partly produces (C-2) |
| Ground transport and car | Destination layer only: "Are you providing group transport?" (`index.js:1722`) and "Confirm the ground-transport plan — shuttle, self-drive, or real rideshare coverage" (`:1899`) | Present but weak: no car-rental step, no one-way or pickup detail |
| Activities | `:197` "Reserve the group dinners. A table for the whole group needs a booking"; tee times only when golfing (`:193`); "Your days" door | Present, good; no activities step beyond dinners and golf |
| Documents, abroad | Destination `intl_t_entry`, `intl_t_passport`, `intl_t_insurance`, `intl_t_health`, `intl_t_cards`, `intl_t_phone`, `intl_t_step`, `intl_t_copies`, `intl_t_customs` (`index.js:1913-1924`); Mexico-only `intl_t_mexico` | Present, good wording; every one is a tick, none stores an answer |
| Money split | `:189` deposit within 48 hours, `:198` "Collect the rest of each person's share" at T-30d; cleanup beat "Log each shared cost as it happens, with who paid" (`:249`) | Present, good wording; weak tooling (C-6) |
| Packing | None for a group trip | **Missing** |
| Day-of itinerary | Arrival-day beats only (`:226-246`): keys, walk the place and photograph, report within 72 hours, rooms, house norms, location sharing, the group dinner. Playbook says "a schedule past the arrival day" is deliberately not authored (`:47-53`) | Present for day 1; later days are the host's "Your days" |
| Return | Nothing: no check-out, no departure rides, no last-day beat. Cleanup holds only the cost log (`:247-250`) | **Missing** |

A Group Trip host also receives destination steps written for events like weddings: "Call the destination's visitors bureau — it's free (hotel tax pays for it). Ask for: room-block options at 2-3 price points" (`index.js:1875`), "Confirm the room block or share group hotel options with guests" (`:1876`), "Drop welcome bags at the hotel for out-of-town guests" (`:1929`), and the calls "How are guests staying?" (room-block options, `destLodgingOptions.js:23-28`) and "Any guests with heart or lung conditions?" (`index.js:1737`). For friends on a girls' trip these read as an event planner's voice. **Hypothesis**: some hosts will find them out of place; no test asserts they are right for a Group Trip.

### Couple (Couples Trip): the steps in order

Quoted from `couplesTrip.js` (the plan is gated by the answers to nine calls: kind, budget, who books, flying, abroad, insurance, surprise, accessibility, 65 or older, `:145-262`).

| Real step | Couple sees | Verdict |
|---|---|---|
| Pick dates | None. No poll for two | Missing, arguably correct for two. **Hypothesis**: couples still need to find shared dates; not tested with users |
| Destination | `:306` "Sit down together and decide the budget before you pick the destination" (when budget is not yet agreed); anniversary: "Choose a place or an experience that says something true about the two of you" (`:307`) | Present, good |
| Who is going | "Who's going: The two of you, and what you need" (`sectionDirectory.js:77`) | Present, good |
| Budget | `:306` the step above; risk "The budget becomes the argument" (`r_money`, in `risks`) | Present, good. No split default for two, by design: "No source gives a default for how two people split costs" (knowledge.note) |
| Lodging | `:317` book three to six months out or "within a week of the stay" with free cancellation, `:318` cancellation policy and card payment, `:319` check the listing address | Present, good, and shows both timing ranges instead of picking one |
| Flights | `:333` domestic fares, `:334` international, `:335` "Book with the airline directly if you can" (24-hour rule), `:336` Real ID or passport, `:337`, `:338` accessibility and TSA Cares | Present, good; the strongest part of either playbook |
| Ground transport and car | Pair keeps `dest_t_transport` with its gate removed: "Confirm the ground-transport plan — shuttle, self-drive, or real rideshare coverage" (`index.js:1899`) | Present but weak: shuttle wording for two people; no car-rental step. Playbook note: "road-trip or driving-day limits" left out for lack of a source |
| Activities | `:354` "Reserve the dinners, tours and activities that fill up", `:355` "Finalize the itinerary, and leave room in it" | Present, good |
| Documents, abroad | `:341` "Check both passports now. Routine processing takes 4 to 6 weeks..." `:342` validity, `:343` Europe entry, `:344` Global Entry, `:309` travel advisory, `:357` STEP | Present, good. "a general visa lead time" is explicitly left out (knowledge.note) |
| Insurance | `:328-330` windows, Cancel For Any Reason, card coverage | Present, good |
| Packing | `:356` "...Make a packing list" tacked onto "Confirm every reservation"; `:358` "Pack, and download your travel documents" | Present but weak: two clauses inside other steps, no list |
| Day-of | Arrival-day beats: "Travel days count as full days, so plan nothing big for this one" (`:396`), photograph the rental (`:399`), one anchor activity a day | Present, good |
| Return | Nothing | **Missing** |
| Money split | None (deliberate) | Missing by design; no screen either (C-6) |

### Host voice vs couple voice

| Surface | Voice check | Evidence |
|---|---|---|
| Stay words | Fixed for two: "Sort where you are staying" vs "Sort where everyone stays" | `stayWords.js`; `aPlanForTwoNeverSaysEveryone.test.js` pins it |
| Section doors | Fixed for two: no seating or space door; "Who's going: The two of you" | `sectionDirectory.js:77`, `:100-123` |
| Group-worded destination calls and steps | Dropped for two | `couplesTripDestinationDecisions.test.js` |
| **Plan-parts line** | A couple reads "Your plan has a few parts: the date, the place, your guests, the food, and the rest." | `HostShellV2.jsx:17052` (no pair branch) |
| **Next-action label** | Section hint "Tell your guests" | `HostShellV2.jsx:16175` |
| **People page** | "Know who's coming." with "Everything about your guests in one place." | `PeopleSurface.jsx:119-120` |
| **Rank reason** | "This is the moment your guests will remember — worth deciding yourself." | `HostShellV2.jsx:125` (shown when a row delivers a heart moment) |
| **Updates** | "Your update to every guest" aria-label and "every guest's invite" | `HostUpdates.jsx:60`; the kit says "The news for every guest" (`UpdatesPage.jsx:92`, per E2E audit) |
| Group trip host | Everything above reads "guests", while the trip's own doors say "Who's going" | same lines |

`isPairEvent` is read in five places in `hostv2/src` (`PartsKitV2.jsx:187`, `:222`; `HostShellV2.jsx:38`, `:39`, `:6151`) and eight library files. A grep for "your guests" or "every guest" in `hostv2/src/*.jsx` returns 33 lines (some are code comments); the ones quoted above have no pair or trip branch. **Which of those 33 a couple actually reaches is a hypothesis**; the five above are on the plan page, the checklist and the People surface, which a couple opens. There is no test that scans for group words on the whole couple surface; `aPlanForTwoNeverSaysEveryone.test.js` pins the set the owner found on 12/10, not the class.

## B. Finding places, and bringing back what is found

### Lodging (Airbnb and Vrbo): the full loop

| Stage | What the host can do | Where |
|---|---|---|
| Open a search | Three doors built from the plan's town, dates, party and budget: "Search Airbnb" (checkin, checkout, adults capped at 16, `price_max`, proven amenity filters), "Open Vrbo" (destination, dates, adults only), "Search hotels" (Google Travel `ts` parameter carries dates and party, only when it can be built truthfully). Each door states only what its own URL carries. | `lodgingIntel.js:2178` (`lodgingSearchLinks`); `appliedByEveryDoor` `:2370`; `googleTravelTs.js:152`; cockpit copy `LodgingCockpit.jsx:1630-1638` |
| Bring results back, no server | Paste a whole results page ("Paste the whole results page and every card on it is read right here"). Cards are parsed in the browser into name, kind, place, bedrooms, beds, price shown, rating, amenities, photos. | `extractListingCandidates` `lodgingIntel.js:1143`; `candidatesFromGroups` `:1348`; paste box `LodgingCockpit.jsx:1835` |
| Bring results back, no paste | A bookmarklet the host runs on the page they are already viewing; it collects listing links plus card text, allowlists the host and the photo CDN, and returns through the URL fragment. Airbnb and Vrbo only. | `lodgingBookmarklet.js:37`, `:127-211`; landing `HostShellV2.jsx:8152-8180`; built `:20789` |
| Paste a link | One listing link is read server-side for its published share metadata (title with beds and baths, one image), on a host click. A search link is refused and named ("our own door"). A hotels link is named as a link, not the hotels ("I don't open links"). | `unfurlListing` `lodgingIntel.js:864`; backend `lodging.py:275` (`/api/lodging/unfurl`) and `:587` (`/results`); `looksLikeSearchUrl` `:2540`; `aHotelsLinkIsNotTheHotels.test.mjs` |
| Hotels | Hotels come back only by pasting the Google Hotels results page (or one hotel's page, detected and named). No Booking.com door, no hotel API. | `looksLikeHotelsResultsPage` `:2561`, `looksLikeHotelDetailPage` `:2623` |
| What comes back | Name, type and place, bedrooms, beds, sleeps, price (stored as `priceShown`, never a total), rating, amenities, host-pasted photos, cancellation tier typed by the host. Each field carries provenance: read vs typed. Dates and the party come from the plan, not the listing. | `normalizeLodgingOption` `:207`; `LODGING_FIELD_LABELS` `:2748`; `lodgingProvenance` `:2768` |
| Rank and compare | Scored against budget, party size and must-haves; side-by-side compare up to a cap; "Name the town and the searches open up" when no town. | `rankCandidates` `:1515`; `lodgingCompare` `:3118`; `lodgingSearchBlocked` `:2146` |
| Attach to the plan | A pick sets the stay; a pick is not a booking (`aPickedStayIsNotABookedStay.spec.mjs`); the stay line feeds "Your money" (`tripBudget.js`, `trip-stay`). | `lodgingStage` `:2981` (no-town, looking, weighing, picked, booked); `LodgingCockpit.jsx:3060` (`Picked`) |
| Vote | The shortlist can go on the invite; each guest who says Yes taps a favorite. It is stored as an opinion (`lodging_pick`), never a booking. The host sees "N of M replies lean toward X. Yours is still the call." | `InviteV2.jsx:304-306`, `:731`, `:776`; `rsvp.py:347`; `lodgingIntel.js` share block above `:684` |
| Track booked | Stay status, confirmation code, link, contact, quoted total or nightly rate; "Who's booked" per guest for self-booking groups; room plan; backups. | `LodgingCockpit.jsx:2976` (`StayDetails`), `:3197` (`Booked`), `:3517` (`WhosBooked`), `:3370` (`Backups`); `selfBookRoster` `lodgingIntel.js:3454` |
| Price movement | Shows "was $X when you saved it" against the current typed total. | `lodgingPriceHistory` `:2927` |
| Lookup off | The demo build bakes no API base, so a pasted link yields "link lookup is off here — add the name and beds yourself". | `isUnfurlConfigured` `:684`, `unfurlOffNote` `:708`; `aDemoBuildSaysLookupIsOff.test.js` |

Is there a real read service? **Yes, for two platforms and narrowly.** `backend/app/routers/lodging.py` fetches one pasted Airbnb or Vrbo URL (`ALLOWED_HOSTS`, `:100-103`) through `safe_get`, reads `og:` metadata, and for a search link reads cards (`search_cards`, `:528`). Its own docstring says no platform's terms permit it, that Vrbo declines automated reads in production, and that "The paste path exists so the product still works the day that happens." Booking.com was removed on purpose (`lodging.py:93`, `lodgingBookmarklet.js:27-36`): its terms name the exact mechanism. **There is no read service for hotels, flights or cars.**

What is not there for lodging: a check-in and check-out date on each option (the dates are the event's), a re-read of a price after saving (the price history compares the first-seen number to what the host typed), per-option availability, and a decide-by deadline.

### Hotel

| Question | Answer |
|---|---|
| Finding | Only a Google Travel search link (`hotelHref`, `lodgingIntel.js:2314-2316`) built with the style ("resort spa") and, once the party has a named venue, "near <venue>". |
| What comes back | Whatever the host pastes from the Google Hotels page: name, price shown, rating, amenities, stars. Stored without a URL ("extractHotelCandidates deliberately stores NO url"). |
| Does not exist | A hotel API, Booking.com or Expedia door, a rate check, a room-block quote request. A group room block is recorded by hand: booking code, last day to book at the group rate, group sales contact (`LodgingCockpit.jsx:3163-3168`, `:3290`). |

### Flights

| Question | Answer |
|---|---|
| Finding | One door: "Search flights on Google", `https://www.google.com/travel/flights?q=Flights from X to Y on DATE returning DATE`, built from the first listed airport code or the town (`flightSearch.js:13-32`; `TripFlights.jsx:55`). The line under it says "Fares are Google's, not ours; add the ones you find below." |
| What comes back | Nothing from the web. The host types airline and a total for each fare they are comparing ("Add this fare", `TripFlights.jsx:59-72`), then "Use this one", then airline, confirmation number and a note. The total becomes the "Flights" line in Your money. |
| Per traveler | A guest's airport, arrival date and time, departure date and time are typed by the host in "Getting here" (`HostShellV2.jsx:8430`, `:8489`, `:8508`, `:21862-21864`); the same shapes feed arrival clustering (`travelPlan.js:454`). |
| Does not exist | A flight number field (grep `flightNumber|flightNo|flight_number`: no match), flight status, price tracking, one-way or multi-city search (the link is round trip or single date, `roundTrip` flag), per-traveler fares or who is on which booking beyond a free-text note, and a guest entering their own flight. Tests: `flightSearch.test.js` exists but the E2E audit found no configured runner executes it (F17). |

### Car rental and ground transport

| Question | Answer |
|---|---|
| Finding | **No door.** A grep for `hertz|turo|rentalcars|kayak\.com|car rental|rental car|rent a car` in `src`, `hostv2/src` and `backend/app` finds only advice strings (`doItForMe.js:1442`: "plan on a rental car, or pair up with someone who has seats to spare") and one dropdown option "Rental car" (`HostShellV2.jsx:21527`). |
| What comes back | A per-guest status that cycles through not set, renting, needs a ride, offers a ride (`travelPlan.js:124-148`), seat counts, and a ride-match board ("N still need rides", `sectionDirectory.js`). Host-mediated; nothing is auto-assigned. |
| Airport to the stay | A dropdown "How you get from the airport": shuttle booked with the stay, taxi, rideshare, rental car, private transfer, plus pickup spots (`HostShellV2.jsx:21527-21545`). |
| Does not exist | Rental search link, pickup and return place or time, driver, confirmation, rideshare or shuttle quote, driving-day limits (a Couples Trip knowledge.note lists "road-trip or driving-day limits" as left out for lack of a source). |

### Summary matrix

| Need | Open a search | Paste back | Server read | What returns | Attach, vote, track |
|---|---|---|---|---|---|
| Airbnb or Vrbo | Yes, dated | Page, link, bookmarklet | One page, host click, may be refused | Name, beds, sleeps, price shown, photos, rating | Yes (shortlist, vote, pick, booked, who is booked) |
| Hotel | Yes, Google, dated | Google Hotels page only | None | Name, price shown, rating, amenities | Same cockpit; group-rate fields by hand |
| Flights | Yes, Google Flights, round trip | None | None | Nothing; host types airline and total | Budget line; per-guest arrival typed by host |
| Car rental | No | None | None | Nothing | A flag per guest |
| Ground transfer | No | None | None | Nothing | Dropdown, pickup spots, ride matching |

## C. Gaps and blind spots (verified absent unless marked)

The E2E audit's own list of flows with no spec is repeated at the end. Greps were case-insensitive over `src hostv2/src backend/app` (`*.js`, `*.jsx`, `*.py`) minus tests, fixtures, sample events, playbook data and knowledge files.

| # | What a host or couple hits | Status | How checked |
|---|---|---|---|
| C-1 | **Passport or visa record.** Steps say "Check every traveler's passport" but there is no place to record expiry, name match or visa or entry-form status; nothing compares expiry to the return date. | Verified absent | grep `passportExpir|passportNumber|passport_exp`: no match; grep `\bvisa\b`: only a comment and the label `intl_t_entry` (`index.js:1911`, `:1913`). Playbooks also state "a general visa lead time" and "per-country passport months" are not authored. |
| C-2 | **A flight number, and a traveler entering their own arrival.** Arrival is host-typed. | Verified absent | grep `flightNumber|flightNo|flight_number`: no match. `arriveDate` is read or written only in `travelPlan.js` and `HostShellV2.jsx`; `rsvp.py` has no arrival column. |
| C-3 | **Insurance as data.** Steps for CFAR windows and card coverage exist; there is no field for policy, provider or dates. Insurance appears as a computed 4 to 10 percent range (`TripFlights.jsx:78`). | Verified absent | grep `policyNumber|insurancePolicy|insurance_policy`: no match. |
| C-4 | **Time zones for a trip.** Time zone is resolved only to stamp calendar entries (`App.js:16467-16538`). Arrival times, The Day and flight lines carry no zone, and nothing says "that is destination time". | Verified absent for travel surfaces. **Hypothesis** that a mixed-zone group would misread arrival times; not driven. |
| C-5 | **Car pickup, return, driver, one-way, multi-city.** | Verified absent | grep `pickupTime|dropoff|drop-off|car_pickup|pickUpTime`: only vendor pickup in `App.js` and `VendorPlanningWorkspace.jsx`; grep `multi-city|multiCity|one-way|oneWay`: no travel hit. |
| C-6 | **Splitting costs beyond the stay.** A trip's section list swaps "Split the costs" (who paid, who owes whom) for "Who pays for what" (`sectionDirectory.js:184-191`, `HostShellV2.jsx:17728` comment). The receipt-based split sheet stays reachable from the menu (`HostShellV2.jsx:31960`), but the playbook's balance step is labelled "Split the costs" (`stepTarget.js:96`) and no browser spec splits a Group Trip (E2E F18, F19). A Couples Trip has neither a split default nor a screen named for two. | Verified for the door swap; reachability on a phone is a **hypothesis** |
| C-7 | **Drop-outs, cancellations and changes after booking.** A listing can be marked "gone" and a pick can fall through (`lodgingTrouble`, `lodgingIntel.js:2698`). Nothing handles a traveler dropping after deposits: no refund or forfeit rule, no recompute of the share, no "what the booking's cancellation tier means for the group." A date change after booking has no flow either (E2E list names "aDateChang..." as covered at library level only). | Verified absent for the traveler drop-out; "date change" coverage is the E2E audit's |
| C-8 | **Packing.** Only the two clauses in `couplesTrip.js:356` and `:358`; nothing for a group trip. | Verified absent | grep `packing list|packingList`: only the Couples step, a vendor tip in `App.js:2000`, and a comment. |
| C-9 | **Return day.** No check-out beat, no departure rides, no "who leaves when" read-out; the E2E audit F23 notes "No check-out day". The arrivals grid has departure fields but no playbook step uses them. | Verified absent as a step; fields exist (`travelPlan.js:37`) |
| C-10 | **Emergency contact, and a shared document locker** (confirmations, tickets) that every traveler can open. Only vendor emergency contacts exist (`App.js:34804`). | Verified absent for travelers |
| C-11 | **Group-trip abroad is never asked "Are you leaving the United States?"** The abroad steps depend on a country being typed with the place; a Group Trip to "Cancun" with no country gets none of them. | Verified from `index.js:1809-1812` ("an event with no country said is simply not asked the abroad steps"). Whether the Group Trip create flow prompts for a country is **not checked**. |
| C-12 | **Voice leaks for a couple** (section A). | Verified strings; reach is a hypothesis |
| C-13 | **Tests.** No browser spec for Flights (F17), Who pays for what (F19), a couples trip abroad answered in a browser (F25), the guest itinerary for a trip (F26, unit file cannot run under jest), a Group Trip RSVP (F11) or split (F18), or any trip deposit and balance step being ticked (F31). Twelve Playwright tests were failing at the audited commit (stale field name). | From the E2E audit; not re-run here |

## D. Wedges

Mode: open discovery. Sources: Reddit (a 7/7/2026 snapshot of a 41-comment r/travel-family thread, read through a snapshot site because reddit.com is blocked to fetch tools), Daily Dot and Postize coverage of r/AmItheAsshole threads, Airbnb's own Help Center and newsroom, app-store reviews as mirrored by appsupports.co, the Rick Steves forum, and competitor pages. Independent sources are counted, not mentions. Reddit search does not index comments, so threads were read in full, not found by comment text. **What I could not cover**: Apple and Play review feeds directly, Exa agent runs, Facebook groups, TikTok, and any Reddit thread not surfaced by two search queries. Search volumes were not available (no keyword tool on this account). Several "evidence" pages are vendor blogs that sell a competing app; they are marked.

### Ranked wedges

**W1. A pay-before-we-book money rail for group trips: per-person shares, a deadline, and a rule for drop-outs.** Verdict: **UNSOLVED at the point of booking; SOLVED after the fact.** Splitwise is named by users as working for logging and settling ("I love using Splitwise for situations like these", u/DanceOneselfClean, 41 points, r/travel-family thread, snapshot 7/7/2026). What users say is not solved is the step before booking:
- The top comment (264 points): "Everybody buys their own flights. Everybody puts in money and when you have it, you book the airbnb." Second (99): "Money needs to be in by a certain date for the air bnb, if it's not in then that person ain't going. Don't pay for it yourself and hope people will pay you back." (same thread, 7/7/2026)
- Airbnb removed its own fix. Split payments launched 11/28/2017 (up to 16 travelers, 72 hours to pay) and "isn't offered today"; "You can't split the total cost of your Airbnb stay across multiple payment methods" (Airbnb Help article 444; tripplanhelper.com 10/21/2026; Business Insider 3/17/2025). Airbnb's own 2017 survey: 38 percent of American travelers had not received all money owed from a group trip.
- The drop-out dispute: "AITA for refusing to split the Airbnb payout with friends who bailed last minute" (Postize 8/14/2026, a retelling of an r/AmITheAsshole post; engagement not shown). "AITA for refusing to pay extra for my friends' kids" reached about 6,100 upvotes and 1,100 comments (Daily Dot 10/21/2026): the dispute was that nobody agreed the split rule before booking, which is exactly the `split_rule` call already in the Group Trip playbook (`groupTrip.js:119`).
- Count: 4 independent sources (Reddit thread, Airbnb Help and newsroom, two AITA threads, a Taiwanese forum post of 11/2/2020 with the same story). Vendor blogs (TripSquad 1/29/2026: "the host pays the deposit... also the one who has to chase the squad") agree but are not counted.
- What we build: item 1 above. No payment processing needed to start: the ledger, deadline, a "your share is $X by DATE" message, a drop-out rule chosen up front, and non-lodging shared costs. Payment collection (Stripe is already in the product for the pass) is a later, separate decision with its own compliance load.
- Honest risk: Splitwise, Venmo requests and "Splid" are free and entrenched for the settle-up. The wedge is the pre-booking commitment and the rule, not the math.

**W2. A decision room for the stay: the shortlist, the vote, the deadline, and "what we agreed".** Verdict: **UNSOLVED by the leaders; crowded by hobby and startup tools.**
- KAYAK survey, 2,000 US travelers aged 18 to 45: 84 percent had a group trip "stuck in the chat", one to three months on average (quoted in deline.dev 8/18/2026 and KAYAK's July 2026 release; the quoting site sells a competing app).
- "Six people, twelve Airbnb candidates, four group texts, zero structure" is the founder's own pitch for the open-source StayBattle (staybattle.com, undated; hobby project, discloses it is self-hosted). Tripsil (6/9/2026) and CrewsCanvas (7/30/2026) say the same; both sell apps.
- User, not vendor: "Someone shares a link to an Airbnb. A few people look at it, nobody says anything definitive, and by the time anyone thinks to book it, it's gone" appears on tripstogether.co.uk (3/15/2025, vendor). The only non-vendor voice found is the 7/7/2026 thread ("search for deals and put links into the chat so that you can decide").
- Count: 1 independent user source plus one survey; the rest vendors. **Evidence is thin on user voice, strong on survey.** We already have the shortlist, ranking, vote and a "pick is not a booking" rule, so this is the cheapest wedge: build item 3.

**W3. "Who lands when" for the people actually traveling, entered by the travelers.** Verdict: **UNTESTED on user voice; a competitor is building it.**
- crab.travel's public roadmap says its next feature is "Room Assignments & Flight Tracking" because "When you're coordinating 15+ people, you end up maintaining a document that tracks... what everyone's flight details are (so you know who's arriving when and whether you need to coordinate airport pickups)" (crab.travel/roadmap, undated; vendor, but written from watching organizers).
- Limbo markets "Assign Pitch In tasks (airport pickup, the group dinner reservation...)" and a shared flight timeline (getlimbo.app, undated; vendor).
- A moltbook post (undated, 166 days before capture; account looks agent-written, engagement unknown, not counted) says TripIt "auto-imported my flight and hotel confirmation just fine, but none of the other 9 people's bookings popped up."
- Count: 0 independent user sources, 2 vendors. **Evidence is thin.** Our code already clusters arrivals within 90 minutes (`groupTrip.js:226`) and has the ride board, but only the host can type the data, so this is the nearest finish line: item 2.

**W4. Booking import that does not break outside the major providers, by paste and user-confirmed fields instead of email parsing.** Verdict: **UNSOLVED for Wanderlog; TripIt named as working.** Five independent app-store reviewers of Wanderlog (appsupports.co mirror, versions 2.102, 2.110, 2.166, 2.176, 2.194; 2026): "Importing flights and hotels work for some providers and only the major ones"; "Imported flights, car rental, hotel bookings via gmail synch. It did not synchronise correctly. Somehow imported two occurrences of the same flight." A Rick Steves forum user (1/20/2024) found TripIt read a four-person flight confirmation correctly where Wanderlog uploaded one name. So TripIt is the incumbent that works for individuals; the unmet part is groups ("none of the other 9 people's bookings", above). Our constraint rules out inbox scanning; a pasted confirmation with each field confirmed by the user is buildable (item 6) but competes head on with TripIt's forwarding. **Rank 4 because the incumbent solves the solo case.**

**W5. Couples: the planning load and the documents, in plain two-person words.** Verdict: **UNTESTED; evidence is old.** Threads are 2001 (Fodor's: "I do all the planning... he is great fun to travel with as long as he does not have to arrange, pack, or see the bills"), 2009 and 2013 (Rick Steves forum), plus 2026 listicles on budget alignment (valdielebarros.com.br 1/22/2026). Nothing from 2025 or 2026 by a real couple. The Couples Trip playbook already carries the sourced steps; what is missing is the data (C-1, C-3) and the voice fixes (section A). Keep it as a completeness job, not a growth claim.

### Not recommended as wedges

- A booking engine: the product is a host-led plan, not a seller, and every platform's terms are against it (below).
- Itinerary building and place discovery: Wanderlog's lane; its negative reviews are about sync and import, not discovery.
- Date matching with a friend's separate trip: one vendor post lists it as unserved ("an app that helps you coordinate dates... " r/travel, January 2021, quoted by willubethere.app 9/6/2026). It is a different product from a host-led plan; not scored.

### Data-source and terms constraints

- **Airbnb**: terms forbid automated collection; the code's own review recorded that "No platform's terms permit it" and that the one-page read is host-initiated tolerance (`lodging.py:1-60`). Airbnb split payment is gone (Help article 444).
- **Vrbo**: terms forbid "deep link to any part of our Service" and automated and manual copying; the host chose, on 8/3/2026, to keep a constructed search link anyway (`lodgingIntel.js` comment at the Vrbo door). Vrbo declines the server read in production.
- **Booking.com**: terms name browser-driving automation; deliberately excluded (`lodging.py:93`).
- **Flights**: only a Google Flights search link is used. I did not verify Google's terms for deep links or any airline API terms in this session. **Hypothesis**: user-confirmed paste and a plain search deep link stay inside every platform's terms; official affiliate or search APIs (hotel and flight) exist but each needs its own terms, keys and approval read before any build.
- Do not build: scraping prices, inbox scanning without the user's explicit connector, headless browsers against Airbnb, Vrbo, Booking.com or airlines.
- Prefer: paste a link or page, the user confirms each field, the app says which fields were read and which were typed (already the `lodgingProvenance` pattern), plus dated search deep links.

## Coverage and limits

- Read: both playbooks in full, the shared destination and abroad steps, `sectionDirectory.js`, `stayWords.js`, `lodgingIntel.js` (search, paste, hotel and ranking paths), `lodgingBookmarklet.js`, `flightSearch.js`, `TripFlights.jsx`, the ground sheet strings, `lodging.py` headers and routes, the E2E audit JSON.
- Not read line by line: the 4,657-line `LodgingCockpit.jsx` (read by function and by grep), the guest invite beyond the lodging pick, `tripMeals.js`, `tripFood.js`, `itinerary.js` (the guest itinerary for a trip; the E2E audit rates it "no" for tests).
- Not run: nothing in a browser; no test executed for this audit beyond the audit-index ceiling test.
- Web research is a first pass: two Exa searches per question, one skill-guided open discovery, no store-review feeds pulled directly. Rank 3 and below rests on vendor pages and should be re-tested with real hosts before any claim reaches a buyer.
