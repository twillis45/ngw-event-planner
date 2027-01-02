// Corporate Team Retreat / Off-Site — Event OS host playbook (data only).
//
// A travel-led, multi-day team gathering: work/strategy sessions + team-building
// + shared meals, hosted away from the office. Registered under the canonical
// 'Team Retreat' type. This is NOT a per-guest groceries event — the weight is
// in DECISIONS (purpose, location, intensity), MILESTONES (a 90-day booking
// runway), VENDORS (venue/lodging/transport/caterer/facilitator/activity/AV),
// RISKS, and a BALANCED AGENDA (the daily flow lives in `schedules`).
//
// Lens: an internal-events / People-team leader + an experiential-events pro
// (Colja Dams) + a working-session facilitator. The #1 failure mode is
// over-scheduling — the agenda is deliberately built with downtime and tiered,
// inclusive activity choices. Authored honestly and labeled `synthesized`.
// ESM default export.

const teamRetreat = {
  type: 'Team Retreat',
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  solveFamily: 'team_retreat',
  family: 'corporate',
  recordKind: 'client',
  version: '1.0.0',
  meta: {
    summary: 'A travel-led, multi-day corporate team retreat / off-site: work + strategy sessions, one or two team-building activities, shared meals, and real downtime — hosted away from the office. The playbook front-loads a 90-day booking runway (venue, lodging, transport) and a facilitator for the working sessions, then protects a balanced agenda because over-scheduling is the single most common way retreats fail. Purpose (align vs bond vs both) is set first and drives everything downstream.',
    typicalGuests: { low: 8, default: 25, high: 60 },
    typicalDurationHours: 56, // ~2.5 days on-site (multi-day, travel-led)
    leadTimeDays: 90,
    hostDifficulty: 'hard',
    perGuestCost: { low: 800, high: 2800, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'The one working session that cracks something the team has been stuck on for months.',
    'Dinner the first night — no agenda, no slides, just the team at a table.',
    'The activity that puts two people in conversation who\'ve never really talked.',
    'Someone says the hard thing in the room and the team actually hears it.',
  ],

  decisions: [
    { id: 'purpose', label: 'Primary purpose of the retreat', ask: 'What is this retreat for?', options: ['Strategy / alignment', 'Team bonding / culture', 'Both (work + bond)', 'Onboarding / kickoff'], default: 'Both (work + bond)', when: 'T-90d', blocks: ['agenda', 'facilitator', 'activity', 'location'], weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'Purpose sets the work-bonding ratio, the facilitator question, and the case for the spend, so every later booking depends on it.', tier: 'reasoned' }, why: 'The biggest lever: purpose sets the work-bonding ratio, whether you need a facilitator, what success looks like, and how you justify the spend. Set it before booking anything.' },
    { id: 'location', ask: 'Drivable, a short flight, or a real destination?', label: 'Location: local vs destination', options: ['Local (day-trip-able)', 'Regional (short flight/drive)', 'Destination (flights for most)'], default: 'Regional (short flight/drive)', when: 'T-90d', blocks: ['transport', 'lodging', 'budget'], weight: 'high', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'The budget-defining call: a destination commits flights, room blocks, and transfers, so the org makes it against budget.', tier: 'reasoned' }, why: 'A destination drives flights, room blocks, transfers, and most of the budget; local cuts cost and travel but feels less "away from it all." Choose against purpose and budget.' },
    { id: 'intensity', noteOnly: true, ask: 'How full is the agenda — light, balanced, or back-to-back?', label: 'Agenda intensity', options: ['Light (lots of downtime)', 'Balanced (work + space)', 'Packed (back-to-back)'], default: 'Balanced (work + space)', defaultWhy: 'Balanced is the default: over-scheduling is the most common way a retreat fails. Change it to light if the purpose is bonding, or packed only if there\'s one hard deliverable and the team knows that\'s the deal.', when: 'T-75d', blocks: ['agenda'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'med', difmCapable: 'can-derive', priorityBasis: { rationale: 'Over-scheduling is the most common way retreats fail, so protecting downtime decides whether the room stays with you; the agenda still flexes.', tier: 'reasoned' }, why: 'Over-scheduling is the #1 retreat mistake: it drains the room and kills the conversations you came for. Protect free time and never stack sessions back-to-back-to-back.' },
    { id: 'activity', noteOnly: true, ask: 'Low-key, active, or both with an opt-out?', label: 'Team-building activity type', options: ['Low-key (cooking, art, tasting)', 'Active (hike, ropes, sport)', 'City / cultural', 'Mix with opt-out alternative'], default: 'Mix with opt-out alternative', defaultWhy: 'A mix with an opt-out is the default: one activity with no alternative sidelines someone in front of colleagues. Change it only if you know one activity works for this whole group.', when: 'T-60d', blocks: ['activity_vendor'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'med', difmCapable: 'can-derive', priorityBasis: { rationale: 'It mainly has to clear the inclusion bar with an opt-out alternative, and it stays easy to swap.', tier: 'reasoned' }, why: 'Fitness and comfort vary: always offer a tiered or opt-out alternative (an easy walk or craft class beside the hike) so no one is sidelined.' },
    { id: 'lodging', ownRoomPick: 'Private rooms for all', ask: 'Does everyone get their own room, or do people share?', label: 'Lodging: shared vs private rooms', options: ['Private rooms for all', 'Shared rooms (cuts cost)', 'Opt-in shared / private default'], default: 'Private rooms for all', defaultWhy: 'Private rooms are the default: sharing is a privacy and sleep question before a budget one, and no one should have to explain to their manager why they need their own. Change it only if the budget truly can\'t carry it, and make sharing opt-in.', when: 'T-75d', blocks: ['lodging'], weight: 'med', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'can-derive', priorityBasis: { rationale: 'Sharing roughly halves lodging cost but is a real privacy and comfort call, so private is the safe default and sharing must be opt-in.', tier: 'reasoned' }, why: 'Shared rooms roughly halve lodging cost but raise real comfort and inclusion issues: privacy, sleep, neurodivergence, seniority. Private is safest; if sharing, make it opt-in, never assigned.' },
  ],

  milestones: [
    { id: 'tr_purpose_budget', name: 'Lock purpose, headcount, budget, dates', facts: ['guest-count'], offsetDays: 90, owner: 'organizer', category: 'planning', risk: { ifDelayed: 'Everything downstream slips; rates rise', severity: 'high' } },
    { id: 'tr_dates_conflicts', name: 'Confirm dates against team calendars / holidays', offsetDays: 85, owner: 'organizer', dependsOn: ['tr_purpose_budget'], category: 'planning', risk: { ifDelayed: 'Date conflicts, low attendance', severity: 'med' } },
    { id: 'tr_venue', name: 'Book venue / retreat center + room block', offsetDays: 75, owner: 'organizer', dependsOn: ['tr_dates_conflicts'], category: 'venue', risk: { ifDelayed: 'Preferred venue/room block gone; premium pricing', severity: 'high' } },
    { id: 'tr_facilitator', name: 'Engage facilitator + draft agenda intensity', offsetDays: 60, owner: 'organizer', dependsOn: ['tr_purpose_budget'], category: 'program', risk: { ifDelayed: 'Working sessions run unfacilitated and drift', severity: 'med' } },
    { standsDownWhen: { id: 'location', in: ['Local (day-trip-able)'] }, id: 'tr_transport', name: 'Book flights / shuttles / ground transfers', offsetDays: 45, owner: 'organizer', dependsOn: ['tr_venue'], category: 'logistics', risk: { ifDelayed: 'Airfare spikes; transfer gaps on arrival', severity: 'high' } },
    { id: 'tr_activity_meals', name: 'Confirm activity vendor + caterer + group dinner', offsetDays: 45, owner: 'organizer', dependsOn: ['tr_venue'], category: 'program', risk: { ifDelayed: 'Activity/restaurant fully booked', severity: 'med' } },
    { id: 'tr_comms_dietary', name: 'Send pre-retreat comms: agenda, packing list, dietary/accessibility survey', offsetDays: 30, owner: 'organizer', dependsOn: ['tr_transport', 'tr_activity_meals'], category: 'guest', risk: { ifDelayed: 'Unmet dietary/accessibility needs; confused attendees', severity: 'high' } },
    { id: 'tr_agenda_final', name: 'Finalize agenda (with downtime) + session materials', offsetDays: 21, owner: 'facilitator', dependsOn: ['tr_facilitator', 'tr_comms_dietary'], category: 'program', risk: { ifDelayed: 'Over-packed or unprepared sessions', severity: 'med' } },
    { id: 'tr_reconfirm', name: 'Reconfirm venue, lodging, transport, caterer, vendors', offsetDays: 14, owner: 'organizer', dependsOn: ['tr_agenda_final'], category: 'logistics', risk: { ifDelayed: 'Day-one no-shows from a vendor', severity: 'high' } },
    { id: 'tr_final_comms', name: 'Final attendee comms: arrival times, contacts, day-1 plan', offsetDays: 7, owner: 'organizer', dependsOn: ['tr_reconfirm'], category: 'guest', risk: { ifDelayed: 'Attendees arrive without instructions', severity: 'med' } },
    { id: 'tr_onsite_prep', name: 'On-site setup: signage, AV check, welcome kits, point person', offsetDays: 1, owner: 'organizer', dependsOn: ['tr_final_comms'], category: 'setup', risk: { ifDelayed: 'Rocky first impression', severity: 'med' } },
    { id: 'event', name: 'The retreat', offsetDays: 0, owner: 'organizer', dependsOn: ['tr_onsite_prep'], category: 'event', risk: null },
  ],

  tasks: [
    { id: 't_purpose', target: 'guests', facts: [], milestoneId: 'tr_purpose_budget', phase: 'planning', label: 'Write a one-line purpose + 2-3 success outcomes; agree budget and headcount', when: 'T-90d' },
    { id: 't_dates', target: 'date-options', facts: ['dates-polled'], milestoneId: 'tr_dates_conflicts', phase: 'planning', label: 'Poll the team / check calendars for holidays, PTO, deadlines, observances', when: 'T-85d' },
    { id: 't_venue', target: 'stay', facts: [], milestoneId: 'tr_venue', phase: 'venue', label: 'Tour/shortlist retreat centers; sign contract + hold room block', when: 'T-75d' },
    { id: 't_facilitator', target: 'none', facts: [], milestoneId: 'tr_facilitator', phase: 'program', label: 'Brief facilitator on purpose; agree session goals and intensity', when: 'T-60d' },
    { standsDownWhen: { id: 'location', in: ['Local (day-trip-able)'] }, id: 't_transport', target: 'airports', facts: [], milestoneId: 'tr_transport', phase: 'logistics', label: 'Book flights/shuttles; build an arrivals/departures grid; plan airport transfers', when: 'T-45d' },
    { id: 't_meals', target: 'vendors', facts: [], catererOut: ['host-cooks', 'none-hired'], factsWithoutCaterer: [], otherVendors: ['restaurant', 'activity'], labelWithoutCaterer: 'Confirm the group dinner reservation and the team-building activity (+ opt-out alt)', milestoneId: 'tr_activity_meals', phase: 'program', label: 'Confirm caterer, group dinner reservation, and the team-building activity (+ opt-out alt)', when: 'T-45d' },
    { id: 't_survey', protects: 'diet', target: 'build-day', facts: [], milestoneId: 'tr_comms_dietary', phase: 'guest', label: 'Send agenda preview, packing list, expense/per-diem rules, dietary + accessibility survey', when: 'T-30d' },
    // Split in two (owner, 11/21/2026), like Reunion's food step: the call
    // clears on the pick, and the work is its own step on the same milestone
    // and due date, open until ticked.
    { id: 't_agenda', target: 'call:intensity', facts: ['calls-answered'], answeredBy: ['intensity'], milestoneId: 'tr_agenda_final', phase: 'program', label: 'Decide how full the days are: light, balanced, or packed', when: 'T-21d' },
    { id: 't_agenda_lock', target: 'build-day', facts: [], milestoneId: 'tr_agenda_final', phase: 'program', label: 'Lock the daily flow with real downtime; prep slides/worksheets; assign session owners', when: 'T-21d' },
    { id: 't_reconfirm', protects: 'diet', target: 'vendors', facts: [], milestoneId: 'tr_reconfirm', phase: 'logistics', label: 'Call every vendor to reconfirm dates, counts, dietary, timings, AV', when: 'T-14d' },
    { id: 't_final_comms', target: 'updates', facts: [], milestoneId: 'tr_final_comms', phase: 'guest', label: 'Send arrival instructions, on-site contact numbers, and the day-1 schedule', when: 'T-7d' },
    { id: 't_setup', target: 'space', facts: [], milestoneId: 'tr_onsite_prep', phase: 'setup', label: 'Lay out name tags + welcome kits, test AV/Wi-Fi, set the room, name a day-of point person', when: 'T-1d' },
    { id: 't_followup', target: 'none', facts: [], milestoneId: 'event', phase: 'followup', label: 'Within a week: send recap + decisions + owners, run a feedback survey so the work sticks', when: 'T0 +5d' },
  ],

  purchases: [
    { id: 'p_nametags', item: 'Name tags / lanyards', category: 'logistics', qtyPerGuest: 1, unit: 'badge', where: ['Office store', 'Amazon'], unitCostRange: [0.5, 2], essential: true, buyAt: 'T-3d' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['badges-print-2026', 'lanyards-retail-2026'], lastVerified: '2026-08-18', claim: 'Name tags with lanyards for an internal group. Bulk badge packages are about $0.41 a badge ($10.25 per 25) and blank lanyards $0.21 each, which is the floor; printed cardboard badges at $2.19 each sit at the ceiling. A retreat prints few and reuses lanyards, so this band sits below the conference-scale badge row rather than matching it.', sufficientWhen: 'A bulk badge-pack price and a bulk lanyard price confirm the floor of the band.' }, },
    { id: 'p_welcomekit', item: 'Welcome / swag kits (notebook, pen, water bottle, agenda card)', category: 'logistics', qtyPerGuest: 1, unit: 'kit', where: ['Swag vendor', 'Amazon'], unitCostRange: [15, 50], essential: false, buyAt: 'T-3d', note: 'Sets the tone on arrival; order early — custom swag has lead time.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['waterbottles-blank-2026', 'promo-notebooks-2026', 'swagbags-blank-2026', 'meetingsupplies-target-2026'], lastVerified: '2026-08-18', claim: 'A sum of separately-priced components, and the bottle is the swing item. A blank stainless insulated bottle is $11.22-13.32 each in a case, or $12.00-14.25 singly - branded double-wall - while a house-brand vacuum bottle is $6.13-7.89 and plain plastic $2.84-3.61. Add a notebook ($1.61-5.86 depending on blank or printed), a pen at $0.10-0.19 and a printed agenda card. A kit built on plastic sits at this band\'s floor; one built on branded stainless reaches its middle to ceiling.', sufficientWhen: 'A per-kit quote at the retreat headcount, with the bottle tier named, confirms where in the band it lands.' }, },
    { id: 'p_session_supplies', item: 'Session supplies (flip charts, markers, sticky notes, printed worksheets)', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Office store', 'Amazon'], unitCostRange: [40, 120], essential: true, buyAt: 'T-3d', note: 'The facilitator needs these for working sessions — easy to forget when traveling.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['meetingsupplies-quill-2026', 'meetingsupplies-target-2026'], lastVerified: '2026-08-18', claim: 'A sum of separately-priced session supplies. Easel pads are the dominant line at $17.50-33.50 a pad depending on ruling and stickiness. Dry-erase markers $0.62-1.29 each. Sticky notes $0.56-1.17 a pad. Pens $0.10-0.19 each in bulk. One or two easel pads plus markers, notes and pens brackets this band; the pads alone can reach its middle.', sufficientWhen: 'One easel pad, a marker pack and a sticky-note pack, summed, confirm the band.' }, },
    { id: 'p_activity_supplies', item: 'Activity / team-building supplies (per chosen activity)', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Activity vendor', 'Local store'], unitCostRange: [0, 200], essential: false, buyAt: 'T-1d', note: 'Often provided by the activity vendor — only buy if running it DIY.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['games-retail-2026', 'meetingsupplies-quill-2026', 'meetingsupplies-target-2026'], lastVerified: '2026-08-18', claim: 'Activity supplies whose floor is genuinely zero, because a retreat may run an activity that needs nothing bought. Mass-retail games are $19.99-24.99 a title with fillers at $7.69-9.99; the education channel runs $19.99-35.99 and multi-title sets $23.25-29.83 each. Several titles plus craft or facilitation materials reach this band\'s ceiling. The band is the choice of activity, not uncertainty about any one of them.', sufficientWhen: 'Prices for the specific activity actually chosen confirm where in the band a retreat lands.' }, },
    { id: 'p_snacks', item: 'Session snacks (between catered meals)', category: 'food', qtyPerGuest: 6, unit: 'servings', where: ['Grocery', 'Venue F&B'], unitCostRange: [1, 4], essential: true, buyAt: 'T-1d', note: 'Keeps energy up across multi-day sessions; venue may supply — confirm.' , alternatives: ['Grocery granola bars plus fruit — cheapest snack option', 'Trail mix and nuts in bulk — budget per-serving, keeps energy up'] , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['catering-coffee-2026', 'bottledwater-case-2026', 'chips-retail-2026', 'chips-bls-2026', 'walmart-water-2026', 'dollargeneral-dasani-2026'], lastVerified: '2026-08-18', claim: 'Per serving across snacks and drinks, where catering coffee carries the band. A 96oz coffee traveller is $22.99-31 for 10-12 cups, i.e. $1.67-2.08 a cup with service items included - not the $0.10-0.30 of home-brewed. Water is $0.12-0.24 a bottle and session snacks price with the retail snack tier, chips at $3.64-6.56 a pound. A break serving coffee to everyone sits at this band\'s ceiling; one leaning on water and snacks sits near its floor. Water prices read 12/30/2026; the other figures here were not re-read.', sufficientWhen: 'A catering coffee box divided per cup, plus a per-serving snack cost, confirm both ends of the band.' }, },
    { id: 'p_snacks_coffee', partOf: 'p_snacks', pricedWith: 'p_snacks', item: 'Coffee / tea', category: 'food', qtyPerGuest: 6, unit: 'servings', where: ['Grocery', 'Venue F&B'], essential: true, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the session snacks line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_snacks_water', partOf: 'p_snacks', pricedWith: 'p_snacks', item: 'Bottled water', category: 'food', qtyPerGuest: 6, unit: 'servings', where: ['Grocery', 'Venue F&B'], essential: true, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the session snacks line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_drinks', item: 'Sparkling water', category: 'beverage', qtyPerGuest: 3, unit: 'drinks', where: ['Grocery', 'Venue bar'], unitCostRange: [0.75, 3], essential: false, buyAt: 'T-1d', note: 'Inclusion: not everyone drinks — always stock equal non-alcoholic options, never make alcohol the only social glue.' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['zeroproof-retail-2026', 'nabeer-retail-2026'], lastVerified: '2026-08-15', claim: 'A zero-proof drink runs $0.75-3.00 poured at home: a simple juice-and-soda mocktail sits at the floor, NA beer is $2.17-2.50 a can (Athletic $13 a six-pack, Budweiser AF $29.99 a twelve), and a drink built on an NA spirit costs about $1.60-2.20 in spirit alone since a $25-35 bottle pours roughly sixteen.', sufficientWhen: 'Re-checked against NA spirit, NA beer and canned-mocktail retail. Bar pricing is excluded and must stay excluded - zero-proof drinks run $13-17 at bars, which is hospitality pricing for a served drink and would inflate this band roughly tenfold. Premium canned mocktails at about $8 a serving also sit above it.' } },
    { id: 'p_drinks_soda', partOf: 'p_drinks', pricedWith: 'p_drinks', item: 'Soda', category: 'beverage', qtyPerGuest: 3, unit: 'drinks', where: ['Grocery', 'Venue bar'], essential: false, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the sparkling water line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_drinks_mocktail', partOf: 'p_drinks', pricedWith: 'p_drinks', item: 'Mocktail mixers', category: 'beverage', qtyPerGuest: 3, unit: 'drinks', where: ['Grocery', 'Venue bar'], essential: false, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the sparkling water line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_firstaid', item: 'First-aid kit (water for active days)', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Pharmacy', 'Amazon'], unitCostRange: [15, 40], essential: true, buyAt: 'T-3d', note: 'Active team-building day-of safety; commonly forgotten.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['outdoor-protect-2026', 'firstaid-retail-2026', 'ledcandles-thermometer-2026'], lastVerified: '2026-08-18', claim: 'A sum of separately-priced components. Sunscreen $5.74 basic, to $17.95+ premium; citronella candles $7.99-9.99 and wrist bands $4.79 a 6-pack; a combined repellent-sunscreen $18.99; a household first-aid kit $13.99; a 20in box fan $19.87-24.99. A basic set sits at this band\'s floor and one adding a fan or premium items at its ceiling.', sufficientWhen: 'Shelf prices for sunscreen, repellent, citronella and a fan, summed, confirm the band.' }, },
    { id: 'p_firstaid_sunscreen', partOf: 'p_firstaid', pricedWith: 'p_firstaid', item: 'Sunscreen', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Pharmacy', 'Amazon'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the first-aid kit line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
  ],

  rentalsGap: [
    { item: 'Projector / large display + screen', qtyFlat: 1, note: 'Working sessions — confirm the venue has AV before renting' },
    { item: 'Wireless mic / speaker', qtyFlat: 1, note: 'For larger groups so the back of the room can hear' },
    { item: 'Whiteboards / easel pads', qtyPerGuest: 0.1, note: 'Roughly one board per breakout group of ~8' },
    { item: 'Power strips + chargers + extension cords', qtyFlat: 4, note: 'Laptops everywhere; venues never have enough outlets' },
    { item: 'Portable Wi-Fi hotspot (backup)', qtyFlat: 1, note: 'Insurance against venue Wi-Fi failing mid-session' },
  ],

  vendors: [
    { category: 'Venue / retreat center', required: true, altToDIY: 'No real DIY — a multi-day off-site needs meeting + lodging space', when: 'T-75d', costRange: [150, 600], costUnit: 'per guest per night' },
    { category: 'Lodging / room block', required: true, altToDIY: 'Often bundled with the retreat center', when: 'T-75d', costRange: [120, 450], costUnit: 'per guest per night' },
    { standsDownWhen: { id: 'location', in: ['Local (day-trip-able)'] }, category: 'Transport (flights / shuttle / transfers)', required: true, altToDIY: 'Self-drive if local; otherwise group shuttle', when: 'T-45d', costRange: [50, 600], costUnit: 'per guest' },
    { category: 'Caterer / meals', required: true, altToDIY: 'Venue F&B or local restaurants', when: 'T-45d', costRange: [60, 180], costUnit: 'per guest per day' },
    { category: 'Facilitator (working sessions)', required: true, altToDIY: 'Strong internal facilitator if you have one', when: 'T-60d', costRange: [1500, 8000], costUnit: 'flat (per day)' },
    { category: 'Team-building activity provider', required: false, altToDIY: 'Self-run a hike, cooking, or game', when: 'T-45d', costRange: [40, 200], costUnit: 'per guest' },
    { category: 'AV / production', required: false, altToDIY: 'Venue AV or own gear for small groups', when: 'T-30d', costRange: [300, 3000], costUnit: 'flat' },
  ],

  risks: [
    { id: 'r_overschedule', target: 'none', trigger: 'Agenda packed back-to-back with no downtime', severity: 'high', mitigation: 'Default to a balanced agenda: cap working sessions, build in free afternoons/breaks, never stack three sessions in a row. Downtime is where bonding actually happens.' },
    { id: 'r_dateconflict', target: 'none', trigger: 'Dates clash with holidays, deadlines, or key people out', severity: 'med', mitigation: 'Check team calendars and observances at 85 days out before booking anything non-refundable.' },
    { id: 'r_dietary', hazard: 'allergy', target: 'allergy', trigger: 'Dietary or accessibility needs unknown or unmet', severity: 'critical', mitigation: 'Survey diet and access needs 30 days out, give each name and count to caterer and venue, and check step-free access and a quiet space.' },
    { id: 'r_inclusion', target: 'none', trigger: 'Activity excludes some by fitness or alcohol assumption', severity: 'med', mitigation: 'Always offer a tiered/opt-out alternative activity and equal non-alcoholic options; survey comfort levels in advance.' },
    { standsDownWhen: { id: 'location', in: ['Local (day-trip-able)'] }, id: 'r_travel', target: 'timeline', trigger: 'Flight delays / transfer gaps / lost attendees on arrival', severity: 'med', mitigation: 'Build an arrivals grid, share on-site contact numbers, add buffer before day-1 sessions, and arrange clear airport transfers.' },
    { id: 'r_budget', target: 'budget-tab', trigger: 'Costs overrun — lodging and travel blow the budget', severity: 'high', mitigation: 'Lock budget at 3 months out; track lodging (~35%) + F&B (20-30%) + transport against it; set clear per-diem/expense rules up front.' },
    { id: 'r_nofollowup', target: 'none', trigger: 'No follow-up — insights and decisions evaporate', severity: 'med', mitigation: 'Capture decisions + owners live; send a recap and feedback survey within a week so the work sticks.' },
  ],

  contingencies: [
    { id: 'c_overschedule', when: 'r_overschedule', plan: 'If the room is flagging, cut or shorten a session live and convert it to open downtime or an informal walk — protect energy over coverage.' },
    { id: 'c_dietary', when: 'r_dietary', plan: 'Keep a backup of clearly-labeled vegetarian/vegan/gluten-free/halal options at every meal; brief the caterer on a same-day add.' },
    { id: 'c_inclusion', when: 'r_inclusion', plan: 'Run the opt-out alternative in parallel (gentle walk, craft, or rest) so no one sits on the sidelines; never single anyone out.' },
    { id: 'c_travel', when: 'r_travel', plan: 'Hold day-1 to a relaxed welcome + dinner (no hard content) so late arrivals miss nothing critical; keep a transfer contact on call.' },
  ],

  schedules: {
    preparation: [
    ],
    setup: [
      { when: 'T0 -5h', what: 'Room set: seating in the shape the session needs, not rows by default' },
      { when: 'T0 -4h', what: 'Materials out — worksheets, markers, boards; test the screen' },
      { when: 'T0 -3h', what: 'Coffee and water in every room; confirm the catering window' },
      { when: 'T0 -2h', what: 'Stage coffee/snacks, charge devices, post signage and the printed agenda' },
    ],
    program: [
      { when: 'T0 +5m', what: 'Arrivals and room drop; coffee and a soft start' },
      { when: 'T0 +45m', what: 'Opening: why we’re here, and what we need to leave with' },
      { when: 'T0 +1:30', what: 'Session one — the hardest thing, while everyone’s fresh' },
      { when: 'T0 +3:30', what: 'A meal, with real downtime after it' },
      { when: 'T0 +5h', what: 'Session two' },
      { when: 'T0 +7h', what: 'Close the day: decisions made, owners named' },
      { when: 'T0 +8h', what: 'Dinner together — no agenda' },
    ],
    cleanup: [
      { when: 'during', what: 'Protect the downtime as fiercely as the sessions; keep water and coffee available in every room' },
      { when: 'T0 last day', what: 'Settle the venue/caterer bill, collect lost-and-found, coordinate departures and transfers' },
    ],
    // Daily agenda flow — deliberately balanced (work + bonding + downtime).
    // Over-scheduling is the #1 retreat mistake; the gaps below are intentional.
    agenda: [
      { when: 'Day 1 afternoon', what: 'Arrivals + transfers; light welcome, room check-in, no hard content' },
      { when: 'Day 1 evening', what: 'Welcome group dinner (kickoff + purpose framing) — the one anchored social moment' },
      { when: 'Day 2 morning', what: 'Facilitated working / strategy session (the core work block)' },
      { when: 'Day 2 midday', what: 'Catered lunch + protected downtime (rest, informal conversation)' },
      { when: 'Day 2 afternoon', what: 'Team-building activity with a tiered / opt-out alternative for all abilities' },
      { when: 'Day 2 evening', what: 'Relaxed dinner; non-alcoholic options equal to alcoholic; optional, not mandatory' },
      { when: 'Day 3 morning', what: 'Shorter synthesis session: decisions, owners, next steps captured live' },
      { when: 'Day 3 midday', what: 'Close, group reflection, then departures / transfers' },
    ],
  },

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'synthesized',
    note: 'Figures reflect widely-published 2025-2026 corporate-retreat planning consensus: a ~90-day booking runway (4-6 months for 50+ or peak destinations); roughly $800-$2,800 per guest before flights for a multi-day off-site, with lodging/venue the largest line (~35%), food & beverage ~20-30%, and ground transport a few percent. The governing design judgment — purpose set first, a facilitator for working sessions, tiered/opt-out and non-alcoholic-inclusive activities, and above all a balanced agenda with real downtime because over-scheduling is the most common failure — reflects internal-events / experiential-events / facilitation practice. Authored as synthesized trade consensus; no figures are venue-specific or fabricated, and no citations are attached until a foreground verification pass.',
    sources: [],
  },
};

export default teamRetreat;
