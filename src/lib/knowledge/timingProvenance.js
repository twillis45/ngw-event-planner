// demo/src/lib/knowledge/timingProvenance.js
//
// Wave-2c-2 GROUNDING — source the per-decision `when` deadlines.
//
// The Grounding re-score (2/10, the floor) found "0 of 215 decisions carry grounded
// timingProvenance, yet all 215 `when` deadlines drive the entire sequencing engine —
// every deadline is an ungrounded guess." Wave-2c-1 grounded the STANDARD_LEAD fallback;
// this grounds the DECISION deadlines themselves.
//
// APPROACH — centralized, honest, conservative. Rather than hand-author 215 provenance
// blobs (toil + drift), a resolver maps a decision's semantic CATEGORY (booking a venue,
// sending invitations, locking the headcount, reserving rentals…) to a REAL, dated 2026
// source whose claim genuinely applies to that decision's timing. It grounds ONLY when
// the category confidently matches — an event-specific call (crab size, steam-vs-order,
// tribute format, theme) matches nothing and stays honestly `synthesized`. False
// negatives (a groundable decision left synthesized) are acceptable; a false POSITIVE
// (citing The Knot's 12-month caterer lead for "what sides to serve") is not, so the
// patterns are deliberately narrow. This mirrors the cost-provenance discipline already
// in the codebase: researched with dated sources, or honestly labeled a heuristic.

