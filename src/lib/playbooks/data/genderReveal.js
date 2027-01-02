// Gender Reveal — Event OS host playbook (data only).
//
// A small-to-medium host-run celebration whose single hero moment is THE REVEAL —
// a cake cut, a balloon-box opening, a confetti pop, or a SAFE powder cannon. Snacks
// + drinks (mocktails for the parent-to-be), pink/blue decor, a guessing-board game,
// and a photo/video moment. The defining mechanic is that ONE outside party (the
// baker or balloon shop) holds the sealed sex result so the parents can be surprised
// alongside their guests.
//
// SAFETY STANCE: gender-reveal "stunts" have caused major wildfires and injuries
// (e.g. the 2017 Sawmill and 2020 El Dorado fires were both started by reveal
// devices). This playbook deliberately biases toward food-, balloon-, confetti-, and
// rated-powder-cannon reveals and treats fireworks, Tannerite/binary-explosive
// targets, homemade pyro, and hot/burning smoke devices as out-of-bounds, especially
// anywhere near dry brush.
//
// Quantities are common US host/party rules of thumb (see `knowledge`), authored
// honestly as established-consensus / trade-heuristic and labeled `synthesized`
// (no fabricated citations). ESM default export.

import { putAwayStep, putRestAwayStep } from '../sharedSafety';
const genderReveal = {
  type: 'Gender Reveal',
  // The meatless main when any guest is vegan, declared free of every animal product.
  vegMainVegan: 'Hummus & veggie cups + quinoa salad',
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  solveFamily: 'home_gathering',
  family: 'host_driven',
  recordKind: 'client',
  version: '1.1.0',

  // The engine owns the cook question; this says only which answer means
  // THIS host is the one cooking. See playbooks/cookLever.js.
  cookLever: { decision: 'food_style', hostCooks: ['Host makes finger food'], kind: 'indoor' },
  meta: {
    summary:
      'A host-run gender reveal built around one hero moment — the reveal. An outside party (baker or balloon shop) holds the sealed sex result so the parents are surprised too. The playbook front-loads the secret-keeping handoff and a safe reveal method, then layers snacks + mocktails, pink/blue decor, a guessing-board game, and a planned photo/video capture.',
    typicalGuests: { low: 15, default: 22, high: 30 },
    typicalDurationHours: 2.5,
    leadTimeDays: 21,
    hostDifficulty: 'moderate',
    perGuestCost: { low: 12, high: 40, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'The reveal lands and the parents\' faces say everything before the room does.',
    'Everyone holds their breath for the same half-second right before.',
    'The grandparents\' reaction — caught on camera — is the real moment.',
    'Pink or blue fills the air and the whole room goes at the same time.',
  ],

  decisions: [
    { id: 'food_style', costViaLines: true, label: 'How is the food handled?', options: ['Host makes finger food', 'Catering / platters', 'Potluck', 'Order trays'], default: 'Host makes finger food', defaultWhy: 'Host-made finger food is the default: a reveal is short and casual, and food isn\'t the draw. Change it if staging the reveal fills your morning; ordered platters cost more and buy that time back.', when: 'T-14d', blocks: ['food', 'vendors'], affects: ['p_snacks'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'The reveal is the point, not the food — a casual snack spread the app can default and the host can swap freely.', tier: 'reasoned' }, why: 'Reveals are short and casual — finger food the host can make, or platters ordered in.' },
    {
      id: 'reveal_method',
      label: 'Reveal method (the hero moment)',
      ask: 'Cake, a balloon box, confetti, or a powder cannon?',
      options: [
        'Cake / cupcakes (cut to colored inside)',
        'Balloon box (release pink/blue balloons)',
        'Confetti / biodegradable popper',
        'Powder cannon (rated, non-pyro)',
      ],
      default: 'Cake / cupcakes (cut to colored inside)',
      when: 'T-21d',
      blocks: ['reveal_purchases', 'reveal_handoff', 'venue'],
      deliversHeartMoment: true,
      weight: 'high',
      reversibility: 'costly',
      emotionalWeight: 'high',
      difmCapable: 'needs-host',
      priorityBasis: { rationale: 'This is the one moment the whole party exists for — protect the reveal above every logistic.', tier: 'reasoned' },
      why: 'The whole party builds to this moment. Safe methods only: no fireworks, no Tannerite or explosive targets, no homemade pyro, no hot or burning smoke devices (these have caused wildfires and injuries).',
    },
    {
      id: 'secret_keeper',
      label: 'Who holds the sealed sex result',
      ask: 'The baker, the party shop, or a friend who won’t be there?',
      options: ['Baker', 'Balloon / party shop', 'Trusted friend (not attending the surprise)'],
      default: 'Baker',
      when: 'T-18d',
      blocks: ['reveal_handoff'],
      weight: 'high',
      reversibility: 'costly',
      emotionalWeight: 'high',
      difmCapable: 'needs-host',
      priorityBasis: { rationale: 'If the secret leaks, the parents lose the surprise; only the family can choose who to trust with the handoff.', tier: 'reasoned' },
      why: 'To surprise the parents too, the sealed envelope from the ultrasound tech goes unopened to an outside party who prepares the reveal.',
    },
    {
      id: 'venue',
      label: 'Indoor or outdoor',
      ask: 'The backyard, indoors, or an open park?',
      options: ['Backyard / outdoor', 'Indoor (home or rented room)', 'Park / open space'],
      default: 'Backyard / outdoor',
      when: 'T-18d',
      blocks: ['rentals', 'reveal_purchases'],
      weight: 'med',
      reversibility: 'costly',
      emotionalWeight: 'low',
      difmCapable: 'needs-host',
      priorityBasis: { rationale: 'Where you reveal sets the safety and cleanup for confetti or powder, and the host knows their own space and fire conditions.', tier: 'reasoned' },
      why: 'Confetti and powder reveals are cleaner and safer outdoors with ventilation and distance; check fire conditions if the ground/brush is dry.',
    },
    {
      id: 'guestlist',
      label: 'Finalize guest list with the parents',
      ask: 'Who do the parents-to-be want in the room?',
      options: [],
      default: null,
      when: 'T-14d',
      blocks: ['food', 'beverage_purchases', 'favors'],
      weight: 'high',
      reversibility: 'costly',
      emotionalWeight: 'med',
      difmCapable: 'needs-host',
      priorityBasis: { rationale: 'Every food and drink quantity scales off the count, and the guest list belongs to the parents-to-be.', tier: 'reasoned' },
      why: 'Every food/drink quantity scales from this; confirm with the parents-to-be first.',
    },
    {
      id: 'game',
      label: 'Guessing game / activity',
      ask: 'A pink-vs-blue guessing board, guess cards, or mingling?',
      options: ['Team Pink vs Team Blue guessing board', 'Guess-the-date + sex cards', 'Low-key mingling only'],
      default: 'Team Pink vs Team Blue guessing board',
      defaultWhy: 'The guessing board is the default: guests get something to do while they wait, for the cost of a board and markers. Change it to mingling if this crowd knows each other well enough to just talk.',
      when: 'T-14d',
      blocks: ['game_supplies'],
      weight: 'low',
      reversibility: 'reversible',
      emotionalWeight: 'low',
      difmCapable: 'can-derive',
      priorityBasis: { rationale: 'The guessing game is a light warm-up before the reveal — cheap, swappable, and the lowest-stakes call.', tier: 'reasoned' },
      why: 'Drives the board/sticker/marker purchase and gives guests something to do before the reveal.',
    },
    {
      id: 'beverage', drinksCall: true,
      label: 'Drinks (mocktails for the parent-to-be)',
      ask: 'Mocktails and sodas only, or beer and wine alongside?',
      options: ['Mocktails + soft drinks only', 'Mocktails + soft drinks + beer/wine', 'Pink/blue punch bar'],
      default: 'Mocktails + soft drinks + beer/wine',
      defaultWhy: 'Mocktails with beer and wine alongside is the default: the pregnant guest of honor gets a genuinely good zero-proof pour. Change it to soft drinks only if alcohol isn\'t right for this family or room.',
      when: 'T-7d',
      blocks: ['beverage_purchases'],
      weight: 'low',
      reversibility: 'reversible',
      emotionalWeight: 'low',
      difmCapable: 'can-derive',
      priorityBasis: { rationale: 'A great zero-proof pour matters for the pregnant guest of honor, but drinks are cheap and easy to adjust at the store.', tier: 'reasoned' },
      why: 'The pregnant guest of honor needs a genuinely good zero-proof option; make the mocktail the centerpiece drink, not an afterthought.',
    },
  ],

  milestones: [
    { id: 'gr_setdate', name: 'Set date, guest list, budget, reveal method with the parents', facts: ['date-set'], offsetDays: 21, owner: 'host', category: 'planning', risk: null },
    { id: 'gr_handoff', name: 'Hand the sealed sex result to the baker / balloon shop', offsetDays: 18, owner: 'host', dependsOn: ['gr_setdate'], category: 'reveal', risk: { ifDelayed: 'No time to prep the reveal; secret may leak to the parents', severity: 'high' } },
    { id: 'gr_invite', name: 'Send invites + RSVP / dietary ask (note pink-or-blue dress code)', offsetDays: 14, owner: 'host', dependsOn: ['gr_setdate'], category: 'guest', risk: { ifDelayed: 'Low RSVP visibility → wrong quantities', severity: 'med' } },
    { id: 'gr_capture', name: 'Confirm photo/video for the reveal moment + plan the shot', offsetDays: 10, owner: 'host', dependsOn: ['gr_handoff'], category: 'reveal', risk: { ifDelayed: 'The one un-repeatable moment goes uncaptured', severity: 'high' } },
    { id: 'gr_rsvp_close', name: 'Lock final headcount', offsetDays: 4, owner: 'host', dependsOn: ['gr_invite'], category: 'guest', risk: { ifDelayed: 'Over/under-buy food + favors', severity: 'high' } },
    { id: 'gr_reveal_pickup_plan', name: 'Confirm reveal-item pickup window + safety of the chosen method', offsetDays: 3, owner: 'host', dependsOn: ['gr_handoff'], category: 'reveal', risk: { ifDelayed: 'Wrong-color or no reveal item; unsafe method un-checked', severity: 'high' } },
    { id: 'gr_shop_nonperish', name: 'Buy decor, favors, game board, mocktail mixers, paper goods', offsetDays: 3, owner: 'host', dependsOn: ['gr_rsvp_close'], category: 'shopping', risk: null },
    { id: 'gr_shop_fresh', name: 'Buy fresh snacks, pick up the cake/reveal item', offsetDays: 1, owner: 'host', dependsOn: ['gr_rsvp_close', 'gr_reveal_pickup_plan'], category: 'shopping', risk: { ifDelayed: 'Wilted food / unrefrigerated cake / no reveal item', severity: 'med' } },
    { id: 'gr_setup', name: 'Decorate (pink/blue), set snacks + drinks, stage the reveal spot', offsetDays: 0, owner: 'host', dependsOn: ['gr_shop_nonperish', 'gr_shop_fresh'], category: 'setup', risk: null },
    { id: 'event', name: 'The reveal', offsetDays: 0, owner: 'host', dependsOn: ['gr_setup', 'gr_capture'], category: 'event', risk: null },
  ],

  tasks: [
    { id: 't_handoff', buys: [], target: 'vendors', facts: [], milestoneId: 'gr_handoff', phase: 'reveal', label: 'Give baker/shop the sealed envelope; confirm neutral exterior so parents are surprised', when: 'T-18d' },
    { id: 't_invite', target: 'invite', facts: ['invites-out'], milestoneId: 'gr_invite', phase: 'guest', label: 'Send invites with RSVP-by, dietary ask, and "wear pink or blue" note', when: 'T-14d' },
    { id: 't_capture', target: 'vendors', facts: [], milestoneId: 'gr_capture', phase: 'reveal', label: 'Assign a photographer/videographer; frame the parents + reveal in one shot; charge devices', when: 'T-10d' },
    { id: 't_rsvp', target: 'chase', facts: ['replies-chased'], milestoneId: 'gr_rsvp_close', phase: 'guest', label: 'Chase non-responders; lock the count', when: 'T-4d' },
    // Split in two (owner, 11/21/2026), like Reunion's food step: the call
    // clears on the pick, and the work is its own step on the same milestone
    // and due date, open until ticked.
    // Every reveal_method option is a safe one, so the pick is the safe method.
    { id: 't_reveal_safety', protects: 'fire', target: 'call:reveal_method', facts: ['calls-answered'], answeredBy: ['reveal_method'], milestoneId: 'gr_reveal_pickup_plan', phase: 'reveal', label: 'Pick a safe reveal method: no pyro, explosives, or hot smoke', when: 'T-3d' },
    { id: 't_reveal_fire', protects: 'fire', target: 'none', facts: [], milestoneId: 'gr_reveal_pickup_plan', phase: 'reveal', label: 'Check fire conditions if the reveal is outdoors and it has been dry', when: 'T-3d' },
    { id: 't_nonperish_shop', target: 'list', facts: [], shopClock: true, milestoneId: 'gr_shop_nonperish', phase: 'shopping', label: 'Decor, favors, guessing board, mocktail mixers, game + paper goods', when: 'T-3d' },
    { id: 't_fresh_shop', target: 'none', facts: [], shopClock: true, milestoneId: 'gr_shop_fresh', phase: 'shopping', label: 'Fresh snacks; pick up cake/reveal item; keep cake refrigerated', when: 'T-1d' },
    { id: 't_prep', target: 'none', facts: [], milestoneId: 'gr_setup', phase: 'food', label: 'Prep make-ahead bites; batch the mocktail; assemble favors', when: 'T-1d evening' },
    { id: 't_decorate', target: 'day', facts: [], milestoneId: 'gr_setup', phase: 'setup', label: 'Pink/blue decor, snack + drink station, set up the guessing board, stage the reveal spot', when: 'T0 -2h' },
    { id: 't_reset', target: 'day', facts: [], milestoneId: 'event', phase: 'cleanup', label: 'Collect confetti/powder debris, save photos, bag trash + recycling', when: 'T0 +2:30' },
    putAwayStep('T0 +2:00'),
    putRestAwayStep('T0 +3:50'),
  ],

  purchases: [
    { id: 'p_reveal_cake', item: 'Reveal cake / cupcakes (neutral outside, colored inside)', category: 'food', qtyFlat: 1, qtyPer: 15, unit: 'cake (serves ~15)', where: ['Bakery', 'Grocery'], unitCostRange: [35, 75], essential: true, buyAt: 'T-1d', note: 'The baker holds the sealed result and colors the inside; pick up neutral so parents stay surprised. ~1 serving/guest.', alternatives: ['Grocery bakery cupcakes — cheaper, easier to serve', 'Confetti cupcakes colored inside — budget DIY if baker is unavailable'], provenance: { tier: 'trade-heuristic', confidence: 'high', verificationStatus: 'established-consensus', note: 'Cake/cupcake reveal is the most common safe method.', claim: 'A cake or cupcakes cut to reveal a colored inside is the most common safe gender reveal method', sufficientWhen: 'verified — established-consensus; the baker-as-secret-keeper + colored-inside cake is the widely recognized standard safe reveal method' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['paperlust-weddingcake-2026', 'retail-sheetcake-2026'], lastVerified: '2026-08-16', claim: 'Per slice 2026: grocery-store bakery $1-5, standard custom bakery $3-8, designer above that; warehouse and supermarket sheet cakes run about $25 for a half sheet feeding roughly 48.', sufficientWhen: 'A current quote from one grocery bakery and one warehouse club confirms the per-cake and per-slice figures.' } },
    { id: 'p_reveal_balloon', item: 'Reveal item — balloon box or confetti poppers or rated powder cannon', category: 'decor', qtyFlat: 2, unit: 'reveal item(s)', where: ['Party store', 'Balloon shop', 'Amazon'], unitCostRange: [15, 60], essential: true, buyAt: 'T-3d', note: 'Safe methods only: opaque balloon box, biodegradable confetti popper, or a rated non-pyro powder cannon. Never fireworks, Tannerite/explosive targets, or hot/burning smoke. Buy 2 in case one fails.', provenance: { tier: 'trade-heuristic', confidence: 'high', verificationStatus: 'established-consensus', note: 'Balloon/confetti/rated-cannon reveals are the standard safe alternatives.', claim: 'Opaque balloon boxes, biodegradable confetti poppers, and rated non-pyro powder cannons are the recognized safe gender reveal alternatives to pyro or explosive devices', sufficientWhen: 'verified — established-consensus; cited by fire-safety authorities and event planning guides as safe alternatives to the devices responsible for wildfires and injuries' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['reveal-items-2026', 'balloon-kits-2026'], lastVerified: '2026-08-18', claim: 'The reveal item itself, across the options this row offers. Confetti poppers are $15.00-19.28 for 12 ($1.25-1.61 each), so a set for a crowd sits at this band\'s floor; a single large confetti cannon is $4.99-10.00. A balloon box was found at only one publisher ($23.69) and colour powder cannons at none that could be fetched, so those two options are not priced here - the band\'s ceiling covers them by inference rather than evidence.', sufficientWhen: 'A balloon-box price from a second publisher, and a powder-cannon price from any, would ground the upper half of this band.' }, },
    { id: 'p_snacks', sources: ['foodsafety-pregnant', 'cdc-pregnant-foods'], bringerLabel: 'Your guests', friendsBringWhen: { id: 'food_style', in: ['Potluck'] }, item: 'Fruit cups (mini sandwiches, charcuterie)', category: 'food', qtyPerGuest: 0.5, unit: 'lb', where: ['Grocery', 'Costco', 'Caterer'], unitCostRange: [3, 8], essential: true, buyAt: 'T-1d', note: 'Snack-forward party, not a meal — ~6-8 bites/guest/hr. For the parent-to-be, heat any deli or cured meat to 165°F or leave it off, and skip refrigerated smoked fish.', alternatives: ['Costco party platters — cheaper per lb, minimal prep', 'Fruit + veggie tray + dip from deli — budget grazing option'], provenance: { tier: 'trade-heuristic', confidence: 'medium', verificationStatus: 'established-consensus', note: '~5-8 appetizer bites/guest/hr when apps are the main food.', claim: '~5–8 appetizer bites per guest per hour is sufficient when snacks are the primary food at a gender reveal', sufficientWhen: 'verified — established-consensus for a snack-forward short party (~2.5h); consistent with US catering heuristics for apps-only events' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['bls-saladveg-2026', 'dips-retail-2026', 'garnish-produce-2026'], lastVerified: '2026-08-18', claim: 'Cut fruit and vegetable cups with dip, per pound. Romaine is $3.560/lb and tomatoes $2.154/lb per BLS; berries $2.99-3.99 a pound or pint; dips are $3.97-6.67 for 16oz of hummus and about $4.97 for prepared dips. Portioning into individual cups adds labour or a premium prepared tray, which is why the band\'s ceiling sits above the raw produce figures.', sufficientWhen: 'Per-pound produce prices plus a dip tub, at the ratio actually served, confirm the band.' }, },
    { id: 'p_snacks_veggie', partOf: 'p_snacks', pricedWith: 'p_snacks', item: 'Veggie cups', category: 'food', qtyPerGuest: 0.5, unit: 'lb', where: ['Grocery', 'Costco', 'Caterer'], essential: true, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the fruit cups line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_snacks_dips', partOf: 'p_snacks', pricedWith: 'p_snacks', item: 'Dips', category: 'food', qtyPerGuest: 0.5, unit: 'lb', where: ['Grocery', 'Costco', 'Caterer'], essential: true, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the fruit cups line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_pinkblue_treats', item: 'Gender-reveal sweets (cookies, candy, donuts in pink and blue)', category: 'food', qtyPerGuest: 2, unit: 'pieces', where: ['Grocery', 'Bakery', 'Party store'], unitCostRange: [0.5, 1.5], essential: false, buyAt: 'T-1d', note: 'Deliberately serve both colors so the spread does not hint at the answer.', alternatives: ['Pink + blue M&Ms — cheapest themed candy option', 'Pink + blue cotton candy bags — festive, inexpensive per serving'] , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['warehouse-trays-2026', 'retail-sheetcake-2026', 'bakery-cake-retail-2026'], lastVerified: '2026-08-18', claim: 'Dessert per serving from bought items. Warehouse cookies are $9.99 for 24 ($0.42 each), $12.43 on a delivery marketplace ($0.52). A sheet cake feeding 48 at $24.99 is about $0.52 a serving; a grocery bakery round is $15.99-30. Pound cake, cobbler and pudding by the portion price above bought cookies, which is the ceiling here.', sufficientWhen: 'A cookie box divided per piece and a cake divided per serving confirm both ends.' }, },
    { id: 'p_mocktail', item: 'Mocktail / pink-or-blue punch mixers (for the parent-to-be)', category: 'beverage', qtyPerGuest: 2, unit: 'drinks', where: ['Grocery'], unitCostRange: [0.75, 3], essential: true, buyAt: 'T-3d', note: 'Make the zero-proof option genuinely great — the pregnant guest of honor is the centerpiece.' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['zeroproof-retail-2026', 'nabeer-retail-2026'], lastVerified: '2026-08-15', claim: 'A zero-proof drink runs $0.75-3.00 poured at home: a simple juice-and-soda mocktail sits at the floor, NA beer is $2.17-2.50 a can (Athletic $13 a six-pack, Budweiser AF $29.99 a twelve), and a drink built on an NA spirit costs about $1.60-2.20 in spirit alone since a $25-35 bottle pours roughly sixteen.', sufficientWhen: 'Re-checked against NA spirit, NA beer and canned-mocktail retail. Bar pricing is excluded and must stay excluded - zero-proof drinks run $13-17 at bars, which is hospitality pricing for a served drink and would inflate this band roughly tenfold. Premium canned mocktails at about $8 a serving also sit above it.' } },
    { id: 'p_softdrinks', item: 'Soft drinks / sparkling water', category: 'beverage', qtyPerGuest: 2, unit: 'cans', where: ['Grocery', 'Costco'], unitCostRange: [0.15, 1], essential: true, buyAt: 'T-3d' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['soda-12pack-2026', 'bottledwater-case-2026', 'walmart-water-2026', 'dollargeneral-dasani-2026'], lastVerified: '2026-08-15', claim: 'A canned soda or bottled water runs $0.15-1.00 a serving: soda is $0.25-0.60 a can (average $0.38, store brand lower, craft $0.50-1.17), and basic bottled water is $0.12-0.24 a bottle in a 24- or 40-pack. Water prices read 12/30/2026; the other figures here were not re-read.', sufficientWhen: 'Re-checked against 12-pack and case pricing. The band is cans and bottles only - a mocktail, zero-proof spirit or punch base costs several times this per drink and is priced separately. Regional spread is real: Northeast and South run high, Midwest and West Coast low on discount-chain competition, and promotions cut 10-25%.' } },
    { id: 'p_alcohol', item: 'Beer / wine (optional)', category: 'beverage', qtyPerGuest: 1.5, unit: 'drinks', where: ['Grocery', 'Liquor store'], unitCostRange: [1.5, 4], essential: false, buyAt: 'T-3d', dependsOnDecision: 'beverage', note: 'Skip or keep light — many guests will mirror the non-drinking guest of honor.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['beer-retail-2026', 'beer-budget-2026', 'wine-retail-2026', 'wine-statewide-2026'], lastVerified: '2026-08-16', claim: 'This band is a sum of separately-priced drink families, not a single quoted item: domestic lager $0.80-1.20 per 12oz (about $20-22 a 24-pack), craft $1.50-3.00; everyday table wine $8-15 a bottle, mid-range $15-30. Each component is cited to its own registered source; the summed band is therefore low-confidence by construction.', sufficientWhen: 'Current shelf prices for one pack of each named component at the same store, summed to the per-serving band, confirm the range.' } },
    { id: 'p_ice', item: 'Ice', category: 'beverage', qtyPerGuest: 1, unit: 'lb', where: ['Grocery', 'Gas station'], unitCostRange: [0.2, 0.4], essential: true, buyAt: 'T0', note: 'Commonly forgotten. ~1 lb/guest (2 if hot/outdoor).', provenance: { tier: 'trade-heuristic', confidence: 'medium', verificationStatus: 'established-consensus', note: '~1-2 lb ice/guest beverage-service heuristic.', claim: '~1 lb of ice per guest suffices indoors; ~2 lb in hot or outdoor conditions', sufficientWhen: 'verified — established-consensus beverage-service ice planning heuristic; scale by weather and whether beverages are pre-chilled or iced on-site' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['ice-retail-2026', 'ice-warehouse-2026'], lastVerified: '2026-08-16', claim: 'Bagged ice 2026: warehouse clubs run 10-12c per pound (a 20lb bag is $1.75-2.50 at Sams Club, $1.80-2.50 at Costco); grocery and gas-station bags cluster 23-31c/lb (BJs and 7-Eleven 20lb about $4.49-4.79, Giant 20lb $4.99, Publix 16lb $4.99); small bags and hardware stores reach 41-45c/lb. Convenience ice is more than four times warehouse ice per pound.', sufficientWhen: 'Current shelf prices for one 20lb bag at a warehouse club and one at a grocery store confirm the per-pound spread.' } },
    { id: 'p_decor', item: 'Pink + blue decor (balloons, "Boy or Girl?" banner, backdrop)', category: 'decor', qtyFlat: 1, unit: 'kit', where: ['Party store', 'Amazon', 'Target'], unitCostRange: [25, 70], essential: false, buyAt: 'T-3d', note: 'Use both colors evenly so decor gives nothing away.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['balloon-kits-2026', 'balloon-bulk-2026', 'banner-retail-2026', 'disposable-kit-2026'], lastVerified: '2026-08-18', claim: 'A sum of separately-priced components, not one quoted item. Balloon garland kit $12.09 for 94-120 latex balloons wholesale, or $20.99-36.99 for a 10-16ft kit of 150-155 at a specialist retailer; a party-store banner $1.25, with generic non-personalised backdrops $9.99-25.99; disposable table covers $1.00 each for a 54x108 single. Summed, a decor kit lands about $14 at the bulk end and about $64 with a larger balloon kit and a backdrop, which brackets this band. Custom printed backdrops ($49-98) are a different product and are excluded. Low confidence by construction: the mix is ours, only the components are priced.', sufficientWhen: 'Current shelf prices for one balloon garland kit, one banner and one table cover at the same retailer, summed, confirm the band.' }, },
    { id: 'p_game_board', item: 'Team Pink vs Team Blue guessing board + stickers/markers', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Amazon', 'Party store', 'Etsy'], unitCostRange: [6, 10], essential: false, buyAt: 'T-3d', dependsOnDecision: 'game' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['genderrevealboard-zurchers-2026', 'genderrevealboard-proloso-2026'], lastVerified: '2026-08-18', claim: 'Voting board + stickers, two direct-fetched sources: Zurchers $6.37, PROLOSO (same brand/format line) $9.99. Band lowered 2026-08-18 to $6-10 to match — the old $10-30 estimate ran well above what real boards cost.', sufficientWhen: 'The exact "Team Pink/Team Blue" Amazon SKU price would replace the same-brand-family proxy.' } },
    { id: 'p_favors', item: 'Favors (optional — pink/blue treats or "He or She?" trinkets)', category: 'decor', qtyPerGuest: 1, unit: 'favor', where: ['Party store', 'Amazon', 'Etsy'], unitCostRange: [1, 5], essential: false, buyAt: 'T-3d' , costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['zola-favors-2026', 'theknot-realweddings-2025'], lastVerified: '2026-08-15', claim: 'A per-guest favor runs $1-5, with $3 the typical mid-range spend; 56 percent of couples keep favors at $5 or less per guest. Tiers as published: budget at or under $1, mid-range $2-3, premium $5 and up.', sufficientWhen: 'Confidence is low on purpose: the surveys behind this price wedding favors, and these are shower, birthday and graduation favors. The product class is the same - a small per-guest keepsake - but the sample is not, so treat the band as transferred rather than measured. Replace it if a non-wedding favor survey is ever found.' } },
    { id: 'p_tableware', item: 'Paper plates (pink and blue)', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], unitCostRange: [0.25, 2.5], essential: true, buyAt: 'T-3d' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['disposables-bulk-2026', 'disposables-partyqty-2026'], lastVerified: '2026-08-15', claim: 'A per-guest place setting runs $0.25-2.50 depending entirely on channel: bulk restaurant supply puts plates at $0.08-0.15 each and foam at $0.09, a grocery shelf puts the same basic paper plate at $0.25-0.40, and premium plastic or compostable runs $0.15-0.35 per plate. A setting is 2-3 plates, 2-3 cups, cutlery and 2-3 napkins.', sufficientWhen: 'Re-checked against per-plate pricing and place-setting norms. A deep bulk buy lands near the floor and premium or compostable near the ceiling - the 12x spread is the channel, not uncertainty. Add 10-15% for spills and unexpected guests. Sets that bundle flutes, koozies, linens or table covers are a different product and are priced separately.' } },
    { id: 'p_tableware_cups', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Cups', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the paper plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_tableware_napkins', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Napkins', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the paper plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_tableware_cutlery', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Plastic cutlery', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the paper plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_paper', item: 'Paper goods (tablecloth, foil, leftover bags)', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Costco'], unitCostRange: [6, 15], essential: true, buyAt: 'T-3d' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['disposable-kit-2026', 'foil-wrap-2026', 'disposables-bulk-2026', 'disposables-partyqty-2026'], lastVerified: '2026-08-16', claim: 'A sum of separately-priced components, not one quoted item. Table covers $1.00 each for a 54x108 single (multi-packs $21.99 per 32); aluminum foil $0.08-0.14 per square foot ($5.99 for 75 sq ft standard, $13.49 for 130 sq ft heavy duty); foil pans $1.18-4.45 each in small packs or $22.99 per 50 in bulk; gallon storage bags $0.09-0.26 each; disposable plates and cutlery about 6 cents a plate in bulk and $0.25-0.40 at grocery. Every component is cited to its own registered source; the summed kit band is low-confidence by construction.', sufficientWhen: 'Current shelf prices for each named component at one retailer, summed to the kit, confirm the band.' } },
    { id: 'p_cleanup', item: 'Cleanup kit: trash and recycling bags', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Hardware store'], unitCostRange: [7, 18], essential: true, buyAt: 'T-3d', note: 'Commonly forgotten: confetti and powder reveals leave a real mess — plan the sweep-up.' , costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['costco-cleaning-2026', 'trashbags-retail-2026'], lastVerified: '2026-08-15', claim: 'A cleanup kit runs $7-18 as the sum of its parts: about a dozen trash and recycling bags at 10 cents each from a warehouse or 11-15 cents at grocery, two rolls of paper towels at about $1.97 warehouse, and a canister of wipes at about $4.27 or a dish-soap pack at $14.74 shared across events.', sufficientWhen: 'Confidence is low on purpose: no source prices a cleanup kit, because nobody sells one. This band is a sum of individually-priced components, so treat it as an envelope rather than a quote. The spread is the channel - warehouse packs against a grocery shelf - and a host who already owns soap and towels lands well under the floor. Kits that also carry gloves, foil or to-go containers are a different bundle.' } },
    { id: 'p_cleanup_towels', partOf: 'p_cleanup', pricedWith: 'p_cleanup', item: 'Paper towels', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Hardware store'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the cleanup kit line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_cleanup_bags', partOf: 'p_cleanup', pricedWith: 'p_cleanup', item: 'Leaf bags (for confetti or powder)', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Hardware store'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the cleanup kit line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_cleanup_broom', partOf: 'p_cleanup', pricedWith: 'p_cleanup', item: 'A broom', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Hardware store'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the cleanup kit line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_fire_safety', item: 'Fire extinguisher / bucket of water on hand (if any outdoor reveal)', category: 'logistics', qtyFlat: 1, unit: 'unit', where: ['Hardware store', 'Already own'], unitCostRange: [0, 40], essential: false, buyAt: 'T-3d', note: 'Cheap insurance even for safe methods; keep nearby if outdoors.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['extinguisher-retail-2026', 'firstaid-retail-2026'], lastVerified: '2026-08-18', claim: 'A precaution whose floor is genuinely zero. A bucket of water costs nothing if the host already has a bucket, which is why this band starts at 0; the ceiling is a bought household extinguisher at $27.49-41.49, all 1-A:10-B:C rated. Nothing here prices a Class K unit, which an outdoor reveal does not need.', sufficientWhen: 'One household extinguisher shelf price confirms the ceiling; the floor is the no-purchase case.' }, },
  ],

  rentalsGap: [
    { item: 'Folding tables', qtyFlat: 2, note: 'snack table + drink/reveal-cake table' },
    { item: 'Chairs', qtyPerGuest: 0.6, note: 'a reveal party is mingle-heavy; not 1:1 seating' },
    { item: 'Beverage dispenser', qtyFlat: 1, note: 'Commonly forgotten: a dispenser for the mocktail / pink-or-blue punch' },
    { item: 'Drop cloth / tarp', qtyFlat: 1, note: 'under the reveal spot to corral confetti or powder for easy cleanup' },
  ],

  vendors: [
    { category: 'Bakery (secret-keeper for a cake reveal)', required: false, altToDIY: 'A trusted friend bakes/colors the cake', when: 'T-18d', costRange: [35, 90], costUnit: 'flat' },
    { category: 'Balloon / party shop (secret-keeper for a balloon-box reveal)', required: false, altToDIY: 'Friend fills an opaque box/balloon from the sealed envelope', when: 'T-18d', costRange: [25, 80], costUnit: 'flat' },
    { category: 'Photographer / videographer', required: false, altToDIY: 'Assign a guest to film the reveal on a charged phone + tripod', when: 'T-10d', costRange: [150, 500], costUnit: 'flat' },
    { category: 'Catering / platter service', required: false, altToDIY: 'DIY snacks or grocery platters', when: 'T-7d', costRange: [10, 25], costUnit: 'per guest', costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['deli-trays-2026', 'catering-chefry-2026'], lastVerified: '2026-11-23', claim: 'Supermarket platters with a published serving count run $3.75-5.00 a head for a sandwich tray (Sprouts $59.99 for 12-16) and $1.67 a head for a fruit tray (deli-trays-2026); drop-off catering is $15-30 a person (Chefry). This $10-25 a guest band sits between a platter spread and drop-off catering.', sufficientWhen: 'A local caterer quote for this menu at this headcount.' } },
  ],

  // The days out the shared headcount risk names (sharedCommon.js).
  headcountLockDays: 4,

  risks: [
    { id: 'r_reveal_stunt', hazard: 'fire', target: 'rain', trigger: 'Reveal uses fireworks, Tannerite/explosive targets, homemade pyro, or hot/burning smoke devices — especially near dry brush', severity: 'critical', mitigation: 'Use balloons, food, confetti or a rated non-pyro powder cannon; no explosives, fireworks or open flame. Outdoors, check fire conditions and keep water or an extinguisher close.' },
    { id: 'r_secret_leak', target: 'none', trigger: 'Hosts open the envelope or the wrong color is prepped', severity: 'high', mitigation: 'Hand the sealed result straight to the baker/shop; never open it; have them confirm color privately and pick up the item neutral.' },
    { id: 'r_capture_miss', target: 'none', trigger: 'The un-repeatable reveal moment is not captured on camera', severity: 'med', mitigation: 'Assign a dedicated shooter, frame parents + reveal in one shot, charge devices, do a quick test, and have a backup phone filming.' },
    { id: 'r_smoke_health', hazard: 'allergy', notFoodAllergy: true, target: 'rain', trigger: 'Colored smoke device irritates asthmatic/allergic guests', severity: 'critical', mitigation: 'Prefer confetti/powder over smoke; if any smoke is used keep it outdoors, downwind, and away from kids and sensitive guests.' },
    { id: 'r_powder_inhale', hazard: 'fire', target: 'none', trigger: 'Powder cannon fired into faces / too close to guests', severity: 'critical', mitigation: 'Aim up and away, keep guests back several feet, use only non-toxic rated powder.' },
  ],

  contingencies: [
    { id: 'c_reveal_swap', when: 'r_reveal_stunt', plan: 'If anyone proposes fireworks/explosives/hot smoke, swap immediately to the cake cut or balloon box — both are crowd-pleasers with near-zero fire risk.' },
    { id: 'c_backup_reveal', when: 'r_secret_leak', plan: 'Keep the second reveal item (or a sealed backup envelope with the baker) so a leaked or failed primary reveal can be re-run cleanly.' },
    { id: 'c_capture_backup', when: 'r_capture_miss', plan: 'A second guest films on a phone from a different angle; designate someone to immediately back up the footage after the reveal.' },
    { id: 'c_weather', when: 'r_headcount', plan: 'If an outdoor reveal, confirm an indoor or covered fallback 3 days out; confetti/cake reveals move indoors easily, powder does not.' },
  ],

  schedules: {
    preparation: [
      { when: 'T0 -2h', what: 'Plate snacks, build the drink station, confirm the reveal item is the right color and ready' },
    ],
    setup: [
      { when: 'T0 -5h', what: 'Collect the reveal item and keep it out of sight and refrigerated if it’s cake' },
      { when: 'T0 -4h', safeAhead: true, what: 'Re-confirm the method is safe — no pyro, no explosives, no hot smoke' },
      { when: 'T0 -3h', what: 'Brief the one person who knows; check fire conditions if you’re outdoors' },
      { when: 'T0 -1:55', what: 'Pink/blue decor, snack + dessert table, drink station, guessing board' },
      { when: 'T0 -1h', what: 'Stage the reveal spot (drop cloth/tarp if confetti/powder), position the camera, ice the drinks' },
      { when: 'T0 -15m', what: 'Gather guests, brief the photographer, place the reveal item; if outdoor + dry, do a final fire-safety check' },
    ],
    program: [
      { when: 'T0', what: 'Doors: guests in, drinks out, the guessing board where people see it' },
      { when: 'T0 +30m', what: 'Food and the guessing' },
      { when: 'T0 +1h', what: 'Gather everyone: phones up, photographer placed, kids and pets back' },
      { when: 'T0 +1:15', what: 'The reveal' },
      { when: 'T0 +1:30', what: 'Photos with both families' },
      { when: 'T0 +2:15', what: 'Cake' },
      { when: 'T0 +3h', what: 'Wind down' },
    ],
    cleanup: [
      { when: 'during', what: 'Bus plates/cups into a tub between rounds; keep a trash bag near the reveal spot' },
      { when: 'T0 +2:30', what: 'Sweep/bag confetti or powder debris, back up the reveal photos/video, bag trash + recycling' },
    ],
  },

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'synthesized',
    note: 'Quantities reflect common US party rules of thumb (~6-8 finger bites/guest/hr, ~1-2 drinks/guest/hr, ~1 lb ice/guest, ~1 cake serving/guest). The core mechanic — handing the ultrasound tech\'s sealed result to a baker or balloon shop so the parents are surprised too — is standard practice. On safety: this playbook deliberately biases toward food, balloon, biodegradable-confetti, and rated non-pyro powder-cannon reveals because gender-reveal stunts using fireworks, binary explosive targets (Tannerite), homemade pyro, or hot/burning smoke devices have caused fatalities, injuries, and major wildfires; such methods are treated as out-of-bounds, especially near dry brush, and an indoor/cake/balloon fallback is always favored. Authored as established-consensus / trade-heuristic and labeled synthesized until a foreground verification pass attaches citations. No fabricated sources.',
    sources: [],
  },
};

export default genderReveal;
