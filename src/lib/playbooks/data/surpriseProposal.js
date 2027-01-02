// Surprise Proposal — Event OS host playbook (data only).
//
// Planning the MOMENT one partner proposes to the other. This is not a catered
// party — it is logistics + secrecy + an irreplaceable moment. The weight is in
// DECISIONS (public vs private, who-knows, hidden photographer, celebration
// style), MILESTONES (ring lead-time, scout the spot, lock the photographer,
// the cover story), VENDORS (the hidden photographer is the #1 service — you
// cannot re-shoot a real "yes"), and RISKS (the biggest is the surprise
// LEAKING). Purchases are intentionally minimal — décor, not catering.
//
// recordKind:'client' — the planner is helping the PROPOSER, not the couple at
// large; the partner being proposed to must never see this. Quantities are
// proposal-planning rules of thumb (see `knowledge`), authored honestly and
// labeled `synthesized` until verified. ESM default export.

const surpriseProposal = {
  type: 'Surprise Proposal',
  // The meatless main when any guest is vegan, declared free of every animal product.
  vegMainVegan: 'Roasted vegetable & chickpea platter with herbed couscous',
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  solveFamily: 'proposal',
  family: 'host_driven',
  recordKind: 'client',
  version: '1.0.0',
  meta: {
    summary: 'Planning the moment one partner proposes to the other. The product is a single irreplaceable moment — a meaningful location, the right light, a hidden photographer to capture it, and a celebration after the "yes". The whole job is logistics + secrecy: the ring has real lead time, the spot has to be scouted, the people have to be coordinated, and above all the surprise cannot leak. Catering is almost nothing; the moment is everything.',
    typicalGuests: { low: 1, default: 2, high: 30 },
    typicalDurationHours: 4,
    leadTimeDays: 45,
    hostDifficulty: 'hard',
    perGuestCost: { low: 0, high: 80, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'They say yes — everything before and after that is setup and celebration.',
    'The photographer captures the real face, the real tears, the real thing.',
    'The ring goes on and nobody says anything for a few seconds.',
    { base: 'The celebration after — calling family, the champagne, the first dinner as engaged.', copyByAnswer: { '@noBar': 'The celebration after — calling family, the first dinner as engaged.' } },
  ],

  decisions: [
    { id: 'public_private', label: 'Public moment or private/intimate?', options: ['Private (just the two of you)', 'Public with a hidden audience', 'Family + friends gathered after', 'Destination / trip proposal'], default: 'Private (just the two of you)', when: 'T-40d', blocks: ['location', 'permit', 'decor', 'celebration'], weight: 'high', reversibility: 'costly', emotionalWeight: 'high', difmCapable: 'needs-host', deliversHeartMoment: true, priorityBasis: { rationale: 'This is the shape of the moment itself, a public spectacle or just the two of you, and what your partner remembers forever; protect it above logistics.', tier: 'reasoned' }, why: 'The biggest fork: public or destination means permits, crowd control, travel, and more secret-keepers; private is more controllable and easier to keep secret.' },
    { id: 'who_knows', noteOnly: true, label: 'Who is in on it? (secret-keepers)', options: ['Nobody — solo', 'Photographer only', '2-3 trusted people', "Both families coordinated"], default: '2-3 trusted people', when: 'T-40d', blocks: ['celebration', 'ring'], weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'Every extra person is another leak risk, and once someone knows you can\'t take it back; only the proposer can make this call.', tier: 'reasoned' }, why: 'Every extra person is another way the surprise leaks. Keep the circle small and loop in only people doing a job (ring size, the cover story, the reveal).' },
    { id: 'photographer_hidden', label: 'Photographer hidden or known to your partner?', options: ['Hidden (true surprise)', 'Posing as a "free mini-shoot"', 'Known — partner expects photos'], default: 'Hidden (true surprise)', defaultWhy: 'Hidden is the default: the reaction you want only exists if your partner doesn\'t know the camera is there. Change it if your partner wouldn\'t want to be photographed unaware, or you need a reason to get them dressed and in place; a free mini-shoot is the cover for that.', when: 'T-30d', blocks: ['photographer'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'med', difmCapable: 'can-derive', priorityBasis: { rationale: 'Capturing the real reaction requires your partner not to know — hidden is the safe default for a true surprise, so the app can propose it.', tier: 'reasoned' }, why: 'The real reaction only happens if your partner doesn\'t know, so photographers often pose as strangers or offer a "free social-content mini-shoot" to explain the dressed-up setup.' },
    { id: 'ring_path', label: 'Ring: in-stock, custom, or family ring?', options: ['In-stock / quick', 'Custom (longer lead time)', 'Family heirloom (resize)', 'Propose first, ring later'], default: 'In-stock / quick', when: 'T-45d', blocks: ['ring'], weight: 'high', reversibility: 'costly', emotionalWeight: 'high', difmCapable: 'needs-host', priorityBasis: { rationale: 'The ring is deeply personal and sets the timeline (custom runs weeks): the one thing that can move the date, so the proposer owns it.', tier: 'reasoned' }, why: 'Sets the timeline: custom rings commonly run 4-6 weeks and heirloom resizing takes time too, so a late start on the ring can blow the date.' },
    { id: 'celebration_style', ask: 'Dinner just the two of you, or family waiting nearby?', label: 'Celebration after the "yes"', options: ['Just the two of you (dinner reservation)', 'Surprise reveal with family/friends', 'Champagne toast on-site', 'Save the big party for later'], default: 'Surprise reveal with family/friends', when: 'T-21d', blocks: ['celebration'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'The moment is over in sixty seconds; who\'s there for the celebration after keeps the night from deflating.', tier: 'reasoned' }, why: 'The moment is over in 60 seconds, so plan what\'s next: a nearby dinner reservation or a family-and-friends reveal turns it into an evening.' },
    { id: 'drinks', drinksCall: true, ask: 'Will the adults be drinking?', label: 'Drinks', options: ['You provide the drinks', 'No alcohol'], default: 'You provide the drinks', when: 'T-7d', blocks: ['beverage_purchases'], weight: 'low', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Only you know whether the people coming drink, and it is a cheap call to change.', tier: 'reasoned' }, why: 'It decides what goes on the drinks list.' },
  ],

  milestones: [
    { id: 'pr_ring_size', name: 'Get ring size + style (ask partner\'s circle)', offsetDays: 45, owner: 'host', category: 'planning', risk: { ifDelayed: 'Ring ordered wrong size; resize delays pickup', severity: 'high' } },
    { id: 'pr_ring_order', name: 'Finance + order the ring', offsetDays: 42, owner: 'host', dependsOn: ['pr_ring_size'], category: 'planning', risk: { ifDelayed: 'Ring not ready by the date — the one thing that can move the proposal', severity: 'high' } },
    { id: 'pr_location', name: 'Choose the meaningful location + time of day', facts: ['venue-set'], offsetDays: 35, owner: 'host', category: 'planning', risk: { ifDelayed: 'Best light/low-crowd window missed; no time to scout', severity: 'med' } },
    { id: 'pr_photographer', name: 'Book the hidden photographer/videographer', offsetDays: 30, owner: 'host', dependsOn: ['pr_location'], category: 'vendor', risk: { ifDelayed: 'No one to capture the moment — it can never be re-shot', severity: 'high' } },
    { id: 'pr_permit', name: 'Check permits if public (photo + décor)', offsetDays: 25, owner: 'host', dependsOn: ['pr_location'], category: 'logistics', risk: { ifDelayed: 'Setup shut down by park/venue on the day', severity: 'med' } },
    { id: 'pr_coverstory', name: 'Build + lock the cover story (with partner\'s people)', offsetDays: 21, owner: 'host', dependsOn: ['pr_location'], category: 'planning', risk: { ifDelayed: 'Partner suspicious or won\'t be dressed/in the right place', severity: 'high' } },
    { id: 'pr_celebration', name: 'Set the celebration (reservation / family reveal)', offsetDays: 14, owner: 'host', dependsOn: ['pr_coverstory'], category: 'planning', risk: { ifDelayed: 'No reservation; family can\'t make it; night deflates', severity: 'med' } },
    { id: 'pr_scout', name: 'Scout the spot + walk it with the photographer', offsetDays: 7, owner: 'host', dependsOn: ['pr_photographer'], category: 'logistics', risk: { ifDelayed: 'Bad positioning; surprised by crowds/gates/closures', severity: 'med' } },
    { id: 'pr_ringpickup', name: 'Pick up the ring; confirm fit + insurance', offsetDays: 5, owner: 'host', dependsOn: ['pr_ring_order'], category: 'planning', risk: { ifDelayed: 'No ring in hand for the date', severity: 'high' } },
    { id: 'pr_decor', name: 'Gather décor (flowers, LED candles, sign); brief ring-bearer', offsetDays: 2, owner: 'host', dependsOn: ['pr_celebration'], category: 'setup', risk: { ifDelayed: 'No décor; helper not briefed', severity: 'low' } },
    { id: 'pr_backup', name: 'Confirm forecast + backup location/time', offsetDays: 1, owner: 'host', dependsOn: ['pr_scout'], category: 'logistics', risk: { ifDelayed: 'Rain/crowds with no fallback', severity: 'med' } },
    { id: 'event', name: 'The proposal', offsetDays: 0, owner: 'host', dependsOn: ['pr_ringpickup', 'pr_decor', 'pr_backup'], category: 'event', risk: null },
  ],

  tasks: [
    { id: 't_ringsize', target: 'none', facts: [], milestoneId: 'pr_ring_size', phase: 'planning', label: 'Discreetly get ring size — borrow a ring off the right finger, or ask a sibling/best friend; size up if unsure', when: 'T-45d' },
    { id: 't_finance', target: 'vendor-docs', facts: [], milestoneId: 'pr_ring_order', phase: 'planning', label: 'Set ring budget + financing; factor tax + insurance; order (custom 4-6 wk)', when: 'T-42d' },
    { id: 't_location', target: 'none', facts: [], milestoneId: 'pr_location', phase: 'planning', label: 'Pick a spot that means something to you both; choose golden hour (sunset/sunrise) on a low-crowd weekday', when: 'T-35d' },
    { id: 't_book_photog', target: 'vendors', facts: [], milestoneId: 'pr_photographer', phase: 'vendor', label: 'Book a proposal photographer (3-8 wk out); share the spot, the timing, and the cover story', when: 'T-30d' },
    { id: 't_permit', target: 'place-rules', facts: [], milestoneId: 'pr_permit', phase: 'logistics', label: 'Call the park/venue office — props/flowers/candles/signs and even photography often need a permit; ask about open flame (use LED)', when: 'T-25d' },
    { id: 't_cover', target: 'none', facts: [], milestoneId: 'pr_coverstory', phase: 'planning', label: 'Write a simple, believable reason to be there + dressed up ("free mini-shoot", reservation, friend\'s thing); rehearse it', when: 'T-21d' },
    // Split in two (owner, 11/21/2026), like Reunion's food step: the call
    // clears on the pick, and the work is its own step on the same milestone
    // and due date, open until ticked.
    { id: 't_celebration', target: 'call:celebration_style', facts: ['calls-answered'], answeredBy: ['celebration_style'], milestoneId: 'pr_celebration', phase: 'planning', label: 'Decide how you celebrate after the yes', when: 'T-14d' },
    { id: 't_celebration_book', target: 'vendors', facts: [], milestoneId: 'pr_celebration', phase: 'planning', label: 'Book the dinner reservation and/or stage family + friends at a nearby spot for the post-yes reveal', when: 'T-14d' },
    { id: 't_scout', target: 'parking', facts: [], milestoneId: 'pr_scout', phase: 'logistics', label: 'Walk the spot with the photographer; mark where partner stands/faces, where the photographer hides, gates/parking/closing times', when: 'T-7d' },
    { id: 't_pickup', target: 'vendor-docs', facts: [], milestoneId: 'pr_ringpickup', phase: 'planning', label: 'Pick up the ring; verify fit; add it to insurance/rider; have a secure pocket plan for the day', when: 'T-5d' },
    { id: 't_decor', target: 'list', facts: [], milestoneId: 'pr_decor', phase: 'setup', label: 'Buy flowers + LED candles + a "Marry Me" sign; brief the ring-bearer / helper on exact cue + handoff', when: 'T-2d' },
    { id: 't_backup', protects: 'weather', target: 'weather', facts: [], milestoneId: 'pr_backup', phase: 'logistics', label: 'Check the forecast; confirm a Plan B location/time you are equally happy with; brief everyone on the trigger to switch', when: 'T-1d' },
    { id: 't_moment', daySlot: 'during', target: 'day', facts: [], milestoneId: 'event', phase: 'logistics', label: 'Ring in pocket; arrive early; photographer in position; deliver the cover story; pause, turn, ask', when: 'T0' },
    { id: 't_reveal', copyByAnswer: { '@noBar': 'After the yes: a toast, photographer joins for portraits, then the dinner / family reveal' }, target: 'day', facts: [], milestoneId: 'event', phase: 'logistics', label: 'After the yes: champagne toast, photographer joins for portraits, then the dinner / family reveal', when: 'T0 +0:30' },
  ],

  purchases: [
    { id: 'p_flowers', item: 'Flowers / bouquet', category: 'decor', qtyFlat: 1, unit: 'bouquet', where: ['Florist', 'Grocery', 'Trader Joe\'s'], unitCostRange: [20, 80], essential: false, buyAt: 'T-1d', note: 'Doubles as a prop and a cover ("just picked these up"). Fresh same-day.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['traderjoes-flowers-2026', 'paperlust-centerpieces-2026'], lastVerified: '2026-08-16', claim: 'Per bouquet 2026: supermarket bouquets run $3.99-19.99 (basic bunches $3.99-4.99, roses and tulips $6.99-9.99, specialty $8.99-12.99), and a supermarket rose bouquet is $12-20 against $40-100 for the same from a traditional florist. A separate florals guide puts DIY simple arrangements at $20-50 and florist standard at $75-150. A $20-80 bouquet spans a good supermarket bunch through a small florist arrangement.', sufficientWhen: 'A current supermarket bouquet price and one florist quote for a hand-tied bouquet confirm the band.' } },
    { id: 'p_candles', item: 'LED / battery candles + lanterns', category: 'decor', qtyFlat: 12, unit: 'candles', where: ['Amazon', 'Target', 'Party store'], unitCostRange: [1, 9], essential: false, buyAt: 'T-3d', note: 'Many parks/venues ban open flame — LED reads the same on camera and won\'t get the setup shut down.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['ledcandles-thermometer-2026', 'ledcandles-walmart-2026'], lastVerified: '2026-08-18', claim: 'Flameless LED candles span two real formats: tea-light multipacks $1.25-2/unit (Walmart), and pillar-style/moving-flame multipacks $3.75-8.66/unit (commodity tier, two publishers). Band widened 2026-08-18 to $1-9 to cover both — the middle of the range depends on which format is chosen. Lanterns are not priced in this citation.', sufficientWhen: 'A lantern price added closes the remaining gap in this bundled item name.' } },
    { id: 'p_sign', item: '"Marry Me" sign / marquee letters', category: 'decor', qtyFlat: 1, unit: 'sign', where: ['Etsy', 'Amazon', 'Party store'], unitCostRange: [15, 60], essential: false, buyAt: 'T-3d', note: 'A sign carries the moment without words and reads instantly in photos.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['marquee-letters-2026', 'signage-print-2026', 'banner-retail-2026'], lastVerified: '2026-08-18', claim: 'A proposal sign, and the band prices A sign rather than a letter set. A printed 18x24in foam board is $15-30 and a party-store banner $1.25. Marquee letters are priced per letter and blow past this band: $25.29 each to buy in foam or $59-60 each to rent, so a seven-character marry me is about $177 to buy or $413-420 to rent. This row is grounded on the printed-sign option; choosing marquee letters is a different order of cost and the band does not cover it.', sufficientWhen: 'A printed-sign quote against a seven-letter marquee quote confirms which option this band prices.' }, },
    { id: 'p_petals', item: 'Real rose petals / faux-petal alternative', category: 'decor', qtyFlat: 1, unit: 'bag', where: ['Florist', 'Amazon'], unitCostRange: [8, 20], essential: false, buyAt: 'T-1d', note: 'Check the rules: many parks ban confetti/glitter/faux petals; some allow real petals only.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['rosepetals-garden-2026', 'rosepetals-flyboy-2026'], lastVerified: '2026-08-18', claim: 'Petals by the bag, and the band covers both options this row names. Real freeze-dried petals are $8.95 for a one-cup sample and $22.95 for 5 cups - the seller\'s own guide suggests half to one cup a guest, so a proposal-scale scatter is a few cups. Faux silk petals are far cheaper per petal at $17.99-24.99 per 1,000. A small real bag or one faux value pack lands in this band; a wedding-scale 30-cup order at $86.95 is a different quantity entirely.', sufficientWhen: 'One small real-petal bag price and one 1,000-count faux pack confirm both options.' }, },
    { id: 'p_ringbox', item: 'Ring box (slim / pocket-friendly)', category: 'logistics', qtyFlat: 1, unit: 'box', where: ['Jeweler', 'Amazon'], unitCostRange: [10, 30], essential: true, buyAt: 'T-3d', note: 'Commonly overlooked: a bulky box prints through a pocket and tips off the surprise — a slim box hides better.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['proposal-items-2026', 'weddingstationery-2026'], lastVerified: '2026-08-18', claim: 'A slim pocket proposal box. Specialist sellers list super-slim models at $12.99, a discreet slim black at $15.99 and a slim pocket gray at $17.99 - all priced each, all inside this band. The point of the product is concealment, so the slim tier is the right one; a traditional hinged presentation box is a different item.', sufficientWhen: 'Two current slim-box prices confirm the band directly.' }, },
    { id: 'p_champagne', copyByAnswer: { item: { '@noBar': 'Sparkling drink without alcohol for the toast' } }, item: 'Champagne / sparkling wine for the toast', category: 'beverage', qtyPerGuest: 1, unit: 'glass', where: ['Liquor store', 'Grocery'], unitCostRange: [3, 10], essential: false, buyAt: 'T-1d', note: 'The first toast after the yes. Scale to whoever is gathered after. No alcohol in many public parks — toast at the celebration instead.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['costhelper-champagne-2026', 'sparklingwine-band-2026', 'disposables-bulk-2026', 'disposables-partyqty-2026'], lastVerified: '2026-08-16', claim: 'A sum of two families: sparkling wine $15-25 a bottle (budget near $5) plus disposable cups at roughly 6 cents each in bulk packs and $0.25-0.40 at a grocery store. Cited to both registries; the summed band is low-confidence by construction.', sufficientWhen: 'Current shelf prices for one sparkling bottle and one cup pack at the same store, summed, confirm the band.' } },
    { id: 'p_champagne_cups', partOf: 'p_champagne', pricedWith: 'p_champagne', item: 'Cups for the toast', vessel: true, category: 'beverage', qtyPerGuest: 1, unit: 'glass', where: ['Liquor store', 'Grocery'], essential: false, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the champagne / sparkling wine for the toast line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_keepsake', item: 'Keepsake (note, vows, small gift)', category: 'decor', qtyFlat: 1, unit: 'item', where: ['Stationery', 'Home'], unitCostRange: [0, 30], essential: false, buyAt: 'T-3d', note: 'Optional — a handwritten note or first-night keepsake for the partner.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' } },
  ],

  rentalsGap: [
    { item: 'Standing marquee "Marry Me" letters', qtyFlat: 1, note: 'Rent vs buy for a big public reveal; needs setup time + (often) a permit.' },
    { item: 'Picnic / styled setup (blanket, low table, cushions)', qtyFlat: 1, note: 'For a styled picnic proposal; a stylist or rental kit, not owned gear.' },
    { item: 'Portable battery / lantern power', qtyFlat: 1, note: 'If a musician or lit sign needs power and the spot has none.' },
  ],

  vendors: [
    { category: 'Proposal photographer (hidden)', required: true, altToDIY: 'Hide a friend with a good phone/camera — but you only get one real take', when: 'T-30d', costRange: [250, 800], costUnit: 'flat' },
    { category: 'Videographer', required: false, altToDIY: 'Second hidden phone on a small tripod', when: 'T-30d', costRange: [300, 900], costUnit: 'flat' },
    { category: 'Jeweler (ring + resize + insurance)', required: true, altToDIY: 'Family heirloom — still needs sizing + appraisal', when: 'T-42d', costRange: [1500, 8000], costUnit: 'flat' },
    { category: 'Proposal planner / stylist', required: false, altToDIY: 'DIY the décor + coordination yourself', when: 'T-30d', costRange: [500, 3000], costUnit: 'flat' },
    { category: 'Florist', required: false, altToDIY: 'Grocery-store bouquet', when: 'T-7d', costRange: [40, 200], costUnit: 'flat' },
    { category: 'Restaurant (private table / room)', required: false, altToDIY: 'Cook at home / picnic', when: 'T-14d', costRange: [80, 400], costUnit: 'flat' },
    { category: 'Musician (live serenade)', required: false, altToDIY: 'A playlist on a portable speaker', when: 'T-21d', costRange: [150, 600], costUnit: 'flat' },
  ],

  risks: [
    { id: 'r_leak', target: 'none', trigger: 'The surprise leaks (someone talks, partner gets suspicious, plans visible on a shared device/calendar)', severity: 'high', mitigation: 'Keep the circle to 2-3 people doing a job; use a private device/incognito; vague cover-story language in texts; loop people in late and only as needed.' },
    { id: 'r_ring', target: 'seating', trigger: 'Ring not ready / wrong size by the date', severity: 'high', mitigation: 'Confirm size early (ask the circle); order at 6 weeks out; custom runs 4-6 wk; pick up at 5 days out and verify fit; size up if unsure (easier to size down).' },
    { id: 'r_nophoto', topic: 'vendor-no-show', target: 'vendors-tab', trigger: 'No one captures the moment (photographer cancels / no-shows / mis-positioned)', severity: 'high', mitigation: 'Book early, confirm 48h out, scout positioning together at a week out; have a backup shooter or a pre-set hidden phone on a tripod. You cannot re-shoot a real "yes".' },
    { id: 'r_weather', topic: 'weather', target: 'rain', trigger: 'Rain / extreme weather or a crowded "secret" spot', severity: 'med', mitigation: 'Confirm forecast the day before; pre-pick a Plan B location/time you love equally; choose a low-crowd weekday window; have an indoor fallback.' },
    { id: 'r_permit', target: 'none', trigger: 'Park/venue blocks the setup (props, flowers, candles, sign — or even photography — need a permit)', severity: 'med', mitigation: 'Call the office at 25 days out; get the permit; use LED not open flame; bring a no-setup fallback (handheld sign + bouquet) that needs no permit.' },
    { id: 'r_coverstory', target: 'none', trigger: 'Cover story falls apart — partner won\'t come, is underdressed, or is in a bad mood', severity: 'med', mitigation: 'Keep it simple, low-pressure, slightly exciting; rehearse it; recruit the partner\'s person to nudge timing/outfit; keep the date flexible if it goes sideways.' },
    { id: 'r_logistics', target: 'none', trigger: 'Gates locked, lot closed, ring-bearer misses the cue, ring falls out of pocket', severity: 'low', mitigation: 'Scout closing/parking times at a week out; brief the helper on the exact cue + handoff; slim secure ring box; arrive early.' },
  ],

  contingencies: [
    { id: 'c_leak', when: 'r_leak', plan: 'If suspicion rises, lean into a decoy plan (a normal date night) and move the real proposal; never confirm or deny — let the surprise survive.' },
    { id: 'c_nophoto', when: 'r_nophoto', plan: 'Activate the backup shooter or pre-positioned hidden phone; if all else fails, do a tasteful immediate re-enactment for portraits while the emotion is still real.' },
    { id: 'c_weather', when: 'r_weather', plan: 'Switch to the pre-chosen Plan B (covered/indoor spot or a new time); notify the photographer + any helpers via the agreed trigger message.' },
    { id: 'c_permit', when: 'r_permit', plan: 'Drop the staged décor; go handheld (bouquet + a sign you hold); a lone photographer usually needs no permit — the moment still lands.' },
  ],

  schedules: {
    preparation: [
    ],
    setup: [
      { when: 'T0 -5h', what: 'Ring on your person; check the setting once more in today’s weather' },
      { when: 'T0 -4h', safeAhead: true, what: 'Confirm the photographer’s position and the signal' },
      { when: 'T0 -3h', what: 'Get where you need to be early — traffic is the thing that ruins these' },
      { when: 'T0 -2h', what: 'Photographer + helpers arrive; stage any décor (sign, LED candles, petals) discreetly' },
      { when: 'T0 -0:30', what: 'Photographer takes hidden position; ring in the slim box in a secure pocket; cover story in motion' },
    ],
    program: [
      { when: 'T0 +5m', what: 'Arrive at the spot; the photographer is already in position' },
      { when: 'T0 +10m', what: 'The moment' },
      { when: 'T0 +20m', what: 'Photos, while you’re both still shaking' },
      { when: 'T0 +45m', what: 'The calls — whoever has to hear it from you first' },
      { when: 'T0 +1:30', what: 'The celebration you booked' },
      { when: 'T0 +3h', what: 'Post it if you’re posting it, then put the phones away' },
    ],
    cleanup: [
      { when: 'during', what: 'Keep the ring on your person the whole time — never in a bag, a coat or someone else’s pocket' },
      { when: 'T0 +0:15', what: 'Pack down décor immediately (especially in a permitted public spot); collect candles/sign/petals' },
      { copyByAnswer: { '@noBar': 'Toast + portraits, then move to dinner / the family + friends reveal' }, when: 'T0 +0:30', what: 'Champagne toast + portraits, then move to dinner / the family + friends reveal' },
    ],
  },

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'synthesized',
    note: 'This playbook reflects widely-published proposal-planning practice: get the ring size early via the partner\'s circle and order ~6 weeks out (custom rings commonly 4-6 weeks); book a proposal photographer roughly 3-8 weeks ahead and scout the location together so they can stay hidden; choose a meaningful spot at golden hour (sunset/sunrise) on a low-crowd weekday; keep the secret circle to 2-3 people doing real jobs; build a simple, believable cover story so the partner shows up dressed and unsuspecting; check that public parks/venues permit props, flowers, candles, and signs (open flame is often banned — LED reads the same on camera) and that even photography can require a permit; and plan the celebration after the yes (a nearby dinner reservation, a champagne toast, and/or a family-and-friends reveal). Cost ranges (ring, photographer, planner) are illustrative US figures and vary widely. Authored as established-consensus / trade-heuristic and labeled synthesized until a foreground verification pass attaches citations. No fabricated sources.',
    sources: [],
  },
};

export default surpriseProposal;
