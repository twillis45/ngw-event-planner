// PTA / Booster Fundraiser — Event OS host playbook (data only).
//
// Authored 2026-08-21 (W1.4) off the seasonal-demand study
// (docs/audits/2026-08-21_SEASONAL_DEMAND_AND_NICHE_RESEARCH.md, Q3/Q4): the
// strongest absent-type demand after the Q4 hosting pair — school-year
// fundraisers (fall festivals, auction nights, spirit nights, concession
// seasons) run by parent volunteers on a recurring annual cadence, with a
// national institutional ecosystem behind them. Free PDF kits kill the paid
// template but not the app playbook — sequencing, readiness, and volunteer
// coordination are exactly what a static checklist cannot do.
//
// WHY THIS IS NOT A FUNDRAISER / GALA RE-SKIN (review-board duplicate-surface
// ruling): the Gala playbook is a professional revenue machine — a contracted
// ballroom, a production partner, a benefit auctioneer, donor data landing in
// a CRM, tax receipts with fair-market-value math. This playbook is the
// SMALL-COMMITTEE, SCHOOL-CONTEXT variant, and everything in it follows from
// four facts a gala never faces:
//
//   • THE VENUE IS A SCHOOL. The room comes through a facility-use request to
//     the school or district — with real lead time, because districts book
//     the calendar far out — plus a custodial arrangement, the insurance
//     certificate the district requires, and an administrator's sign-off on
//     how money is handled on campus. The bar question does not exist: the
//     default on school grounds is no alcohol, full stop.
//   • THE WHOLE CREW IS PARENT VOLUNTEERS. Nobody is contracted and nobody
//     volunteers for six hours — the sign-up goes out with the class lists,
//     the schedule is built in 90-minute shifts, and where the district
//     requires it, volunteers clear a background check before the night.
//   • THE MONEY IS SCHOOL-SCALE AND SCHOOL-GOVERNED. One treasurer touches
//     every dollar (the same rule that keeps a family reunion's peace), cash
//     is counted with two people present, and the deposit goes in within days
//     because school and PTA money policies say so — not because a board
//     asks. A raffle is run ONLY after the permit check: many states regulate
//     school raffles as gaming, so the check is named as a task and the rule
//     is never asserted.
//   • THE CROWD IS MOSTLY KIDS. That produces a pickup-and-dismissal plan, a
//     lost-child point person, allergy-aware concessions with signage, and a
//     close-of-night that hands every child back to the right adult.
//
// LEAD-TIME JUDGMENTS: the 120-day runway is set between Reunion (T-75d) and
// Conference (T-180d) — far shorter than the Gala's T-270d because nothing is
// contracted at scale, but anchored early because the facility-use request is
// the one genuinely slow thing: district calendars are built around the school
// year and popular Friday nights go first. Sponsor asks open at T-75d so local
// businesses hear the ask before their small seasonal budgets are spent; the
// volunteer sign-up rides the class lists at T-45d; presale opens at T-30d.
// Where a lead was uncertain the CONSERVATIVE (earlier) figure was taken —
// most notably the raffle-permit check at T-60d, because state processing
// times vary widely and an unlicensed drawing is not a small problem.
//
// Quantities and cost bands are synthesized from widely-published US school-
// fundraising practice and labeled honestly — no sources were fetched in this
// pass, so per the corroboration ratchet nothing here claims a cited price.
// No fabricated sources. ESM default export.