// Real, dated sources (fetched 2026-07-15). Shared with STANDARD_LEAD_SOURCES in spirit;
// kept here so the decision-timing registry is self-contained and auditable.
export const TIMING_SOURCES = {
  'theknot-vendors': {
    url: 'https://www.theknot.com/content/when-to-book-wedding-vendors',
    fetched: '2026-07-15',
    claim: 'Venue and caterer book 12–18 months out; photographers also 12–18 months (most work solo, one booking per date); band/DJ and florist 9–12 months.',
  },
  'theknot-headcount': {
    url: 'https://www.theknot.com/content/when-should-we-give-the-wedding-caterer-our-head-count',
    fetched: '2026-07-15',
    claim: 'Caterers/venues need a final headcount 7–14 days before the event (occasionally up to 30); set the RSVP deadline 3–4 weeks out so there is time to chase non-responders.',
  },
  'paperlesspost-invites': {
    url: 'https://www.paperlesspost.com/blog/when-to-send-party-invitations/',
    fetched: '2026-12-10',
    claim: 'Casual/dinner party invitations 2–4 weeks ahead; formal 8+ weeks; a bigger birthday party or one at a venue that requires a headcount 4–5 weeks (RSVP 2 weeks before); for a surprise party remove a few weeks from these windows; save-the-dates 6–9 months; RSVP 1–4 weeks before.',
  },
  'stuart-rentals': {
    url: 'https://www.stuartrental.com/event-planning/how-far-in-advance-reserve-party-rentals/',
    fetched: '2026-07-15',
    claim: 'Reserve party rentals (tables, chairs, tents, linens) ~3–4 months out for standard items; 6–12 months for large/peak-season; a few weeks is fine for a small backyard party.',
  },
  // ── WEDDING RINGS (registered 2026-09-23) ─────────────────────────────────
  // Two independent jewellers, one UK and one US, both read in full rather than
  // summarised from search results. They converge on 6-8 weeks AND give the same
  // mechanism: production runs 3-6 weeks, then shipping, inspection and a
  // possible sizing adjustment on top. Commercial practitioners, like every
  // other source in this registry — disclosed, not laundered.
  'wongs-rings': {
    url: 'https://www.wongsjewellers.co.uk/blogs/news/when-is-the-best-time-to-buy-wedding-rings',
    fetched: '2026-09-23',
    claim: 'Order wedding rings at least 6-8 weeks before the date: about six weeks to craft a made-to-order ring, plus a couple of weeks for collection and any sizing refinement. Fully bespoke commissions should begin several months out.',
  },
  'precision-rings': {
    url: 'https://www.precisiondiamonds.net/wedding-bands/wedding-bands-in-reno-what-the-process-really-looks-like/',
    fetched: '2026-09-23',
    claim: 'Order wedding bands six to eight weeks before the date. Custom or engraved bands need 4-6 weeks minimum from a local jeweller and sizing adjustments at least a week; a named supplier runs a 3-5 week lead for standard orders, and shipping, inspection and a possible resize put the floor at six weeks.',
  },
  'sweetery-cake': {
    url: 'https://thesweetery.com/2026/04/15/how-far-in-advance-should-you-order-a-custom-cake/',
    fetched: '2026-12-10',
    claim: 'Birthday cakes: 3 to 5 days\' notice is usually enough for basic decorations and standard sizes; 1 to 2 weeks\' notice is best for custom decorations, fondant or larger cakes; wedding cakes 6 to 8 weeks as standard, 3 to 4 months for highly detailed ones; local pickup of a birthday cake a few days. Page dated April 15, 2026.',
  },
  'theknot-attire': {
    url: 'https://www.theknot.com/content/wedding-gown-shopping-checklist',
    fetched: '2026-07-16',
    claim: 'Order a wedding gown 9–12 months out (start shopping 12–18 months); made-to-order gowns take 4–9 months to arrive plus 2–3 months for alterations. A tux/suit rental needs ~2 months; a custom suit 6–9 months.',
  },
  'quince-dress': {
    url: 'https://www.quinceanerasmagazine.com/post/when-order-your-quinceanera-dress-9-months-before-your-big-day',
    fetched: '2026-07-16',
    claim: 'Order the quinceañera ballgown ~9 months ahead so it arrives at least 2 months before the quince for alterations and fittings.',
  },
  'partyguides-venue': {
    url: 'https://partygeniusai.com/birthday-party-planning-timeline',
    fetched: '2026-07-15',
    claim: 'Book a weekend party venue / event space 2–3 months ahead; restaurants and event rooms 6–8 weeks out.',
  },
  'withjoy-dietary': {
    url: 'https://withjoy.com/blog/how-to-collect-dietary-restrictions-for-your-wedding/',
    fetched: '2026-07-16',
    claim: 'Start collecting guests’ dietary restrictions early — when invitations go out, via the RSVP / event website — and give the final consolidated dietary list to the caterer at least ~2 weeks (commonly 7–10 days) before the event.',
  },
  'canapes-menu': {
    url: 'https://canapesusa.com/blogs/blog/how-far-in-advance-should-you-order-catering',
    fetched: '2026-07-16',
    claim: 'Finalize/confirm the menu ~2–4 weeks before a small/casual gathering (birthday, get-together) and ~4–8 weeks before a larger event (40+ guests, wedding, holiday party); the date can be booked first and the menu locked later.',
  },
  // Registered 2026-08-21 (Halloween Party grounding pass) — the planning-START
  // lead for a date-competitive party, cited by authored timingProvenance rather
  // than the category resolver (no category pattern claims it).
  'partychecklist-timeline-2026': {
    url: 'https://www.partychecklist.app/creating-a-party-planning-timeline/',
    fetched: '2026-08-21',
    claim: 'Party-planning timeline guide (2026): start the planning timeline at least 8 weeks out for best availability; "4 to 8 weeks is the sweet spot" for a standard party, and popular dates — holidays and in-demand weekends — book earliest, so the conservative end of the window wins for a date-competitive holiday weekend.',
  },
  // Registered 2026-09-18 for the cookouts' fire_type decision. All three
  // cookout playbooks hardcoded one fire-up lead ("Fire up the grill ~45 min
  // before") and a fuel-blind "check fuel level" task, so a gas host waited
  // far longer than needed and a charcoal host got no chimney lead at all.
  'grill-preheat-2026': {
    org: 'Outdoor Cooking Lab gas-vs-charcoal comparison (2026-06-18) and Grill Theory charcoal-vs-gas buying guide (2026-06-23), with Serious Eats charcoal-vs-gas definitive guide as the older third reading',
    url: 'https://outdoorcookinglab.com/blog/gas-vs-charcoal-grill/',
    corroboratingUrl: 'https://grilltheoryco.com/posts/charcoal-grill-vs-gas-grill-which-to-buy',
    fetched: '2026-09-18',
    sourceClass: 'independent',
    claimType: 'planning_guidance',
    claim: 'A GAS grill preheats in 5-10 minutes; all three publishers give the same figure. CHARCOAL lit in a chimney starter needs 15-20 minutes (Outdoor Cooking Lab) or 15-25 (Grill Theory) for the coals to ash over and reach cooking temperature, and Serious Eats puts the whole charcoal setup at about 30 minutes end to end because handling lit coals is part of it. The chimney is what makes that number achievable - the same sources note lighter fluid is faster but leaves off-flavours in the food. So the two fuels differ by roughly 15 minutes of unavoidable lead.',
  },
  // Registered 11/15/2026 with the Friendsgiving playbook. Both fetched and read
  // verbatim the same day. Evite is a commercial invitation service; Food Network
  // is editorial. Neither is a survey: they ground practice, not prevalence.
  'evite-friendsgiving': {
    url: 'https://www.evite.com/blog/planning-budget/stress-less-with-this-friendsgiving-to-do-checklist/',
    fetched: '2026-11-15',
    sourceClass: 'commercial_practitioner',
    claim: 'Friendsgiving checklist: invite friends three weeks ahead with a "What to Bring" list right on the invitation; buy drinks (wine, beer, cider) one week ahead; if it is not on Thanksgiving itself, "the weekend before Thanksgiving may be a good bet."',
  },
  'foodnetwork-friendsgiving': {
    url: 'https://www.foodnetwork.com/thanksgiving/thanksgiving-how-tos/how-to-host-an-amazing-friendsgiving',
    fetched: '2026-11-15',
    sourceClass: 'independent',
    claim: 'The host makes the turkey and gravy, because "nobody wants to transport 20-odd pounds of piping-hot poultry anywhere"; assign each guest a general category (potatoes, cranberries, stuffing, dessert); hold it earlier in the month as a trial run or the same weekend as Thanksgiving; guests who ask what to bring can bring ice, wine or napkins.',
  },
  // Registered 11/19/2026 with the Group Trip playbook (G61). All five fetched
  // and read the same day; quotes are verbatim. Four are commercial (a golf
  // tour operator, a golf app, a group-rental company, a travel search site)
  // and say so; SmarterTravel is editorial. They ground practice and timing,
  // never prevalence, and none of them is cited for a price.
  'golfthehighsierra-group-golf-2026': {
    url: 'https://golfthehighsierra.com/how-to-plan-a-group-golf-trip/',
    fetched: '2026-11-19',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'How to Plan a Group Golf Trip (Sean Schaeffer, Golf the High Sierra, a golf tour operator, May 2026). Order and timing: 4-6 months out "Lock headcount, collect deposits, choose destination and date range"; 3-4 months out "Book lodging first"; 2-3 months out "Finalize tee times. Build daily schedule around lodging"; 4-6 weeks out "Send trip details to all attendees. Confirm final headcount"; 1-2 weeks out "Confirm all reservations, share tee time sheet, collect remaining balances". Also: "Collect deposits before you book anything"; "Get a hard commitment from everyone" ("probably" does not count); "give yourself a range of 2-3 weekends if possible"; "Plan for 5-5.5 hours per round for a group of 12-20"; "Never book a 7:30 am round on Day 1 unless everyone is flying in the night before."',
  },
  'golfn-golf-trip-guide-2026': {
    url: 'https://www.golfn.com/blogs-items/golf-trip-planning-guide',
    fetched: '2026-11-19',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Golf Trip Planning Guide (Brandon Tucker, GolfN, June 16, 2026): "Expect to plan at least 3-6 months farther in advance when you have a group of more than 8"; "getting blocks of tee times is more difficult" for a big group; "Ideally, your group should have an even number"; "I always like to get a deposit from people as early as possible"; after the trip, send a final bill for extras such as lunches.',
  },
  'avantstay-group-checklist-2026': {
    url: 'https://avantstay.com/blog/group-trip-planning-checklist-vacation-homes-15-guests',
    fetched: '2026-11-19',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Group trip planning checklist for vacation homes (Danielle Vito, AvantStay, a group-rental company, November 3, 2026): "The best homes get booked 6 to 12 months out"; "Wait until three months out and you\'ll face slim pickings"; "Set a three-day deadline for the survey"; "Collect deposits within 48 hours of locking your dates"; "Ask for 50% upfront to secure the booking, with the balance due 30 days before check-in"; "Divide the total by the number of confirmed attendees and share the per-person number in writing"; equal splits when everyone stays the whole trip, per-night when arrivals differ, room-based pricing for private rooms; send a "short list of house norms" one week before check-in. Arrival: "Identify clusters landing within 90 minutes of each other to coordinate shared transportation"; "Designate one early arrival to handle key pickup, then share access codes with late arrivals"; "Stagger check-in if arrivals span six-plus hours"; "Shared grocery runs work when someone tracks the list and collects cash upfront."',
  },
  'smartertravel-group-trip-2025': {
    url: 'https://www.smartertravel.com/ultimate-guide-planning-group-trip/',
    fetched: '2026-11-19',
    sourceClass: 'independent',
    claim: 'The Ultimate Guide to Planning a Group Trip (Carol McPherson, SmarterTravel, March 19, 2025): "Before your trip, agree on which expenses will be shared and which will be individual"; "decide ahead of time whether you\'ll settle up at the end of each day or the end of the trip"; "Assign a leader for each task and agree on a due date"; "select a few tentpole events that everyone agrees to attend" and leave the rest free; keep early risers and night owls in separate rooms.',
  },
  'kayak-group-travel-2018': {
    url: 'https://www.ca.kayak.com/news/10-rules-group-travel/',
    fetched: '2026-11-19',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: '10 Rules for Planning a Great Group Trip (KAYAK, May 31, 2018): start planning as soon as the group decides to go; an optional budget pool everyone pays into before the trip; an equal vote on destination, dates and lodging except on a bachelor(ette) or birthday trip, where the honoree decides; draw lots for rooms; "it should be each individual\'s responsibility to book their own flight"; large groups should reserve dinners ahead; keep phones out of sight at the table; do not split off without a meet-up plan (location-sharing apps help); settle how the group gets around early.',
  },
  // --- Added 2026-12-10: birthday age-band and Couples Trip sources (re-read page by page; step 1, no playbook edits) ---
  'pbs-party-timeline-2018': {
    org: 'Public Broadcasting Service Kids for Parents — Your Birthday Party Timeline (September 26, 2018)',
    url: 'https://www.pbs.org/parents/thrive/your-birthday-party-timeline',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Kids\' birthday party timeline: 4-8 weeks out pick a date, set a budget, decide the number of guests, and reserve a location if the party is outside the home, with a plan for bad weather; 2-3 weeks out mail invitations, plan the menu, order a cake if you are not baking one, and ask a relative or babysitter to help out during the festivities; 1 week ahead confirm reservations for entertainment or the party location; 2-3 days ahead call guests who have not responded; 1 day ahead clean the party area and remove any hazardous or fragile objects; during the party, if parents are dropping off children, confirm the pick-up time and have a contact number in case of emergency, and take photos "or designate another adult to do so"; the day after, help the child write thank-you notes.',
  },
  'evite-kids-checklist': {
    org: 'Evite (invitation service) — The Ultimate Kids Birthday Party Checklist (page undated)',
    url: 'https://www.evite.com/blog/planning-budget/the-ultimate-kids-birthday-party-checklist',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Kids\' birthday party checklist: "On average, it is best to start planning your kiddo\'s birthday party approximately three months before the big day"; an earlier start means "less of a chance you\'ll forget key elements."',
  },
  'evite-1st-birthday': {
    org: 'Evite (invitation service) — Baby\'s 1st Birthday Party Guide (page undated, no author shown)',
    url: 'https://www.evite.com/blog/inspiration-ideas/babys-1st-birthday-party-guide/',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'First birthday party guide: schedule the party around the baby\'s naps and limit it to "one to two hours" (any longer and babies tend to get cranky); send invitations "about three weeks ahead of time"; an intimate party for family and close friends is an option; keep food simple with finger foods for kids and adults, plus a smash cake or cupcakes; set a designated place for guests to drop off gifts, wait until after the party to open gifts at a large gathering, and if they are opened at the party ask someone to keep track of who gave what so thank-you cards can go out; balloons are fine as decor but "can be a choking hazard" for younger kids.',
  },
  'pampers-1st-birthday-2026': {
    org: 'Pampers (diaper brand) — tips for stress-free first birthdays (updated March 3, 2026)',
    url: 'https://www.pampers.com/en-us/toddler/parenting-life/article/stress-free-birthdays-tips-to-keep-kids-happy-and-safe-at-birthday-parties',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'First birthday party tips: "Limit the party to 1-2 hours and plan around your baby\'s nap schedule"; "Prioritize immediate family and close friends" because first birthdays do not have to be large events; older kids and adults can help watch over the small children during free play; with a water table outdoors, adults stay close by to supervise.',
  },
  'peerspace-sweet16-2021': {
    org: 'Peerspace (venue marketplace) — How Long Does It Take To Plan A Sweet 16? (July 8, 2021)',
    url: 'https://www.peerspace.com/resources/how-long-to-plan-a-sweet-16',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Recommends starting a Sweet 16 around 6-8 months before the party. 6-8 months out: set the date (it need not fall on the actual birthday) and book the venue; 3-6 months: book entertainment; 2-4 months: secure catering and decorations; 1-3 months: order the cake (most bakeries want at least a month\'s notice for a custom cake) and send invitations. The page says nothing on supervision, guest count or alcohol policy for minors.',
  },
  'thebash-sweet16': {
    org: 'The Bash (vendor marketplace), Diane Hall — Your Complete Sweet 16 Planning Checklist',
    url: 'https://www.thebash.com/articles/sweet-16-party-planning-checklist',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Sweet 16 checklist: "At a minimum, we recommend getting started 4 months before." 4-8 months out set the date, start the guest list ("RSVP rates are typically around 75%, so you can invite a few extra people"), set the budget, and book the venue and a photographer or videographer; 3-4 months out send optional save-the-dates and order invitations; 2-3 months out contract suppliers and address and send invitations; 1 month out finalize the menu, order the cake or dessert, finalize the guest list and call guests who have not RSVP\'d; if hosting at home, notify neighbors. The page does not address minors or supervision.',
  },
  'greenlight-sweet16-2024': {
    org: 'Greenlight — Planning your perfect Sweet Sixteen party (last updated February 29, 2024)',
    url: 'https://greenlight.com/learning-center/life-moments-and-milestones/sweet-sixteen',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Sweet Sixteen planning guide: send invitations "about 4-6 weeks before the event"; decide whether the party will be "mostly teens or more of a mix"; designate friends or family members to be point persons on the day of the event for setup, vendors and activities. The page does not address supervision.',
  },
  'vistaprint-bday-guide-2026': {
    org: 'Vistaprint (print and party-supply company) — The complete birthday party planning guide (dated 12/02/2026)',
    url: 'https://www.vistaprint.com/hub/birthday-party-planning-guide/',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Birthday party planning guide: "Six weeks is a good starting point" for planning (start earlier for larger celebrations or popular venues); invitations for local parties 3-4 weeks ahead, and for milestone celebrations with traveling guests 5-6 weeks ahead or a digital save-the-date sooner; set the RSVP deadline around 2 weeks before the party, checking the caterer\'s headcount deadline first; ask a venue for seated capacity, not maximum occupancy ("A room advertised for 50 guests may only seat 35 comfortably"); keep an A-list and a B-list and "Don\'t count on a certain percentage of guests declining, especially for a milestone birthday"; track dietary and accessibility requirements in the guest spreadsheet; check accessibility, parking, noise restrictions and cancellation terms before paying a deposit; for a surprise, give guests an arrival time 20-30 minutes before the guest of honor and appoint someone to coordinate arrivals.',
  },
  'paperlesspost-surprise-2025': {
    org: 'Paperless Post (invitation service) — tips for planning a surprise birthday party (January 28, 2025)',
    url: 'https://www.paperlesspost.com/blog/how-to-throw-a-surprise-party/',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Surprise birthday party guide: send invitations "around 4 weeks before the event" — early enough to go on calendars "but not so early that they have more time to blow the secret"; put the arrival time in the invitation ("Please arrive no later than 6:45; [Name] will arrive at 7:00"); set an RSVP deadline and tell guests who will be late to show up after the surprise time; plan hiding spots with the guest of honor in mind because "not everyone will enjoy an ambush from behind curtains, couches, and door thresholds"; enlist a close friend as a distraction.',
  },
  'punchbowl-surprise': {
    org: 'Punchbowl (party invitation service) — surprise birthday party ideas (page undated, 2026 copyright)',
    url: 'https://partyideas.punchbowl.com/p/birthday-party-surprise',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Surprise party ideas: send invites 2 weeks out — "Wait as long as you possibly can without being rude (about two weeks before the event)"; use digital invitations so it is obvious the party is meant to be a secret; keep anyone who cannot be counted on to keep a secret out of the loop as long as possible.',
  },
  'avantstay-anniversary-2026': {
    org: 'AvantStay (vacation-rental company), Cameron Herget — How to Plan an Anniversary Trip (November 1, 2026)',
    url: 'https://avantstay.com/blog/how-to-plan-anniversary-trip',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Anniversary trip planning for two. The page gives two lead times: its text says "Book three to six months out for the best selection and rates" and earlier if the anniversary falls in peak season or near a holiday, while its timeline table says 6 months before "Set budget, choose destination, book accommodations and flights", 3 months before reserve time-sensitive experiences and book private dinners or tours, 1 month before finalize the itinerary, confirm reservations and create a packing list, 1 week before pack and download travel documents. Pacing: "Plan one anchor activity per day max"; schedule activities every other day with relaxation in between; "Travel days count as full days". Lodging: "Multiple bedrooms work even for just two people." Money: "Start by having an honest conversation about what you can comfortably spend." The page gives no cancellation or insurance advice.',
  },
  'google-flights-2026': {
    org: 'Google (operates Google Flights) — holiday travel trends 2026 (October 5, 2026)',
    url: 'https://blog.google/products-and-platforms/products/search/holiday-travel-trends-2026/',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Five years of aggregated Google Flights data for U.S. departures: domestic lowest prices hit 39 days before departure (low price range 22-57 days); international lowest prices hit 89 days before departure but "the average price drop during the low range (50-133 days out) is insignificant", so "you should try to book as soon as you can"; Europe lowest 90 days out (low range 49 days or more); Mexico or the Caribbean 43 days (24-69); Thanksgiving 34 days (21-57); Christmas 56 days (33-67). "When your dates are already set, booking early is the safest bet to protect your itinerary."',
  },
  'expedia-airhacks-2026': {
    org: 'Expedia (online travel agency) — 2026 Air Hacks Report (February 17, 2026)',
    url: 'https://www.expedia.com/newsroom/expedia-2026-air-hacks/',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: '"The most affordable booking window for domestic economy flights is 15-30 days before departure, averaging $130 less than bookings made more than six months out." International travelers "can save $190 on average by booking 31-45 days ahead, instead of six months out", and booking 8-15 days ahead "can offer the best value, saving an average of $225." Headline advice: "Book closer than you think — but not last-minute"; "When you fly matters more than when you book" (August is the cheapest month to travel, Friday the cheapest day to book).',
  },
  'kayak-flights-2026': {
    org: 'Kayak (travel search site) — best time to book a flight and cheapest days to fly 2026 (April 1, 2026)',
    url: 'https://www.kayak.com/news/when-are-flights-cheapest/',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'From Kayak search data: buy domestic flights around 30 days ahead for the lowest average price (about $228); its table gives domestic as 21-30 days out and "Booking too early or last minute tends to cost more"; the best time to book international flights "turned up a bit of a surprise" at 1-2 weeks ahead (about $666), followed by "Proceed with caution!"; "waiting for a lower fare that may never come can backfire."',
  },
  'kayak-hotels-2026': {
    org: 'Kayak (travel search site) — best time to book a hotel (updated April 24, 2026)',
    url: 'https://www.kayak.com/news/best-time-to-book-a-hotel/',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: '"The best time to book is within a week of your stay, and you can save up to 26% on domestic hotels and up to 27% on international hotels compared to the average price if you book a month prior to your trip." Use the "free cancellation" filter: you can book a hotel and, if you see a better price later, cancel and rebook.',
  },
  'cruisecritic-how-to-book-2026': {
    org: 'Cruise Critic (cruise review and booking site) — Tips For The Best Way to Book a Cruise (last updated August 12, 2026)',
    url: 'https://www.cruisecritic.com/articles/tips-for-the-best-way-to-book-a-cruise',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Cruise lines usually open itineraries 12 to 18 months ahead and "booking six to 12 months before departure hits the best balance"; "The sweet spot seems to be six to 12 months before the departure date"; Wave Season (late December or early January through March) is typically the best time for deals and perks; "If you want to go on a specific ship, on a specific date, lock it in as early as possible"; cabins for three or four people are limited, so book those early; the page says all cruise lines offer some form of price protection before final payment.',
  },
  'cruisecritic-by-destination-2026': {
    org: 'Cruise Critic (cruise review and booking site) — A Destination-by-Destination Guide on When to Book a Cruise (last updated January 19, 2026)',
    url: 'https://www.cruisecritic.com/articles/when-to-book-your-cruise-by-destination',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: '"As a rule, Alaska cruises should be booked at least six months out, if not more"; for peak summer Alaska cruises "reserve one to two years in advance"; Canada and New England 6 to 18 months ahead; Caribbean "Less Lead Time is Needed"; Mediterranean "Book at Least Six Months Ahead"; Arctic and Antarctic "Book at Least One Year in Advance"; Christmas and New Year\'s ocean cruises "1 Year to 18 Months". "As a rule, the harder a cruise is to come by, the further in advance you\'ll want to reserve it."',
  },
  'statedept-passport-processing-2026': {
    org: 'U.S. Department of State — Get Your Processing Time (Last Updated October 5, 2026)',
    url: 'https://travel.state.gov/en/passports/apply/help/processing-time.html',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"Routine processing takes 4-6 weeks. Expedited processing takes 2-3 weeks" (expedited service costs an additional $60). Mailing is separate: it may take up to 2 weeks for the application to reach the agency and up to 2 weeks to receive the passport after it is mailed, and "Mailing times are not part of the processing time." The busiest time is between late winter and summer: "apply when we are less busy between October and December." Urgent travel "requires an appointment at a passport agency and proof of international travel within 14 calendar days."',
  },
  'cbp-global-entry-2026': {
    org: 'U.S. Customs and Border Protection, Trusted Traveler Programs — Global Entry program information (page undated)',
    url: 'https://ttp.cbp.dhs.gov/programs-info',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Global Entry costs $120 for 5 years (minors under 18 are free when enrolling with an adult). "80% of applications are approved for the applicant to schedule an interview within two weeks while some applications can take up to 12 months or longer to be processed." "Most applicants without criminal history receive their Global Entry membership within 4-6 months after they submit their application." Every applicant needs their own Trusted Traveler Programs account and a separate in-person interview; Enrollment on Arrival or Departure is the option if no appointment is available before travel. The membership card arrives 7 days to 8 weeks after approval, but benefits can be used immediately.',
  },
};

// Category → grounding. `pattern` matches the decision's id + label; `antiPattern`
// vetoes a false match; `leadDays: [min, max]` is the lead window the SOURCE actually
// supports — a decision only grounds if its own `when` deadline falls inside it. This
// is the Wave-2c-2.1 fix for the false positives the re-score caught: a T-18d
// "indoor or outdoor" setting call whose id happens to contain "venue" must NOT cite a
// source about booking a wedding venue 12–18 MONTHS out — the number contradicts the
// deadline. The window makes the grounding self-consistent: match the category AND the
// timing, or stay honestly synthesized. Order matters — first confident match wins.
const TIMING_CATEGORIES = [
  {
    category: 'save_the_date',
    pattern: /save.?the.?date/i,
    leadDays: [120, 400], // 6–9 months out
    sources: ['paperlesspost-invites'],
    claim: 'Save-the-dates go out 6–9 months ahead so traveling guests can plan.',
  },
  {
    category: 'invitation',
    pattern: /\binvit|send.*(card|invite)|announce the (date|party)/i,
    // veto incidental "share on the invite" mentions on registry/gift/menu decisions — those
    // aren't invitation-SEND timing. (A real "Invite + RSVP + dietary ask" decision keeps its
    // match — the dietary mention is incidental to an invitation decision, so it is NOT vetoed.)
    antiPattern: /registr|\bgift\b|lock the menu|catering order|final count|lock.*headcount/i,
    leadDays: [10, 90], // 2–8 weeks (casual → formal/travel)
    sources: ['paperlesspost-invites'],
    claim: 'Invitations go out 2–4 weeks ahead for a casual gathering, 6–8+ weeks when guests travel or the event is formal.',
  },
  {
    // Registered 2026-09-23 for Elopement's rings task. Sits ABOVE headcount so a
    // "ring" match is taken before a looser one, and carries an antiPattern
    // because "ring bearer", "ring box" and "ring pillow" are day-of staging,
    // not a jeweller's order lead.
    category: 'rings',
    pattern: /\b(wedding )?(ring|band)s?\b/i,
    // Vetoes found by running the pattern over all 260 decisions rather than by
    // imagining them. Three classes, and the first is the dangerous one:
    //   CEREMONY CONTENT — Vow Renewal's "Lock the ceremony moment (vows,
    //     readings, rings/keepsake, processional)" at T-35d mentions rings in
    //     passing. Grounded, it would have reported a FALSE contradiction
    //     against a jeweller's six-week floor on a decision about what happens
    //     during the ceremony. Exactly the shape this file's header warns about.
    //   DAY-OF STAGING — ring bearer, ring box, ring pillow take a minute.
    //   THE OTHER BAND — a DJ/banda booking is a different category entirely.
    antiPattern: /ceremony|\bvows?\b|reading|processional|recessional|ring ?bearer|ring box|ring pillow|rubber band|band\b.{0,12}(dj|music|play|book the)|\bbanda\b/i,
    leadDays: [42, 270], // 6 weeks minimum → several months for fully bespoke
    sources: ['wongs-rings', 'precision-rings'],
    claim: 'Order wedding rings 6-8 weeks ahead: roughly 3-6 weeks of production, then shipping, inspection and a possible resize. Fully bespoke work starts several months out.',
  },
  {
    category: 'headcount_rsvp',
    pattern: /head.?count|final count|guest ?count|guest ?list|lock.*(count|guests)|rsvp deadline|confirm.*(numbers|attendance|guest)/i,
    leadDays: [2, 35], // final headcount 7–14d; RSVP deadline 3–4 weeks
    sources: ['theknot-headcount'],
    claim: 'Caterers/venues want a final headcount 7–14 days out; set the RSVP deadline ~3–4 weeks before to leave time to chase replies.',
  },
  {
    category: 'venue',
    // A venue-scale noun. The two GUARDS against false positives are the antiPattern
    // (setting-choice phrases like "indoor or outdoor" whose id merely contains "venue")
    // and the [60,600] lead window (a real venue booking is ≥2 months out; a T-18/T-35
    // setting call can't cite a 2–18-month booking source).
    pattern: /\bvenue\b|reception (hall|site)|banquet hall|event space/i,
    antiPattern: /buy|steam|cater the food|indoor or outdoor|at home or|home vs|backyard or|which room|inside or out/i,
    // A BOOKING lead, so it is vetoed on a decision that offers a place the host
    // already has — see offersAPlaceTheHostAlreadyHas above.
    bookingLead: true,
    leadDays: [60, 600], // party space 2–3 months → wedding venue 12–18 months
    sources: ['theknot-vendors', 'partyguides-venue'],
    claim: 'Book the venue early — 2–3 months for a weekend party space, 12–18 months for a wedding-scale venue; it anchors the date and most other vendors.',
  },
  {
    category: 'catering_vendor',
    pattern: /book.*cater|hire.*(cater|chef)|catering (company|service)|full.?service cater/i,
    antiPattern: /menu|dish|what to (serve|order)|potluck/i,
    leadDays: [60, 600], // book a caterer months out; not a T-3w menu lock
    sources: ['theknot-vendors'],
    claim: 'Book a caterer ~12 months out for a large formal event (menus, tastings); sooner is safer in peak season.',
  },
  {
    category: 'rentals',
    pattern: /\brental|rent (tables|chairs|a tent)|\btent\b|tables? (and|&) chairs|linens?|place setting/i,
    leadDays: [10, 200], // small party a few weeks → standard items 3–4 months
    sources: ['stuart-rentals'],
    claim: 'Reserve rentals (tables, chairs, tent, linens) ~3–4 months out for standard items; a few weeks is fine for a small backyard party, longer in peak season.',
  },
  {
    category: 'cake',
    pattern: /\bcake\b|custom cake|dessert table|order.*(cake|dessert)|bakery/i,
    // veto when cake is just one item in a broader menu/catering lock — that decision's
    // timing is the menu, not the cake order.
    antiPattern: /cupcake mix|box cake|bake it yourself|\bmenu\b|catering (order|company)/i,
    leadDays: [3, 90], // birthday cake 3–5 days (standard) to 1–2 weeks (custom) → wedding cake 6–8 weeks
    sources: ['sweetery-cake'],
    claim: 'Birthday cakes: 3 to 5 days\' notice is usually enough for basic decorations and standard sizes; 1 to 2 weeks is best for custom decorations, fondant or larger cakes; wedding cakes 6 to 8 weeks as standard (The Sweetery).',
  },
  {
    category: 'entertainment',
    pattern: /\bdj\b|\bband\b|live music|hire.*(music|entertain)|\bflorist\b|the flowers\b|book.*(music|band|dj)/i,
    antiPattern: /playlist|spotify|curated|which songs/i,
    leadDays: [90, 500], // book a band/DJ/florist 9–12 months out
    sources: ['theknot-vendors'],
    claim: 'Book a band/DJ or florist 9–12 months out for a formal event — the good ones take one booking per date.',
  },
  {
    category: 'photography',
    pattern: /photographer|videographer|photo ?booth|hire.*(photo|video)|book.*(photo|video)/i,
    // NOT EVERY DECISION MENTIONING A PHOTOGRAPHER IS ABOUT BOOKING ONE.
    // Surprise Proposal asks "Photographer hidden or known to your partner?" —
    // Hidden / Posing as a free mini-shoot / Known. That decides what the
    // photographer PRETENDS TO BE, not whether or when to hire one, and citing
    // a 12-18-month wedding booking lead against it produced a contradiction
    // out of nothing. Found 2026-09-23 by reading the three flagged decisions
    // instead of trusting the count.
    antiPattern: /\bhidden\b|known to (your|the) partner|posing as|disguis|in on (it|the)|\bsecret\b/i,
    leadDays: [60, 600], // photographers book 12–18 months out; solo shooters, one/day
    sources: ['theknot-vendors'],
    claim: 'Book a photographer/videographer early — 12–18 months out for a wedding-scale event; most work solo and take one booking per date.',
  },
  {
    category: 'attire',
    // Ordering formal attire (gown/dress/suit/tux) — long lead for made-to-order.
    pattern: /\bgown\b|ballgown|wedding dress|the dress\b|\btux(edo)?\b|\bsuit(s)?\b|formalwear|attire order|order.*(dress|gown|suit)/i,
    antiPattern: /dress code|dress the table|salad dress|dressing|address|suit(s)? (you|the)/i,
    leadDays: [45, 550], // tux rental ~2 months → gown 9–12 months
    sources: ['theknot-attire', 'quince-dress'],
    claim: 'Order formal attire early — a made-to-order gown 9–12 months out (plus alterations), a quinceañera dress ~9 months, a tux/suit rental ~2 months.',
  },
  {
    // The ACT of collecting guests' dietary needs (not the menu itself) — a real recurring
    // action with a sourced cadence: gather with the invitations/RSVPs, hand the caterer the
    // final list ~1–2 weeks out. Placed after invitation so an "Invite + dietary ask"
    // decision grounds on invitation-SEND timing; a pure "Collect dietary restrictions" call
    // falls through to here. antiPattern vetoes the menu-lock and food-style CHOICE calls.
    //
    // `ask … guests about` JOINED THE VERB SET 2026-09-18. Crab Feast's dietary
    // decision is this exact act — collect the guests' restrictions before the
    // crabs are ordered, `when: 'T-10d'`, squarely inside this window — and it
    // grounded on NOTHING because its label says "Ask your guests about
    // shellfish allergies" instead of "Collect". A verb synonym was deciding
    // whether the app knew its own deadline was sourced.
    //
    // Deliberately narrow: it requires "guests" between the ask and the
    // dietary word, so it catches the act of asking THE GUESTS and not a label
    // that merely contains both words. MEASURED over all 45 playbooks — exactly
    // one decision changes, Crab Feast/dietary, and nothing else moves.
    category: 'dietary_collection',
    pattern: /collect.*(dietar|allerg|restriction)|(dietar|allerg|restriction).*(collect|gather|from rsvp)|gather.*(dietar|allerg)|ask\s+\w*\s*guests?\s+about\s+.*(dietar|allerg|restriction)/i,
    antiPattern: /\bmenu\b|food[ _]?style|who (handles|provides)/i,
    leadDays: [5, 45], // collect over the RSVP window; final list to caterer ~7–14 days out
    sources: ['withjoy-dietary'],
    claim: 'Collect dietary restrictions with the invitations/RSVPs and give the caterer the final list ~1–2 weeks before the event.',
  },
  {
    // Finalizing/locking the MENU (the action, not "what food style"). Sourced cadence:
    // ~2–4 weeks for a small/casual event, 4–8 weeks for a larger one. antiPattern keeps the
    // "food style / who handles the food / potluck" CHOICE calls out — those are host
    // decisions, not a caterer-deadline lock.
    category: 'menu_finalize',
    pattern: /(lock|finali[sz]e|confirm|nail down).{0,12}menu|menu (lock|finali[sz])/i,
    antiPattern: /food[ _]?style|how is (the )?food|who (handles|provides)|potluck|buffet or|seated dinner or/i,
    leadDays: [10, 60], // small/casual 2–4 weeks → larger 4–8 weeks
    sources: ['canapes-menu'],
    claim: 'Finalize the menu ~2–4 weeks before a small/casual gathering (4–8 weeks for a larger event); the date can be booked first and the menu locked later.',
  },
];

// Parse a decision's `when` ('T-Nd') into a lead in days, or null if unparseable.
function parseLeadDays(when) {
  const m = /T-?(\d+)\s*d/i.exec(String(when || ''));
  return m ? Number(m[1]) : null;
}

// Detect a decision's timing category from its id + label (text match only). Returns the
// category object or null. Conservative: an antiPattern hit vetoes the match. This is the
// TEXT gate; resolveTimingProvenance adds the lead-window consistency gate.
// ── A CHOICE AMONG PLACES YOU ALREADY HAVE IS NOT A BOOKING ────────────────
//
// Added 2026-09-23, and it REMOVES a warning that shipped hours earlier the
// same day. `timingDisagreementNote` reached the decision card that afternoon,
// and the first thing it did on a real board was tell a Day Party host that
// "Where (daytime outdoor)" was four weeks out against a two-month booking
// floor. Its options are Backyard / Rooftop / Patio / Rented outdoor space —
// THREE OF FOUR REQUIRE NO BOOKING AT ALL.
//
// That is the exact failure this file's own header warns about, committed by
// this file: "a T-18d 'indoor or outdoor' setting call whose id happens to
// contain 'venue' must NOT cite a source about booking a wedding venue 12-18
// MONTHS out." The lead-window gate caught the grounding case and let the
// CONTRADICTION case through, because a contradiction is what you get when the
// window rejects a match the pattern should never have made.
//
// THE PREDICATE IS STRUCTURAL, NOT A WORD. A decision that offers even one
// option the host already controls is a SETTING choice: for that pick there is
// nothing to book, so a booking-lead source cannot govern its deadline. It does
// not matter that a sibling option ("Rented outdoor space") would be a booking
// — one date covers all the options, and a source that speaks to one of four
// cannot convict the date.
//
// Judged against the real decisions rather than imagined ones:
//   Day Party        Backyard · Rooftop · Patio/deck · Rented outdoor space
//   Retirement Party Host home · Restaurant · Workplace · Banquet hall · Backyard
// Both are "where shall we have it", not "when must we book it".
const ALREADY_HAVE_IT = /\b(host )?home\b|\bbackyard\b|\bpatio\b|\bdeck\b|\brooftop\b|workplace|office common|\byour (own )?place\b|someone'?s (house|place)/i;

// …UNLESS THE DECISION SAYS IT IS A BOOKING. Found by listing what the veto
// actually removed instead of trusting that it removed the right things:
// Wedding's "Venue + date (book FIRST)" at T-365d was caught, because one of
// its five options is "Private estate / backyard". That decision declares
// itself a booking in its own label and its deadline IS a booking deadline —
// vetoing it would have un-grounded the most clear-cut venue booking in the
// corpus to fix three that are not bookings at all.
//
// So an author who means "this is when you book" says so, and is believed.
const DECLARES_A_BOOKING = /\bbook(ing|ed)?\b|\breserve\b|\bsign\b|\bcontract\b|\bdeposit\b|\block (in|down) the (venue|space|room)\b/i;

function offersAPlaceTheHostAlreadyHas(decision) {
  if (DECLARES_A_BOOKING.test(String((decision && decision.label) || ''))) return false;
  const opts = Array.isArray(decision && decision.options) ? decision.options : [];
  return opts.some((o) => ALREADY_HAVE_IT.test(String((o && (o.label || o.value)) || o || '')));
}

export function detectTimingCategory(decision) {
  if (!decision) return null;
  // ── AN AUTHORED CATEGORY WINS, SO A LABEL CAN BE COPY AGAIN (2026-09-18) ──
  // Everything below matches on the decision's host-facing LABEL, which made
  // that label a functional string: "Collect dietary restrictions from RSVPs"
  // grounded, and the same decision named "Dietary needs and allergies" would
  // not, because the pattern needs a verb. Rewording a line of copy silently
  // un-grounded its deadline — and three of those labels were long enough to
  // TRUNCATE on the board, so they were being kept for the matcher's sake.
  //
  // An explicit `timingCategory` declares the intent instead of leaving the
  // engine to infer it from prose. Same shape as `decisionType` and as the
  // authored `timingProvenance` this module already honours: authored wins,
  // otherwise derive. Detection stays for the 250-odd decisions that declare
  // nothing, and an unknown key is REFUSED rather than trusted — a typo must
  // not silently ground a deadline on the wrong source.
  const declared = String(decision.timingCategory || '');
  if (declared) return TIMING_CATEGORIES.find((c) => c.category === declared) || null;
  const hay = `${decision.id || ''} ${decision.label || ''}`;
  for (const cat of TIMING_CATEGORIES) {
    if (cat.pattern.test(hay) && !(cat.antiPattern && cat.antiPattern.test(hay))) {
      // A booking-lead category cannot speak to a decision whose own options
      // include somewhere the host already has. See above — this is a setting
      // choice wearing a venue id.
      if (cat.bookingLead && offersAPlaceTheHostAlreadyHas(decision)) continue;
      return cat;
    }
  }
  return null;
}

// resolveTimingProvenance(decision) → a grounded timingProvenance object when the
// decision's category confidently maps to a real source AND the decision's own `when`
// deadline is consistent with the source's supported lead window, else null (caller
// treats a null as still-ungrounded/synthesized — we never fabricate). An authored
// `decision.timingProvenance` always wins (callers check it first).
export function resolveTimingProvenance(decision) {
  const cat = detectTimingCategory(decision);
  if (!cat) return null;
  // Lead-window consistency (Wave-2c-2.1): the source's claim only applies if the
  // decision's deadline is actually in the source's lead range. A T-18d call must not
  // cite a 12–18-month booking source. An unparseable `when` fails closed (no grounding).
  const lead = parseLeadDays(decision.when);
  if (lead === null) return null;
  const [lo, hi] = cat.leadDays;
  if (lead < lo || lead > hi) return null;
  // (see timingConflict below: a lead OUTSIDE the window is not merely ungrounded —
  // when it is LATER than the source supports it is a contradiction, and this
  // function's null was swallowing that distinction.)
  return {
    tier: 'researched',
    verificationStatus: 'researched',
    category: cat.category,
    sources: cat.sources.slice(),
    claim: cat.claim,
    resolvedBy: 'timing-category-resolver',
};
}

// ─── WHEN OUR DEADLINE CONTRADICTS THE SOURCE ───────────────────────────────
//
// `resolveTimingProvenance` returns null in two very different situations and the
// caller could not tell them apart:
//
//   1. no category matched — genuinely unsourced. "What sides to serve" has no
//      published lead time and never will. This is the honest, intended majority.
//   2. a category MATCHED and then the lead-window gate rejected it — meaning a
//      real dated source speaks to this exact kind of decision and OUR DEADLINE
//      DISAGREES WITH IT.
//
// Case 2 was being filed as case 1. A contradiction was reported as an absence.
//
// MEASURED 2026-09-18 across all 45 playbooks / 260 decisions: 31 match a
// category, 27 ground, and SIX are case 2. Four of the six tell the host to act
// LATER than the source supports:
//
//   Holiday Party    venue                T-35d  vs  2-3 months for a party space
//   Retirement Party venue                T-35d  vs  2-3 months
//   Day Party        venue                T-28d  vs  2-3 months
//   Surprise Proposal photographer_hidden T-30d  vs  photographers book far out
//
// The other two (Vow Renewal guestlist T-49d, Wedding guestcount T-365d) sit
// EARLIER than the source's window, which is not a harm — asking for a headcount
// sooner than a caterer needs it costs nobody anything.
//
// THIS DOES NOT CHANGE A SINGLE AUTHORED DEADLINE, deliberately. Every timing
// source in this registry is a commercial practitioner (see each entry's own
// note), and "a wedding blog says 2-3 months" is not sufficient grounds to move
// a Day Party's backyard-venue deadline — the source's "weekend party space"
// may not even be the same thing. Moving a host-facing deadline on that evidence
// would be the over-application this file's header was written to prevent.
// What was missing is that the disagreement was INVISIBLE. It is a value now.

/**
 * Does this decision's own deadline contradict a source that speaks to it?
 *
 * Returns null when there is no conflict — no category matched, the lead is
 * unparseable, or it sits inside the source's window. Otherwise returns the
 * conflict, with `direction`:
 *   'late'   our deadline is AFTER the source's window closes — the host is
 *            being told to start too late. This is the one that can cost them.
 *   'early'  our deadline precedes the window. Recorded for completeness; acting
 *            sooner than a source requires is not a harm.
 */
export function timingConflict(decision) {
  const cat = detectTimingCategory(decision);
  if (!cat) return null;
  const lead = parseLeadDays(decision && decision.when);
  if (lead === null) return null;
  const [lo, hi] = cat.leadDays;
  if (lead >= lo && lead <= hi) return null;
  return {
    category: cat.category,
    ourLeadDays: lead,
    sourceWindowDays: [lo, hi],
    direction: lead < lo ? 'late' : 'early',
    sources: cat.sources.slice(),
    claim: cat.claim,
  };
}

// A resolved/authored timing provenance is GROUNDED only when tier:'researched' AND it
// cites ≥1 real source id that resolves in TIMING_SOURCES (mirrors isGroundedProvenance;
// an empty {} or a sourceless {tier:'researched'} is not grounding).
export function isGroundedTiming(prov) {
  return !!(prov && prov.tier === 'researched'
    && Array.isArray(prov.sources) && prov.sources.length > 0
    && prov.sources.every((s) => !!TIMING_SOURCES[s]));
}

// The effective timing provenance for a decision: an authored one if present and grounded,
// else the resolver's. Returns null when neither grounds it (honestly ungrounded).
export function effectiveTimingProvenance(decision) {
  if (decision && isGroundedTiming(decision.timingProvenance)) return decision.timingProvenance;
  return resolveTimingProvenance(decision);
}

// ─── AND SAYING IT, ONCE ────────────────────────────────────────────────────
//
// `timingConflict` above became a value on 2026-09-18 and had no consumer until
// 2026-09-23, for a reason worth recording: `playbookDecisionBoard` drops the
// decision's `when` when it builds a row (it carries the DERIVED `dueDate` and
// `daysOut` instead), so every downstream call got null and read it as "no
// conflict". A correct detector, unreachable. The board now computes the
// conflict where `when` still exists and carries it as `timingDisagreement`.
//
// This is the sentence, written once here rather than at each surface, because
// two surfaces wording the same disagreement differently is how the product got
// six readers of "is the budget set".
//
// WHAT IT MAY AND MAY NOT SAY. It may say what our deadline is and what the
// source says. It may not say our deadline is wrong: every timing source here
// is a commercial practitioner, and "a wedding blog says 2-3 months" is not
// grounds to overrule an authored date. It never fires on an EARLY conflict —
// acting sooner than a source requires costs nobody anything, and putting it in
// front of a host would be noise wearing the clothes of a warning.

/** Days as a planner would say them: "9 days", "4 weeks", "2 months". */
function humanLead(days) {
  const d = Math.round(Number(days));
  if (!(d > 0)) return null;
  if (d < 14) return `${d} ${d === 1 ? 'day' : 'days'}`;
  if (d < 60) { const w = Math.round(d / 7); return `${w} ${w === 1 ? 'week' : 'weeks'}`; }
  const m = Math.round(d / 30);
  return `${m} ${m === 1 ? 'month' : 'months'}`;
}

/**
 * One host-voiced line for a LATE timing disagreement, or null.
 *
 * Derived entirely from the conflict's own numbers — nothing is restated from
 * the source's prose, so this cannot drift from what the registry actually
 * holds. Null whenever the conflict is early, unusable, or the source's floor
 * is not actually later than our deadline (which would make the sentence a
 * contradiction of itself).
 */
export function timingDisagreementNote(conflict) {
  if (!conflict || conflict.direction !== 'late') return null;
  const ours = humanLead(conflict.ourLeadDays);
  const floor = humanLead(Array.isArray(conflict.sourceWindowDays) ? conflict.sourceWindowDays[0] : null);
  if (!ours || !floor) return null;
  if (!(Number(conflict.sourceWindowDays[0]) > Number(conflict.ourLeadDays))) return null;
  return `We put this ${ours} before the date. The booking guidance behind it says ${floor} at least — if this one matters to you, start it sooner.`;
}
