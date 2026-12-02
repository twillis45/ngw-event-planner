// Birthday Party — Event OS host playbook (Sprint 55D, data only).
//
// A host-run birthday at home / a backyard / a rented party room. Front-loads
// the theme + headcount decisions, then a realistic day-of setup → party →
// reset. Quantities are common US host/party rules of thumb (see `knowledge`),
// authored honestly as established-consensus / trade-heuristic and labeled
// `synthesized` until a foreground verification pass attaches citations.
// ESM default export — no CJS in src/ (prod-bundle-safe).

import { barSpiritsLines } from '../barSpirits';
const birthday = {
  type: 'Birthday',
  // The meatless main when any guest is vegan, declared free of every animal product.
  vegMainVegan: 'Black bean & roasted veggie burrito bowl tray',
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  solveFamily: 'birthday',
  family: 'host_driven',
  recordKind: 'event',
  version: '1.1.0',

  // The engine owns the cook question; this says only which answer means
  // THIS host is the one cooking. See playbooks/cookLever.js.
  cookLever: { decision: 'food_style', hostCooks: ['Cook/grill yourself'], kind: 'indoor' },
  meta: {
    summary: 'A host-run birthday party (kid or adult) at home, a backyard, or a small rented room. The host is planner, caterer, and cleanup — so the playbook front-loads theme/headcount and back-loads a tight setup + reset.',
    typicalGuests: { low: 12, default: 20, high: 40 },
    typicalDurationHours: 3,
    leadTimeDays: 21,
    hostDifficulty: 'moderate',
    perGuestCost: { low: 15, high: 60, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'The song starts and everyone turns to them at once.',
    'The candles are lit and the room goes quiet before the song.',
    'The toast from their best friend — the one they didn\'t expect.',
    'The moment they realize this many people came just for them.',
    'They blow out the candles and look genuinely surprised it all came together.',
  ],

  decisions: [
    { id: 'theme', label: 'Pick a theme / vibe (or "no theme")', ask: 'Is there a theme, or keep it casual?', options: ['Kids character/theme', 'Milestone (decade) theme', 'Cocktail / grown-up', 'Casual / no theme'], default: 'Casual / no theme', defaultWhy: 'No theme is the default: a theme makes the decor, cake, and invites match, and a birthday doesn\'t need that. Change it if the guest of honor is a kid with a favorite character, or it\'s a milestone you want the room to show.', when: 'T-21d', blocks: ['decor', 'cake', 'favors'], weight: 'low', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'Theme only steers the look of decor, cake, and invites: cosmetic, cheap, and swappable.', tier: 'reasoned' }, why: 'Theme drives decor, cake design, favors, and invite look. Decide first so the rest is coherent.' },
    { id: 'headcount', ask: 'How many are coming, and how many of them are kids?', label: 'Confirm guest count (and kids vs adults)', options: [], default: null, when: 'T-7d', blocks: ['food', 'cake', 'tableware'], weight: 'high', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Every food, cake, and tableware amount scales off the count, and only you know who is really coming.', tier: 'reasoned' }, why: 'Every food/cake/tableware quantity scales from this. Kids vs adults changes food and drink mix.' },
    { id: 'food_style', ask: 'Cook it yourself, order trays, cater it, or potluck?', label: 'Food style', options: ['Cook/grill yourself', 'Order pizza/trays', 'Drop-off catering', 'Potluck'], default: 'Order pizza/trays', defaultWhy: 'Ordering pizza or trays is the default: it takes the riskiest part, day-of cooking, off you, and you can change it until you order. Change it if the party is small enough to cook for, or a potluck keeps it in budget.', when: 'T-10d', blocks: ['food', 'vendors'], costViaApproach: true, weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'Food is the biggest effort-and-cost lever, and it can change right up until you order.', tier: 'reasoned' }, why: 'The biggest effort/cost lever. Trays or drop-off removes the riskiest day-of cooking.' },
    { id: 'alcohol', drinksCall: true, ask: 'Beer and wine, a full bar, BYOB — or no alcohol?', label: 'Alcohol? (adult parties)', options: ['No alcohol', 'Beer + wine', 'Full bar / signature drink', 'BYOB'], default: 'Beer + wine', defaultWhy: 'Beer and wine is the default (owner, 11/21/2026): most adult birthdays pour something, so the budget plans for it. Change it to No alcohol for a kids\' party or a dry crowd, and the drinks come off the budget.', when: 'T-10d', blocks: ['beverage_purchases'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Whether to pour turns on a kid-or-adult crowd and who drives home; the drinks are cheap to adjust at the store.', tier: 'reasoned' }, why: 'Drives beverage spend, glassware, and whether anyone needs a ride home.' },
    { id: 'dietary', ask: 'Any allergies or diets to cook around?', label: 'Allergies and dietary needs', timingCategory: 'dietary_collection', options: [], default: null, when: 'T-7d', blocks: ['food'], weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'One unflagged nut or dairy allergy is a safety issue, so it has to come from guests before the menu locks.', tier: 'reasoned' }, why: 'Collect allergies from the guest list before locking the menu: one unflagged nut or dairy allergy is a safety issue, not a courtesy.' },
    { id: 'cake', label: 'The cake', ask: 'How are you handling the cake?', options: ['Order a cake', 'Bake it', 'Cupcakes', 'Both cake + treats'], default: 'Order a cake', defaultWhy: 'Ordering the cake is the default: it\'s the moment everyone sings around, too big to ride on your own oven that morning. Change it if baking is part of the point for you; inside the 3 to 5 days a bakery needs, go with cupcakes.', when: 'T-7d', dependsOn: ['theme', 'headcount'], weight: 'med', reversibility: 'costly', emotionalWeight: 'high', difmCapable: 'can-derive', deliversHeartMoment: true, priorityBasis: { rationale: 'The lit cake is the centerpiece of the party, and an ordered one has to be placed ahead.', tier: 'reasoned' }, why: 'Ordered cakes need ~3–5 days lead; size scales with headcount (~1 slice/guest).' },
  ],

  milestones: [
    { id: 'bd_setdate', name: 'Set date, headcount target, budget', facts: ['date-set'], offsetDays: 21, owner: 'host', category: 'planning', risk: null },
    { id: 'bd_invite', name: 'Send invites + ask RSVP / allergies', offsetDays: 18, owner: 'host', dependsOn: ['bd_setdate'], category: 'guest', risk: { ifDelayed: 'Low RSVP visibility → wrong food/cake quantities', severity: 'med' } },
    { id: 'bd_cake', name: 'Order the cake (or plan to bake)', offsetDays: 7, owner: 'host', dependsOn: ['bd_invite'], category: 'food', risk: { ifDelayed: 'Bakeries book up; rush fees or no cake', severity: 'med' } },
    { id: 'bd_rsvp_close', name: 'Lock final headcount', offsetDays: 3, owner: 'host', dependsOn: ['bd_invite'], category: 'guest', risk: { ifDelayed: 'Over/under-buy food by 20-30%', severity: 'high' } },
    { id: 'bd_shop_nonperish', name: 'Buy decor, drinks, paper goods, favors', offsetDays: 3, owner: 'host', dependsOn: ['bd_rsvp_close'], category: 'shopping', risk: null },
    { id: 'bd_shop_fresh', name: 'Buy/pick up food + cake', offsetDays: 1, owner: 'host', dependsOn: ['bd_rsvp_close', 'bd_cake'], category: 'shopping', risk: { ifDelayed: 'Sold-out items / no cake', severity: 'med' } },
    { id: 'bd_setup', name: 'Decorate, set up food + drinks station', offsetDays: 0, owner: 'host', dependsOn: ['bd_shop_nonperish', 'bd_shop_fresh'], category: 'setup', risk: null },
    { id: 'event', name: 'The party', offsetDays: 0, owner: 'host', dependsOn: ['bd_setup'], category: 'event', risk: null },

    // ── AFTER THE DAY ────────────────────────────────────────────────────────
    // NEGATIVE offsetDays = days AFTER the party. What a birthday actually owes
    // afterward: knowing who gave what before the wrapping paper goes in the
    // trash, thanking them for it, the photos everyone took and nobody shared,
    // and the deposits that only come back if the host asks.
    { id: 'bd_after_gifts', name: 'Write down who gave what, before the paper is thrown out', offsetDays: -1, owner: 'host', dependsOn: ['event'], category: 'guest', risk: { ifDelayed: 'Cards and gifts get separated overnight and nobody can say who gave what', severity: 'high' } },
    { id: 'bd_after_photos', name: 'Pull the night\'s photos into one album everyone can see', offsetDays: -3, owner: 'host', dependsOn: ['event'], category: 'photo', risk: { ifDelayed: 'The photos stay on twenty phones and the guest of honor never sees most of them', severity: 'low' } },
    { id: 'bd_after_money', name: 'Close out the money — deposits back, final invoices paid', offsetDays: -5, owner: 'host', dependsOn: ['event'], category: 'budget', risk: { ifDelayed: 'A refundable deposit quietly kept, and a vendor still owed', severity: 'med' } },
    { id: 'bd_after_thanks', name: 'Send the thank-yous', offsetDays: -7, owner: 'host', dependsOn: ['event'], category: 'guest', risk: { ifDelayed: 'The longer it sits the harder it gets to write, and most never go out at all', severity: 'med' } },
  ],

  tasks: [
    { id: 't_invite', target: 'invite', facts: ['invites-out'], milestoneId: 'bd_invite', phase: 'guest', label: 'Send invites with date/time/place + RSVP-by + allergy ask', when: 'T-18d' },
    { id: 't_rsvp', target: 'chase', facts: ['replies-chased'], milestoneId: 'bd_rsvp_close', phase: 'guest', label: 'Chase non-responders; lock the count', when: 'T-3d' },
    { id: 't_decor_shop', target: 'list', facts: [], shopClock: true, milestoneId: 'bd_shop_nonperish', phase: 'shopping', label: 'Decor, balloons, drinks, paper goods, favors run', when: 'T-3d' },
    { id: 't_food_shop', target: 'spread', facts: [], shopClock: true, milestoneId: 'bd_shop_fresh', phase: 'shopping', label: 'Food + pick up the cake', when: 'T-1d' },
    // ── MOVED OFF A DEAD SURFACE, 2026-09-23 ─────────────────────────────────
    // This was a `schedules.preparation` row at T-1d. It carried the conditional
    // copy below — authored the same week — and reached NO HOST, because the day
    // board drops every `T-Nd` row by rule and nothing else reads that block.
    // Retiring those 250 dead rows would have deleted this outright, so it moved
    // here instead: `playbookChecklist` resolves `copyByAnswer` on tasks, so the
    // conditional survives intact and now actually renders.
    //
    // THE ORIGINAL RULING, PRESERVED. All eleven day-of beats were audited
    // against `food_style`; only this one is false when the host is not cooking,
    // because you do not prep make-ahead sides for food someone else is making.
    // DROP-OFF CATERING AND ORDERED TRAYS BOTH LEAVE THE HOST SERVING — the
    // caterer drops the food and goes — so the rest of the beats survive, and
    // rewording them would have invented a caterer who is not there.
    //
    // Potluck deliberately keeps the base text: a potluck host still usually
    // makes something, so dropping the prep would be a different guess.
    //
    // "Charge the speaker" is the reason this row was worth saving rather than
    // dropping. It is the only mention of the speaker anywhere in this playbook,
    // and a flat battery at the cake moment is the kind of thing nobody plans for.
    { id: 't_prep_ahead', target: 'none', facts: [],
      milestoneId: 'bd_shop_fresh',
      phase: 'food',
      label: 'Prep the make-ahead sides; assemble the favor bags; charge the speaker',
      when: 'T-1d',
      copyByAnswer: { food_style: {
        'Order pizza/trays': 'Assemble the favor bags and charge the speaker — no sides to prep, the food is being brought in',
        'Drop-off catering': 'Assemble the favor bags and charge the speaker — no sides to prep, the food is being brought in',
      } } },
    { id: 't_decorate', target: 'day', facts: [], milestoneId: 'bd_setup', phase: 'setup', label: 'Hang decor, blow up balloons, set the table + food station', when: 'T0 -3h' },
    { id: 't_chill', target: 'day', facts: [], milestoneId: 'bd_setup', phase: 'beverage', label: 'Chill drinks; set up the drinks station + ice', when: 'T0 -2h' },
    { id: 't_cake', target: 'day', facts: [], milestoneId: 'event', phase: 'food', label: 'Cake + candles moment; cut + serve', when: 'T0 +1:30' },
    { id: 't_reset', target: 'day', facts: [], milestoneId: 'event', phase: 'cleanup', label: 'Pack leftovers, hand out favors, bag trash + recycling, deflate/clear decor', when: 'T0 +3:00' },
    { id: 't_after_giftlog', target: 'gifts', facts: [], milestoneId: 'bd_after_gifts', phase: 'guest', label: 'Go through the gifts with the guest list beside you and write down the giver next to each one — the cards come off in the unwrapping and this is the last hour anyone remembers', when: 'T0 +1d' },
    { id: 't_after_cashgifts', target: 'gifts', facts: ['gift-cash-logged'], milestoneId: 'bd_after_gifts', phase: 'guest', label: 'Record the cash and gift cards separately, with the amount, then put them somewhere that is not the card box on the counter', when: 'T0 +1d' },
    { id: 't_after_absent', target: 'gifts', facts: ['gifts-by-mail-logged'], milestoneId: 'bd_after_gifts', phase: 'guest', label: 'Add the gifts that arrived by mail or came from people who could not make it — those are the ones that get thanked last, if at all', when: 'T0 +1d' },
    { id: 't_after_album', target: 'guest-list', facts: [], milestoneId: 'bd_after_photos', phase: 'photo', label: 'Start a shared album and send the link to everyone who was there, asking them to drop in what they shot — you will get more in the first two days than in the next two months', when: 'T0 +3d' },
    { id: 't_after_bestshots', target: 'guests', facts: [], milestoneId: 'bd_after_photos', phase: 'photo', label: 'Pull out the handful of photos worth printing — the candles, the whole room together — and send those to the guest of honor on their own', when: 'T0 +3d' },
    { id: 't_after_deposits', target: 'vendors', facts: ['deposits-paid'], milestoneId: 'bd_after_money', phase: 'budget', label: 'Ask for the refundable deposits back: the venue or clubhouse hold, the rental damage deposit, the bounce-house or equipment security — none of them return on their own', when: 'T0 +5d' },
    { id: 't_after_invoices', target: 'vendors', facts: ['nothing-owed'], catererOut: ['host-cooks', 'none-hired'], coversCaterer: true, otherVendors: ['bartender'], labelWithoutCaterer: 'Pay the last invoices while the numbers are fresh — the bartender\'s hours, anything that ran over', milestoneId: 'bd_after_money', phase: 'budget', label: 'Pay the last invoices while the numbers are fresh — the caterer\'s final headcount charge, the bartender\'s hours, anything that ran over', when: 'T0 +5d' },
    { id: 't_after_thanks', target: 'guest-list', facts: [], milestoneId: 'bd_after_thanks', phase: 'guest', label: 'Write the thank-yous off the gift log, naming the actual gift so it does not read as a form note', when: 'T0 +7d' },
    { id: 't_after_thanks_help', target: 'guest-list', facts: [], milestoneId: 'bd_after_thanks', phase: 'guest', label: 'Thank the people who did the work rather than brought a box — whoever picked up the cake, ran the grill, or stayed to clean up', when: 'T0 +7d' },
  ],

  purchases: [
    { id: 'p_mains', bringerLabel: 'Your guests', friendsBringWhen: { id: 'food_style', in: ['Potluck'] }, item: 'Pizza or grill proteins (party trays)', category: 'food', qtyPerGuest: 0.5, unit: 'lb', where: ['Grocery', 'Costco', 'Pizzeria', 'Butcher'], unitCostRange: [3, 8], essential: true, buyAt: 'T-1d', alternatives: ['Frozen pizza (Costco) — cheaper than ordering, feeds same crowd', 'Deli sub tray — easy, no cooking, often cheaper per head', 'Rotisserie chickens — quick pickup, budget protein option'], provenance: { tier: 'trade-heuristic', confidence: 'medium', verificationStatus: 'established-consensus', note: '~0.5 lb main/guest for a casual party meal.', claim: '~0.5 lb of main food per guest is sufficient for a casual birthday party meal (pizza, trays, or grill)', sufficientWhen: '2+ hosting or catering guides for casual home parties confirm the 0.5 lb/guest range' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['warehouse-trays-2026', 'wings-extension-2026', 'usda-meat-2026'], lastVerified: '2026-11-25', claim: 'Party-tray protein priced per pound. A warehouse wing tray is 8 pounds for about $47, i.e. $5.88/lb and $0.65-0.67 a wing - three publishers agree on weight and price (one reports $5.99/lb, a later deli listing $6.49/lb). Raw grill proteins are cheaper: wings $2.49-2.67/lb retail and warehouse party wings $3.99/lb; BLS October 2026 puts boneless chicken breast at $4.10/lb, ground beef at $6.76/lb and pork chops at $4.18/lb. Pizza is not priced here: no chain publishes a national menu price and every figure found was a third-party aggregator\'s self-described average, so the pizza option is unsourced and the band rests on the tray and grill figures.', sufficientWhen: 'A warehouse tray price with its stated weight, against per-pound raw protein, confirms the band.' }, },
    { id: 'p_chips', bringerLabel: 'Your guests', friendsBringWhen: { id: 'food_style', in: ['Potluck'] }, item: 'Chips', category: 'food', qtyPerGuest: 0.15, unit: 'lb', where: ['Grocery'], unitCostRange: [3.5, 7], essential: true, buyAt: 'T-3d', alternatives: ['Bag of chips + store-bought dip — cheapest side option'], provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['chips-bls-2026', 'chips-retail-2026'], lastVerified: '2026-11-25', claim: 'Chips per pound. BLS all-chips average $6.64/lb (October 2026); party-bag retail $3.64-5.87/lb at everyday prices (a temporary store-brand rollback reached $3.08/lb on 2026-11-25). Row split from a combined chips/veggie-tray/salad band 2026-08-18 — the old $1-3/lb band never matched any chips product.', sufficientWhen: 'Confirmed — BLS and retail figures converge tightly.' } },
    { id: 'p_veggietray', bringerLabel: 'Your guests', friendsBringWhen: { id: 'food_style', in: ['Potluck'] }, item: 'Veggie tray', category: 'food', qtyFlat: 1, unit: 'tray (serves 12-30)', where: ['Grocery deli'], unitCostRange: [11, 42], essential: false, buyAt: 'T-1d', note: 'Serving count and price scale together — a smaller 40oz tray or a large 112oz platter.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['veggietray-publix-2026', 'veggietray-krogerwalmart-2026'], lastVerified: '2026-11-25', claim: 'Floor: a Kroger 40oz tray is $10.99 at its regular price ($9.99 on sale) and Target\'s 40oz tray $11.69-12.69, neither with a stated headcount. Ceiling: the Publix large platter was $41.99 when cited 2026-08-18; on 2026-11-25 Publix lists it as serving about 28 and shows only "starts at $37.99" for the platter, so the large-size price was not re-confirmed and the $42 ceiling rests on the August figure.', sufficientWhen: 'A current Publix (or other deli) large-platter price with its stated serving count re-confirms the ceiling.' } },
    { id: 'p_salad', bringerLabel: 'Your guests', friendsBringWhen: { id: 'food_style', in: ['Potluck'] }, item: 'Salad', category: 'food', qtyPerGuest: 0.25, unit: 'lb', where: ['Grocery'], unitCostRange: [2.8, 4.5], essential: false, buyAt: 'T-1d', note: 'A packaged deli-style tub, not a per-lb deli-counter price (not published online by any retailer).', alternatives: ['Pre-made pasta salad from deli — if running short on prep time'], provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['salad-kroger-2026', 'salad-walmart-2026'], lastVerified: '2026-11-25', claim: 'Packaged deli-style salad tubs: Kroger 48oz macaroni, potato and slaw tubs $8.49 (~$2.83/lb) and 16oz tubs $3.99 ($3.99/lb); Walmart 14oz garden pasta salad $3.74 (~$4.27/lb). Re-checked 2026-11-25: the floor rose from $1.33/lb because the August reading paired the 48oz size with the 16oz price. Deli-counter by-the-pound pricing (a closer match to how a party salad is often bought) is not published online by any retailer and remains unverified.', sufficientWhen: 'A deli-counter per-lb price would replace this packaged-tub proxy.' } },
    { id: 'p_cake', item: 'Cake or cupcakes', category: 'food', qtyFlat: 1, qtyPer: 15, unit: 'cake (serves ~15)', where: ['Bakery', 'Grocery'], unitCostRange: [18, 120], essential: true, buyAt: 'T-4d', note: 'Order 3–5 days ahead; ~1 slice/guest.', alternatives: ['Grocery sheet cake — add custom message, much cheaper', 'Costco half-sheet cake — feeds 30–48, lowest cost per slice'] , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['paperlust-weddingcake-2026', 'retail-sheetcake-2026'], lastVerified: '2026-11-25', claim: 'A cake for ~15 costs $18-120 by channel: a Costco 10-inch round is about $17.99 for 12-16 and a half sheet $27.99 for 48 (up from $24.99); a grocery-store bakery runs $1-5 per slice (Publix sheet cakes from ~$24), a standard custom bakery $3-8 per slice.', sufficientWhen: 'Re-checked against bakery per-slice and warehouse sheet-cake pricing. Designer and fondant work at $8-20 per slice sits above this band. Commercial prices are stale after 45 days.' } },
    { id: 'p_softdrinks', item: 'Soft drinks', category: 'beverage', qtyPerGuest: 2, unit: 'drinks', where: ['Grocery', 'Costco'], unitCostRange: [1, 2], essential: true, buyAt: 'T-3d' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['beverage-singleserve-2026', 'juice-rtd-2026', 'soda-12pack-2026', 'bottledwater-case-2026'], lastVerified: '2026-11-25', claim: 'A per-drink cost across mixed formats, and format is the whole story. Bought as multipacks the components are cheap: soda $0.25-0.60 a can from a 12-pack, water $0.13-0.25 a bottle from a 24-pack. Bought singly - which is what a self-serve tub of bottles is - a 20oz soda is $2.29-3.39 ($2.48 at one store on 2026-11-25). Ready-to-drink juice sits between at $0.69-0.88 an 8oz serving from a $10.97-14.09 gallon, well above the $0.60 that reconstituted concentrate works out to. A table mixing bottles and poured servings lands in this band; an all-multipack table would sit below it.', sufficientWhen: 'A shopping list at the actual format mix - how many single bottles against how many poured from multipacks - divided per drink, confirms the band.' }, },
    { id: 'p_softdrinks_juice', partOf: 'p_softdrinks', pricedWith: 'p_softdrinks', item: 'Juice', category: 'beverage', qtyPerGuest: 2, unit: 'drinks', where: ['Grocery', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the soft drinks line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_softdrinks_water', partOf: 'p_softdrinks', pricedWith: 'p_softdrinks', item: 'Bottled water', category: 'beverage', qtyPerGuest: 2, unit: 'drinks', where: ['Grocery', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the soft drinks line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_alcohol', item: 'Beer / wine (adult parties)', category: 'beverage', qtyPerGuest: 3, unit: 'drinks', where: ['Liquor store', 'Grocery'], unitCostRange: [3, 6], essential: false, buyAt: 'T-3d', dependsOnDecision: 'alcohol', note: 'Board-corrected up from 2: the host rule is ~2 drinks the first hour + 1/hour after ≈ 3-4 over a 3h adult party; 2 under-buys.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['beer-retail-2026', 'beer-budget-2026', 'wine-retail-2026', 'wine-statewide-2026'], lastVerified: '2026-11-25', claim: 'This band is a sum of separately-priced drink families, not a single quoted item: domestic lager $0.80-1.20 per 12oz (about $20-22 a 24-pack), craft $1.50-3.00; everyday table wine $8-15 a bottle, mid-range $15-30. Each component is cited to its own registered source; the summed band is therefore low-confidence by construction.', sufficientWhen: 'Current shelf prices for one pack of each named component at the same store, summed to the per-serving band, confirm the range.' } },
    { id: 'p_ice', item: 'Ice', category: 'beverage', qtyPerGuest: 1.5, unit: 'lb', where: ['Grocery', 'Gas station'], unitCostRange: [0.2, 0.4], essential: true, buyAt: 'T0', note: 'Commonly forgotten. ~1.5 lb/guest for drinks + coolers.', provenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'researched', sources: ['bar-provision-2026'], note: 'Grounded to bar-provision-2026: ~1.5 lb ice/guest is the source-stated ice provisioning rate.', claim: '~1.5 lb of ice per guest is sufficient for chilling and serving drinks at a 3-hour birthday party', sufficientWhen: '2+ hosting guides or caterer recommendations for indoor party beverage service confirm the 1.5 lb/guest range' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['ice-retail-2026', 'ice-warehouse-2026'], lastVerified: '2026-11-25', claim: 'Bagged ice 2026: warehouse clubs run 10-12c per pound (a 20lb bag is $1.75-2.50 at Sams Club, $1.80-2.50 at Costco); grocery and gas-station bags cluster 23-31c/lb (BJs and 7-Eleven 20lb about $4.49-4.79, Giant 20lb $4.99, Publix 16lb $4.99); small bags and hardware stores reach 41-45c/lb. Convenience ice is more than four times warehouse ice per pound.', sufficientWhen: 'Current shelf prices for one 20lb bag at a warehouse club and one at a grocery store confirm the per-pound spread.' } },
    // The bar's spirits, mixers and garnish: one shared builder (../barSpirits.js).
    ...barSpiritsLines({ when: { id: 'alcohol', in: ['Full bar / signature drink'] }, drinksPerGuest: 3, drinksBasis: 'the playbook\'s own 3 drinks a guest' }),
    { id: 'p_decor', item: 'Decorations (balloons, banner, theme kit)', category: 'decor', qtyFlat: 1, unit: 'kit', where: ['Party store', 'Amazon', 'Target'], unitCostRange: [20, 60], essential: false, buyAt: 'T-3d' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['balloon-kits-2026', 'balloon-bulk-2026', 'banner-retail-2026', 'disposable-kit-2026'], lastVerified: '2026-11-25', claim: 'A sum of separately-priced components, not one quoted item. Balloon garland kit $12.09 for 94-124 latex balloons wholesale, or $36.99-55.99 for a 16ft kit at a specialist retailer (custom kits from $38.99); a party-store banner $1.25, with generic non-personalised backdrops $9.99-25.99; disposable table covers $1.00 each for a 54x108 single. Summed, a decor kit lands about $14 at the bulk end and about $64 with a larger balloon kit and a backdrop, which brackets this band. Custom printed backdrops ($49-98) are a different product and are excluded. Low confidence by construction: the mix is ours, only the components are priced.', sufficientWhen: 'Current shelf prices for one balloon garland kit, one banner and one table cover at the same retailer, summed, confirm the band.' }, },
    { id: 'p_candles', item: 'Birthday candles', category: 'decor', qtyFlat: 1, unit: 'set', where: ['Grocery', 'Party store'], unitCostRange: [2, 6], essential: true, buyAt: 'T-1d', note: 'Commonly forgotten.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['birthdaycandles-lighters-2026', 'lighters-retail-2026', 'candles-retail-2026'], lastVerified: '2026-11-25', claim: 'Birthday candles with a lighter. A 24-count pack of thin striped wax candles is $0.69 wholesale to $1.19 retail ($0.029-0.05 each) - a distinct product from pillars, votives or LEDs. A single disposable butane multi-purpose lighter is $3.69-5.59 ($3.69-4.19 at two big-box listings on 2026-11-25). Together about $4.38-6.78, which brackets this band; a refillable lighter at $26.95 is a different class and would exceed it.', sufficientWhen: 'One candle multipack and one disposable utility lighter, summed, confirm the band.' }, },
    { id: 'p_candles_lighter', partOf: 'p_candles', pricedWith: 'p_candles', item: 'A lighter', category: 'decor', qtyFlat: 1, unit: 'set', where: ['Grocery', 'Party store'], essential: true, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the birthday candles line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_favors', item: 'Party favors / goodie bags', category: 'decor', qtyPerGuest: 1, unit: 'favor', where: ['Party store', 'Amazon'], unitCostRange: [1, 5], essential: false, buyAt: 'T-3d' , costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['zola-favors-2026', 'theknot-realweddings-2025'], lastVerified: '2026-11-25', claim: 'A per-guest favor runs $1-5, with $3 the typical mid-range spend; 56 percent of couples keep favors at $5 or less per guest. Tiers as published: budget at or under $1, mid-range $2-3, premium $5 and up.', sufficientWhen: 'Confidence is low on purpose: the surveys behind this price wedding favors, and these are shower, birthday and graduation favors. The product class is the same - a small per-guest keepsake - but the sample is not, so treat the band as transferred rather than measured. Replace it if a non-wedding favor survey is ever found.' } },
    { id: 'p_tableware', item: 'Paper plates', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], unitCostRange: [0.25, 2.5], essential: true, buyAt: 'T-3d' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['disposables-bulk-2026', 'disposables-partyqty-2026'], lastVerified: '2026-11-25', claim: 'A per-guest place setting runs $0.25-2.50 depending entirely on channel: bulk restaurant supply puts plates at $0.08-0.15 each and foam at $0.09, a grocery shelf puts the same basic paper plate at $0.25-0.40, and premium plastic or compostable runs $0.15-0.35 per plate. A setting is 2-3 plates, 2-3 cups, cutlery and 2-3 napkins.', sufficientWhen: 'Re-checked against per-plate pricing and place-setting norms. A deep bulk buy lands near the floor and premium or compostable near the ceiling - the 12x spread is the channel, not uncertainty. Add 10-15% for spills and unexpected guests. Sets that bundle flutes, koozies, linens or table covers are a different product and are priced separately.' } },
    { id: 'p_tableware_cups', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Cups', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the paper plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_tableware_napkins', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Napkins', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the paper plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_tableware_cutlery', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Plastic cutlery', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the paper plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_paper', item: 'Paper goods (tablecloth, foil, leftover containers)', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Costco'], unitCostRange: [10, 20], essential: true, buyAt: 'T-3d' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['disposable-kit-2026', 'foil-wrap-2026', 'disposables-bulk-2026', 'disposables-partyqty-2026'], lastVerified: '2026-11-25', claim: 'A sum of separately-priced components, not one quoted item. Table covers $1.00 each for a 54x108 single (multi-packs $21.99 per 32); aluminum foil $0.08-0.14 per square foot ($5.99 for 75 sq ft standard, $16.49 for 130 sq ft heavy duty); foil pans $1.18-4.45 each in small packs or $22.99 per 50 in bulk; gallon storage bags $0.09-0.26 each; disposable plates and cutlery about 6 cents a plate in bulk and $0.25-0.40 at grocery. Every component is cited to its own registered source; the summed kit band is low-confidence by construction.', sufficientWhen: 'Current shelf prices for each named component at one retailer, summed to the kit, confirm the band.' } },
    { id: 'p_cleanup', item: 'Trash and recycling bags', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery'], unitCostRange: [7, 18], essential: true, buyAt: 'T-3d', note: 'Commonly forgotten: extra trash + a recycling bag.' , costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['costco-cleaning-2026', 'trashbags-retail-2026'], lastVerified: '2026-11-25', claim: 'A cleanup kit runs $7-18 as the sum of its parts: about a dozen trash and recycling bags at 10 cents each from a warehouse or 11-17 cents at grocery and big-box, two rolls of paper towels at about $1.97 warehouse, and a canister of wipes at about $4.27 or a dish-soap pack at $14.74 shared across events.', sufficientWhen: 'Confidence is low on purpose: no source prices a cleanup kit, because nobody sells one. This band is a sum of individually-priced components, so treat it as an envelope rather than a quote. The spread is the channel - warehouse packs against a grocery shelf - and a host who already owns soap and towels lands well under the floor. Kits that also carry gloves, foil or to-go containers are a different bundle.' } },
    { id: 'p_cleanup_towels', partOf: 'p_cleanup', pricedWith: 'p_cleanup', item: 'Paper towels', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the trash and recycling bags line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_cleanup_wipes', partOf: 'p_cleanup', pricedWith: 'p_cleanup', item: 'Wet wipes', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the trash and recycling bags line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
  ],

  rentalsGap: [
    { item: 'Folding tables', qtyFlat: 2, note: 'food + gift table — borrow or rent if short' },
    { item: 'Chairs', qtyPerGuest: 0.6, note: 'not everyone sits at a casual party; ~60% seating' },
    { item: 'Coolers', qtyFlat: 2, note: 'drinks + ice; borrow if needed' },
  ],

  vendors: [
    { category: 'Venue / party room', required: false, altToDIY: 'Host at home or a free park shelter instead of a rented room', when: 'T-21d', costRange: [100, 400], costUnit: 'flat' },
    { category: 'Catering / food', required: false, altToDIY: 'Pizza or grocery trays instead of catering', when: 'T-10d', costRange: [10, 25], costUnit: 'per guest', costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['paperlust-wedding-catering-2026', 'foodtruck-roaminghunger-2024', 'catering-chefry-2026'], lastVerified: '2026-11-23', claim: 'Per person, food only: taco truck $9-15 and gourmet or BBQ food truck $15-28 (Paperlust 2026); taco $12-15 and pizza, BBQ or burger $15-25 (Roaming Hunger); drop-off catering $15-30 (Chefry). This $10-25 a guest band runs from the taco-truck tier to the drop-off and food-truck tiers. A truck minimum ($1,200-1,500) can set the price at a small party.', sufficientWhen: 'A local caterer quote for this menu at this headcount.' } },
    { category: 'Entertainment (clown, magician, DJ, bounce house)', required: false, altToDIY: 'A playlist + simple games', when: 'T-14d', costRange: [150, 400], costUnit: 'flat' },
    { category: 'Cake / bakery', required: false, altToDIY: 'Bake or buy a grocery cake', when: 'T-7d', costRange: [25, 90], costUnit: 'flat' },
  ],

  risks: [
    { id: 'r_headcount', target: 'none', trigger: 'Final headcount still not locked 3 days out', severity: 'high', mitigation: 'Chase RSVPs; buy fresh after the count locks; round up ~10%, not 30%.' },
    { id: 'r_cake', target: 'none', trigger: 'Cake ordered too late', severity: 'med', mitigation: 'Order 3–5 days ahead; have a grocery-cake backup.' },
    { id: 'r_ice', target: 'none', trigger: 'No ice / warm drinks', severity: 'low', mitigation: 'Buy about 1.5 lb of ice a guest (est., your playbook) the day of; pre-chill drinks.' },
    // KID-WORDED ON AN EVENT WITH NO KIDS (2026-10-06). This read "Kid food
    // allergies not collected" unconditionally, and on the Santa Fe 80th —
    // thirty adults flying in, zero children — it was the ONLY row in the
    // host's risk lane. A milestone birthday is the common case for this
    // playbook and the common case was the one it got wrong.
    // Re-scoped rather than gated: allergies at a thirty-person seated dinner
    // are a real uncollected hazard with or without a child in the room, so
    // dropping the row for adults would trade a false positive for a false
    // negative. `kidsTrigger` restores the sharper wording when kids are
    // actually coming, read through the same `eventHasKids` predicate the
    // decisions and checklist already use.
    { id: 'r_allergy', hazard: 'allergy', target: 'seating', trigger: 'Guest food allergies not collected', kidsTrigger: 'Kid food allergies not collected', severity: 'critical', mitigation: 'Ask allergies with the invite; label nut-free options; keep a safe option on the table.' },
    { id: 'r_weather', target: 'rain', trigger: 'Outdoor party, no rain plan', severity: 'med', mitigation: 'Confirm an indoor fallback or a tent/canopy 3 days out.' },
  ],

  contingencies: [
    { id: 'c_rain', when: 'r_weather', plan: 'Move indoors or set up a 10x10 canopy; notify guests the morning of.' },
    { id: 'c_cake', when: 'r_cake', plan: 'Grab a grocery sheet cake + candles same-day; nobody will know.' },
  ],

  schedules: {
    preparation: [
      { when: 'T0 -3h', what: 'Decorate, blow up balloons, set food + drinks stations' },
    ],
    setup: [
      { when: 'T0 -2:55', what: 'Decor + tables + food station' },
      { when: 'T0 -2h', what: 'Chill drinks; build the drinks station + ice; stage trash/recycling' },
    ],
    program: [
      { when: 'T0', what: 'Doors: greet people, drinks out, music on' },
      { when: 'T0 +30m', what: 'Food out while everyone’s still arriving' },
      { when: 'T0 +1:15', what: 'Cake, candles and the song — do it before anyone starts leaving' },
      { when: 'T0 +1:40', what: 'Gifts if there are gifts; someone writes down who gave what' },
      { when: 'T0 +2h', what: 'The hang — this is the actual party, don’t over-program it' },
      { when: 'T0 +3:30', what: 'Wind down: to-go plates, thank people as they go' },
    ],
    cleanup: [
      { when: 'during', what: 'Bus into a tub; keep a trash + recycling bag visible' },
      { when: 'T0 +3h', what: 'Leftovers to containers, favors out, bag trash/recycling, deflate/clear decor' },
    ],
  },

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'synthesized',
    note: 'Quantities reflect common US host/party rules of thumb (~0.5 lb main/guest, ~1 cake slice/guest, ~2 drinks/guest for a 3h party, ~1.5 lb ice/guest). Authored as established-consensus / trade-heuristic and labeled synthesized until a foreground verification pass attaches citations. No fabricated sources.',
    sources: [],
  },
};

export default birthday;
