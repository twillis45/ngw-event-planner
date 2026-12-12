// Couples Trip — Event OS host playbook (data only).
//
// Authored 12/10/2026 by owner approval (12/10/2026): a Couples Trip, two
// people, beside the existing Group Trip. Same rule as Group Trip ("researched
// and sourced like Friendsgiving, no made-up checklists or budget bands"): every
// step, timing and warning below cites a source id that is ALREADY registered
// (resolveGroundingSource), and anything no registered source supports is left
// out and listed in knowledge.note.
//
// WHY NOT GROUP TRIP. Group Trip is built around an organizer and a group:
// a date survey, a deposit from everyone, who sleeps where, group dinners,
// house norms, a split rule for the rental. None of that is a step for two
// people, so none of it is here. What carries over is only what is true for any
// booking: check the rental listing, read the cancellation policy, pay by
// credit card.
//
// IT IS A DESTINATION, MULTI-DAY OCCASION and owns none of that machinery.
// Lodging is the destination toolkit's `dest_lodging` and the stay cockpit;
// "Your days" is the same Pass-gated tool every destination event gets. So this
// file authors no `lodging` decision (one would suppress `dest_lodging`, F10).
//
// WHAT THE HOST ANSWERS decides what appears. Flight steps appear only when
// flying; passport and entry steps only when the trip leaves the United States;
// insurance steps only when the host wants them; surprise steps only on a
// surprise; accessibility steps only when someone needs them; cruise, babymoon
// and anniversary steps only for that kind of trip.
//
// WHERE SOURCES DISAGREE, THE STEP SHOWS THE RANGE and picks neither: flight
// booking windows (Google Flights, Expedia, Kayak), passport validity (6 months
// beyond the trip vs 3 months beyond leaving the EU), hotel timing (AvantStay and
// the cruise sources book early; Kayak says within a week of the stay), the
// doctor visit for older travelers (CDC 4-6 weeks, State Department 6-8 weeks)
// and the insurance windows (NerdWallet 10-21 days, Squaremouth 14-21 days).
//
// WHAT IS DELIBERATELY NOT HERE, for lack of a source (full list in
// knowledge.note): any cost band or per-person or per-couple cost, purchases,
// vendor cost ranges, a typical trip length, any default for how two people
// split costs, a milestone-birthday trip, who books the travel for a couple, a
// schedule past the arrival day, and a day-of checklist. The engine already
// falls back honestly on each. A missing number beats a made-up one.
//
// ESM default export. No fabricated sources.

// Trip kinds only the registered sources can ground.
const CITY = 'A city trip or a road trip';
const CRUISE = 'A cruise';
const ALL_INCLUSIVE = 'An all-inclusive resort';
const ANNIVERSARY = 'An anniversary trip';
const BABYMOON = 'A babymoon';

const BUDGET_FIRST = 'Decide the budget together first';
const BUDGET_SET = 'We have already agreed on a budget';

const DECIDE_TOGETHER = 'We decide together who books what';
const ONE_BOOKS = 'One of us books for both';
const EACH_BOOKS = 'Each of us books our own';

const FLYING = 'Yes, we are flying';
const NOT_FLYING = 'No, there are no flights on this trip';

const ABROAD = 'Yes, outside the United States';
const AT_HOME = 'No, inside the United States';

const INSURE = 'Decide on insurance before the first payment';
const NO_INSURANCE = 'We are skipping travel insurance';

const SURPRISE = 'Yes, it is a surprise for one of us';
const NO_SURPRISE = 'No, we are planning it together';

const ACCESS = 'Yes, one of us needs accessibility help';
const NO_ACCESS = 'No, neither of us does';

const OLDER = 'Yes, one of us is 65 or older';
const NOT_OLDER = 'No, neither of us is';

// The gates, written once.
const flying = { id: 'flying', in: [FLYING] };
const abroad = { id: 'abroad', in: [ABROAD] };
const surprise = { id: 'surprise', in: [SURPRISE] };
const access = { id: 'access', in: [ACCESS] };
const older = { id: 'older', in: [OLDER] };
const insuring = { id: 'insurance', in: [INSURE] };
const kind = (...options) => ({ id: 'trip_kind', in: options });
const notKind = (...options) => ({ id: 'trip_kind', not: options });

// Every decision is answered when the destination is chosen: six months out
// (AvantStay's anniversary timeline, "set budget, choose destination, book
// accommodations and flights"). The same row, on every decision, because the
// registry holds one couples lead time and it is this one.
const SET_AT_SIX_MONTHS = {
  tier: 'researched',
  verificationStatus: 'researched',
  sources: ['avantstay-anniversary-2026'],
  claim: 'Six months before: set the budget, choose the destination and book the place to stay and the flights. The same page says to book three to six months out for the best selection and rates.',
  rationale: 'What kind of trip it is, what it costs, whether you fly and whether you leave the country are all settled when the destination is, and the destination is chosen first.',
};

