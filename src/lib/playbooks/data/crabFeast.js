// Crab Feast — Event OS host playbook (data only).
//
// The Maryland / DMV (DC–Maryland–Virginia) crab feast: a long, messy
// summer afternoon around newspaper- or brown-paper-covered tables piled
// with STEAMED blue crabs heavily dusted with Old Bay (or J.O.) seasoning.
// Marylanders STEAM their crabs — over water, apple-cider vinegar, and beer
// in a big rack pot — they do not boil them, and the seasoning is the
// identity of the table. Crabs are bought live by the dozen or the bushel
// and by SIZE (mediums, larges, jumbos) from a crab house or seafood
// market. Everyone gets a wooden mallet and a crab knife, a roll of paper
// towels, and dishes of melted butter and vinegar; the classic sides are
// corn on the cob, steamed shrimp, hush puppies, coleslaw, and potato
// salad, washed down with cold beer (Natty Boh is the local can), soda,
// water, and a lot of ice. Then a real cleanup of shell and paper.
// Quantities are grounded in widely-recognized Maryland crab-feast norms
// (see `knowledge`), authored honestly and labeled `synthesized` until a
// foreground verification pass attaches citations. ESM default export.

import { ALLERGY_OPTIONS } from '../../dietOptions';
import { CRAB_SERVING_GUIDE } from '../../crabServing.js';
import { PUT_FOOD_AWAY, putAwayStep, PUT_AWAY_AT } from '../sharedSafety';

