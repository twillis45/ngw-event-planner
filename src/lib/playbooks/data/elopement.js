// Elopement — Event OS host playbook (data only).
//
// A small, intimate wedding: just the couple, or the couple + a handful of
// witnesses. Frequently travel-led / destination (a mountain, a coast, a
// national park, a courthouse town). Registered under the canonical
// 'Elopement' type. This is a DECISION- and RISK-weighted playbook, not a
// shopping list: the load is the marriage license (location-specific lead
// time + witness rules — a real HIGH risk), the location + any permit, the
// officiant, and the elopement photographer (the #1 spend and the only
// lasting keepsake). Purchases are deliberately minimal. Quantities reflect
// common US norms (see `knowledge`), authored honestly and labeled
// `synthesized` until a foreground verification pass attaches citations.
// ESM default export.

const elopement = {
  type: 'Elopement',
  // The meatless main when any guest is vegan, declared free of every animal product.
  vegMainVegan: 'Roasted vegetable & chickpea grain bowl',
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  solveFamily: 'elopement',
  family: 'travel_led',
  recordKind: 'client',
  version: '1.0.0',
  meta: {
    summary: 'A small, intimate wedding — the couple, or the couple plus a few witnesses — often travel-led to a meaningful place. The work is not scale, it is sequence: a location-specific marriage license (lead time + witnesses), the location and any permit, an officiant, and a photographer to keep the day. Everything else is light: travel, lodging, attire, a small celebratory meal, champagne, and written vows.',
    typicalGuests: { low: 0, default: 2, high: 12 },
    typicalDurationHours: 6,
    leadTimeDays: 90,
    hostDifficulty: 'medium',
    perGuestCost: { low: 0, high: 250, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'Just the two of them, in the place they chose, saying the thing they mean.',
    'The photographer captures the look between them — no poses, just that look.',
    'The vows they wrote themselves, said out loud for the first time.',
    'The small celebratory meal after, when it finally settles in that they\'re married.',
  ],

  decisions: [
    { id: 'location', label: 'Where will you elope?', options: ['National / state park', 'Beach / coast', 'Mountain / wilderness', 'Courthouse', 'Destination (out of state / abroad)', 'Private property / Airbnb'], default: 'National / state park', when: 'T-90d', blocks: ['permit', 'license', 'travel', 'photographer'], weight: 'high', reversibility: 'costly', emotionalWeight: 'high', difmCapable: 'needs-host', priorityBasis: { rationale: 'The place is the heart of eloping, and it sets which license rules, permits, and travel apply: the most far-reaching call on the board.', tier: 'reasoned' }, why: 'The most-blocking decision: location sets which marriage-license rules apply, whether you need a permit, and how far everyone travels.' },
    { id: 'license_jurisdiction', label: 'Which county/state issues your marriage license?', options: ['County of the ceremony location', 'Home county (if same state)', 'Self-solemnize state (e.g. Colorado)', 'Destination/abroad — research separately'], default: 'County of the ceremony location', when: 'T-75d', blocks: ['license'], weight: 'high', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Whether the marriage is legal at all: waiting periods and witness rules vary by state, so the couple confirms the issuing jurisdiction, not the app.', tier: 'reasoned' }, why: 'The license follows where you marry, not where you live. Waiting periods (0–6 days), validity windows (often ~90 days), and witness counts (0, 1, or 2) vary by state; get it wrong and the marriage isn\'t legal.' },
    { id: 'witnesses', ask: 'Is anyone else there, or just the two of you?', label: 'Who (if anyone) comes?', options: ['Just the two of us', 'Couple + officiant only', '1–2 witnesses (family/friends)', 'Small group (up to ~10)'], default: 'Just the two of us', when: 'T-60d', blocks: ['license', 'travel', 'meal'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'high', difmCapable: 'needs-host', priorityBasis: { rationale: 'Who you let into the moment is deeply personal, and some states require a witness to sign the license — a call only the couple can make.', tier: 'reasoned' }, why: 'Some states require 1–2 witnesses to sign the license. Eloping truly alone? Confirm your state allows it, or that the officiant or a stranger can witness, before the day.' },
    { id: 'officiant', ask: 'An officiant, a friend, a judge — or the two of you?', label: 'Who marries you?', options: ['Hired officiant', 'Friend ordained online', 'Courthouse judge/clerk', 'Self-solemnize (where legal)'], default: 'Hired officiant', when: 'T-60d', blocks: ['license'], weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'Someone legally empowered must solemnize and sign, and not every state accepts an online-ordained friend or self-solemnizing; verify before the day.', tier: 'reasoned' }, why: 'Someone legally empowered must solemnize and sign. Online ordination is fine in most states but not all — verify the location accepts it.' },
    { id: 'tell_family', ask: 'Does family hear before, after — or come along?', label: 'Whether / how to tell family', options: ['Tell beforehand', 'Tell after (announcement)', 'Invite a few to attend', 'Private — share photos later'], default: 'Tell after (announcement)', when: 'T-60d', weight: 'med', reversibility: 'costly', emotionalWeight: 'high', difmCapable: 'needs-host', priorityBasis: { rationale: 'How and when family hears is the emotional core of an elopement — an intentional, hard-to-walk-back choice only the couple can own.', tier: 'reasoned' }, why: 'The emotional core of an elopement: decide who hears before, who hears after, and how, so the choice feels owned, not like an accident someone discovers.' },
    { id: 'photography', ask: 'Hire an elopement photographer, or is a friend shooting it?', label: 'Photographer / how you keep the day', options: ['Hire elopement photographer', 'Hire photo + video', 'Friend with a camera', 'Self/timer + phone'], default: 'Hire elopement photographer', when: 'T-75d', blocks: ['photographer'], weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'With no guests or reception, the photos are what lasts, and the couple decides how much that is worth.', tier: 'reasoned' }, why: 'With no guests or reception, the photos are the event afterward: the #1 spend and the only thing that lasts. Elopement photographers book out months ahead and often double as the day-of guide.' },
    { id: 'drinks', drinksCall: true, ask: 'Will the adults be drinking?', label: 'Drinks', options: ['You provide the drinks', 'No alcohol'], default: 'You provide the drinks', when: 'T-7d', blocks: ['beverage_purchases'], weight: 'low', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Only you know whether the people coming drink, and it is a cheap call to change.', tier: 'reasoned' }, why: 'It decides what goes on the drinks list.' },
  ],

  milestones: [
    { id: 'elope_decide', name: 'Choose location, date, and who comes', facts: ['venue-set'], offsetDays: 90, owner: 'couple', category: 'planning', risk: { ifDelayed: 'Permit/photographer windows close', severity: 'med' } },
    { id: 'elope_license_research', name: 'Research marriage-license rules for the jurisdiction', offsetDays: 75, owner: 'couple', dependsOn: ['elope_decide'], category: 'legal', risk: { ifDelayed: 'Discover a waiting period or witness requirement too late', severity: 'high' } },
    { id: 'elope_book_photographer', name: 'Book photographer + officiant', offsetDays: 75, owner: 'couple', dependsOn: ['elope_decide'], category: 'vendor', risk: { ifDelayed: 'First-choice photographer booked; no keepsake of the day', severity: 'high' } },
    { standsDownWhen: { id: 'location', in: ['Courthouse', 'Private property / Airbnb'] }, id: 'elope_permit', name: 'Apply for park/location permit', offsetDays: 60, owner: 'couple', dependsOn: ['elope_decide'], category: 'legal', risk: { ifDelayed: 'Permit denied or unavailable; ceremony is not allowed on site', severity: 'high' } },
    { id: 'elope_travel', name: 'Book travel + lodging', offsetDays: 60, owner: 'couple', dependsOn: ['elope_decide'], category: 'logistics', risk: { ifDelayed: 'Lodging near the site sells out; prices spike', severity: 'med' } },
    { id: 'elope_attire', name: 'Choose + fit attire; write vows', offsetDays: 30, owner: 'couple', dependsOn: ['elope_decide'], category: 'planning', risk: { ifDelayed: 'No time for alterations; rushed vows', severity: 'low' } },
    { id: 'elope_get_license', name: 'Obtain marriage license in person', offsetDays: 7, owner: 'couple', dependsOn: ['elope_license_research'], category: 'legal', risk: { ifDelayed: 'License waiting period not satisfied; cannot legally marry on the day', severity: 'high' } },
    { id: 'elope_confirm', name: 'Confirm vendors, weather, timeline, meal', offsetDays: 1, owner: 'couple', dependsOn: ['elope_book_photographer', 'elope_travel'], category: 'logistics', risk: { ifDelayed: 'No-show or weather surprise with no fallback', severity: 'med' } },
    { id: 'event', name: 'The elopement', offsetDays: 0, owner: 'couple', dependsOn: ['elope_get_license', 'elope_confirm'], category: 'event', risk: null },
  ],

  tasks: [
    // Split in two (owner, 11/21/2026), like Reunion's food step: the call
    // clears on the pick, and the work is its own step on the same milestone
    // and due date, open until ticked.
    { id: 't_research_license', target: 'call:license_jurisdiction', facts: ['calls-answered'], answeredBy: ['license_jurisdiction'], milestoneId: 'elope_license_research', phase: 'legal', label: 'Decide which county or state issues your marriage license', when: 'T-75d' },
    { id: 't_research_clerk', target: 'none', facts: [], milestoneId: 'elope_license_research', phase: 'legal', label: 'Look up the county clerk: waiting period, validity window, witness count, ID + fee, whether online-ordained officiants are accepted', when: 'T-75d' },
    { id: 't_book_photog', target: 'vendors', facts: [], milestoneId: 'elope_book_photographer', phase: 'vendor', label: 'Book elopement photographer (and officiant); confirm they know the location + permit', when: 'T-75d',
      // A timer and a phone hire no photographer (owner, 11/21/2026). The
      // officiant is in all three rows, so they say what is left, not stand down.
      copyByAnswer: { photography: { 'Self/timer + phone': 'Book the officiant; confirm they know the location + permit' } } },
    // ── THE ORDER ACT THE PURCHASE ROW COULD ONLY MENTION (2026-09-23) ──────
    // `p_rings` has said "Order/size rings weeks ahead" since it was written,
    // and NOTHING covered it: every other pre-event act in this playbook is a
    // task, and the rings had none. Its `buyAt: 'T-3d'` is a PACK-IT date — the
    // note is explicit that the day-of job is packing them — so on the only
    // dated surface a host reads, a $100-$2,000 essential with a six-week
    // production queue looked like a three-day errand.
    //
    // T-56d is eight weeks, the conservative end of a range two independent
    // jewellers converge on (see knowledge/timingProvenance.js#rings, both read
    // in full 2026-09-23). Eight rather than six because this is a START-BY
    // date and because an elopement is usually travelled to — the rings have to
    // be in hand before the trip, not before the ceremony.
    { id: 't_rings', target: 'none', facts: [], milestoneId: 'elope_book_photographer', phase: 'planning', label: 'Order and size the rings — allow 6–8 weeks for making, engraving and any resize', when: 'T-56d' },
    { standsDownWhen: { id: 'location', in: ['Courthouse', 'Private property / Airbnb'] }, id: 't_permit', target: 'place-rules', facts: [], milestoneId: 'elope_permit', phase: 'legal', label: 'Submit special-use permit for the park/site; note any monitor fee and per-vehicle entrance fee', when: 'T-60d' },
    { id: 't_travel', target: 'airports', facts: [], milestoneId: 'elope_travel', phase: 'logistics', label: 'Book flights/drive plan + lodging near the site; build buffer days for weather', when: 'T-60d' },
    { id: 't_attire_vows', target: 'vendors-tab', facts: [], milestoneId: 'elope_attire', phase: 'planning', label: 'Choose attire + any alterations; write and practice vows', when: 'T-30d' },
    { id: 't_get_license', target: 'none', facts: [], milestoneId: 'elope_get_license', phase: 'legal', label: 'Appear in person at the clerk\'s office for the license (both parties, valid ID); confirm it covers the ceremony date', when: 'T-7d' },
    { id: 't_confirm', protects: 'food', target: 'vendors', facts: [], milestoneId: 'elope_confirm', phase: 'logistics', label: 'Confirm photographer/officiant arrival, check the forecast, set the day-of timeline, order/pick up the small meal + champagne', when: 'T-1d',
      copyByAnswer: { '@noBar': { base: 'Confirm photographer/officiant arrival, check the forecast, set the day-of timeline, order/pick up the small meal + something sparkling without alcohol', photography: { 'Self/timer + phone': 'Confirm the officiant’s arrival, check the forecast, set the day-of timeline, order/pick up the small meal + something sparkling without alcohol' } }, photography: { 'Self/timer + phone': 'Confirm the officiant’s arrival, check the forecast, set the day-of timeline, order/pick up the small meal + champagne' } } },
    { id: 't_sign', target: 'day', facts: [], milestoneId: 'event', phase: 'legal', label: 'Sign the license with officiant + witnesses; photographer captures it; mail/return to the clerk', when: 'T0',
      copyByAnswer: { photography: { 'Self/timer + phone': 'Sign the license with officiant + witnesses; set the timer to capture it; mail/return to the clerk' } } },
    { id: 't_reset', target: 'day', facts: [], milestoneId: 'event', phase: 'cleanup', label: 'Pack out everything (leave no trace), recycle bottles, send announcement if telling family after', when: 'T0 +6:00' },
  ],

  purchases: [
    { id: 'p_champagne', copyByAnswer: { item: { '@noBar': 'Sparkling drink without alcohol for the toast' } }, item: 'Champagne / sparkling for the toast', category: 'beverage', qtyFlat: 1, unit: 'bottle', where: ['Liquor store', 'Grocery', 'Lodging concierge'], unitCostRange: [18, 60], essential: false, buyAt: 'T-1d', note: 'One 750ml bottle pours ~5–6 toast glasses — plenty for the couple alone or a few witnesses. Add a second bottle near the high end (~10+ people). Confirm alcohol is allowed at the site (many parks restrict it).' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['costhelper-champagne-2026', 'sparklingwine-band-2026'], lastVerified: '2026-08-16', claim: 'Sparkling wine 2026 runs $15-25 a 750ml bottle on average: budget California sparkling near $5 and Spanish cava low, mid-range about $14-25, true Champagne above that.', sufficientWhen: 'Current shelf prices for one budget sparkling and one mid-range bottle confirm the per-bottle range.' } },
    { id: 'p_meal', item: 'Small celebratory meal (picnic, reservation, or to-go)', category: 'food', qtyPerGuest: 1, unit: 'meal', where: ['Restaurant', 'Caterer', 'Grocery / deli'], unitCostRange: [25, 120], essential: true, buyAt: 'T-1d', note: 'No reception — this is the celebration. A reservation for two, a curated picnic, or a private chef all work. Reserve ahead if dining out.' , alternatives: ['Picnic from local deli or grocery — romantic, budget-friendly', 'Farmers market spread — seasonal, meaningful, often cheaper than restaurant'] , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['boxedlunch-restaurant-2026', 'deli-prepared-meat-2026'], lastVerified: '2026-08-18', claim: 'A small celebratory meal for two, across the three forms this row names. To-go or picnic: a prepared boxed meal is $12-18.95 a box, so two is $24-38. Restaurant: a three-course mid-range meal for two averages $80 nationally with a range of $50-150, before drinks and tip. A deli tray for a slightly larger group is $89.99-119.99. So the band runs from two boxed lunches at its floor to a full restaurant dinner at its ceiling. Tip and tax are not included in the restaurant figure.', sufficientWhen: 'One boxed-lunch price and one three-course restaurant check for two confirm both ends.' }, },
    { id: 'p_bouquet', item: 'Bouquet / boutonniere / simple florals', category: 'decor', qtyFlat: 1, unit: 'set', where: ['Florist', 'Grocery', 'Farmers market'], unitCostRange: [40, 150], essential: false, buyAt: 'T-1d', note: 'The one styling element that reads in every photo. Keep it small and packable for travel.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['paperlust-centerpieces-2026', 'linen-rental-2026'], lastVerified: '2026-08-18', claim: 'Wedding florals for a small ceremony. Per-table florals run $20-50 DIY simple, $50-100 DIY elevated, $75-150 florist standard, $150-300 florist premium; vessel rentals are $8-25 a piece and florist delivery and setup often $200-500 an event, which is excluded here because an elopement bouquet is collected rather than installed. A bouquet with a boutonniere sits between the DIY-elevated and florist-standard tiers, which is this band.', sufficientWhen: 'One florist quote for a bouquet and boutonniere, collected rather than delivered, confirms the band.' }, },
    { id: 'p_rings', item: 'Wedding rings', category: 'logistics', qtyFlat: 2, unit: 'rings', where: ['Jeweler', 'Online'], unitCostRange: [100, 2000], essential: true, buyAt: 'T-3d', note: 'Commonly forgotten day-of: pack the rings and the license folder first. This date is the pack-it date — ordering and sizing is its own task about eight weeks out. Carry them on your person when traveling, never checked.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['weddingrings-survey-2026', 'proposal-items-2026'], lastVerified: '2026-08-18', claim: 'Wedding rings for two, and this band prices bands, not an engagement ring. A plain metal band with no stones is $150-700 per ring, so a pair is $300-1,400 - which sits inside this band. Mens bands run $400-1,000 and womens $600-1,800 as published ranges, and a survey line for wedding rings is $3,000 without stating whether that is a pair. An engagement ring with A centre stone is A different purchase at a $4,600 survey average and is excluded; folding it in would misprice this row several times over.', sufficientWhen: 'Two current plain-band prices at one jeweller, summed, confirm the band.' }, },
    { id: 'p_keepsakes', item: 'Vow books, marriage license folder, ring box', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Online', 'Stationery store'], unitCostRange: [15, 50], essential: false, buyAt: 'T-3d', note: 'Vow books photograph beautifully and keep written vows safe. A document folder protects the license in a pack/pocket.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['weddingstationery-2026', 'proposal-items-2026'], lastVerified: '2026-08-18', claim: 'A sum of separately-priced keepsakes. Vow books: $5.00 a 2-book set at a party retailer, $12.99 at a bookseller. Ring box: $12.99-17.99 for a slim model. A marriage licence holder is not priced here - one retailer at $35.00 and one marketplace listing of a different product form at $14.95 was not enough to establish it - so that component rests on the other two, which is why confidence is low. Books and a box alone sum to about $18-31.', sufficientWhen: 'A license-holder price from a second retailer would complete this band; the books and box are already confirmed.' }, },
    { id: 'p_glasses', item: 'Two toast glasses (packable/unbreakable)', category: 'rental', qtyFlat: 2, unit: 'glasses', where: ['Online', 'Outdoor store', 'Home'], unitCostRange: [10, 40], essential: false, buyAt: 'T-3d', note: 'Bring your own — remote sites have nothing. Unbreakable/stemless travels best.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['glassware-disposable-2026', 'glassware-rental-2026'], lastVerified: '2026-08-18', claim: 'Two toast glasses, packable. Disposable plastic flutes are $0.28 each at foodservice and $0.61-1.00 at party retail - far below this band, which prices a keepable pair rather than disposables. Rented crystal is $1.25-2.99 a glass. A bought unbreakable pair for an elopement sits above both, which is what this band covers.', sufficientWhen: 'A retail price for a packable unbreakable flute pair confirms the band directly.' }, },
    { id: 'p_packout', item: 'Trash bag for leave-no-trace pack-out', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Outdoor store'], unitCostRange: [5, 15], essential: true, buyAt: 'T-1d', note: 'Pack out every bottle, wrapper, and petal — leave-no-trace is required at most natural sites and is often a permit condition.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['cleanup-heavyduty-2026', 'homesetup-retail-2026'], lastVerified: '2026-08-18', claim: 'Leave-no-trace pack-out, summed. A true 3-mil contractor bag is $0.62-1.15 each depending on size and case count - the right bag for carrying out rather than a kitchen liner. A reusable tote is $0.89-0.99 basic or $1.99-5.00 for a heavier one. A few bags plus a sturdy tote lands in this band.', sufficientWhen: 'A contractor-bag case price divided per bag, plus one tote, confirm the band.' }, },
    { id: 'p_packout_tote', partOf: 'p_packout', pricedWith: 'p_packout', item: 'A reusable tote', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Outdoor store'], essential: true, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the trash bag for leave-no-trace pack-out line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
  ],

  rentalsGap: [
    { item: 'Officiant (if not a hired vendor)', qtyFlat: 1, note: 'someone legally empowered to solemnize + sign — confirm the jurisdiction accepts them' },
    { item: 'Witness(es)', qtyFlat: 2, note: 'only if your state requires 1–2 signatures; a hired vendor or guide can often serve' },
    { item: 'Cooler / insulated tote', qtyFlat: 1, note: 'keeps the champagne and picnic cold on a hike or drive to the site' },
  ],

  vendors: [
    { category: 'Elopement photographer', required: false, altToDIY: 'Friend with a camera or tripod + timer', when: 'T-75d', costRange: [1500, 6000], costUnit: 'flat' },
    { category: 'Officiant', required: false, altToDIY: 'Friend ordained online, or self-solemnize where legal', when: 'T-60d', costRange: [150, 600], costUnit: 'flat' },
    { standsDownWhen: { id: 'location', in: ['Courthouse', 'Private property / Airbnb'] }, category: 'Permit (park/site special-use)', required: false, altToDIY: 'Choose a courthouse or private property that needs no permit', when: 'T-60d', costRange: [50, 500], costUnit: 'flat' },
    { category: 'Hair / makeup', required: false, altToDIY: 'DIY at the lodging', when: 'T-30d', costRange: [150, 500], costUnit: 'flat' },
    { category: 'Florist', required: false, altToDIY: 'Grocery / farmers-market stems, self-arranged', when: 'T-14d', costRange: [40, 300], costUnit: 'flat' },
    { category: 'Adventure guide / driver (remote sites)', required: false, altToDIY: 'Self-drive + hike; photographer often guides', when: 'T-30d', costRange: [100, 500], costUnit: 'flat' },
  ],

  risks: [
    { id: 'r_license', target: 'none', trigger: 'Marriage license waiting period, witness requirement, or validity window not satisfied', severity: 'high', mitigation: 'Research the issuing county at 75 days out; appear in person at a week out (inside the validity window, past any waiting period); confirm witness count and that your officiant type is accepted.' },
    { standsDownWhen: { id: 'location', in: ['Courthouse', 'Private property / Airbnb'] }, id: 'r_permit', target: 'none', trigger: 'No permit (or denied) for a park/site that requires one', severity: 'high', mitigation: 'Apply at 2 months out; many parks cap permits and need 3–4+ weeks lead. Keep a no-permit fallback location (courthouse, private property) ready.' },
    { id: 'r_photographer', target: 'vendors-tab', trigger: 'Photographer unavailable or books out', severity: 'high', mitigation: 'Book at 75 days out — top elopement photographers fill months ahead. Hold a backup, and a tripod+timer plan as last resort.' },
    { standsDownWhen: { id: 'location', in: ['Courthouse'] }, id: 'r_weather', topic: 'weather', target: 'rain', trigger: 'Storm, road/trail closure, or wildfire smoke at an outdoor site', severity: 'med', mitigation: 'Build buffer days into travel; pick a flexible date; pre-scout an indoor/lower-elevation alternate; check forecast + park alerts the day before.' },
    { id: 'r_witness', target: 'vendors-tab', trigger: 'State requires witnesses and the couple is eloping alone', severity: 'med', mitigation: 'Confirm the witness rule early; arrange the officiant, photographer, guide, or a willing stranger to sign — or choose a self-solemnize state.' },
    { id: 'r_family', target: 'none', trigger: 'Family hurt by being excluded or surprised', severity: 'med', mitigation: 'Decide the tell-plan intentionally at 2 months out; consider a heartfelt note, a video call into the moment, or a small gathering after.' },
  ],

  contingencies: [
    { id: 'c_license', when: 'r_license', plan: 'If the waiting period cannot be met, marry legally at the home/courthouse first and hold the location ceremony as a symbolic one; or shift the date within the license validity window.' },
    { id: 'c_permit', when: 'r_permit', plan: 'Switch to the pre-held no-permit fallback (courthouse, private land, or a non-permit overlook just outside park boundaries); notify photographer/officiant of the new spot.' },
    { id: 'c_photographer', when: 'r_photographer', plan: 'Activate the backup shooter; if none, set up a tripod + interval timer and a phone, and ask the officiant or a witness to grab candids.' },
    { id: 'c_weather', when: 'r_weather', plan: 'Slide to a buffer day, drop to the lower-elevation/indoor alternate, or hold the vows under cover at the lodging and shoot portraits when the weather breaks.' },
  ],

  schedules: {
    preparation: [
    ],
    setup: [
      { when: 'T0 -5h', what: 'Collect the license, the rings and the flowers; put them in one bag you carry' },
      { when: 'T0 -4h', safeAhead: true, what: 'Confirm the officiant, the photographer and the restaurant' },
      { when: 'T0 -3h', what: 'Get dressed somewhere with good light and no rush' },
      { copyByAnswer: { '@noBar': 'Hair/makeup + dress at the lodging; load rings, license, vows, glasses, florals into the pack' }, when: 'T0 -2h', what: 'Hair/makeup + dress at the lodging; load rings, license, vows, champagne, glasses, florals into the pack' },
      { when: 'T0 -0:30', what: 'Arrive at the site, meet officiant + photographer, set the picnic/toast spot' },
    ],
    program: [
      { when: 'T0 +4h', what: 'Walk somewhere together — the part of the day that is just the two of you' },
      { when: 'T0 +5h', what: 'Send the photos to the people who could not be there' },
      { when: 'T0 +5m', what: 'Meet the officiant at the spot; hand over the license and rings' },
      { when: 'T0 +15m', what: 'The ceremony: vows, rings, pronouncement — witnesses sign' },
      { when: 'T0 +35m', what: 'Portraits while the light holds' },
      { when: 'T0 +1h', what: 'Call the people who need to hear it from you first' },
      { when: 'T0 +1:30', what: 'The meal you booked — this is the celebration' },
      { when: 'T0 +3h', what: 'Post the news if you’re posting it, and put the phone away' },
    ],
    cleanup: [
      { when: 'during', what: 'Keep the license, rings and phone somewhere secure and dry all day' },
      { when: 'T0 +0:30', what: 'Officiant + witnesses sign the license; photographer captures the signing; secure the document' },
      { when: 'T0 +6h', what: 'Leave-no-trace pack-out (bottles, florals, wrappers); mail/return the signed license to the clerk; send the announcement if telling family after' },
    ],
  },

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'synthesized',
    note: 'This playbook is weighted toward decisions, milestones, vendors, and risks rather than purchases, because an elopement\'s real difficulty is legal and logistical sequencing, not scale. Three claims drive the structure and reflect widely-published US norms: (1) marriage-license rules are set by the issuing state/county and vary materially — waiting periods commonly range 0–6 days, witness requirements are 0, 1, or 2 (some states permit self-solemnizing), and licenses often expire in ~90 days — so the license is modeled as a high risk obtained in person near the date; (2) most US national/state parks require a special-use permit to hold a ceremony, with fees commonly ~$50–$500 plus possible monitor and per-vehicle entrance fees and multi-week lead times; (3) a 750ml bottle of sparkling pours roughly 5–6 toast glasses, so one bottle covers the couple or a few witnesses and two covers ~10+. Cost ranges for photography, officiants, and permits are typical-market estimates. All figures are authored as established-consensus and labeled synthesized until a foreground verification pass attaches citations. No fabricated sources.',
    sources: [],
  },
};

export default elopement;