const couplesTrip = {
  type: 'Couples Trip',
  // The meatless main when any guest is vegan, declared free of every animal product.
  vegMainVegan: 'Vegetable & chickpea curry with rice',
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  family: 'travel_led',
  recordKind: 'client',
  version: '1.0.0',

  meta: {
    summary:
      'A trip for two: a getaway, an anniversary, a cruise, a babymoon. This plan starts where couples guides start: decide the budget together before you pick the place. Then it shows only the steps your answers call for, flights if you are flying, passports if you leave the country, insurance if you want it, and the rest stays out of the way. It leaves where you stay to the stay planner and the days to "Your days".',
    // Two people is what the type means, not a survey figure.
    typicalGuests: { low: 2, default: 2, high: 2 },
    // Two people, no guests: the shared destination steps written for a group (room
    // blocks, a planning kit, welcome bags, the arrivals grid, "send guests") are
    // not shown (playbooks/index.js DESTINATION_TASKS, `forGroup`).
    audience: 'pair',
    // Who arrives at T0: the two of you. The Day says "before you arrive", not "before guests
    // arrive", and the proposed start is an arrival, not a gathering (aTripIsNotAParty.test.js).
    arrivers: 'you',
    // Where a sentence that names this trip for MORE than two people goes ("couples
    // trip for 8", "two couples trip"): a trip of several couples is a group trip,
    // with the group steps this plan leaves out. Read by the parser
    // (smartParseEvent), which names no type.
    moreThanTwoGoTo: 'Group Trip',
    // Owner 12/10/2026: no cost band and no per-person cost for this type. The
    // budget screen does not fall back to the travel family's estimate for it;
    // the host sets the budget together (budgetEstimator/totalEstimate.js).
    noCostEstimate: true,
    // 180 days = AvantStay's anniversary timeline: six months before, set the
    // budget, choose the destination and book. See SET_AT_SIX_MONTHS. A judgment
    // about a runway, not a cited one: the engine labels a playbook-derived
    // lead synthesized (getStandardLeadProvenance).
    leadTimeDays: 180,
    hostDifficulty: 'moderate',
    scaleBy: 'guestCount',
  },

  // Kept to what two couples guides say: a place that says something true about
  // the two of you (AFAR), and room left for the moments you cannot plan (Vacasa).
  heartMoments: [
    'A place or an experience that says something true about the two of you.',
    'The moment you could not have planned, because you left room for it.',
  ],

  decisions: [
    {
      id: 'trip_kind',
      label: 'What kind of trip is it?',
      options: [CITY, CRUISE, ALL_INCLUSIVE, ANNIVERSARY, BABYMOON],
      default: CITY,
      defaultWhy: 'A city or road trip is the default because it adds no steps of its own. Pick a cruise, an all-inclusive resort, an anniversary trip or a babymoon and the plan adds the steps the sources give for it.',
      when: 'T-180d',
      timingProvenance: SET_AT_SIX_MONTHS,
      blocks: ['budget'],
      noCostEffect: true,
      weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'The kind of trip decides how far ahead to book and which steps you need, and only the two of you know which it is.', tier: 'reasoned' },
      why: 'Cruises book six to 12 months out (Cruise Critic, Consumer Reports); a babymoon has its own medical windows (the American College of Obstetricians and Gynecologists); an anniversary trip has its own timeline (AvantStay). U.S. News: to visit several places a cruise may be best, and to relax in one place an all-inclusive resort.',
    },
    {
      id: 'budget',
      label: 'How do you set the budget?',
      options: [BUDGET_FIRST, BUDGET_SET],
      default: BUDGET_FIRST,
      defaultWhy: 'Deciding it together, first, is the default. Vacasa: "Deciding on a budget together will better inform the destination you pick." SmarterTravel: decide ahead of time on a budget that is agreeable to both of you, and stick to it. No registered source gives a number.',
      when: 'T-180d',
      timingProvenance: SET_AT_SIX_MONTHS,
      blocks: ['budget'],
      noCostEffect: true,
      weight: 'high', reversibility: 'costly', emotionalWeight: 'high', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'Every booking after this one spends the budget, and the destination follows from it.', tier: 'reasoned' },
      why: 'AvantStay: start with an honest conversation about what you can comfortably spend. A survey of couples in the UK, Spain and Italy (not the United States) found managing the travel budget is one of the main sources of tension on holiday (Tui Musement).',
    },
    {
      id: 'travel_booking',
      label: 'Who books the travel?',
      options: [DECIDE_TOGETHER, ONE_BOOKS, EACH_BOOKS],
      default: DECIDE_TOGETHER,
      defaultWhy: 'No registered source says which of two people should book, so the default is to decide it in the same conversation as the budget. Change it once you have.',
      when: 'T-180d',
      timingProvenance: SET_AT_SIX_MONTHS,
      blocks: ['budget'],
      noCostEffect: true,
      weight: 'low', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'Whoever books carries the money and the change fees for it, so it belongs with the budget.', tier: 'reasoned' },
      why: 'Travel is the biggest booking, so settle who makes it while you settle the budget.',
    },
    {
      id: 'flying',
      label: 'Are you flying?',
      options: [FLYING, NOT_FLYING],
      default: FLYING,
      defaultWhy: 'Flying is the default so the flight steps are there when you need them; no registered source says how many couples fly. Answer no and they go away. U.S. News notes that cruises sail from many U.S. ports, so a cruise can need no flight.',
      when: 'T-180d',
      timingProvenance: SET_AT_SIX_MONTHS,
      noCostEffect: true,
      weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'A trip with no flights has no fare windows, no airport ID check and no airline help to arrange.', tier: 'reasoned' },
      why: 'Flying adds the fare windows, the ID check at the airport, the 24-hour cancellation rule and, if either of you needs it, airline and airport security help.',
    },
    {
      id: 'abroad',
      label: 'Are you leaving the United States?',
      options: [AT_HOME, ABROAD],
      default: AT_HOME,
      // A country abroad she named ("Cancun, Mexico", venueCountry) answers this call: the plan
      // no longer books domestic fares beside the Mexico entry steps (trips audit T-007).
      fromAbroad: ABROAD,
      defaultWhy: 'Inside the United States is the default, so no passport steps appear until you say otherwise. U.S. News notes most top all-inclusive resorts need an international flight, so an all-inclusive trip is likely a yes.',
      when: 'T-180d',
      timingProvenance: SET_AT_SIX_MONTHS,
      noCostEffect: true,
      weight: 'high', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'Leaving the country adds the passport, entry and travel advisory steps, and a passport can take longer than the trip takes to plan.', tier: 'reasoned' },
      why: 'Abroad adds passport processing (4 to 6 weeks routine, 2 to 3 expedited, plus mailing), the validity rule for your destination, the State Department travel advisory and the free Smart Traveler Enrollment Program alerts.',
    },
    {
      id: 'insurance',
      label: 'Do you want travel insurance?',
      options: [INSURE, NO_INSURANCE],
      default: INSURE,
      defaultWhy: 'Deciding before the first payment is the default because the windows to add some coverage run from it. Whether insurance is worth it is not something a source can say for you: the National Association of Insurance Commissioners says only you can decide if it is right.',
      when: 'T-180d',
      timingProvenance: SET_AT_SIX_MONTHS,
      noCostEffect: true,
      weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'The windows to add Cancel For Any Reason or a pre-existing condition waiver start with the first payment and close within weeks; after that the choice is gone.', tier: 'reasoned' },
      why: 'NerdWallet: you have 10 to 21 days, depending on the policy, after buying a nonrefundable trip to add Cancel For Any Reason. Squaremouth: a pre-existing condition waiver generally must be bought within 14 to 21 days of your first trip deposit. The two pages count from different starting points and give different ranges.',
    },
    {
      id: 'surprise',
      label: 'Is it a surprise for one of you?',
      options: [NO_SURPRISE, SURPRISE],
      default: NO_SURPRISE,
      defaultWhy: 'Planning it together is the default. Answer yes and the plan adds the steps travel writers give for a surprise trip: confirm first, then book.',
      when: 'T-180d',
      timingProvenance: SET_AT_SIX_MONTHS,
      noCostEffect: true,
      weight: 'med', reversibility: 'reversible', emotionalWeight: 'high', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'A surprise changes what you can book, when, and with whose points or documents, so it is known before the first booking.', tier: 'reasoned' },
      why: 'The Points Guy: confirm their availability, travel documents and willingness before making nonrefundable bookings. Condé Nast Traveler: tightened airport security makes it hard to keep a destination secret beyond the gate.',
    },
    {
      id: 'access',
      label: 'Does either of you need accessibility help?',
      options: [NO_ACCESS, ACCESS],
      default: NO_ACCESS,
      defaultWhy: 'No is the default. Answer yes and the plan adds the airline, airport security and cruise steps for it.',
      when: 'T-180d',
      timingProvenance: SET_AT_SIX_MONTHS,
      noCostEffect: true,
      weight: 'med', reversibility: 'reversible', emotionalWeight: 'med', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'Accessible cabins and help at the airport are requested ahead and some run out, so it is known when you book.', tier: 'reasoned' },
      why: 'The airport security Cares program asks for at least 72 hours; the airline provides the wheelchair, not airport security. Only about 3 percent of cruise cabins are ADA-compliant and accessible cabins and excursions fill quickly (Consumer Reports).',
    },
    {
      id: 'older',
      label: 'Is either of you 65 or older?',
      options: [NOT_OLDER, OLDER],
      default: NOT_OLDER,
      defaultWhy: 'No is the default. Answer yes and the plan adds the doctor visit and the medical-coverage steps the State Department and CDC give for older travelers.',
      when: 'T-180d',
      timingProvenance: SET_AT_SIX_MONTHS,
      noCostEffect: true,
      weight: 'low', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'The doctor visit has its own lead time and Medicare does not follow you abroad, so it is known before you book.', tier: 'reasoned' },
      why: 'The State Department: U.S. Medicare and Medicaid do not cover medical costs abroad, and see your physician 6 to 8 weeks before the trip. CDC says 4 to 6 weeks.',
    },
  ],

  milestones: [
    // 6 months: "Set budget, choose destination, book accommodations and flights"
    // (AvantStay's anniversary timeline). Its text says three to six months out.
    { id: 'cp_plan', name: 'Decide the budget, the kind of trip and where', offsetDays: 180, owner: 'host', category: 'planning', risk: { ifDelayed: 'Less to choose from: AvantStay says to book three to six months out for the best selection and rates', severity: 'med' } },
    { id: 'cp_stay', name: 'Book the place to stay', offsetDays: 180, owner: 'host', dependsOn: ['cp_plan'], category: 'logistics', whenChoice: notKind(CRUISE), risk: { ifDelayed: 'Fewer places left to choose from', severity: 'med' } },
    // 6-12 months (Cruise Critic, Consumer Reports); 183 = the six-month edge.
    { id: 'cp_cruise', name: 'Book the cruise', offsetDays: 183, owner: 'host', dependsOn: ['cp_plan'], category: 'logistics', whenChoice: kind(CRUISE), risk: { ifDelayed: 'The ship and the date you want may be gone: the harder a cruise is to come by, the further ahead to book', severity: 'high' } },
    // The windows run from the first payment, which is the booking above.
    { id: 'cp_insure', name: 'Decide on travel insurance before the first payment', offsetDays: 180, owner: 'host', dependsOn: ['cp_plan'], category: 'planning', whenChoice: insuring, risk: { ifDelayed: 'The windows to add Cancel For Any Reason or a pre-existing condition waiver close within weeks of the first payment', severity: 'med' } },
    // "most applicants ... within 4-6 months": 183 = six months.
    { id: 'cp_ge', name: 'Apply for Global Entry, if you want it', offsetDays: 183, owner: 'host', dependsOn: ['cp_plan'], category: 'documents', whenChoice: [flying, abroad], risk: null },
    // AvantStay: three months before, reserve time-sensitive experiences, private
    // dinners and tours.
    { id: 'cp_experiences', name: 'Reserve the dinners and experiences that fill up', offsetDays: 90, owner: 'host', dependsOn: ['cp_plan'], category: 'logistics', whenChoice: notKind(CRUISE), risk: { ifDelayed: 'The must-do dinner or tour is taken', severity: 'med' } },
    // Routine 4-6 weeks plus up to 2 weeks of mail each way = 10 weeks = 70 days.
    { id: 'cp_passport', name: 'Check both passports', offsetDays: 70, owner: 'host', dependsOn: ['cp_plan'], category: 'documents', whenChoice: abroad, risk: { ifDelayed: 'A passport that is not ready, or has too little validity left, ends the trip at the gate', severity: 'high' } },
    // Fares: 57 = the far edge of Google Flights' domestic low range (22-57 days)
    // and inside its international range (50-133). Expedia and Kayak say closer in.
    { id: 'cp_flights', name: 'Book the flights', offsetDays: 57, owner: 'host', dependsOn: ['cp_plan'], category: 'logistics', whenChoice: flying, risk: null },
    // State: 6-8 weeks; CDC: 4-6 weeks. 56 = the eight-week edge.
    { id: 'cp_older', name: 'See your doctor before you go', offsetDays: 56, owner: 'host', dependsOn: ['cp_plan'], category: 'planning', whenChoice: older, risk: null },
    // ACOG: a prenatal check-up 4 to 6 weeks before you leave. 42 = six weeks.
    { id: 'cp_baby', name: 'Have the prenatal check-up before you leave', offsetDays: 42, owner: 'host', dependsOn: ['cp_plan'], category: 'planning', whenChoice: kind(BABYMOON), risk: null },
    // AvantStay: one month before, finalize the itinerary, confirm reservations
    // and create a packing list.
    { id: 'cp_itinerary', name: 'Finalize the itinerary and confirm every reservation', offsetDays: 30, owner: 'host', dependsOn: ['cp_plan'], category: 'logistics', risk: null },
    // AvantStay: one week before, pack and download travel documents.
    { id: 'cp_docs', name: 'Pack and download your travel documents', offsetDays: 7, owner: 'host', dependsOn: ['cp_itinerary'], category: 'documents', risk: null },
    // TSA Cares: at least 72 hours before departure.
    { id: 'cp_tsacares', name: 'Ask the airport security Cares program for screening help', offsetDays: 3, owner: 'host', dependsOn: ['cp_itinerary'], category: 'documents', whenChoice: [flying, access], risk: null },
    { id: 'event', name: 'The trip', offsetDays: 0, owner: 'host', dependsOn: ['cp_itinerary', 'cp_docs'], category: 'event', risk: null },
  ],

  tasks: [
    // ── decide: six months out ─────────────────────────────────────────────
    { id: 't_budget', target: 'money', facts: [], milestoneId: 'cp_plan', phase: 'planning', label: 'Sit down together and decide the budget before you pick the destination: a number you both agree to and will stick to', when: 'T-180d', whenChoice: { id: 'budget', in: [BUDGET_FIRST] } },
    { id: 't_anniversary_place', target: 'none', facts: [], milestoneId: 'cp_plan', phase: 'planning', label: 'Choose a place or an experience that says something true about the two of you, not only the usual romantic trip. For a milestone, going back to where it began is one way to do it', when: 'T-180d', whenChoice: kind(ANNIVERSARY) },
    { id: 't_allinclusive_entry', target: 'none', facts: [], milestoneId: 'cp_plan', phase: 'planning', label: 'Check the entry steps before you book. Most top all-inclusive resorts need an international flight, so you will likely need your passports', when: 'T-180d', whenChoice: kind(ALL_INCLUSIVE) },
    { id: 't_advisory', target: 'none', facts: [], milestoneId: 'cp_plan', phase: 'planning', label: 'Check the State Department travel advisory for where you are going before you book. Level 3 says reconsider travel and Level 4 says do not travel, and at Level 4 the U.S. government may not be able to help in an emergency', when: 'T-180d', whenChoice: abroad },
    { id: 't_baby_weeks', target: 'none', facts: [], milestoneId: 'cp_plan', phase: 'planning', label: 'Count the weeks of pregnancy for the days you will be away. The American College of Obstetricians and Gynecologists says the best time to travel is mid-pregnancy, 14 to 28 weeks, and that travel after 28 weeks may be riskier', when: 'T-180d', whenChoice: kind(BABYMOON) },
    { id: 't_baby_policy', target: 'none', facts: [], milestoneId: 'cp_plan', phase: 'planning', label: "Before you book a flight or a cruise, read the operator's rule for pregnant travelers. Most airlines allow flying inside the United States until about 36 weeks and some stop sooner, cruises may stop at 24 to 28 weeks, and you may need a note from your provider with your due date", when: 'T-180d', whenChoice: kind(BABYMOON) },
    { id: 't_surprise_confirm', target: 'none', facts: [], milestoneId: 'cp_plan', phase: 'planning', label: 'Before you pay for anything nonrefundable, confirm their availability, their travel documents and that they want to go. You can surprise them with the idea without making the bookings until you know', when: 'T-180d', whenChoice: surprise },
    { id: 't_surprise_docs', target: 'none', facts: [], milestoneId: 'cp_plan', phase: 'planning', label: 'Check that their passport is current and their time off is clear, and fit the trip to what they can do. One travel writer who surprised his partner did both, and rented a car because the partner could not walk long distances', when: 'T-180d', whenChoice: surprise },
    { id: 't_surprise_points', target: 'none', facts: [], milestoneId: 'cp_plan', phase: 'planning', label: 'Leave their frequent flyer number and points out of the booking. They are likely to see the redemption in their account or inbox', when: 'T-180d', whenChoice: [surprise, flying] },

    // ── the place to stay ──────────────────────────────────────────────────
    { id: 't_book_stay', target: 'where-staying', facts: [], milestoneId: 'cp_stay', phase: 'logistics', label: "Book the place to stay. AvantStay says to book three to six months out for the best selection and rates; Kayak's data says the lowest average hotel prices come within a week of the stay, so use its free-cancellation filter and rebook if the price drops. Via suggests a place that fits the two of you, not a large property crowded with people and kids", when: 'T-180d', whenChoice: notKind(CRUISE) },
    { id: 't_cancel_policy', target: 'where-staying', facts: [], milestoneId: 'cp_stay', phase: 'logistics', label: 'If the place is a rental, check its cancellation policy before you pay, and pay by credit card through the booking site, never by wire transfer, gift card, or a payment app', when: 'T-180d', whenChoice: notKind(CRUISE, ALL_INCLUSIVE) },
    { id: 't_check_listing', target: 'where-staying', facts: [], milestoneId: 'cp_stay', phase: 'logistics', label: "If the place is a rental, search the listing's address with the owner's name before you pay. If other ads show the same address under a different name, it is probably a scam", when: 'T-180d', whenChoice: notKind(CRUISE, ALL_INCLUSIVE) },

    // ── the cruise ─────────────────────────────────────────────────────────
    { id: 't_cruise_book', target: 'travel', facts: [], milestoneId: 'cp_cruise', phase: 'logistics', label: 'Book the cruise six to 12 months before you sail, the range Cruise Critic and Consumer Reports both give. Lines open itineraries 12 to 18 months ahead, Alaska is at least six months out and peak summer one to two years, and a specific ship on a specific date should be locked in as early as you can', when: 'T-183d', whenChoice: kind(CRUISE) },
    { id: 't_cruise_deals', target: 'travel', facts: [], milestoneId: 'cp_cruise', phase: 'logistics', label: 'Look at Wave Season, late December or early January through March, which Cruise Critic calls typically the best time for deals and perks. Every line offers some form of price protection before final payment', when: 'T-183d', whenChoice: kind(CRUISE) },
    { id: 't_cruise_extras', target: 'money', facts: [], milestoneId: 'cp_cruise', phase: 'planning', label: 'Before you book, ask what is not in the fare. Consumer Reports found more than 90 percent of cruisers paid for something beyond it: drinks, WiFi, specialty dining, shore excursions, spa, photos or tips', when: 'T-183d', whenChoice: kind(CRUISE) },
    { id: 't_cruise_access', target: 'travel', facts: [], milestoneId: 'cp_cruise', phase: 'logistics', label: 'Book the accessible cabin and any accessible excursions early. Only about 3 percent of cruise cabins are ADA-compliant, accessible cabins and excursions fill quickly, and many shore excursions are not accessible to everyone', when: 'T-183d', whenChoice: [kind(CRUISE), access] },

    // ── travel insurance ───────────────────────────────────────────────────
    { id: 't_insure_windows', target: 'money', facts: [], milestoneId: 'cp_insure', phase: 'planning', label: 'Decide on insurance before you make the first payment, because the windows run from it. NerdWallet: 10 to 21 days, depending on the policy, after buying a nonrefundable trip to add Cancel For Any Reason, and the whole nonrefundable cost must be insured. Squaremouth: a pre-existing condition waiver generally must be bought within 14 to 21 days of your first deposit', when: 'T-180d', whenChoice: insuring },
    { id: 't_insure_cfar', target: 'money', facts: [], milestoneId: 'cp_insure', phase: 'planning', label: 'If you add Cancel For Any Reason, know it pays back only part of the cost, 50% to 75% depending on the policy (NerdWallet), and you usually must cancel at least two days before you leave', when: 'T-180d', whenChoice: insuring },
    { id: 't_insure_card', target: 'money', facts: [], milestoneId: 'cp_insure', phase: 'planning', label: 'Check what your credit card already covers. Some cards offer trip cancellation and lost baggage coverage (National Association of Insurance Commissioners), but CDC says not to treat card benefits as a substitute for a travel disruption, health or medical evacuation policy', when: 'T-180d', whenChoice: insuring },

    // ── flights ────────────────────────────────────────────────────────────
    { id: 't_flights_home', target: 'airports', facts: [], milestoneId: 'cp_flights', phase: 'logistics', label: 'Book the flights. The fare sellers disagree on when: Google Flights puts the lowest domestic prices 22 to 57 days before departure, Expedia 15 to 30 days, Kayak 21 to 30. Google adds that when your dates are already set, booking early is the safest bet', when: 'T-57d', whenChoice: [flying, { id: 'abroad', in: [AT_HOME] }] },
    { id: 't_flights_abroad', target: 'airports', facts: [], milestoneId: 'cp_flights', phase: 'logistics', label: 'Book the flights. For international flights the sellers disagree: Google Flights puts the low range 50 to 133 days out but says the average drop in it is insignificant, so book as soon as you can; Expedia says 8 to 15 days out for the best value, and Kayak 1 to 2 weeks out, followed by "Proceed with caution!"', when: 'T-57d', whenChoice: [flying, abroad] },
    { id: 't_flights_refund', target: 'airports', facts: [], milestoneId: 'cp_flights', phase: 'logistics', label: 'Book with the airline directly if you can. For a ticket bought at least seven days before departure, the airline must let you cancel for a full refund within 24 hours or hold the fare for 24 hours (it need not offer both), and the rule does not cover tickets bought through an online travel agency or a travel agent', when: 'T-57d', whenChoice: flying },
    { id: 't_flights_id', target: 'none', facts: [], milestoneId: 'cp_flights', phase: 'documents', label: 'Check that you both have an ID airport security accepts: a Real ID driver\'s license or a passport. Licenses that are not Real ID compliant are no longer accepted at airports, and without ID the checkpoint offers a paid ConfirmID option', when: 'T-57d', whenChoice: flying },
    { id: 't_flights_help', target: 'airports', facts: [], milestoneId: 'cp_flights', phase: 'logistics', label: 'Tell the airline what help you need when you book, and ask for an airport wheelchair then. Airline staff need you to identify yourself at the airport, and a battery-powered wheelchair needs you there one hour before normal check-in', when: 'T-57d', whenChoice: [flying, access] },
    { id: 't_tsa_cares', target: 'none', facts: [], milestoneId: 'cp_tsacares', phase: 'documents', label: 'Ask the airport security Cares program for screening help at least 72 hours before you fly: (855) 787-2227. Airport wheelchair service comes from the airline, not airport security, and asking does not skip screening', when: 'T-3d', whenChoice: [flying, access] },

    // ── leaving the country ────────────────────────────────────────────────
    { id: 't_passport_time', covers: ['intl_t_passport'], target: 'none', facts: [], milestoneId: 'cp_passport', phase: 'documents', label: 'Check both passports now. Routine processing takes 4 to 6 weeks and expedited 2 to 3, and mailing adds up to 2 weeks each way, which processing time does not count. Urgent travel within 14 calendar days needs an appointment at a passport agency and proof of travel', when: 'T-70d', whenChoice: abroad },
    { id: 't_passport_valid', target: 'none', facts: [], milestoneId: 'cp_passport', phase: 'documents', label: 'Check how long each passport must stay valid. The State Department says some destinations want it valid 6 months beyond your trip and some airlines will not board you without it; its Europe page says 3 months beyond your planned departure from the EU for the Schengen Area; its page for travelers 65 and older says 6 months after you return home. Check the rule for your destination', when: 'T-70d', whenChoice: abroad },
    { id: 't_europe_entry', target: 'none', facts: [], milestoneId: 'cp_passport', phase: 'documents', label: 'If you are going to Europe, check entry before you book. U.S. citizens need no electronic travel authorization for the Schengen Area, but short trips to the United Kingdom need a UK ETA, and entry now includes fingerprints and a facial image. The State Department says Etias plans to launch in late 2026; the EU\'s own FAQ says it is not in operation and gives no start date', when: 'T-70d', whenChoice: abroad },
    { id: 't_global_entry', target: 'none', facts: [], milestoneId: 'cp_ge', phase: 'documents', label: 'If you want Global Entry, apply now: most applicants without a criminal history get it in 4 to 6 months, 80% are approved to schedule an interview within two weeks, and some applications take 12 months or longer. Each of you needs your own account and in-person interview, and Enrollment on Arrival is the option if no appointment is open before you travel', when: 'T-183d', whenChoice: [flying, abroad] },

    // ── older travelers ────────────────────────────────────────────────────
    { id: 't_older_doctor', target: 'none', facts: [], milestoneId: 'cp_older', phase: 'planning', label: 'See a doctor or travel health specialist before you go: CDC says at least 4 to 6 weeks before you leave, the State Department 6 to 8 weeks, to allow time for any vaccinations. Carry medications in their original labeled containers, and a letter from your provider describing your conditions, allergies and medications', when: 'T-56d', whenChoice: older },
    { id: 't_older_access', target: 'none', facts: [], milestoneId: 'cp_older', phase: 'planning', label: 'Find out ahead what accessibility accommodations exist at the places you will visit', when: 'T-56d', whenChoice: older },

    // ── babymoon ───────────────────────────────────────────────────────────
    { id: 't_baby_checkup', target: 'none', facts: [], milestoneId: 'cp_baby', phase: 'planning', label: 'Have a prenatal check-up 4 to 6 weeks before you leave. For a trip outside the United States, also call your health insurer at least 4 to 6 weeks ahead to ask whether pregnancy and newborn complications are covered abroad', when: 'T-42d', whenChoice: kind(BABYMOON) },

    // ── the experiences, the itinerary, the documents ──────────────────────
    { id: 't_reserve', target: 'vendors', facts: [], milestoneId: 'cp_experiences', phase: 'logistics', label: 'Reserve the dinners, tours and activities that fill up: the must-do restaurant, a private dinner, a tour. AvantStay puts this three months out, and Via says to make reservations ahead for the must-dos', when: 'T-90d', whenChoice: notKind(CRUISE) },
    { id: 't_itinerary', target: 'your-days', facts: [], milestoneId: 'cp_itinerary', phase: 'planning', label: 'Finalize the itinerary, and leave room in it. AvantStay says one anchor activity a day at most, and that travel days count as full days. Via says leave unscheduled time and do not start the days too early or end them too late. SmarterTravel says make sure each of you has about as many activities to look forward to', when: 'T-30d' },
    { id: 't_confirm', target: 'reconfirm', facts: [], milestoneId: 'cp_itinerary', phase: 'logistics', label: 'Confirm every reservation: the place to stay, the dinners, the tours, and anything else that is booked. Make a packing list', when: 'T-30d' },
    { id: 't_step', covers: ['intl_t_step'], target: 'none', facts: [], milestoneId: 'cp_itinerary', phase: 'documents', label: 'Enroll in the free Smart Traveler Enrollment Program, which sends alerts from U.S. embassies and helps the embassy reach you or your emergency contact. One of you can enroll both on one travel plan, and it speeds reporting a lost passport and getting a temporary one', when: 'T-30d', whenChoice: abroad },
    { id: 't_documents', target: 'none', facts: [], milestoneId: 'cp_docs', phase: 'documents', label: 'Pack, and download your travel documents', when: 'T-7d' },
  ],

  purchases: [],
  rentalsGap: [],
  vendors: [],

  risks: [
    { id: 'r_money', target: 'money', trigger: 'The budget becomes the argument', severity: 'med', mitigation: 'Decide the budget together before you pick the destination. A survey of couples in the UK, Spain and Italy (not the United States) named managing the travel budget as a main source of tension on holiday (Tui Musement).' },
    { id: 'r_scam', target: 'vendors-tab', trigger: 'The rental listing is a scam', severity: 'high', whenChoice: notKind(CRUISE, ALL_INCLUSIVE), mitigation: "Anyone who wants payment only by wire, gift card, payment app or crypto is a scammer. Check the address against the owner's name, and pay by credit card." },
    { id: 'r_cancel', target: 'stay', trigger: 'Plans change after the place is paid for', severity: 'med', whenChoice: notKind(CRUISE), mitigation: "Read the cancellation policy before you book; on Airbnb it is on the listing, from Flexible to Strict. Kayak suggests booking a hotel with free cancellation, so you can rebook if the price drops." },
    { id: 'r_overbooked', target: 'your-days', trigger: 'Every day is booked and neither of you gets a rest', severity: 'low', mitigation: 'Plan one anchor activity a day at most and count travel days as full days (AvantStay). Leave unscheduled time for the moments you cannot plan (Vacasa, Via).' },
    { id: 'r_passport_late', target: 'travel', trigger: 'A passport is not ready in time', severity: 'high', whenChoice: abroad, mitigation: 'Routine processing takes 4 to 6 weeks plus mailing, up to 2 weeks each way. For urgent travel within 14 days, make an appointment at a passport agency and bring proof of travel.' },
    { id: 'r_secret_out', target: 'travel', trigger: 'The destination gives itself away at the airport', severity: 'low', whenChoice: [surprise, flying], mitigation: 'Tell them before the gate. Condé Nast Traveler notes that tightened airport security makes it hard to keep a destination secret beyond it.' },
    { id: 'r_older_abroad', target: 'money', trigger: 'A medical problem abroad, with no coverage that follows you there', severity: 'high', whenChoice: [older, abroad], mitigation: 'Medicare and Medicaid do not cover medical costs abroad (State Department). Ask your provider and a travel insurer about travel health and medical evacuation coverage.' },
    { id: 'r_ship_care', target: 'money', trigger: 'Care on the ship is not covered by the ticket or the policy', severity: 'med', whenChoice: kind(CRUISE), mitigation: 'CDC says the cost of medical treatment onboard might not be included in the ticket price. Ask the insurer whether care at sea is covered before you pay for the cruise.' },
    { id: 'r_ship_illness', target: 'none', trigger: 'An illness spreads on the ship', severity: 'med', whenChoice: [kind(CRUISE), older], mitigation: 'CDC says cruise ships can create an ideal situation for diseases to spread, including norovirus, influenza and Covid-19. See your provider 4 to 6 weeks before you sail.' },
    { id: 'r_baby_cover', target: 'money', trigger: 'The policy excludes pregnancy', severity: 'high', whenChoice: kind(BABYMOON), mitigation: 'Many travel policies exclude pregnancy and childbirth, so read the exclusions before you buy. Overseas, confirm your health plan covers pregnancy and newborn complications; if not, get travel health insurance.' },
    { id: 'r_baby_clots', target: 'none', trigger: 'A long trip raises the risk of blood clots', severity: 'med', whenChoice: kind(BABYMOON), mitigation: 'The American College of Obstetricians and Gynecologists says travel of more than 4 hours carries a small risk of blood clots. Ask your ob-gyn at the check-up how to handle a long trip.' },
  ],

  contingencies: [],

  // THE ARRIVAL DAY. T0 is the day you leave or arrive. Every beat's CONTENT
  // cites a registered source (named on each line); the minute offsets only put
  // the beats in an order and are sequencing, not a sourced duration. The days
  // after this one are the couple's, in "Your days" (destination toolkit).
  schedules: {
    preparation: [
      // TSA: since May 7, 2025 licenses that are not Real ID compliant are no longer accepted; a passport works.
      { when: 'T0 -3h', what: 'Check that you both have an ID airport security accepts, a Real ID or a passport, and your travel documents downloaded', whenChoice: flying },
      // tsa-acceptable-id: adults 18 and older must show valid identification at the checkpoint.
      { when: 'T0 -90m', what: 'Have your photo ID in hand for the security checkpoint: adults must show it', whenChoice: flying },
      // DOT: a battery-powered wheelchair needs arrival 1 hour before the normal check-in time.
      { when: 'T0 -3h', what: 'If one of you uses a battery-powered wheelchair, be at the airport an hour before normal check-in, and tell airline staff what help you need', whenChoice: [flying, access] },
    ],
    program: [
      // AvantStay: "Travel days count as full days."
      { when: 'T0', what: 'Travel days count as full days, so plan nothing big for this one' },
      // airbnb-rebooking: material problems must be reported within 72 hours, with evidence.
      { when: 'T0 +15m', what: 'If the place is a rental, walk through it before you unpack and photograph anything wrong or missing', whenChoice: notKind(CRUISE, ALL_INCLUSIVE) },
      { when: 'T0 +30m', what: 'Report anything wrong to the booking site now, with the photos: problems have to be reported within 72 hours', whenChoice: notKind(CRUISE, ALL_INCLUSIVE) },
      // avantstay-anniversary-2026: "Plan one anchor activity per day max".
      { when: 'T0 +90m', what: 'Pick the one anchor activity for the rest of today, and let everything else stay open' },
      // aaa-via-romantic-2026: leave unscheduled time.
      { when: 'T0 +150m', what: 'Leave some of this evening unscheduled' },
      // Via: reservations ahead for the must-do restaurants.
      { when: 'T0 +3h', what: 'The dinner you reserved ahead' },
      // avantstay-anniversary-2026: "Plan one anchor activity per day max"; activities every other day with relaxation in between.
      { when: 'during', what: 'Every day, one anchor activity at most, with rest in between' },
      // aaa-via-romantic-2026: leave unscheduled time; do not start days too early and end them really late. vacasa-couples: wiggle room for moments you cannot plan.
      { when: 'during', what: 'Leave unscheduled time, and do not start the days too early or end them really late' },
      // smartertravel-companion-2017: head your separate ways for a day or an afternoon; afar-anniversary-2026: a few hours apart.
      { when: 'during', what: 'Leave room for a few hours apart if either of you wants them: it does not have to be every minute together' },
    ],
    cleanup: [],
  },

  dayOfChecklist: [],

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'partial',
    note: 'Authored 12/10/2026 by owner approval (12/10/2026): a Couples Trip beside Group Trip. Every id below resolves through resolveGroundingSource; a claim no registered source supports is left out. (1) Timing: avantstay-anniversary-2026 (a vacation-rental company; its text says book three to six months out, its table six months before, three months before reserve experiences and private dinners, one month before finalize the itinerary and confirm reservations, one week before pack and download documents; one anchor activity a day, travel days count as full days); cruisecritic-how-to-book-2026 and cr-cruise-2026 (cruises six to 12 months out) and cruisecritic-by-destination-2026 (Alaska, peak summer, the harder a cruise is to come by the further ahead); flights: google-flights-2026, expedia-airhacks-2026 and kayak-flights-2026, which disagree and are shown as ranges; hotels: kayak-hotels-2026 (within a week of the stay, use free cancellation) beside avantstay-anniversary-2026 (three to six months); passports: statedept-passport-processing-2026 (4-6 weeks routine, 2-3 expedited, mail up to 2 weeks each way), statedept-passport-validity-2026 (6 months beyond the trip for some destinations) beside statedept-europe-2025 (3 months beyond leaving the EU), statedept-age65 (6 months after you return), etias-eu-faq against statedept-europe-2025 on Etias; cbp-global-entry-2026. (2) Money: vacasa-couples and smartertravel-companion-2017 (decide the budget together, first), avantstay-anniversary-2026 (an honest conversation about what you can comfortably spend), tui-couples-2026 (a survey of couples in the UK, Spain and Italy only, not the United States). No source gives a default for how two people split costs, so none is authored. (3) Insurance: nerdwallet-cfar-2026 (10-21 days to add Cancel For Any Reason, 50-75% reimbursement, cancel at least two days ahead; the page is internally inconsistent on price, so no price is cited), squaremouth-preex-2026 (pre-existing waiver within 14-21 days of the first deposit), naic-travel-insurance-2026 and cdc-yellowbook-insurance-2026 (card coverage is not a substitute; care on a ship may not be in the ticket), dot-refunds-24h (24-hour cancel or hold on tickets bought seven or more days out, not through online travel agencies). (4) Special cases: acog-travel-pregnancy and cdc-pregnant-travelers (babymoon), cdc-older-adults and statedept-age65 (doctor visit 4-6 weeks against 6-8 weeks; Medicare abroad), tsa-cares-passenger-support, dot-wheelchair-assistance and cr-cruise-accessibility-2026, tpg-surprise-2021 and cntraveler-surprise-2020 (surprise trips), tsa-acceptable-id, statedept-step and usagov-advisory-step, usnews-cruise-vs-ai-2024 (key takeaways only), afar-anniversary-2026, aaa-via-romantic-2026 and smartertravel-companion-2017 (pacing). Carried over from Group Trip because they are true for any booking: ftc-travel-scams-2025, airbnb-cancel-tiers, airbnb-rebooking. Left out for lack of a source: a cost band or per-person or per-couple cost for any kind of trip (the honeymoon averages in theknot-honeymoon-2026 describe wedding couples, and the Deloitte summer figure does not say how many travelers it covers), purchases and vendor cost ranges, a typical trip length, any default for splitting costs between two, a milestone-birthday trip (no registered source), who should book travel for a couple, a Cancel For Any Reason price (NerdWallet gives two figures), whether insurance is worth buying (the National Association of Insurance Commissioners says only you can decide), road-trip or driving-day limits, a hotel cancellation norm from a primary source, the number of rooms for two, a general visa lead time, a schedule past the arrival day and a day-of checklist. Not cited as not relevant to a trip for two: the surprise-party pages (hallmark-surprise-2023, paperlesspost-surprise-2025, punchbowl-surprise). The lead time of 180 days and the typical party of two are judgments, not surveys. The timings of tasks inside a milestone are the milestone\'s own; Enrollment has no lead time on its source and rides with the itinerary, a placement and not a sourced window.',
    sources: [
      'avantstay-anniversary-2026', 'afar-anniversary-2026', 'aaa-via-romantic-2026', 'vacasa-couples', 'smartertravel-companion-2017', 'tui-couples-2026',
      'google-flights-2026', 'expedia-airhacks-2026', 'kayak-flights-2026', 'kayak-hotels-2026', 'dot-refunds-24h', 'tsa-acceptable-id',
      'cruisecritic-how-to-book-2026', 'cruisecritic-by-destination-2026', 'cr-cruise-2026', 'cr-cruise-accessibility-2026', 'usnews-cruise-vs-ai-2024',
      'statedept-passport-processing-2026', 'statedept-passport-validity-2026', 'statedept-europe-2025', 'etias-eu-faq', 'cbp-global-entry-2026', 'statedept-step', 'usagov-advisory-step',
      'nerdwallet-cfar-2026', 'squaremouth-preex-2026', 'naic-travel-insurance-2026', 'cdc-yellowbook-insurance-2026',
      'acog-travel-pregnancy', 'cdc-pregnant-travelers', 'cdc-older-adults', 'statedept-age65',
      'tsa-cares-passenger-support', 'dot-wheelchair-assistance', 'tpg-surprise-2021', 'cntraveler-surprise-2020',
      'ftc-travel-scams-2025', 'airbnb-cancel-tiers', 'airbnb-rebooking',
    ],
  },
};

export default couplesTrip;