const crabFeast = {
  type: 'Crab Feast',
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  vegMain: 'Grilled corn, veggie and Old Bay potato skewers',
  // The meatless main when any guest is vegan, declared free of every animal product.
  vegMainVegan: 'Old Bay potato, corn & veggie skewers, grilled with olive oil',
  solveFamily: 'home_gathering',
  family: 'home_hosted',
  recordKind: 'event',
  version: '1.0.0',
  meta: {
    summary: 'A Maryland crab feast — steamed blue crabs dumped hot on a newspaper-covered table, dusted heavy with Old Bay, picked apart with mallets and crab knives over a long, loud summer afternoon. Corn on the cob, steamed shrimp, hush puppies, slaw and potato salad on the side; cold beer, soda, water and a cooler of ice. Marylanders steam their crabs (not boil) and the seasoning is the whole point. The playbook front-loads the one decision that sets everything — steam-them-yourself or order-them-steamed for pickup — then gets the crab count, the pot, the table, and the cleanup right.',
    typicalGuests: { low: 10, default: 18, high: 30 },
    typicalDurationHours: 4,
    leadTimeDays: 10,
    hostDifficulty: 'moderate',
    perGuestCost: { low: 25, high: 75, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'The first hot bushel hits the table and everyone grabs a mallet.',
    'Someone cracks a jumbo and it\'s perfect — the whole table reacts.',
    'The Old Bay smell and the cold Natty Boh and everybody is right here.',
    'The table is a mess of shells and paper and nobody wants it to end.',
    'A first-timer picks their first crab and looks up like they understand now.',
  ],

  // ─── Decision priority tier (DECISION_SCHEMA_SPEC §4.A / §6) ──────────────────
  // Four NULLABLE fields per decision. Absent = "not modelled" and MUST NOT change
  // behavior (the decision scorer treats absent as neutral). Allowed values:
  //   weight:          'low' | 'med' | 'high'          — how consequential the pick is
  //   reversibility:   'reversible' | 'costly' | 'locked' — cost to change after committing
  //   emotionalWeight: 'low' | 'med' | 'high'          — emotional stakes for the host/guests
  //   difmCapable:     'can-derive' | 'needs-host'      — can the app ground a safe default,
  //                                                       or must it ask the host?
  // Rationale for the crab-feast values:
  //   dietary         — allergy safety is the ER-risk gate; a guest sidelined by an unasked
  //                     allergy is an emotional failure; only the guests can answer.
  //   steam_vs_order / crab_size — a pre-order by size + a pickup slot COMMIT (costly to
  //                     change late); the price/effort call is real, so needs-host.
  //   where_buy       — sourcing is changeable up until the order (reversible), but the
  //                     right local pick needs the host to call and compare same-day prices.
  //   sides / drinks  — cheap, late, swappable; the classic default is safe (can-derive).
  //
  // ─── priorityBasis: the PROVENANCE of the importance axis (DECISION_SCHEMA_SPEC §4.A) ──
  // `weight`/`reversibility`/`emotionalWeight` STEER the host's board — so, unlike a raw
  // fact, an editorial judgment must state WHY at least as honestly as a crab price does.
  // `weight` is not empirical, so its honest grounding is a stated RATIONALE, not a source.
  // That same one-line rationale is what a concurrent surface shows the host ("show your
  // work"). Shape:
  //   priorityBasis: {
  //     rationale: string,   // REQUIRED — one line, host-readable, the defensible "why"
  //     tier: 'reasoned' | 'researched' | 'synthesized',  // default 'reasoned'
  //     sources?: string[],  // ONLY for tier:'researched' — real dated sources
  //   }
  // Most values are tier:'reasoned' — a defensible norm with a stated why. 'researched'
  // is reserved for a rationale backed by real `sources`. Every priority-bearing decision
  // below carries one; the gap-detector flags an authored weight with no rationale
  // (PRIORITY_UNSOURCED), not just a missing weight.
  decisions: [
    // THE GATE. A crab feast is the one event type where the allergen IS the menu —
    // this playbook's own risk card (r_seafood, below) rates a shellfish allergy
    // severity:'high' and its mitigation literally opens with "Ask ahead."
    //
    // But crabFeast had no dietary decision at all, and blockingDecision()
    // (playbooks/index.js:463) only gates food purchases when the playbook DECLARES
    // one. So the app warned about the allergy in a risk sheet the host could dismiss,
    // and then happily let them order 21 dozen crabs before a single guest had been
    // asked. dinnerParty.js has carried this gate for exactly this reason:
    // "one unflagged severe allergy can send a guest to the ER."
    //
    // Declaring it here is the whole fix — the engine already knows what to do with it,
    // and the invite now asks the guests outright (InviteV2: "Shellfish allergy?").
    // noCostEffect: collecting an allergy changes the PLATE, not the price ladder —
    // the separate non-shellfish plate is a mitigation the risk card owns, and there
    // is no researched factor for it. The contract's sanctioned marker for "this
    // decision does not drive the cost model" is the honest answer; inventing a cost
    // factor to satisfy a test would be fabricating data.
    { id: 'allergies', ask: 'Does anyone have a shellfish or other food allergy?', label: 'Allergies', decisionType: 'multi', timingCategory: 'dietary_collection', options: [...ALLERGY_OPTIONS], default: null, when: 'T-10d', blocks: ['food'], noCostEffect: true, weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'An allergy is an ER risk and has to be known before the crabs are ordered.', tier: 'reasoned' }, why: 'The whole menu is shellfish. A guest with an allergy needs a separate plate kept away from the crab steam and tools, and you need to know before you order the crabs; your invite asks every guest.' },
    { id: 'dietary', ask: 'Any vegetarians or diets to cook around, besides the crab?', label: 'Diets and preferences', decisionType: 'multi', timingCategory: 'dietary_collection', options: ['Vegetarian', 'Vegan', 'Dairy-free', 'Halal', 'Kosher', 'Alcohol-free'], default: null, when: 'T-10d', blocks: ['food'], noCostEffect: true, weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'A guest who skips the crab by choice still needs a plate; ask before the crabs are ordered.', tier: 'reasoned' }, why: 'Guests who do not eat crab for a reason of diet, not allergy, still need something on the table. Ask with the invite so there is a plate for them.' },
    // THE FEAST'S OWN FOOD CALL (audit 2 lane A P1-5, lane C P0-7). `foodCall`
    // makes this the hero's food ask in place of the generic cook / cater /
    // potluck trio, which proposed "A caterer handles it" over a run of show
    // that picks up from the crab house. `fromSourcing` reads an answer the
    // generic trio already recorded as this call's, so the steps follow it.
    { id: 'steam_vs_order', foodCall: true, fromSourcing: { 'host cooks': 'Steam them myself', caterer: 'Order steamed for pickup' }, label: 'Steam them yourself or order them steamed (pickup)?', weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'This sets the pot, pickup slot, budget, and the afternoon\'s workload, and it\'s costly to reverse late.', tier: 'reasoned' }, options: ['Steam them myself', 'Order steamed for pickup', 'Buy live, steam in batches'], default: 'Order steamed for pickup', when: 'T-7d', blocks: ['food', 'logistics', 'rental'], costFactors: { 'Steam them myself': 0.85, 'Buy live, steam in batches': 0.85 }, costFactorProvenance: { tier: 'synthesized', confidence: 'medium', verificationStatus: 'synthesized', note: 'Heuristic: DIY steaming saves ~15% vs crab-house pickup (propane/pot offset by no steaming markup). Needs verification against crab-house vs live-buy price spread.', claim: 'DIY steaming saves ~15% vs crab-house pickup after accounting for propane and pot cost', sufficientWhen: '≥2 crab-house vs live-buy price quotes in the DMV market agree within 15% on the total cost-per-dozen spread' }, affects: ['p_crabs'], why: 'The biggest lever: a crab house steams and seasons them so you pick up hot bushels, easiest for a crowd. Steaming yourself is cheaper and the real tradition, but needs a big rack pot, propane burner, and someone minding it; either way Marylanders steam, never boil.' },
    { id: 'crab_size', ask: 'Mediums to stretch it, large males, or jumbos?', label: 'Crab size', weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Size sets the count and the bill, and it locks once the order is placed.', tier: 'reasoned' }, options: ['Mediums ($32–75/dz)', 'Large Females ($52–75/dz)', 'Large Males ($72–98/dz)', 'Extra Large Males ($109–150/dz)', 'Jumbo Males ($149–188/dz)'], default: 'Large Males ($72–98/dz)', when: 'T-7d', blocks: ['food'], costFactors: { 'Mediums ($32–75/dz)': 0.55, 'Large Females ($52–75/dz)': 0.75, 'Extra Large Males ($109–150/dz)': 1.55, 'Jumbo Males ($149–188/dz)': 2.0 }, ladderKeys: { 'Mediums ($32–75/dz)': 'medium', 'Large Females ($52–75/dz)': 'largeFemale', 'Large Males ($72–98/dz)': 'largeMale', 'Extra Large Males ($109–150/dz)': 'xlMale', 'Jumbo Males ($149–188/dz)': 'jumboMale' }, costFactorProvenance: { tier: 'researched', confidence: 'high', verificationStatus: 'researched', sources: ['dmv-crab-2026'], note: "Large Male per-dozen range across 4 DMV sources July 2026: $72–98. Cost factor ratios use market midpoint (~$85/dz Large Male as 1.0). Medium: $32–75 across sources, ratio ~0.55 — See exception below. Large Female: $52–75, ratio ~0.75. XL Male: $109–150, ratio ~1.55. Jumbo Male: $149–188, ratio ~2.0. Price labels show market range, not a single vendor price. Medium exception (documented 2026-08-01, Phase 5C.1): three of the four ratios reproduce from the stated midpoint method (Large Female 0.747→0.75; XL 1.524→1.55; Jumbo 1.982→2.0) and are also within ~3 points of the single-vendor priceLadder ratio. Medium does not: midpoint yields 0.629 and the Captain's White priceLadder yields 0.444 ($32/$72). Medium is the one size where the DMV sources diverge sharply — a $32–75 spread is 2.3x, versus ~1.4x for every other size — because cheap mediums are a loss-leader at some dealers and near-large price at others. The published 0.55 is a deliberate blend of the two methods (mean 0.537), not a midpoint result, and is retained because a midpoint here would over-state the cost of the budget option a stretched host is most likely to pick. This ratio is therefore an editorial blend, not a derivation; it is flagged rather than silently presented as sourced.", researchedAt: '2026-07-03', claim: "DMV Large Male blue crab retail July 2026: $72–98/dz across 4 sources. Size cost ratios are market-representative, not vendor-specific.", sufficientWhen: "Four verified DMV retail sources July 2026" }, affects: ['p_crabs'], why: 'Blue crabs sell by the dozen or bushel, and by size and sex: males yield more backfin meat, females are sometimes preferred for roe. Large Males are the crab-feast standard at $72–98/dz, mediums stretch a budget, and jumbos are a showpiece; prices vary, so call two or three dealers before ordering.' },
    { id: 'where_buy', ask: 'A crab house, a fish market, or straight from the waterman?', label: 'Where to buy?', weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Sourcing is swappable until you order, but getting the right same-day price means calling around.', tier: 'reasoned' }, options: ['Local crab house', "Jessie Taylor Seafood — Maine Ave Fish Market (DC Wharf)", 'Seafood market', 'Waterman / dock direct'], default: 'Local crab house', when: 'T-10d', blocks: ['food'], costFactors: { "Jessie Taylor Seafood — Maine Ave Fish Market (DC Wharf)": 1.0, 'Seafood market': 1.05, 'Waterman / dock direct': 0.85 }, costFactorProvenance: { tier: 'synthesized', confidence: 'low', verificationStatus: 'synthesized', note: "Captain White's July 2026 prices are one verified DMV reference — used as the cost baseline in priceLadder. NB (researched 2026-07-14): Captain White's left the Maine Ave Fish Market in Nov 2021 (Washingtonian 2021-11-04; DCist 2023-09-12) and now trades from Oxon Hill, MD — this playbook said 'Maine Ave Fish Market, DC Wharf' for both, which sent DC hosts to a barge that had not been there for five years. Jessie Taylor Seafood is the Wharf vendor and steams on site, but publishes no dated price list (its only dated figures are WTOP, 2018) — so its 1.0 factor is a placeholder, not a researched parity claim, and is flagged as such rather than quietly presented as sourced. Local crab houses vary; call and compare. Seafood market ~5% premium and waterman/dock-direct ~15% savings are heuristic estimates — unverified.", claim: "DMV blue crab prices vary by source; Captain White's is one verified reference, not the market ceiling or floor", sufficientWhen: 'Same-day, same-size price comparison across ≥2 DMV sources confirms adjustment ratios' }, affects: ['p_crabs'], why: 'Blue crab prices swing daily, so call at least two places the week before for sizes, today\'s price by the dozen and bushel, and whether they steam; on holiday weekends, popular sizes sell out. Captain White\'s left the Maine Ave Fish Market in November 2021 for Oxon Hill, MD (a drive from the Wharf); Jessie Taylor Seafood is still on the Wharf barges and steams on site.' },
    // WHICH SEASONING, added because the playbook was assuming one. Old Bay and
    // J.O. Seasoning No. 2 are peer products, not a brand and a novelty: J.O. is
    // coarser and saltier and is the one most Maryland and Baltimore crab houses
    // steam with commercially, while Old Bay is the one on every grocery shelf.
    // noCostEffect: this decision moves the PRODUCT, not the price. `p_oldbay`
    // already buys either one at the same authored band [4,9]/lb, and its
    // costProvenance already prices BOTH at the sizes a feast buys (Old Bay 24oz
    // $6.67-9.30/lb and a 7.5lb jug $5.27/lb; J.O. No. 2 5lb $4.30/lb). Writing a
    // costFactor here would be inventing a spread the existing research does not
    // support, so the honest marker is that there is no cost effect to declare.
    // And no `affects`: in this engine `affects` is a RE-PRICING declaration
    // (playbookOpenDecisionAffects maps 'which purchase lines does this unmade
    // decision re-price'), and decisionWireProof holds every `affects` to moving
    // the food plan. This pick does not move it, so declaring one would be a
    // dead wire. The tie to `p_oldbay` is carried in the copy, which is true.
    { id: 'seasoning', ask: 'Old Bay or J.O. for the seasoning?', label: 'Crab seasoning', weight: 'low', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'A cheap grocery-aisle swap, and the shopping line buys either one at the same price.', tier: 'reasoned' }, options: ['Old Bay', 'J.O. Seasoning No. 2', 'Both on the table'], default: 'Old Bay', defaultWhy: 'Old Bay is the default: every grocery store carries it. Change it to J.O. Seasoning No. 2 if a crab house or restaurant supply is within reach, or pick both if you want the table to choose.', when: 'T-5d', blocks: ['food'], noCostEffect: true, why: 'Two standard seasonings: Old Bay, which every grocery store stocks, and J.O. Seasoning No. 2, coarser and saltier, used by most Maryland and Baltimore crab houses and sold in 5lb containers at crab houses and restaurant supply. Buy whichever you can get; if you order the crabs steamed, the crab house seasons them and this goes on the table.' },
    { id: 'sides', ask: 'Corn and slaw only, or the full spread with potato salad?', label: 'The sides', weight: 'low', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'Cheap, decided late, and any classic default is fine — lowest stakes.', tier: 'reasoned' }, options: ['Corn + shrimp + slaw + potato salad', 'Corn + slaw only (keep it crab-forward)', 'Full spread (add hush puppies, mac salad, watermelon)'], default: 'Corn + shrimp + slaw + potato salad', defaultWhy: 'Corn, shrimp, slaw, and potato salad is the default: it rounds the plate without anything to cook while the crabs steam. Change it to corn and slaw if you want it crab-forward or the budget has to give.', when: 'T-5d', blocks: ['food'], costFactors: { 'Corn + slaw only (keep it crab-forward)': 0.6, 'Full spread (add hush puppies, mac salad, watermelon)': 1.4 }, costFactorProvenance: { tier: 'synthesized', confidence: 'medium', verificationStatus: 'synthesized', note: 'Heuristic: corn+slaw only removes shrimp (large cost item) → ~60% of base; full spread adds hush puppies, mac salad, watermelon → ~40% uplift. Needs grocery price verification.', claim: 'Removing steamed shrimp reduces the sides cost to ~60% of the base; adding hush puppies, mac salad, and watermelon adds ~40% uplift', sufficientWhen: 'Grocery price comparison of shrimp, hush puppy ingredients, mac salad, and watermelon at typical per-guest quantities confirms the stated deltas' }, affects: ['p_sides', 'p_shrimp'], why: 'Corn on the cob is the constant, steamed shrimp (also Old Bay) the classic add, and slaw and potato salad round the plate. Keep sides simple: the crabs are the meal.' },
    { id: 'drinks', drinksCall: true, ask: 'Beer and soda, a bigger non-alcoholic spread, or dry?', label: 'Drinks', weight: 'low', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'Cheap, swapped at the store, and beer-plus-soda-plus-water is always safe — low stakes.', tier: 'reasoned' }, options: ['Beer + soda + water + tea', 'Add a non-alcoholic spread for kids/non-drinkers', 'Dry / family-friendly'], default: 'Beer + soda + water + tea', defaultWhy: 'Beer, soda, water, and iced tea is the default: cold beer is the crab-feast drink and the rest covers everyone else. Change it if the table is mostly kids and families; either way, plan far more ice than you think.', when: 'T-5d', blocks: ['beverage'], affects: ['p_beer'], why: 'Cold beer is the crab-feast drink, and Natty Boh (National Bohemian) is the DMV can. Add soda, water, and iced tea, and plan a lot of ice.' },
  ],

  milestones: [
    { id: 'cf_setdate', name: 'Set date, headcount & the steam-vs-order call', facts: ['date-set'], offsetDays: 10, owner: 'host', category: 'planning', risk: { ifDelayed: 'Crab house books up or sizes sell out on a summer weekend', severity: 'med' } },
    { id: 'cf_source', name: 'Pick the crab house / market and check sizes + price', offsetDays: 10, owner: 'host', dependsOn: ['cf_setdate'], category: 'logistics', risk: { ifDelayed: 'No crabs / wrong size on the day; blue-crab price and supply swing seasonally', severity: 'high' } },
    { id: 'cf_invite', name: 'Invite guests & confirm adult pickers vs kids', offsetDays: 7, owner: 'host', dependsOn: ['cf_setdate'], category: 'guest', risk: { ifDelayed: 'Crab count off — pickers eat far more than kids', severity: 'med' } },
    { id: 'cf_reserve', name: 'Reserve / pre-order the crabs (and a pickup time if steamed)', offsetDays: 5, owner: 'host', dependsOn: ['cf_source', 'cf_invite'], category: 'logistics', risk: { ifDelayed: 'Crab house sells out of your size; hot pickup slot gone', severity: 'high' } },
    { id: 'cf_headcount', name: 'Lock headcount & final crab count', offsetDays: 3, owner: 'host', dependsOn: ['cf_invite'], category: 'guest', risk: { ifDelayed: 'Buy too few crabs (or a wasted bushel)', severity: 'med' } },
    { id: 'cf_shop', name: 'Buy seasoning, sides, drinks, table cover, tools & cleanup', offsetDays: 3, owner: 'host', dependsOn: ['cf_headcount'], category: 'shopping', risk: null },
    { id: 'cf_prep', name: 'Make slaw & potato salad, set the table tools & dishes', offsetDays: 1, owner: 'host', dependsOn: ['cf_shop'], category: 'food', risk: null },
    { id: 'cf_pickup_steam', name: 'Pick up steamed crabs or steam your own', offsetDays: 0, owner: 'host', dependsOn: ['cf_reserve', 'cf_prep'], category: 'food', risk: { ifDelayed: 'Crabs go cold / table waits', severity: 'med' } },
    { id: 'cf_setup', name: 'Cover tables, lay out mallets/knives/butter/vinegar, ice the drinks', offsetDays: 0, owner: 'host', dependsOn: ['cf_prep'], category: 'setup', risk: { ifDelayed: 'Crabs land before the table is ready', severity: 'low' } },
    { id: 'event', name: 'The crab feast', offsetDays: 0, owner: 'host', dependsOn: ['cf_setup', 'cf_pickup_steam'], category: 'event', risk: null },
  ],

  tasks: [
    { id: 't_source', target: 'crab', facts: [], milestoneId: 'cf_source', phase: 'logistics', label: 'Call a couple of crab houses/markets; ask the day\'s sizes, live vs steamed price per dozen/bushel, and whether to pre-order', when: 'T-10d' },
    { id: 't_invite', target: 'invite', facts: [], milestoneId: 'cf_invite', phase: 'guest', label: 'Invite guests; note who are serious crab pickers vs kids/light eaters (it drives the count)', when: 'T-7d' },
    { id: 't_reserve', target: 'crab', facts: [], milestoneId: 'cf_reserve', phase: 'logistics', label: 'Pre-order the crabs by size and count', when: 'T-5d' },
    // Sourcing-split tasks — the host's steam-vs-order choice reshapes what's left to do.
    { id: 't_pickup', target: 'crab', facts: [], milestoneId: 'cf_reserve', phase: 'logistics', label: 'Lock a hot pickup slot at the crab house near your start time — they steam & season, you just pick up', when: 'T-5d', whenChoice: { id: 'steam_vs_order', in: ['Order steamed for pickup'] } },
    { id: 't_rentpot', target: 'vendors', facts: [], milestoneId: 'cf_reserve', phase: 'logistics', label: 'Rent or borrow a rack steamer pot (40+ qt) + propane burner — you\'re steaming your own', when: 'T-7d', whenChoice: { id: 'steam_vs_order', in: ['Steam them myself', 'Buy live, steam in batches'] } },
    { id: 't_count', target: 'guests', facts: ['or:count-locked', 'everyone-replied'], milestoneId: 'cf_headcount', phase: 'guest', label: 'Lock headcount; figure ~6–12 crabs per adult picker, ~half a bushel per 4–6 pickers, fewer for kids', when: 'T-3d' },
    { id: 't_shop', target: 'list', facts: [], shopClock: true, milestoneId: 'cf_shop', phase: 'shopping', label: 'Buy Old Bay/J.O., apple-cider vinegar, sides, beer/soda/water/tea, butter, paper table cover, mallets & knives, paper towels, cleanup', when: 'T-3d' },
    { id: 't_prep', target: 'spread', facts: [], milestoneId: 'cf_prep', phase: 'food', label: 'Make coleslaw & potato salad; set out mallets, crab knives, bibs, butter & vinegar dishes, the paper-towel rolls', when: 'T-1d' },
    { id: 't_corn', target: 'day', facts: [], milestoneId: 'cf_setup', phase: 'food', label: 'Steam/boil the corn and (if doing your own) the shrimp; dust shrimp with Old Bay', when: 'T0 -1:00' },
    { id: 't_steam', target: 'day', facts: [], milestoneId: 'cf_pickup_steam', phase: 'food', label: 'Pick up the hot steamed crabs at your locked slot and get them to the table fast', when: 'T0', whenChoice: { id: 'steam_vs_order', in: ['Order steamed for pickup'] } },
    { id: 't_steam_self', sources: ['fda-seafood-serving', 'md-seafood-guide'], target: 'day', facts: [], milestoneId: 'cf_pickup_steam', phase: 'food', label: 'Steam your own: water + apple-cider vinegar + beer below the rack, layer crabs, heavy Old Bay per layer, ~20–30 min until bright red. Throw out dead crabs before cooking; keep live and cooked crabs apart', when: 'T0', whenChoice: { id: 'steam_vs_order', in: ['Steam them myself', 'Buy live, steam in batches'] } },
    { id: 't_setup', target: 'day', facts: [], milestoneId: 'cf_setup', phase: 'setup', label: 'Cover the tables in newspaper/brown paper, set tools and butter/vinegar, ice the drinks, stage a trash/recycle station and a shell bucket', when: 'T0 -0:30' },
    { id: 't_dump', target: 'day', facts: [], milestoneId: 'event', phase: 'food', label: 'Dump the hot crabs down the middle of the table, dust with extra Old Bay, and let everyone dig in; refill sides, drinks, and paper towels', when: 'T0' },
    putAwayStep('T0 +2:30'),
    { id: 't_clean', target: 'day', facts: [], milestoneId: 'event', phase: 'cleanup', label: 'Roll the shell and paper straight off the table into trash bags; bag/double-bag the shell, wash mallets & dishes', when: 'T0 +4:00' },
  ],

  purchases: [
    { id: 'p_crabs', item: 'Blue crabs — live or steamed (sold by the dozen or bushel)', category: 'food',
      // qtyPerGuest WAS 0.75 dozen — 9 crabs a head, size-blind, kid-blind, and HIGHER than
      // every figure any crab house publishes (the ceiling is 8, for the smallest crabs, when
      // crabs are the only dish). The food row multiplied it and told hosts to buy ~40 crabs
      // more than the crab plan did, on the same screen. The crab count now comes from the
      // crab engine (crabPlan → crabServing), which is size-aware and picker-aware.
      //
      // This fallback only fires where the crab engine cannot: a large crab with sides, per
      // Cameron's, is 4 → 4/12 dozen. Kept honest rather than deleted, because resolveQuantity
      // needs a per-guest factor if it is ever reached.
      qtyPerGuest: 4 / 12, unit: 'dozen', where: ["Captain White's Seafood (Oxon Hill, MD)", 'Local crab house', 'Seafood market', 'Waterman / dock'], unitCostRange: [32, 188], essential: true, buyAt: 'T0',
      priceLadder: {
        source: "Captain White's Seafood (Oxon Hill, MD) — July 2–4 2026",
        note: "Captain White's prices. Crab counts per bushel are approximate — larger crabs yield fewer per bushel. Other DMV dealers priced higher (see marketComps).",
        medium:      { perDz: 32,  per2Dz: 60,  perHalfBushel: 99,  perBushel: 195, approxPerBushel: 84, approxPerHalfBushel: 42, servingKey: 'medium' },
        largeFemale: { perDz: 52,  per2Dz: 100, perHalfBushel: 145, perBushel: 285, approxPerBushel: 72, approxPerHalfBushel: 36, servingKey: 'large' },
        largeMale:   { perDz: 72,  per2Dz: 140, perHalfBushel: 199, perBushel: 345, approxPerBushel: 72, approxPerHalfBushel: 36, servingKey: 'large' },
        xlFemale:    { perDz: 89,  perHalfBushel: 205, perBushel: 399, approxPerBushel: 60, approxPerHalfBushel: 30, servingKey: 'xl' },
        xlMale:      { perDz: 109, perHalfBushel: 245, perBushel: 449, approxPerBushel: 60, approxPerHalfBushel: 30, servingKey: 'xl' },
        jumboMale:   { perDz: 149, approxPerBushel: 48, approxPerHalfBushel: 24, servingKey: 'jumbo' },
      },
      // The serving guide is NOT restated here. It lives in lib/crabServing.js, sourced
      // and per-size, because this object USED to carry its own copy — and the copy was
      // partly fabricated behind a `sources:` array that made it look researched.
      // Research (2026-07-14) found: the Cameron's URL we cited 301-redirects; Crab
      // Dynasty (our other "source") publishes NO per-size figures at all, so the whole
      // size table's provenance was false; large-with-sides was 5 where Cameron's says 4;
      // and the entire "extra large" row was invented — no vendor publishes one.
      servingGuide: CRAB_SERVING_GUIDE,
      buyingUnits: {
        note: "Buy by the dozen for ≤2 adult pickers; half bushel for 4–8; full bushel for 8–15; multiple bushels above 15.",
        // Was "15 adults × 5 crabs" — the 5 is the number Cameron's does not publish
        // (they say 4 for a large crab when there are sides, and a crab feast has sides).
        largeMaleExample: "15 adults × 4 crabs (with sides) = 60 crabs ÷ 72 per bushel = ~1 full bushel of Large Males ($345 at Captain White's vs $450 at Captain Dan's)",
      },
      marketComps: [
        {
          source: "Don's Crabs and Seafood (Maryland)",
          url: "donscrabsandseafood.com/crab-prices/",
          asOf: "2026-07-03",
          perDz: { smallMale: 45, mediumMale: 75, largeMale: 95, xlMale: 135, jumboMale: 175, smallFemale: 35, mediumFemale: 55, largeFemale: 75, xlFemale: 95 },
          specials: "Large Males 2 dozen for $175",
        },
        {
          source: "Blue Crab House (Maryland)",
          url: "bluecrabhouse.com/crabs/",
          asOf: "2026-07-03",
          perDz: { smallMale: 48, mediumMale: 74, largeMale: 98, xlMale: 148, jumboMale: 188 },
          bushels: { "Sm/Med": { half: 225, full: 399 }, "Med/Lg": { half: 249, full: 449 }, "Lg/XL": { half: 289, full: 529 }, "XL/Jumbo": { half: 325, full: 599 } },
          females: { perDz: 28, per3Dz: 69, bushel: 159, note: "Small/Large mix, same price" },
        },
        {
          source: "Cameron's Seafood (online, shipped nationwide)",
          url: "cameronsseafood.com/collections/maryland-blue-crabs",
          asOf: "2026-07-03",
          perDz: { largeMale: 79.99, largeFemale: 59.99, colossalJumboMale: 124.99, standardMale: 69.99, standardFemale: 49.99 },
          note: "Starting prices; includes shipping",
        },
        {
          source: "Captain Dan's Crab House",
          url: "captaindanscrabhouse.com/crabs/",
          asOf: "2026-07-03",
          perDz: { small: 50, medium: 75, medLarge: 100, large: 125, xlarge: 150, jumbo: 175 },
          bushels: { "River Males": { half: 325, full: 595 }, "#1 Males": { half: 250, full: 450 }, "#2 Males": { half: 190, full: 325 } },
          note: "River Males / #1 Males / #2 Males = grade classifications",
        },
      ],
      note: "The meal. For any real group, buy by the bushel — it is the natural purchase unit, cheaper per crab, and how dealers think. A full bushel of Large Males (~72 crabs) feeds ~12–15 adults with sides; a half bushel (~36 crabs) feeds ~6–8. Quantity depends on crab size: larger crabs = fewer per person and fewer per bushel. See servingGuide.bySize for per-size counts and buyingUnits for the arithmetic. Adult pickers only — kids need a separate count or an alternative food. Large Male prices vary: Captain White's $72/dz, Don's $95/dz, Blue Crab House $98/dz — call two dealers before ordering.", provenance: { tier: 'primary', confidence: 'high', verificationStatus: 'cited', sources: ["Captain White's Seafood (Oxon Hill, MD — Left the Maine Ave Fish Market in Nov 2021) — July 2–4 2026. 202-554-5520", "Don's Crabs and Seafood (Maryland) — donscrabsandseafood.com/crab-prices/, as of 2026-07-03", "Blue Crab House (Maryland) — bluecrabhouse.com/crabs/, as of 2026-07-03", "Cameron's Seafood — cameronsseafood.com/collections/maryland-blue-crabs, as of 2026-07-03"], note: "Large Male per-dozen July 2026: Captain White's $72, Cameron's ~$80, Don's $95, Blue Crab House $98. Captain White's is notably on the lower end — local crab houses and watermen vary widely. unitCostRange [32,188] spans Medium at Captain White's to Jumbo Males at Blue Crab House.", researchedAt: '2026-07-03', claim: "DMV Large Male blue crab retail price range July 2026: $72–98/dz depending on vendor. Full market range from Mediums ($32/dz) to Jumbo Males ($175–188/dz).", sufficientWhen: "Four DMV retail sources confirmed July 2026 — additional waterman or dock-direct quotes would complete the low end" }, costProvenance: { tier: 'researched', confidence: 'high', verificationStatus: 'cited', sources: ['dmv-crab-2026', 'crabs-buylivecrab-2026'], lastVerified: '2026-08-18', claim: "Same DMV crab-house survey as the quantity provenance above, now wired into the registry-based cost slot: four named dealers (Captain White's, Don's, Blue Crab House, Cameron's) span $32-188/dz by size. A fifth independent national source, BuyLiveCrab.com, corroborates at $4.25/lb (45lb minimum) — a different unit but the same commodity class.", sufficientWhen: 'Confirmed — five independent named sources.' }, alternatives: ['Steamed shrimp — far cheaper per lb, same Old Bay treatment', 'Snow crab clusters (frozen) — available year-round, no live crab sourcing'] },
    { id: 'p_oldbay', item: 'Old Bay (or J.O.) seasoning — buy extra', category: 'food', qtyPerGuest: 0.05, unit: 'lb', where: ['Grocery', 'Crab house', 'Restaurant supply'], unitCostRange: [4, 9], essential: true, buyAt: 'T-3d', note: 'The identity of the table. Heavy on every layer when steaming and extra to dust on top and on the shrimp/corn. Buy more than you think — people re-season as they pick.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['seasoning-bulk-2026', 'spicerack-bulk-2026'], lastVerified: '2026-08-18', claim: 'Crab seasoning per pound, at the size this row buys. A 6oz supermarket tin works out to about $15.97/lb and is not what \'buy extra\' means. At the sizes a crab feast actually purchases: Old Bay 24oz is $10.00-13.95 ($6.67-9.30/lb) and a 7.5lb jug $39.49 ($5.27/lb); J.O. No. 2 in a 5lb container is $21.49 ($4.30/lb), with a 32oz consumer bottle at $5.90/lb. Those bracket this band. Note a 6-per-case of 24oz works out to $11.10/lb - dearer than a single unit, so case buying is not automatically cheaper.', sufficientWhen: 'A 24oz container price and a 5lb bulk price, each divided per pound, confirm both ends.' }, },
    { id: 'p_vinegar', item: 'Apple-cider vinegar (steam liquid + dipping)', category: 'food', qtyFlat: 1, unit: 'gal', where: ['Grocery'], unitCostRange: [3, 7], essential: true, buyAt: 'T-3d', note: 'Half the steam liquid (with water and/or beer) and also poured into dipping dishes. Vinegar softens the shells and cuts the richness.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['vinegar-hotsauce-oil-2026', 'seasoning-bulk-2026'], lastVerified: '2026-08-18', claim: 'Apple cider vinegar by the gallon. A house-brand gallon is $5.99 ($0.047 a fluid ounce), which is this band; Heinz at the same size is $19.11-23.49 ($0.149-0.184) and sits well above it. The 4x spread is brand, not size - both are one-gallon jugs - so the band prices the house brand a boil actually buys by the gallon.', sufficientWhen: 'A house-brand and a name-brand gallon price, side by side, confirm which this band covers.' }, },
    { id: 'p_butter', item: 'Butter (for melting)', category: 'food', qtyPerGuest: 0.1, unit: 'lb', where: ['Grocery'], unitCostRange: [3.5, 5.5], essential: true, buyAt: 'T-1d', note: 'Melted butter is the dip alongside the vinegar — small bowls down the table.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['butter-bls-2026', 'butter-retail-2026'], lastVerified: '2026-08-18', claim: 'Stick butter, per pound: BLS national average $4.314/lb; Walmart/Kroger retail $4.46-5.49/lb. Band raised 2026-08-18 to $3.50-5.50/lb to match — the old $1-2.50 band sat below the commodity nationally.', sufficientWhen: 'Confirmed — BLS and two retailers converge tightly.' } },
    { id: 'p_butter_dishes', partOf: 'p_butter', pricedWith: 'p_butter', item: 'Dipping dishes (small disposable bowls)', category: 'food', qtyPerGuest: 0.1, unit: 'lb', where: ['Grocery'], essential: true, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the butter line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_corn', item: 'Corn on the cob', category: 'food', qtyPerGuest: 1.2, unit: 'ear', where: ['Grocery', 'Farm stand'], unitCostRange: [0.4, 0.9], essential: true, buyAt: 'T-1d', note: 'The constant side. Summer sweet corn, steamed or boiled, then hit with Old Bay and butter.', alternatives: ['Frozen corn on the cob — cheaper out of season, works fine in the pot'] , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['corn-farm-2026', 'corn-retail-2026'], lastVerified: '2026-08-18', claim: 'Corn on the cob 2026. A university farm market at harvest sold ears at $0.37 (down from $0.49 in 2025); Walmart lists single ears about $0.50, with recent listings $0.68-0.77; the national average is $0.50-1.25 per cob depending on season and region, cheapest at peak harvest from late July through August. This band is a summer ear bought in quantity.', sufficientWhen: 'One per-ear shelf price in season and one out of season confirm both ends of the band.' }, },
    { id: 'p_shrimp', item: 'Steamed shrimp (Old Bay)', category: 'food', priceBase: 'butcher', qtyPerGuest: 0.25, unit: 'lb', where: ['Seafood market', 'Crab house', 'Grocery'], unitCostRange: [8, 14], essential: false, buyAt: 'T0', note: 'The classic seafood add-on, steamed in Old Bay like the crabs — order with the crabs or steam your own.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['shrimp-market-2026', 'usda-meat-2026'], lastVerified: '2026-08-18', claim: 'Shrimp priced per pound, steamed. The raw commodity is $8.46/lb as of June 2026; steaming to order at a seafood counter or market adds to that, which is where the band\'s ceiling comes from. Old Bay for the steam is priced on its own row, not this one.', sufficientWhen: 'One raw per-pound price and one steamed-to-order counter price confirm both ends of the band.' }, },
    { id: 'p_sides', item: 'Coleslaw', category: 'food', qtyPerGuest: 0.5, unit: 'lb', where: ['Grocery', 'Deli'], unitCostRange: [1.5, 4], essential: true, buyAt: 'T-3d', note: 'Cabbage/carrot for slaw, potatoes for salad; hush puppies optional. Make slaw and potato salad a day ahead so the crab day is simple.', alternatives: ['Deli coleslaw + potato salad — if time is short', 'Bag of chips — cheapest side if budget is very tight'] , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['bls-produce-2026', 'usda-feature-produce-2026', 'bls-staples-2026'], lastVerified: '2026-08-18', claim: 'Cold sides priced per pound. Potato salad takes white potatoes at $0.94/lb per BLS plus eggs at $2.14 a dozen and mayonnaise at $2.34-3.64 for 30oz. Coleslaw takes green cabbage, advertised nationally at $0.70/lb and shelf-priced at $0.81/lb. Hush puppies are a cornmeal mix. Prepared deli versions of all three cost several times the ingredient sum, which is where the band\'s ceiling comes from - the floor is making them.', sufficientWhen: 'Ingredient costs for one batch of each against a deli per-pound price confirm the span.' }, },
    { id: 'p_sides_potato', partOf: 'p_sides', pricedWith: 'p_sides', item: 'Potato salad', category: 'food', qtyPerGuest: 0.5, unit: 'lb', where: ['Grocery', 'Deli'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the coleslaw line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_sides_hushpuppies', partOf: 'p_sides', pricedWith: 'p_sides', item: 'Hush puppies', category: 'food', qtyPerGuest: 0.5, unit: 'lb', where: ['Grocery', 'Deli'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the coleslaw line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_beer', item: 'Cold beer (Natty Boh / local lager)', category: 'beverage', qtyPerGuest: 3, unit: 'beer', where: ['Liquor store', 'Grocery', 'Beer distributor'], unitCostRange: [1, 2.5], essential: false, buyAt: 'T-3d', note: 'The crab-feast drink. National Bohemian ("Natty Boh") is the DMV can; a light lager is right with the seasoning. Skip for a dry feast.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['beer-retail-2026', 'beer-budget-2026'], lastVerified: '2026-08-16', claim: 'Beer at retail 2026: domestic lager $0.80-1.20 per 12oz, or about $20-22 a 24-pack in many states, with value brands at $15-20 a 30-pack; craft runs $1.50-3.00 per 12oz and roughly 1.5-2x domestic at the same pack size; imports $1.20-2.50. Both sources state these are ranges rather than confirmed year-end prices.', sufficientWhen: 'Current shelf prices for one domestic 24-pack and one craft 12-pack at the same store confirm the per-unit range.' } },
    { id: 'p_softdrinks', item: 'Soda', category: 'beverage', qtyPerGuest: 3, unit: 'drinks', where: ['Grocery', 'Costco/Sam\'s'], unitCostRange: [0.4, 1.2], essential: true, buyAt: 'T-3d', note: 'For kids and non-drinkers and to keep everyone hydrated through a long, salty afternoon.', provenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'researched', sources: ['bar-provision-2026'], note: 'Grounded to bar-provision-2026: ~2–3 non-alcoholic servings/guest (when alcohol is also offered) is the source-stated rate.', claim: 'Guests consume ~3 non-alcoholic drinks each over a 4-hour crab feast afternoon', sufficientWhen: 'Verified against beverage consumption norms for a 4h outdoor summer food event where beer is the primary alcoholic option' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['soda-12pack-2026', 'bottledwater-case-2026', 'icedtea-lemonade-2026'], lastVerified: '2026-08-18', claim: 'Bulk components 2026, each cited to its own registered source: a 12-pack of soda is $3.00-6.50, i.e. $0.25-0.60 a can (average $0.38); bottled water in a 24-pack is $0.13-0.25 a bottle for basic brands; ready-to-drink iced tea and lemonade by the gallon are $3.28-4.48, i.e. $0.21-0.28 per 8oz cup. The band\'s floor is warehouse-channel water and its ceiling is a premium or single-serve can. A sum of separately-priced components, not one quoted item.', sufficientWhen: 'Current shelf prices for one soda 12-pack, one 24-pack of water and one gallon of tea at the same store, divided to per-serving, confirm the band.' }, },
    { id: 'p_softdrinks_water', partOf: 'p_softdrinks', pricedWith: 'p_softdrinks', item: 'Bottled water', category: 'beverage', qtyPerGuest: 3, unit: 'drinks', where: ['Grocery', 'Costco/Sam\'s'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the soda line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_softdrinks_tea', partOf: 'p_softdrinks', pricedWith: 'p_softdrinks', item: 'Iced tea', category: 'beverage', qtyPerGuest: 3, unit: 'drinks', where: ['Grocery', 'Costco/Sam\'s'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the soda line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_ice', item: 'Ice (coolers + drinks)', category: 'beverage', qtyPerGuest: 2, unit: 'lb', where: ['Grocery', 'Gas station', 'Ice house'], unitCostRange: [0.2, 0.4], essential: true, buyAt: 'T0', note: 'Commonly under-bought. A hot afternoon and a lot of cans/bottles — ~2 lb/guest for drinks and coolers.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['ice-retail-2026', 'ice-warehouse-2026'], lastVerified: '2026-08-16', claim: 'Bagged ice 2026: warehouse clubs run 10-12c per pound (a 20lb bag is $1.75-2.50 at Sams Club, $1.80-2.50 at Costco); grocery and gas-station bags cluster 23-31c/lb (BJs and 7-Eleven 20lb about $4.49-4.79, Giant 20lb $4.99, Publix 16lb $4.99); small bags and hardware stores reach 41-45c/lb. Convenience ice is more than four times warehouse ice per pound.', sufficientWhen: 'Current shelf prices for one 20lb bag at a warehouse club and one at a grocery store confirm the per-pound spread.' } },
    { id: 'p_paper', item: 'Newspaper / brown kraft paper table cover', category: 'decor', qtyFlat: 1, unit: 'roll', where: ['Hardware store', 'Party store', 'Online'], unitCostRange: [8, 20], essential: true, buyAt: 'T-3d', note: 'The signature table. Cover every table thick — at the end you roll the whole mess (shell, paper, scraps) straight into the trash.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['kraft-consumer-2026', 'newsprint-2026'], lastVerified: '2026-08-18', claim: 'A table-cover roll at the consumer grade a host buys. Natural-brown kraft is $5.99 for a 48in x 25ft roll and $24.99 for 12in x 100ft - about $0.24-0.25 a linear foot either way, though the widths differ fourfold and the 48in roll is what covers a crab table. Newsprint rolls are far cheaper per foot ($0.025) but come in 1,200-1,440ft lengths costing $30.99-35.49, a different purchase entirely. The 40lb bleached-white foodservice roll is about a quarter the consumer rate per foot and is not sold in host quantities.', sufficientWhen: 'One consumer kraft roll price, with its width and length, confirms the band.' }, },
    { id: 'p_tools', item: 'Wooden mallets', category: 'rental', qtyPerGuest: 1, unit: 'set', where: ['Crab house', 'Hardware store', 'Restaurant supply', 'Online'], unitCostRange: [1, 4], essential: true, buyAt: 'T-3d', note: 'A mallet and a crab knife per picker (and a few spares). Crab houses sell cheap mallets by the bag.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['mallets-foodservice-2026', 'mallets-seafood-2026'], lastVerified: '2026-08-18', claim: 'Plain wooden crab mallets. $1.75 each at a Maryland crab-seasoning house and $2.39 each single or $1.78 at 24+ from foodservice supply. Custom screen-printed mallets are A separate tier and are excluded - a printed mallet runs about $3.99. Crab knives alongside the mallet are not separately priced and are why the band\'s ceiling sits above the mallet figures.', sufficientWhen: 'A per-mallet price at single and at 24-count, plus a crab knife price, confirm the band.' }, },
    { id: 'p_tools_knives', partOf: 'p_tools', pricedWith: 'p_tools', item: 'Crab knives', category: 'rental', qtyPerGuest: 1, unit: 'set', where: ['Crab house', 'Hardware store', 'Restaurant supply', 'Online'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the wooden mallets line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_towels', item: 'Paper towels (rolls)', category: 'cleanup', qtyPerGuest: 0.5, unit: 'roll', where: ['Grocery', 'Costco/Sam\'s'], unitCostRange: [1, 2], essential: true, buyAt: 'T-3d', note: 'A roll stood up on every table is part of the setup — crab picking is gloriously messy. Wet wipes for hands.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['costco-cleaning-2026', 'trashbags-retail-2026'], lastVerified: '2026-08-16', claim: 'Cleanup supplies at warehouse pricing: 13-gallon trash bags about 10 cents each (200 for $20.42), paper towels about $1.97 a roll, dish soap with two refills $14.74, 24 sponges $12.47; the same bags run 11-15 cents each at grocery and big-box.', sufficientWhen: 'Current shelf prices for trash bags and paper towels at one warehouse club and one grocery store confirm the per-unit figures.' } },
    { id: 'p_towels_wipes', partOf: 'p_towels', pricedWith: 'p_towels', item: 'Wet wipes', category: 'cleanup', qtyPerGuest: 0.5, unit: 'roll', where: ['Grocery', 'Costco/Sam\'s'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the paper towels line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_bibs', item: 'Crab/seafood bibs (optional)', category: 'decor', qtyPerGuest: 1, unit: 'bib', where: ['Crab house', 'Party store', 'Online'], unitCostRange: [0.2, 0.6], essential: false, buyAt: 'T-3d', note: 'Fun, not required — keeps butter and Old Bay off shirts.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['bibs-foodservice-2026', 'bibs-consumer-2026'], lastVerified: '2026-08-18', claim: 'Disposable crab bibs, and this band sits between two real channels. Foodservice bulk is $0.11 a bib (Royal Paper poly crab bib, 500 a box at $54.49); a consumer 5-pack is $6.99, about $1.40 a bib - roughly 13x the bulk rate. A host buying a mid-sized party pack lands between the two, which is this band; buying a case would sit below it and a 5-pack above it.', sufficientWhen: 'One 500-count case price and one small retail pack price, each divided per bib, confirm the two channels this band sits between.' }, },
    { id: 'p_tableware', item: 'Disposable plates', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Costco/Sam\'s', 'Party store'], unitCostRange: [0.25, 2.5], essential: true, buyAt: 'T-3d', note: 'Sturdy plates for sides; small bowls for butter/vinegar. Most picking happens right on the paper.' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['disposables-bulk-2026', 'disposables-partyqty-2026'], lastVerified: '2026-08-15', claim: 'A per-guest place setting runs $0.25-2.50 depending entirely on channel: bulk restaurant supply puts plates at $0.08-0.15 each and foam at $0.09, a grocery shelf puts the same basic paper plate at $0.25-0.40, and premium plastic or compostable runs $0.15-0.35 per plate. A setting is 2-3 plates, 2-3 cups, cutlery and 2-3 napkins.', sufficientWhen: 'Re-checked against per-plate pricing and place-setting norms. A deep bulk buy lands near the floor and premium or compostable near the ceiling - the 12x spread is the channel, not uncertainty. Add 10-15% for spills and unexpected guests. Sets that bundle flutes, koozies, linens or table covers are a different product and are priced separately.' } },
    { id: 'p_tableware_bowls', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Bowls', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Costco/Sam\'s', 'Party store'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the disposable plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_tableware_cups', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Cups', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Costco/Sam\'s', 'Party store'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the disposable plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_tableware_napkins', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Napkins', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Costco/Sam\'s', 'Party store'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the disposable plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_cleanup', item: 'Heavy trash bags (double-bag the shell)', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Hardware store'], unitCostRange: [8, 16], essential: true, buyAt: 'T-3d', note: 'Commonly underestimated. Crab shell is heavy, wet, and smells fast — contractor-grade bags, double-bagged, and a shell bucket on the table so scraps don\'t pile.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['cleanup-heavyduty-2026', 'homesetup-retail-2026'], lastVerified: '2026-08-18', claim: 'Heavy bags and shell buckets, summed. Double-bagging shells needs A true 3-MIL bag at $0.62-1.15 each, not a kitchen liner - consumer flap-tie bags sold as \'contractor\' do not state their mil. A 5-gallon consumer plastic bucket is $5-6 each. Two buckets and a run of heavy bags brackets this band.', sufficientWhen: 'A 3-mil bag case divided per bag, plus two consumer buckets, confirm the band.' }, },
    { id: 'p_cleanup_bucket', partOf: 'p_cleanup', pricedWith: 'p_cleanup', item: 'A shell bucket', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Hardware store'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the heavy trash bags line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
  ],

  rentalsGap: [
    { item: 'Large steam pot (40+ qt) with raised rack/insert', qtyFlat: 1, note: 'only if steaming your own — the rack keeps crabs above the liquid so they steam, not boil; borrow if you don\'t own one' },
    { item: 'Propane burner / outdoor cooker + full tank', qtyFlat: 1, note: 'only if steaming your own — a big pot of crabs is an outdoor, high-BTU job' },
    { item: 'Long folding tables', qtyPerGuest: 0.15, note: 'long communal tables are the crab feast — roughly one 8ft table per ~6–8 pickers' },
    { item: 'Coolers', qtyPerGuest: 0.1, note: 'one large cooler per ~10 guests for drinks + ice; a separate cooler keeps steamed crabs hot for pickup transport' },
    { item: 'Folding chairs', qtyPerGuest: 0.9, note: 'people sit and pick for hours — enough seats for everyone, borrow if short' },
  ],

  vendors: [
    { category: 'Crab house (steam & season crabs for pickup)', required: false, altToDIY: 'Buy live and steam your own in a rack pot', when: 'T-5d', costRange: [45, 90], costUnit: 'per dozen' },
    { category: 'Seafood / crab supplier (live by the bushel)', required: false, altToDIY: 'Seafood counter at the grocery', when: 'T-5d', costRange: [150, 400], costUnit: 'per bushel' },
    { category: 'Table & chair rental', required: false, altToDIY: 'Own or borrow folding tables/chairs', when: 'T-7d', costRange: [60, 180], costUnit: 'flat' },
    { category: 'Tent / canopy rental (shade over the table)', required: false, altToDIY: 'Own/borrow a pop-up canopy or use the deck', when: 'T-7d', costRange: [50, 150], costUnit: 'flat' },
  ],

  risks: [
    { id: 'r_supply', target: 'rain', trigger: 'Crabs sell out, wrong size, or price spikes (seasonal/weather-driven catch)', severity: 'high', mitigation: 'Call crab houses early; pre-order by size and count at 5 days out. Blue-crab supply and price swing with the season and the day\'s catch — stay flexible on size (larges vs mediums) and have a backup source.' },
    { id: 'r_count', target: 'crab', trigger: 'Run out of crabs (or waste a bushel)', severity: 'med', mitigation: 'Lock headcount at 3 days out and count by adult pickers, not heads — plan ~6–12 crabs/picker, fewer for kids. Order a touch over for the serious pickers; leftover crab meat keeps.' },
    { id: 'r_boil', target: 'crab', trigger: 'Crabs come out boiled/waterlogged instead of steamed', severity: 'med', mitigation: 'Keep the liquid (water + vinegar + beer) below the rack so the crabs steam in vapor, not submerged. Season heavy per layer and steam ~20–30 min until bright red. Throw out dead crabs before cooking; keep live and cooked crabs apart; don\'t crowd the pot — work in batches.' },
    { id: 'r_cold', target: 'crab', trigger: 'Steamed crabs go cold before the table is ready', severity: 'low', mitigation: 'Time pickup/steam to the start of the feast; transport hot in a cooler or insulated box; have the table covered and tools laid out before the crabs land.' },
    { id: 'r_shell', topic: 'cleanup', target: 'vendors-tab', trigger: 'Shell trash overwhelms the cleanup / starts to smell', severity: 'med', mitigation: 'Keep a shell bucket on the table during; roll the paper-and-shell straight into heavy contractor bags; double-bag and get it out of the house/heat quickly (it sours fast in summer).' },
    { id: 'r_seafood', hazard: 'allergy', target: 'allergy', trigger: 'A guest has a shellfish allergy', severity: 'critical', mitigation: 'Ask ahead. Have a clearly separate non-shellfish plate (corn, slaw, potato salad, a grilled item) and keep it away from the crab/shrimp steam and tools.' },
  ],

  contingencies: [
    { id: 'c_supply', when: 'r_supply', plan: 'If your size/source is out: switch sizes (larges⇄mediums), split the order across two crab houses, or pivot to a steamed-shrimp-heavy spread and fewer crabs. Tell guests it\'s market-driven — Marylanders get it.' },
    { id: 'c_count', when: 'r_count', plan: 'Stretch with more shrimp, corn, and sides if crabs run low; if you over-bought, pick the extra meat for crab cakes/dip and send guests home with crabs.' },
    { id: 'c_boil', when: 'r_boil', plan: 'Lower the liquid below the rack and re-steam a fresh batch hotter and shorter; if crabs are waterlogged, pat dry and re-dust heavy with Old Bay.' },
    { id: 'c_shell', when: 'r_shell', plan: 'Stage a second shell bucket and extra bags; do an interim roll-and-bag mid-feast so the table resets clean, and move bagged shell straight outside/to the bin.' },
    { id: 'c_weather', sources: ['kingkooker-boil-burner', 'cpsc-turkey-fryer-2003'], when: 'r_weather', plan: 'Cover the pot and turn off the burner and the gas. The steam pot never goes under a canopy, deck or garage. Move the eating table under cover and steam again when the rain passes.' },
  ],

  // THE DAY'S CUES FOLLOW THE STEAM-OR-ORDER CALL (batch 11, #233 Left). The
  // authored default is pickup: the crab house steams them, she brings them home
  // hot and keeps the rest in a cooler (the coolers note above). The steaming
  // cues are her answer's copy when she steams them herself. copyByAnswer, not
  // a second row, so the run of show keeps the same rows whichever she picks.
  schedules: {
    preparation: [
      { when: 'T0 -1:30', what: 'Steam/boil the corn and shrimp; melt butter; pour vinegar into dipping bowls', copyByAnswer: { steam_vs_order: { 'Steam them myself': 'Steam/boil the corn and shrimp; melt butter; pour vinegar into dipping bowls; if steaming your own crabs, get the pot and liquid ready', 'Buy live, steam in batches': 'Steam/boil the corn and shrimp; melt butter; pour vinegar into dipping bowls; if steaming your own crabs, get the pot and liquid ready' } } },
    ],
    setup: [
      { when: 'T0 -5h', what: 'Confirm the pickup slot with the crab house and the count you’re collecting', whenChoice: { id: 'steam_vs_order', in: ['Order steamed for pickup'] } },
      { when: 'T0 -4h', what: 'Drinks on ice; paper, mallets, knives, shell buckets and rolls of paper towel staged' },
      { when: 'T0 -3h', what: 'Tables papered and the seasoning, vinegar and butter set out' },
      { when: 'T0 -0:30', what: 'Cover the tables thick in newspaper/brown paper, stand a paper-towel roll on each, lay out mallets/knives/butter/vinegar, ice the drinks in coolers' },
      { when: 'T0 -0:10', what: 'Stage the shell bucket(s) and a trash/recycle station within reach of the table; set sides out buffet-style' },
    ],
    program: [
      { when: 'T0', what: 'Doors: paper down, mallets out, drinks on ice' },
      { when: 'T0 +30m', what: 'The crabs hit the table hot from the pickup — Old Bay, vinegar, shell bucket', copyByAnswer: { steam_vs_order: { 'Steam them myself': 'First steam hits the table — Old Bay, vinegar, shell bucket', 'Buy live, steam in batches': 'First steam hits the table — Old Bay, vinegar, shell bucket' } } },
      { when: 'T0 +1:15', what: 'Sides out; the rest of the crabs stay hot, 140°F or hotter, in the cooler', copyByAnswer: { steam_vs_order: { 'Steam them myself': 'Sides out and the second steam goes on', 'Buy live, steam in batches': 'Sides out and the second steam goes on' } } },
      { when: 'T0 +2h', what: 'Second round to the table; refill the seasoning and the paper towels' },
      { when: 'T0 +3h', what: 'Dessert and the last of the picking' },
      { when: 'T0 +4:05', what: 'Wind down: shells bagged, table stripped' },
    ],
    cleanup: [
      { when: 'during', what: 'Keep a shell bucket on the table; refill Old Bay, paper towels, drinks, and ice; do an interim roll-and-bag if the shell piles up' },
      { when: 'T0 +4:00', what: 'Roll the paper-and-shell straight off the table into heavy bags, double-bag and move it outside (it sours fast in heat); wash mallets/knives/dishes; break down tables and coolers' },
      { when: 'T0 +2:30', whenChoice: PUT_AWAY_AT, what: PUT_FOOD_AWAY },
    ],
  },

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'partial',
    note: "This playbook is grounded in the Maryland / DMV (DC–Maryland–Virginia) crab-feast tradition — a regional summer foodway built around the Chesapeake blue crab. The specifics reflect widely-recognized insider practice: crabs bought live by the dozen or the bushel and by size from a crab house, seafood market, or off the dock, at a price that swings with the season and the catch; crabs steamed (the Maryland hallmark — Marylanders do not boil) over water, apple-cider vinegar, and often beer kept below a raised rack, seasoned heavy with Old Bay or J.O. on every layer; the table covered in newspaper or brown kraft paper with a wooden mallet, a crab knife, a stood-up roll of paper towels, and small dishes of melted butter and vinegar per picker; classic sides of corn on the cob, steamed (Old Bay) shrimp, hush puppies, coleslaw, and potato salad; cold beer (National Bohemian / 'Natty Boh' is the local can) alongside soda, water, iced tea, and a lot of ice; and a real cleanup of heavy, fast-souring shell rolled straight off the paper into double-bagged trash. Quantities (~9 crabs per adult picker, a bushel of roughly 5–7 dozen feeding ~8–12) are common Maryland crab-feast planning rules of thumb. Crab pricing uses Captain White's July 2–4 2026 as one verified DMV reference — local crab houses and watermen vary. Non-crab quantities and cost factors remain synthesized.",
    sources: [
      "Captain White's Seafood (Oxon Hill, MD; it left the Maine Ave Fish Market in Nov 2021) — posted price sheet July 2–4 2026. One DMV reference point; prices at local crab houses, seafood markets, and off the dock will vary. Full price ladder (dozen / 2 dozen / half bushel / bushel by size and gender) stored in p_crabs.priceLadder.",
    ],
  },
};

export default crabFeast;