const ptaBoosterFundraiser = {
  type: 'PTA / Booster Fundraiser',
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  vegMain: 'Cheese pizza slices plus a fruit-and-veggie tray at the stand',
  // The meatless main when any guest is vegan, declared free of every animal product.
  vegMainVegan: 'Bean & rice bowls plus a fruit-and-veggie tray at the stand',
  solveFamily: 'gala',
  family: 'host_driven',
  recordKind: 'client',
  version: '1.0.0',

  meta: {
    summary:
      'A school-year fundraiser run entirely by parent volunteers — a fall festival on the blacktop, an auction or bingo night in the cafeteria, a spirit night at a local business, or a concession season at the games. The venue comes through a facility-use request to the school or district, the crew is a sign-up sheet worked in 90-minute shifts, and the money is school-governed: one treasurer, two people on every count, and the deposit in within days. The crowd is mostly kids, so the plan carries a pickup plan, allergy-aware concessions, and a lost-child point person. A raffle runs only after the permit check — many states regulate school raffles. Success is the goal met, the sponsors thanked on the banner, and every child handed back to the right adult.',
    typicalGuests: { low: 100, default: 250, high: 600 },
    typicalDurationHours: 3,
    leadTimeDays: 120,
    hostDifficulty: 'moderate',
    perGuestCost: { low: 2, high: 8, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'The principal reads out the total over the PA on Monday morning and the whole school cheers.',
    'A kid drags their parents to the game booth their own class built.',
    'The sponsor banner goes up and a local shop owner takes a photo of their name on it.',
    'The volunteer shift board fills to the last slot two days before the night.',
    'The two counters look up from the cash table at the same time with the same number.',
  ],

  decisions: [
    {
      id: 'event_format',
      label: 'What kind of fundraiser is this?',
      options: ['Fall festival or carnival on school grounds', 'Auction or bingo night in the cafeteria', 'Spirit night at a local business', 'Concession season at the games'],
      default: 'Fall festival or carnival on school grounds',
      when: 'T-120d',
      blocks: ['facility', 'volunteers', 'concessions', 'presale'],
      weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'The format decides the facility request, the volunteer count, and what the night can raise, and only the committee knows what its parents will turn out for.', tier: 'reasoned' },
      why: 'A festival raises the most and costs the most volunteer hours (booths, a concession stand, the blacktop reserved through the district). An auction or bingo night trades crowd for bigger per-family giving; a restaurant spirit night is the lightest lift (the business runs it and donates a share); a concession season means a stand at every home game, steady money on a season-long shift schedule.',
      optionNotes: {
        'Fall festival or carnival on school grounds': 'Biggest night, biggest volunteer bill · the grounds must be requested early',
        'Auction or bingo night in the cafeteria': 'One room, bigger per-family giving · check whether bingo needs its own permit',
        'Spirit night at a local business': 'The business does the work · the share is smaller, and turnout is everything',
        'Concession season at the games': 'Steady money all season · the shift schedule is the whole job',
      },
      defaultWhy: 'The festival is the default: it\'s the format the demand research found parents searching for most. Change it if your volunteer bench is thin; a spirit night raises real money with almost no volunteers.',
    },
    {
      id: 'fundraising_goal',
      label: 'What is the goal, and what does it fund?',
      options: ['Under $2,500', '$2,500 to $10,000', '$10,000 to $25,000', 'Over $25,000'],
      default: '$2,500 to $10,000',
      when: 'T-120d',
      blocks: ['sponsors', 'presale', 'budget'],
      weight: 'high', reversibility: 'reversible', emotionalWeight: 'med', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'Every ask all season uses the same sentence (what the money funds), and the goal decides whether sponsors and a presale are worth the labor; only the PTA or booster board sets it.', tier: 'reasoned' },
      why: 'Name what the money buys in one sentence (playground equipment, the band trip, field-day supplies); families give to that, not the event. Under $2,500 rarely justifies a raffle permit or sponsor campaign; a five-figure goal needs presale, sponsors, and the festival format. State the goal from the first flyer and report against it after.',
    },
    {
      id: 'presale',
      label: 'Tickets and wristbands — presale, at the door, or both?',
      options: ['Presale through the class lists, plus at the door', 'Presale only', 'At the door only'],
      default: 'Presale through the class lists, plus at the door',
      defaultWhy: 'Presale plus at the door is the default: presale banks money early and sizes food and shifts, and the door catches same-day families. Change it to presale only for a seated auction in a fixed room.',
      when: 'T-45d',
      blocks: ['gate', 'cash_plan'],
      weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive',
      priorityBasis: { rationale: 'Presale money arrives early and shows the real crowd while there\'s time to adjust food and shifts, and the presale-door split can change until the last week.', tier: 'reasoned' },
      why: 'Presale through the class lists banks the money before weather can touch it and tells you how much food to buy and how many shifts to fill. Door sales catch same-day families, so price the door a little higher; presale-only suits a seated auction, but a festival should never turn a family away at the gate.',
    },
    {
      id: 'raffle',
      label: 'Is there a raffle this year?',
      options: ['Yes, once the permit check clears', 'No raffle this year'],
      default: 'No raffle this year',
      when: 'T-60d',
      blocks: ['permit', 'drawing'],
      weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'A raffle is regulated gaming for school groups in many states, and running unlicensed is a legal problem, so the safe default is no until the permit check clears.', tier: 'reasoned' },
      why: 'Many states regulate school-group raffles as charitable gaming, with rules that differ by state: a permit, registration, or printed drawing rules may be required. Ask the district office and your state charitable-gaming authority before printing tickets; if it\'s murky or slow, a game-booth prize wall raises money with no paperwork.',
    },
    {
      id: 'concessions',
      costPendingPicks: ['Both — trucks for meals, the stand for treats'],
      costPending: '"Both" keeps the stand for treats; no source splits the stand food into meals and treats, so that pick is priced as the full stand.',
      costViaLines: true,
      label: 'Who runs the food — your volunteers or food trucks?',
      options: ['Volunteer-run concession stand', 'Food trucks with a share back to the school', 'Both — trucks for meals, the stand for treats'],
      default: 'Volunteer-run concession stand',
      defaultWhy: 'The volunteer stand is the default: every food dollar stays with the school. If your volunteer bench is thin, change it to trucks (own permits and staff, a share back) or split it: trucks for dinner, the stand for treats.',
      when: 'T-45d',
      blocks: ['food', 'beverage', 'volunteers'],
      affects: ['p_concession_food', 'p_drinks'],
      weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive',
      priorityBasis: { rationale: 'The stand keeps every food dollar but costs shifts and a shopping run, while trucks cost nothing up front and give back a share; you can swap until the trucks are booked.', tier: 'reasoned' },
      why: 'A volunteer stand keeps the whole margin (school-event pizza, drinks, and bake-sale treats sell at several times cost) but eats shifts and needs an allergy-aware setup with labeled ingredients. Food trucks bring their own permits and staff and give back a smaller share; the festival favorite splits it: trucks for dinner, the stand for cheap high-margin treats.',
    },
  ],

  milestones: [
    { id: 'pb_kickoff', name: 'Set the goal, pick the format, and recruit the committee', offsetDays: 120, owner: 'host', category: 'planning', risk: { ifDelayed: 'No goal to sell against, and the facility request cannot go in without a date and format', severity: 'high' } },
    { id: 'pb_facility', name: 'Submit the facility-use request to the school or district', offsetDays: 120, owner: 'host', dependsOn: ['pb_kickoff'], category: 'venue', risk: { ifDelayed: 'District calendars fill around the school year; the good Friday nights go first', severity: 'high' } },
    { id: 'pb_approvals', name: 'Clear the district paperwork: insurance, money handling, background checks', offsetDays: 90, owner: 'host', dependsOn: ['pb_facility'], category: 'compliance', risk: { ifDelayed: 'An approval that takes weeks lands after the night, and the event cannot legally run on campus', severity: 'high' } },
    { id: 'pb_sponsors', name: 'Ask local businesses to sponsor', offsetDays: 75, owner: 'committee', dependsOn: ['pb_kickoff'], category: 'revenue', risk: { ifDelayed: 'Small local sponsor budgets are spent by other schools that asked earlier', severity: 'med' } },
    { id: 'pb_raffle', name: 'Settle the raffle question and any permit it needs', offsetDays: 60, owner: 'host', dependsOn: ['pb_approvals'], category: 'compliance', risk: { ifDelayed: 'Permit processing outruns the calendar and the raffle has to be pulled late', severity: 'high' } },
    { id: 'pb_food', name: 'Plan the concession stand or book the food trucks', offsetDays: 45, owner: 'committee', dependsOn: ['pb_kickoff'], category: 'food', risk: { ifDelayed: 'Good trucks book out their weekends; a late stand plan means a panicked shopping run', severity: 'med' } },
    { id: 'pb_volunteers', name: 'Send the volunteer sign-up with the class lists', offsetDays: 45, owner: 'committee', dependsOn: ['pb_kickoff'], category: 'planning', risk: { ifDelayed: 'The sign-up that goes out late fills late — or never', severity: 'high' } },
    { id: 'pb_presale', name: 'Open presale for tickets and wristbands', offsetDays: 30, owner: 'committee', dependsOn: ['pb_volunteers'], category: 'revenue', risk: { ifDelayed: 'The night rides entirely on door sales and the weather', severity: 'med' } },
    { id: 'pb_shifts', name: 'Fill the shift schedule and confirm every volunteer', offsetDays: 14, owner: 'committee', dependsOn: ['pb_volunteers'], category: 'planning', risk: { ifDelayed: 'Empty shifts surface on the night, when nobody can fix them', severity: 'high' } },
    { id: 'pb_cash', name: 'Set the money plan: float, cash boxes, counters, deposit', offsetDays: 7, owner: 'host', dependsOn: ['pb_approvals'], category: 'revenue', risk: { ifDelayed: 'The gate opens with no change to make and no counting plan for the close', severity: 'high' } },
    { id: 'pb_setup', name: 'Set up the site with the custodian and brief the crew', offsetDays: 0, owner: 'host', dependsOn: ['pb_shifts', 'pb_cash'], category: 'setup', risk: { ifDelayed: 'Doors open on a half-built site with volunteers still asking where things go', severity: 'med' } },
    { id: 'event', name: 'The fundraiser', offsetDays: 0, owner: 'host', dependsOn: ['pb_setup'], category: 'event', risk: null },
    { id: 'pb_wrap', name: 'Count, deposit, thank, and report the total', offsetDays: 0, owner: 'host', dependsOn: ['event'], category: 'revenue', risk: { ifDelayed: 'The deposit misses the policy window and the sponsors never hear their thank-you', severity: 'high' } },
  ],

  tasks: [
    // Split in two (owner, 11/21/2026), like Reunion's food step: the call
    // clears on the pick, and the work is its own step on the same milestone
    // and due date, open until ticked.
    { id: 't_goal', target: 'call:fundraising_goal', facts: ['calls-answered'], answeredBy: ['fundraising_goal'], milestoneId: 'pb_kickoff', phase: 'planning', label: 'Set the fundraising goal and what it funds', when: 'T-120d' },
    { id: 't_goal_budget', target: 'money', facts: ['budget-set'], milestoneId: 'pb_kickoff', phase: 'planning', label: 'Set the expense budget the night can spend against the goal, and write the one sentence that says what the money funds', when: 'T-120d' },
    { id: 't_committee', target: 'assign', facts: [], milestoneId: 'pb_kickoff', phase: 'planning', label: 'Recruit the committee and name who owns volunteers, sponsors, food, and the money', when: 'T-120d' },
    { id: 't_treasurer', target: 'money', facts: [], milestoneId: 'pb_kickoff', phase: 'planning', label: 'Name the one treasurer who touches every dollar in and out, and keeps the ledger visible to the whole committee', when: 'T-118d' },
    { id: 't_facility', target: 'place-rules', facts: [], milestoneId: 'pb_facility', phase: 'venue', label: 'Submit the facility-use request to the school or district — the school is the venue, and its calendar fills first', when: 'T-120d' },
    { id: 't_custodian', target: 'money', facts: [], milestoneId: 'pb_facility', phase: 'venue', label: 'Arrange custodial coverage for the night and get the after-hours fee into the budget', when: 'T-100d' },
    { id: 't_insurance', target: 'vendor-docs', facts: [], milestoneId: 'pb_approvals', phase: 'compliance', label: 'Ask the district what insurance certificate the event needs and get it filed before the deadline', when: 'T-90d' },
    { id: 't_money_signoff', target: 'money', facts: [], milestoneId: 'pb_approvals', phase: 'compliance', label: 'Walk the money plan past the principal or district office and follow their rules for cash and deposits on campus', when: 'T-90d' },
    { id: 't_background', target: 'none', facts: [], milestoneId: 'pb_approvals', phase: 'compliance', label: 'Check whether the district requires volunteer background checks, and start them now if it does — they take weeks', when: 'T-90d' },
    { id: 't_sponsor_ask', target: 'sponsor-ask', facts: ['sponsor-asked'], milestoneId: 'pb_sponsors', phase: 'revenue', label: 'Ask local businesses to sponsor, with a one-page ask that names the goal and what their name goes on', when: 'T-75d' },
    { id: 't_sponsor_banner', target: 'sponsors', facts: [], milestoneId: 'pb_sponsors', phase: 'revenue', label: 'Order the sponsor thank-you banner once the sponsor list settles, and proof every business name against what they gave you', when: 'T-21d' },
    { id: 't_raffle_check', target: 'place-rules', facts: [], milestoneId: 'pb_raffle', phase: 'compliance', label: 'Ask the district office and your state charitable-gaming authority whether a school raffle needs a permit or registration here', when: 'T-60d', whenChoice: { id: 'raffle', in: ['Yes, once the permit check clears'] } },
    { id: 't_raffle_permit', target: 'place-rules', facts: [], milestoneId: 'pb_raffle', phase: 'compliance', label: 'File the raffle permit or registration the check turned up, and note any drawing rules that must be printed on the ticket', when: 'T-55d', whenChoice: { id: 'raffle', in: ['Yes, once the permit check clears'] } },
    { id: 't_raffle_prizes', target: 'list', facts: [], milestoneId: 'pb_raffle', phase: 'revenue', label: 'Solicit raffle prizes from local businesses and log the donor for each one', when: 'T-45d', whenChoice: { id: 'raffle', in: ['Yes, once the permit check clears'] } },
    { id: 't_trucks', target: 'vendors', facts: [], milestoneId: 'pb_food', phase: 'food', label: 'Book the food trucks, agree the share back to the school in writing, and collect their permits for the district file', when: 'T-45d', whenChoice: { id: 'concessions', in: ['Food trucks with a share back to the school', 'Both — trucks for meals, the stand for treats'] } },
    { id: 't_stand_menu', target: 'spread', facts: ['menu-decided'], milestoneId: 'pb_food', phase: 'food', label: 'Plan the stand menu around cheap, high-margin, kid-friendly items, and price everything in whole dollars so the line moves', when: 'T-45d', whenChoice: { id: 'concessions', in: ['Volunteer-run concession stand', 'Both — trucks for meals, the stand for treats'] } },
    { id: 't_allergy', target: 'list', facts: [], milestoneId: 'pb_food', phase: 'food', label: 'Plan the allergy signage: label ingredients at the stand, keep one clearly nut-free option, and brief the stand crew on it', when: 'T-30d', whenChoice: { id: 'concessions', in: ['Volunteer-run concession stand', 'Both — trucks for meals, the stand for treats'] } },
    { id: 't_signup', target: 'assign', facts: [], milestoneId: 'pb_volunteers', phase: 'planning', label: 'Send the volunteer sign-up home with the class lists — the helper list fills from wherever parents already are', when: 'T-45d' },
    { id: 't_shifts_design', target: 'assign', facts: [], milestoneId: 'pb_volunteers', phase: 'planning', label: 'Build the schedule in 90-minute shifts — nobody signs up for six hours, and short shifts fill', when: 'T-42d' },
    { id: 't_presale_open', target: 'money', facts: ['nothing-owed'], milestoneId: 'pb_presale', phase: 'revenue', label: 'Open presale for tickets and wristbands through the class lists, so families can pay ahead and the door price stays a little higher', when: 'T-30d', whenChoice: { id: 'presale', in: ['Presale through the class lists, plus at the door', 'Presale only'] } },
    { id: 't_presale_pace', target: 'assign', facts: [], milestoneId: 'pb_presale', phase: 'revenue', label: 'Check presale numbers weekly against the goal, and size the food buy and the shift count to the real number', when: 'T-21d', whenChoice: { id: 'presale', in: ['Presale through the class lists, plus at the door', 'Presale only'] } },
    { id: 't_shifts_fill', target: 'assign', facts: ['replies-chased'], milestoneId: 'pb_shifts', phase: 'planning', label: 'Chase the empty shifts by name — a personal ask fills what a reminder email never does', when: 'T-14d' },
    { id: 't_roles', target: 'assign', facts: [], milestoneId: 'pb_shifts', phase: 'planning', label: 'Name the night roles: gate, stand lead, floater, lost-child point person, and one person whose only job is problems', when: 'T-14d' },
    { id: 't_pickup_plan', target: 'assign', facts: [], milestoneId: 'pb_shifts', phase: 'planning', label: 'Write the pickup plan for close of night: a point person at the collection spot, the doors in use, and who sweeps the building', when: 'T-10d' },
    { id: 't_float', target: 'money', facts: ['nothing-owed'], milestoneId: 'pb_cash', phase: 'revenue', label: 'Get the float from the bank in small bills and coin, split across the cash boxes, so the gate can make change without holding up payments', when: 'T-2d' },
    { id: 't_counters', target: 'assign', facts: [], milestoneId: 'pb_cash', phase: 'revenue', label: 'Name the two people who count the cash together at close — never one person alone with the money', when: 'T-7d' },
    { id: 't_shop', target: 'list', facts: ['then:food-bought'], shopClock: true, milestoneId: 'pb_cash', phase: 'shopping', label: 'Buy the stand food, drinks, wristbands, prizes, and supplies to the presale-informed count', when: 'T-3d', whenChoice: { id: 'concessions', in: ['Volunteer-run concession stand', 'Both — trucks for meals, the stand for treats'] } },
    { id: 't_setup_site', target: 'day', facts: [], milestoneId: 'pb_setup', phase: 'setup', label: 'Set up with the custodian: booths and tables placed, power where the stand needs it, and the areas off-limits to the crowd roped', when: 'T0' },
    { id: 't_gate_setup', target: 'day', facts: [], milestoneId: 'pb_setup', phase: 'setup', label: 'Build the gate table: wristbands, the presale list, a cash box with its float, and clear pricing on a sign', when: 'T0' },
    { id: 't_brief', target: 'day', facts: [], milestoneId: 'pb_setup', phase: 'setup', label: 'Brief the whole crew at once: shifts, the lost-child point person, the allergy plan, and where the first-aid kit lives', when: 'T0' },
    { id: 't_gate_open', target: 'day', facts: [], milestoneId: 'event', phase: 'event', label: 'Open the gate on time and keep the line moving — whole-dollar prices and a stocked cash box do most of the work', when: 'T0' },
    { id: 't_drawing', target: 'day', facts: [], milestoneId: 'event', phase: 'event', label: 'Run the raffle drawing exactly as the permit and printed rules say, announced loudly enough that winners hear it', when: 'T0', whenChoice: { id: 'raffle', in: ['Yes, once the permit check clears'] } },
    { id: 't_pickup', target: 'day', facts: [], milestoneId: 'event', phase: 'event', label: 'Run the pickup plan at close: kids matched to their adults at the named spot, and the building swept before lockup', when: 'T0' },
    { id: 't_count', target: 'day', facts: [], milestoneId: 'pb_wrap', phase: 'revenue', label: 'Count the cash with both counters present, both signing the total, before anyone leaves the building', when: 'T0' },
    { id: 't_deposit', target: 'money', facts: ['deposits-paid'], milestoneId: 'pb_wrap', phase: 'revenue', label: 'Make the deposit within the window your school or PTA money policy sets — days, not weeks', when: 'T0 +1d' },
    { id: 't_thanks', target: 'sponsors', facts: [], milestoneId: 'pb_wrap', phase: 'revenue', label: 'Thank the sponsors, the volunteers, and the custodian by name, and send sponsors a photo of their name on the banner', when: 'T0 +3d' },
    { id: 't_report', target: 'none', facts: [], milestoneId: 'pb_wrap', phase: 'planning', label: 'Report the total against the goal to families and the school, and write down what to change before next year', when: 'T0 +7d' },
  ],

  purchases: [
    { id: 'p_wristbands', item: 'Admission wristbands or ticket rolls', category: 'logistics', qtyPerGuest: 1.1, unit: 'wristband', where: ['Amazon', 'Party store', 'Office supply'], unitCostRange: [0.03, 0.12], essential: true, buyAt: 'T-14d', note: 'A tenth extra covers re-issues and the volunteers. A different color for adults and kids makes the gate faster.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'partial', sources: ['target-wristbands-2026'], lastVerified: '2026-11-23', claim: 'Admission at Target 11/23/2026: ticket rolls $0.007-0.008 a ticket (2,000 for $14.22-16.76); Tyvek wristbands $0.14-0.16 each (200 for $28.68-31.86). This $0.03-0.12 band sits between a ticket and a wristband.', sufficientWhen: 'A price for the chosen form at the quantity bought.' } },
    { id: 'p_raffle_tickets', item: 'Raffle ticket roll (double stub)', category: 'logistics', qtyFlat: 1, unit: 'roll', where: ['Party store', 'Office supply', 'Amazon'], unitCostRange: [8, 20], essential: false, buyAt: 'T-14d', dependsOnDecision: 'raffle', note: 'Only after the permit check clears. If the state requires drawing rules printed on the ticket, that changes the order — check first, print second.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' } },
    { id: 'p_concession_food', whenChoice: { id: 'concessions', not: ['Food trucks with a share back to the school'] }, item: 'Stand food (pizza order, popcorn, bake-sale trays, candy)', category: 'food', qtyPerGuest: 1.5, unit: 'servings', where: ['Costco', 'Grocery', 'Local pizza shop'], unitCostRange: [0.4, 1.25], essential: true, buyAt: 'T-3d', dependsOnDecision: 'concessions', note: 'Cheap, high-margin, kid-friendly. Size the pizza order to presale, staged in two waves so the last hour is not sold out. Label ingredients and keep one clearly nut-free option.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'partial', sources: ['pizza-chain-primary-2026', 'warehouse-trays-2026', 'candy-funsize-2026'], lastVerified: '2026-11-23', claim: 'Stand food per serving: chain pizza $6.99 a two-topping (Domino\'s mix and match) to $9.99 a large (Papa John\'s), about $0.87-1.25 a slice at 8 slices (our division); Costco cookies $0.42; fun-size candy $0.09-0.13 a piece. Corrected from $0.75-2 to $0.40-1.25 a serving.', sufficientWhen: 'The stand\'s own pizza order price per slice.' } },
    { id: 'p_drinks', item: 'Bottled water for the stand', category: 'beverage', qtyPerGuest: 1.5, unit: 'drinks', where: ['Costco', 'Grocery'], unitCostRange: [0.25, 0.6], essential: true, buyAt: 'T-3d', dependsOnDecision: 'concessions', note: 'Water and juice boxes outsell soda at a kid-heavy event. No alcohol — school grounds, full stop.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['soda-12pack-2026', 'bottledwater-case-2026'], lastVerified: '2026-11-22', claim: 'Per drink at multipack retail 2026: a 12-pack of soda is $3.00-6.50, $0.25-0.60 a can (average $0.38); a 24-pack of bottled water is $4-9, $0.13-0.25 a bottle for basic brands. This $0.25-0.60 band is the soda range end to end, with water under its floor.', sufficientWhen: 'A juice-box multipack price at the same store would confirm the third item the line names.' } },
    { id: 'p_drinks_juiceboxes', partOf: 'p_drinks', pricedWith: 'p_drinks', item: 'Juice boxes', category: 'beverage', qtyPerGuest: 1.5, unit: 'drinks', where: ['Costco', 'Grocery'], essential: true, buyAt: 'T-3d', dependsOnDecision: 'concessions', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the bottled water for the stand line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_drinks_soda', partOf: 'p_drinks', pricedWith: 'p_drinks', item: 'Soda', category: 'beverage', qtyPerGuest: 1.5, unit: 'drinks', where: ['Costco', 'Grocery'], essential: true, buyAt: 'T-3d', dependsOnDecision: 'concessions', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the bottled water for the stand line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    // ── THE DRINKS HAD NOTHING TO KEEP THEM COLD (added 2026-09-23) ──────────
    // This playbook sold bottled water, juice boxes and soda from an outdoor
    // stand and carried NO ice, no tubs and no coolers anywhere. The only
    // mention was a `schedules.purchasing` row — "Ice for the drink tubs" — in a
    // block no function in the codebase reads, so it reached nobody. Found while
    // retiring those dead rows: of 250 of them, this was the single clause whose
    // content existed on no live surface. Deleting the row did not create the
    // gap; it made it visible.
    //
    // 1.5 lb/guest, WHICH IS THE LOW END OF WHAT THE SOURCES SAY FOR OUTDOORS,
    // and the reason is the job this ice actually does. `ice-party-2026` (two
    // independent publishers) puts a cookout at 1.5 lb and a WARM OUTDOOR party
    // at 2; `reddy-ice-2026` says 1-2 with an outdoor worked example computing to
    // 2.1, and the registry discloses that that publisher manufactures ice and
    // profits from a higher multiplier. So the honest range for an outdoor event
    // is 1.5-2, and 1.5 is the floor of it.
    //
    // The floor is taken because a concession stand chills SEALED BOTTLES in
    // tubs. Every one of these sources measures ice for drinks that get POURED —
    // cooler plus cup — and the cup half does not exist here. No source prices
    // chilling-only separately, which is what `sufficientWhen` says out loud
    // rather than letting 1.5 read as measured. A committee running tubs in July
    // should buy 2.
    //
    // The cost band spans CHANNELS, not a disagreement: 10-12c/lb at a warehouse
    // club against 23-31c at a grocery shelf, both cited. A PTA buying for a
    // school field is a warehouse-club shopper, so the floor is the realistic
    // number and the ceiling is the gas-station mistake.
    { id: 'p_ice', item: 'Ice for the drink tubs', category: 'beverage', qtyPerGuest: 1.5, unit: 'lb', where: ['Warehouse club', 'Grocery'], unitCostRange: [0.11, 0.31], essential: true, buyAt: 'T0', dependsOnDecision: 'concessions', note: 'Commonly forgotten — the stand sells drinks and nothing chills them. Buy it the morning of, not the day before: it melts. The real driver is how many tubs you run, so count the tubs and add a spare bag for a hot afternoon.', provenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['ice-party-2026', 'reddy-ice-2026'], lastVerified: '2026-09-23', claim: 'About 1.5 lb of ice per guest for an outdoor school fundraiser chilling bottled drinks in tubs. Two independent party-planning publishers (ice-party-2026) put a cookout at 1.5 lb and a warm outdoor party at 2; Reddy Ice states 1-2 lb per person with an outdoor worked example computing to 2.1. 1.5 is the floor of the corroborated outdoor range, taken because this stand chills sealed bottles rather than pouring drinks over ice.', sufficientWhen: 'Not settled: no registered source prices chilling-only ice for sealed bottles in tubs. Every figure above measures cooler plus cup for poured drinks, and the cup half does not exist at a bottled-drink stand. A hot-weather committee should read this as a floor, not a forecast.', limitations: ['commercial_interest_disclosed'] }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['ice-retail-2026', 'ice-warehouse-2026'], lastVerified: '2026-08-16', claim: 'Bagged ice 2026: warehouse clubs run 10-12c per pound (a 20lb bag is $1.75-2.50 at Sams Club, $1.80-2.50 at Costco); grocery bags cluster 23-31c/lb (BJs 20lb $4.49, Giant 20lb $4.99, Publix 16lb $4.99). The band spans those two channels rather than picking one.', sufficientWhen: 'Current shelf prices for one 20lb bag at a warehouse club and one at a grocery store confirm the per-pound spread.' } },
    { id: 'p_prizes', item: 'Game-booth prize wall (small toys, novelty prizes)', category: 'logistics', qtyPerGuest: 2, unit: 'prizes', where: ['Oriental Trading', 'Dollar store', 'Amazon'], unitCostRange: [0.1, 0.5], essential: false, buyAt: 'T-14d', dependsOnDecision: 'event_format', note: 'Bulk novelty prizes are pennies apiece; a tiered wall — many small, a few big — keeps kids playing. Order two weeks out so shipping is not a gamble.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' } },
    { id: 'p_cashboxes', item: 'Cash boxes', category: 'logistics', qtyFlat: 1, unit: 'set', where: ['Office supply', 'Bank'], unitCostRange: [40, 120], essential: true, buyAt: 'T-2d', note: 'One lockable box per selling station, each with a logged starting float from the bank. The float comes back — the box cost is the real spend.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' } },
    { id: 'p_cashboxes_float', partOf: 'p_cashboxes', pricedWith: 'p_cashboxes', item: 'The float (small bills and coin)', category: 'logistics', qtyFlat: 1, unit: 'set', where: ['Office supply', 'Bank'], essential: true, buyAt: 'T-2d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the cash boxes line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_signage', item: 'Signage: pricing', category: 'decor', qtyFlat: 1, unit: 'sign package', where: ['Print shop', 'Office supply'], unitCostRange: [75, 300], essential: true, buyAt: 'T-14d', note: 'The banner is a promise you sold — proof every sponsor name against what they gave you. Whole-dollar pricing signs keep every line moving.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' } },
    { id: 'p_signage_wayfinding', partOf: 'p_signage', pricedWith: 'p_signage', item: 'Wayfinding signs', category: 'decor', qtyFlat: 1, unit: 'sign package', where: ['Print shop', 'Office supply'], essential: true, buyAt: 'T-14d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the signage line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_signage_banner', partOf: 'p_signage', pricedWith: 'p_signage', item: 'The sponsor thank-you banner', category: 'decor', qtyFlat: 1, unit: 'sign package', where: ['Print shop', 'Office supply'], essential: true, buyAt: 'T-14d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the signage line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_allergy_labels', item: 'Allergy labels for the stand', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Office supply', 'Amazon'], unitCostRange: [10, 25], essential: true, buyAt: 'T-7d', note: 'Every item at the stand gets an ingredient label; the nut-free option gets its own clearly marked spot away from the rest.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' } },
    { id: 'p_allergy_labels_tents', partOf: 'p_allergy_labels', pricedWith: 'p_allergy_labels', item: 'Tent cards', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Office supply', 'Amazon'], essential: true, buyAt: 'T-7d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the allergy labels for the stand line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_allergy_labels_markers', partOf: 'p_allergy_labels', pricedWith: 'p_allergy_labels', item: 'Markers', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Office supply', 'Amazon'], essential: true, buyAt: 'T-7d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the allergy labels for the stand line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_volunteer_id', item: 'Volunteer vests, badges, or lanyards', category: 'logistics', qtyFlat: 1, unit: 'set', where: ['Amazon', 'Party store'], unitCostRange: [20, 60], essential: true, buyAt: 'T-14d', note: 'A kid who needs help has to be able to spot a volunteer in a crowd. Reused every year, so buy once and label the bin.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' } },
    { id: 'p_firstaid', item: 'First-aid kit for the gate table', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Pharmacy', 'Amazon'], unitCostRange: [15, 40], essential: true, buyAt: 'T-7d', note: 'Scrapes are guaranteed at a kid-heavy night. Ask whether the school nurse or office kit is available too, and know where the AED lives.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['firstaid-retail-2026', 'firstaid-amazon-2026'], lastVerified: '2026-11-22', claim: 'First-aid kits 2026: a 140-piece compact kit is $10.92-11.50 on Amazon and a DMI 175-piece kit $13.99 at Walmart, with a 10-person kit at $39.99. This $15-40 band runs from a household kit to the group kit.', sufficientWhen: 'One gate-table kit at a single retailer confirms where in the band it lands.' } },
    { id: 'p_cleanup', item: 'Cleanup kit (trash bags, gloves, wipes, tape)', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Hardware'], unitCostRange: [15, 40], essential: true, buyAt: 'T-3d', note: 'The site goes back to the custodian cleaner than it was found — that is what gets next year’s facility request approved without a fight.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' } },
  ],

  rentalsGap: [
    { item: 'Folding tables for the gate, the stand, and the booths', qtyFlat: 8, note: 'The school usually lends cafeteria tables — ask in the facility request rather than renting.' },
    { item: 'Pop-up canopies for outdoor booths', qtyFlat: 3, note: 'Shade for the stand and the gate; borrow from the parent pool before renting.' },
    { item: 'PA system or a megaphone', qtyFlat: 1, note: 'Announcements, the drawing, and the pickup call at close all need to be heard over a crowd. The school’s own PA may cover it.' },
    { item: 'Extension cords and power strips, taped down', qtyFlat: 1, note: 'The stand, the PA, and any inflatable all want power — walk the run with the custodian and tape every cord a kid could trip on.' },
    { item: 'Bounce house or inflatable (vendor-delivered)', qtyFlat: 1, note: 'Only through a vendor who carries insurance the district will accept, staffed every minute it is up.' },
  ],

  vendors: [
    { category: 'School custodial staff (after-hours coverage)', required: true, altToDIY: 'None on district property — the custodial arrangement is part of the facility approval', when: 'T-100d', costRange: [50, 400], costUnit: 'flat' },
    { category: 'Food trucks (share back to the school)', required: false, altToDIY: 'The volunteer-run stand — more margin, more shifts', when: 'T-45d', costRange: [0, 100], costUnit: 'flat' },
    { category: 'Bounce house / inflatable with district-acceptable insurance', required: false, altToDIY: 'Skip it — game booths built by each class cost nearly nothing and kids love them', when: 'T-45d', costRange: [150, 450], costUnit: 'flat' },
    { category: 'DJ or PA rental', required: false, altToDIY: 'The school PA plus a parent’s playlist — fine for a festival, thin for an auction night', when: 'T-30d', costRange: [150, 500], costUnit: 'flat' },
    { category: 'Face painter or balloon artist', required: false, altToDIY: 'A talented parent volunteer and a supply kit', when: 'T-30d', costRange: [100, 300], costUnit: 'flat' },
  ],

  risks: [
    { id: 'r_facility', target: 'none', trigger: 'The facility-use request goes in late and the date or the grounds are gone', severity: 'high', mitigation: 'Submit the request the week the committee forms — district calendars are built around the school year and popular Friday nights go first. Ask for the rooms, the grounds, and the custodial coverage in the same request.' },
    { id: 'r_permit', target: 'none', trigger: 'The raffle runs without the permit or registration the state requires', severity: 'high', mitigation: 'The permit check is a named task that happens before a single ticket is printed: ask the district office and the state charitable-gaming authority what applies. If the answer is slow or murky, cancel the raffle and run a prize wall instead — an unlicensed drawing is a legal problem, not a paperwork one.' },
    { id: 'r_volunteers', target: 'timeline', trigger: 'The shift schedule has holes on the night, or volunteers simply do not show', severity: 'high', mitigation: 'Build 90-minute shifts, send the sign-up with the class lists, chase empty slots by name at two weeks out, and keep two floaters unassigned on the night to plug no-shows.' },
    { id: 'r_background', target: 'timeline', trigger: 'A district background-check requirement surfaces after the shift schedule is built', severity: 'med', mitigation: 'Ask the district at three months out whether volunteer checks are required and how long they take — the answer is a check, not an assumption. Start them with the sign-up so nobody is turned away at the door of their own shift.' },
    { id: 'r_cash', target: 'budget-tab', trigger: 'Cash goes missing, or the count at close does not match anyone’s memory of the night', severity: 'high', mitigation: 'One treasurer owns the money plan, every box starts with a logged float, nobody handles cash alone, and two named counters count together at close with both signing the total. Empty full boxes to the locked box mid-event rather than letting cash pile at the gate.' },
    { id: 'r_deposit', target: 'vendors-tab', trigger: 'The deposit slips past the window the school or PTA money policy sets', severity: 'med', mitigation: 'The deposit is a named task with a date — within days, per policy — and the treasurer owns it. A late deposit reads as a problem even when nothing is wrong.' },
    { id: 'r_lost_child', target: 'none', trigger: 'A child is separated from their adults in a big evening crowd', severity: 'high', mitigation: 'Name a lost-child point person and a meeting spot, brief every volunteer on both at the pre-open huddle, and put the vested volunteers where kids can find them. At close, the pickup plan matches every child to their adult before the building is swept.' },
    { id: 'r_allergy', hazard: 'allergy', target: 'diet', trigger: 'A child with a food allergy reacts to something from the stand', severity: 'critical', mitigation: 'Label ingredients on everything the stand sells, keep one clearly nut-free option served away from the rest, brief the stand crew, and know where the first-aid kit and the school’s emergency plan live before doors.' },
    { id: 'r_weather', topic: 'weather', target: 'rain', trigger: 'Rain lands on an outdoor festival date', severity: 'med', mitigation: 'Ask for the gym or cafeteria as a rain backup in the original facility request — adding it later is a second approval. Make the call the morning of, and push it through the class lists so families hear before they drive.' },
    { id: 'r_turnout', target: 'food', trigger: 'Presale runs soft and the night is heading for a quiet gate', severity: 'med', mitigation: 'Check presale weekly against the goal; if it lags at two weeks out, push through the channels parents actually read — the class lists and the school newsletter — and ask teachers to plug it. Size the food buy to the real number, not the hoped-for one.' },
    { id: 'r_sponsor_thanks', target: 'sponsors', trigger: 'A sponsor’s name is missing or misspelled on the banner they paid for', severity: 'med', mitigation: 'Proof the banner against what each sponsor actually gave you before it prints, walk the site against the sponsor list at setup, and send every sponsor a photo of their name up. The thank-you is what brings the check back next year.' },
  ],

  contingencies: [
    { id: 'c_permit', when: 'r_permit', plan: 'Pull the raffle and refund any presold tickets rather than run it — then move the prizes to a game-booth prize wall or a silent-bid table, which need no gaming permit and still raise money on the night.' },
    { id: 'c_volunteers', when: 'r_volunteers', plan: 'Collapse to the spine: gate, stand, and the lost-child point person stay staffed; close a game booth or two rather than run them unattended. The two floaters plug the worst holes first.' },
    { id: 'c_cash', when: 'r_cash', plan: 'Stop, secure every box in the locked room, and recount with both counters from the logged floats. If the gap survives the recount, the treasurer reports it to the principal and the PTA board the same night — a same-night report is a discrepancy; a late one is a scandal.' },
    { id: 'c_lost_child', when: 'r_lost_child', plan: 'The point person holds the meeting spot while vested volunteers sweep in a ring from where the child was last seen; the PA calls the child’s first name only. If the child is not found fast, the school’s own emergency plan and the call to police come immediately — not after another lap.' },
    { id: 'c_weather', when: 'r_weather', plan: 'Move to the gym or cafeteria on the morning call: gate at the main doors, stand to the serving window, booths along the walls. A smaller indoor festival with dry families beats a soaked blacktop.' },
    { id: 'c_turnout', when: 'r_turnout', plan: 'Cut the food order to presale plus a modest door estimate, hold receipts so unopened cases go back, and put the energy into the last-week push — a spirit-night-style final flyer through the class lists costs nothing.' },
  ],

  schedules: {
    preparation: [
    ],
    setup: [
      { when: 'T0 -4h', what: 'Meet the custodian, walk the site, place tables and booths, rope off the areas the crowd stays out of' },
      { when: 'T0 -3h', what: 'Power run taped down; stand built with the allergy labels out and the nut-free option set apart' },
      { when: 'T0 -2h', what: 'Gate table built: wristbands, presale list, cash box with its float, whole-dollar pricing sign up' },
      { when: 'T0 -1h', what: 'Sponsor banner hung and checked against the sponsor list; prize wall stocked; PA tested' },
      { when: 'T0 -0:30', what: 'All-crew huddle: shifts, the lost-child point person and meeting spot, the allergy plan, where first aid lives' },
    ],
    program: [
      { when: 'T0', what: 'Gate opens: wristbands on, presale list checked, the line kept moving' },
      { when: 'T0 +30m', what: 'Full swing: booths running, stand serving, floaters plugging holes' },
      { when: 'T0 +1h', what: 'Dinner peak at the stand and the trucks; second food wave staged' },
      { when: 'T0 +1:30', what: 'Announcements on the PA: the goal, the total so far, and the sponsors thanked by name' },
      { when: 'T0 +2h', what: 'The big moment: the raffle drawing run by its printed rules, or the final-hour prize push' },
      { when: 'T0 +2:30', what: 'Last call at the stand; markdowns on what should not go home with the committee' },
      { when: 'T0 +2:50', what: 'Closing announcement: thank-yous, the pickup spot named, booths begin to close' },
    ],
    cleanup: [
      { when: 'during', what: 'Floaters keep bins from overflowing and cash boxes emptied to the locked room; the lost-child point person stays findable all night' },
      { when: 'T0 +3h', what: 'Pickup plan runs: kids matched to their adults at the spot, booths struck, borrowed tables back where the custodian wants them' },
      { when: 'T0 +3:30', what: 'The count: both counters, door closed, floats subtracted, both signatures on the total — then the site walked with the custodian' },
    ],
  },

  // Day-of readiness, authored for a volunteer-run school night: the money, the
  // kids, and the paperwork are the three things that cannot be improvised.
  dayOfChecklist: [
    { id: 'money', label: 'The money plan is running', detail: 'Every cash box started with a logged float, nobody handling cash alone, full boxes emptied to the locked room mid-event, and the two counters both know they close the night.', severity: 'critical' },
    { id: 'lost_child', label: 'The lost-child point person is live', detail: 'Named, briefed, findable in a vest, with the meeting spot known to every volunteer at the huddle — before the first family walks in.', severity: 'critical' },
    { id: 'paperwork', label: 'The approvals are in hand', detail: 'Facility-use approval, the insurance certificate the district required, the raffle permit if one runs tonight, and food-truck permits in the file — present, not assumed.', severity: 'high' },
    { id: 'allergy', label: 'Allergy signage is out', detail: 'Ingredients labeled on everything the stand sells, the nut-free option set apart and marked, and the stand crew briefed on what to say when a parent asks.', severity: 'high' },
    { id: 'shifts', label: 'Every shift has a name on it', detail: 'The 90-minute schedule is full, two floaters are held unassigned for no-shows, and each volunteer knows who takes over from them.', severity: 'high' },
    { id: 'gate', label: 'The gate is ready to move a line', detail: 'Wristbands sorted, the presale list printed, the float in the box, and whole-dollar prices on a sign families can read from ten feet.', severity: 'high' },
    { id: 'firstaid', label: 'First aid is staged and known', detail: 'The kit at the gate table, the school’s own kit and AED located, and the nearest phone to the office known to the crew.', severity: 'med' },
    { id: 'pickup', label: 'The pickup plan has an owner', detail: 'The collection spot, the doors in use, and the building sweep are assigned — close of night hands every child back to the right adult.', severity: 'med' },
    { id: 'sponsors', label: 'The sponsor banner is up and correct', detail: 'Hung where families pass it, every name checked against the sponsor list, and a photo taken for the thank-you notes.', severity: 'med' },
    { id: 'site', label: 'The site goes back better than found', detail: 'The cleanup kit staged, the custodian’s expectations known, and the final walk scheduled — next year’s approval is earned tonight.', severity: 'med' },
  ],

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'synthesized',
    note: 'Authored 2026-08-21 (W1.4) off the seasonal-demand study (Q3/Q4): PTA/booster school fundraisers were the strongest absent-type host demand after the Q4 hosting pair — a recurring, committee-run event class with a national institutional ecosystem and 4-6 month planning arcs, where free PDF kits cover the checklist but not the sequencing, readiness, or volunteer coordination. The duplicate-surface rule governs this file: it exists only because it is the small-committee, school-context variant of a fundraiser, not a gala re-skin. Everything distinct follows from four facts a gala never faces: the venue is a school (facility-use request with district lead time, custodial arrangement, district-required insurance, administrator sign-off on cash handling, and the no-alcohol default on school grounds), the crew is parent volunteers (sign-ups through the class lists, 90-minute shifts, background checks where districts require them — named as a check, never asserted), the money is school-governed (one treasurer — the same vocabulary as the Reunion committee content — two-person counts, and a deposit window set by school or PTA policy), and the crowd is mostly kids (pickup plan, lost-child point person, allergy-aware concessions with labeled ingredients). The raffle is decision-gated behind a permit check because many US states regulate raffles run by school groups as charitable gaming and the rules differ by state; the playbook names the check and never asserts the rule, since the app holds no jurisdiction data. Lead times are corpus-anchored: the 120-day runway sits between Reunion (75 days) and Conference (180 days) — nothing is contracted at gala scale, but the facility request is genuinely slow because district calendars are built around the school year; the conservative (earlier) figure was taken wherever a lead was uncertain, most notably the 60-day raffle-permit check. Concession quantities, margin characterizations, wristband and prize bands, and the float practice reflect widely-published US school-fundraising and concession norms stated as practice; no sources were fetched in this pass, so per the corroboration ratchet every price band stays synthesized and no row claims a cited cost. No fabricated sources.',
    sources: [],
  },
};

export default ptaBoosterFundraiser;
