// Brunch — Event OS host playbook (data only).
//
// Authored 12/12/2026 on the owner's report "There is not Brunch event and
// playbook." Until now "Brunch" was an alias of Dinner Party (eventTaxonomy,
// audit lane B 11/22/2026, so Easter and Mother's Day brunch stopped opening on
// a cookout). A brunch is its own meal: late morning, eggs at the center, a
// sweet-and-savory spread, coffee and juice with an optional mimosa or Bloody
// Mary bar, usually a buffet.
//
// NO PRICE IS NEW. Every priced line either reuses a line another playbook
// already prices (read from that playbook below, so the band, the sources and
// the claim are the same object) or cites a source already registered in
// knowledge/costProvenance.js. Dishes with no registered price (pastries,
// bacon, bagels and lox) are not on the list; they are named as alternatives
// with no price. The pescatarian main (fishMain) is priced by salmon-retail-2026.
//
// SIZING (research relayed 12/12/2026; URLs read through Exa, not registered as
// sources, so the quantity provenance below is labeled heuristic):
//   • Eggs 2 per adult guest: webstaurantstore.com/article/1013/catering-portion-size-guide.html,
//     nicoletcollege.pressbooks.pub/catering/chapter/how-much-food-to-prepare-2/,
//     getpauly.com/en/brunch-shopping-list (a private chef uses 2.5 when eggs
//     are the whole main: theprivatecheflosangeles.com/brunch-catering-los-angeles).
//   • Breakfast potatoes about 5-6.4 oz a guest (getpauly; the private chef):
//     0.35 lb, the middle.
//   • Fruit 4-6 oz (nicolet), about 5 oz (getpauly, hostpartyplay.com/tools/brunch):
//     0.31 lb, about 5 oz.
//   • French toast 1-2 pieces a guest (webstaurantstore): a loaf per 6 guests
//     is about 2 slices each (our arithmetic on a 12-slice loaf).
//   • Coffee 1-2 cups (webstaurantstore, thepartyideashub.com/articles/how-to-host-a-brunch-party);
//     juice 1-2 cups (webstaurantstore). Mimosas: 2-3 a drinking guest, a 750 ml
//     bottle makes about 8 (the private chef); the registered bar-provision-2026
//     rate (a bottle per 4-5 guests) is the one used, so the line stays grounded.
//   • 60% savory to 40% sweet; a 25-guest brunch is 5-6 dishes: an egg dish, a
//     sweet bake, a breakfast meat, fruit, pastries, coffee and mimosas (hostpartyplay).
// TIMING: start 10 a.m. to noon, 11 the sweet spot, 2-3 hours (thegourmethost.com,
// thepartyideashub, sundaytable.co, brunchandbatter.com). The run of show is
// thepartyideashub's reverse timeline for an 11 a.m. start. The engine already
// buckets a Brunch into the 'morning' day part (startTime MORNING_TYPE,
// estimatorFactors TIME_OF_DAY_SLOTS).
// FOOD SAFETY: USDA FSIS via thepartyideashub, and the FSIS entries the corpus
// already registers (fsis-danger-zone): two hours out, one above 90°F.
// DIETARY DISHES: thegourmethost, ordinaryandhappy.com/brunch-food-ideas,
// intermenu.io/en/blog/brunch-menu-ideas.
import dinnerParty from './dinnerParty';
import bridalShower from './bridalShower';
import friendsgiving from './friendsgiving';
import housewarming from './housewarming';
import repast from './repast';

// A line another playbook already prices, read from it (never retyped), with
// this playbook's own quantity, name and note laid over it.
import { ALLERGY_OPTIONS } from '../../dietOptions';
import { TIME_OUT_LIMIT, ALLERGY_CHECK, ALLERGY_SEALED } from '../sharedSafety';
const reuse = (pb, id, over = {}) => {
  const src = (pb.purchases || []).find((p) => p.id === id);
  if (!src) throw new Error(`brunch: ${pb.type} has no purchase ${id}`);
  return { ...src, ...over };
};

const MIMOSA = 'Mimosa bar';
const BLOODY = 'Mimosa + Bloody Mary bar';
const DRY = 'No alcohol (coffee, tea and juice)';
const ALL_SAVORY = 'All savory, no sweet dish';
const BAKED = 'Baked egg dish (strata, frittata or quiche)';
const STATION = 'Egg station (cooked to order)';
const BOTH_EGGS = 'Both';

const SIZING_NOTE = 'Research relayed 12/12/2026 (see the header of data/brunch.js for each URL). Not a registered source, so labeled heuristic.';

const brunch = {
  type: 'Brunch',
  // What the time she types means (lib/eventAnchor): when guests arrive. The
  // hot dishes reach the buffet ten minutes before (the run of show below).
  timeAnchor: { means: 'arrival' },
  vegMain: 'Spinach & feta frittata',
  // The meatless main when any guest is vegan, declared free of every animal product.
  vegMainVegan: 'Tofu scramble with peppers and onions',
  // THE PESCATARIAN MAIN (12/12/2026): the engine's default fish main is the
  // Fish Fry's catfish or whiting fillets, which is not a brunch plate. Same
  // shape as that row; priced by the registered salmon-retail-2026 (fresh
  // fillet $8-12/lb, frozen store-brand $5.50-7.50/lb). Smoked salmon on bagels
  // is the classic, but no registered source prices smoked salmon.
  fishMain: {
    item: 'Salmon fillet (roasted, served with the eggs)',
    qtyPerGuest: 0.33, unit: 'lb', where: ['Grocery', 'Fish market', 'Costco'],
    unitCostRange: [5.5, 12],
    provenance: { tier: 'heuristic', confidence: 'medium', verificationStatus: 'synthesized', sources: [], lastVerified: '2026-12-12', note: 'One source (webstaurant-protein-2026), so not claimed as researched. The same 0.33 lb a guest as the ham it stands in for: the low end of the 4-6 oz cooked protein a plated meal takes.', claim: 'About a third of a pound of fish a guest when eggs share the plate', sufficientWhen: 'A brunch catering guide states a fish portion per guest.' },
    costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['salmon-retail-2026'], lastVerified: '2026-12-12', claim: 'Farmed Atlantic salmon at grocery 2026: frozen store-brand fillet $5.50-7.50/lb, fresh fillet $8-12/lb. The band runs from frozen to fresh.', sufficientWhen: 'A shelf price at the host\'s own store.' },
  },
  solveFamily: 'home_gathering',
  family: 'home_hosted',
  recordKind: 'event',
  version: '1.0.0',
  meta: {
    summary:
      'A late-morning meal at home: an egg dish at the center, something sweet and something savory, fruit, coffee and juice, and a mimosa bar if you want one. Most brunches are a buffet, so the plan is built to have the hot food ready when the doors open and the host out of the kitchen by then.',
    typicalGuests: { low: 6, default: 12, high: 25 },
    // 2-3 hours (thegourmethost, thepartyideashub): the middle.
    typicalDurationHours: 2.5,
    // The casual-invite window the corpus already uses (Dinner Party, Friendsgiving).
    leadTimeDays: 21,
    hostDifficulty: 'moderate',
    // DERIVED, NOT AUTHORED: this playbook's own food plan per guest (default
    // picks), measured 12/12/2026 at 6, 10, 20, 40 and 75 guests — the lowest
    // perGuestLow and the highest perGuestHigh — so food alone never prices
    // above the whole event (foodAloneCostsMoreThanTheEvent.test.js).
    perGuestCost: { low: 8, high: 27, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'The coffee is poured and the first plates come off the buffet while it is still morning.',
    'Someone raises a mimosa (or an orange juice) and says why everyone is here.',
    'The table lingers over a second cup long after the eggs are gone.',
  ],

  decisions: [
    { id: 'format', label: 'Buffet, seated, or a mix?', options: ['Buffet', 'Seated (family-style)', 'Hybrid: the main dish plated, the rest self-serve'], default: 'Buffet',
      recommendedWhen: [{ when: { guests: { lt: 8 } }, pick: 'Seated (family-style)', because: 'under eight, everyone fits at one table' }, { when: { guests: { gte: 8 } }, pick: 'Buffet', because: 'at eight or more a buffet keeps you out of the kitchen' }],
      defaultWhy: 'A buffet is the default: most brunches are 8 to 25 guests, and it lets you eat with them. Change it to seated for a small table.',
      when: 'T-14d', blocks: ['rentals', 'seating'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive',
      priorityBasis: { rationale: 'It sets serveware and table layout, and it stays easy to change early.', tier: 'reasoned' },
      why: 'Seated suits 4 to 8 guests, a buffet 8 to 25 or more, and a hybrid 6 to 10 (thegourmethost, thepartyideashub). Buffet order: plates, the egg dish, the meat, the sweet dish, fruit, napkins and cutlery; drinks on their own table.' },
    { id: 'eggs', noCostEffect: true, label: 'A baked egg dish, or an egg station?', options: [BAKED, STATION, BOTH_EGGS], default: BAKED,
      defaultWhy: 'A baked egg dish is the default: scrambled eggs for a crowd are the hardest thing to time, and a strata or frittata goes in the oven and comes out ready. Change it to the station if someone can stand at the stove the whole time.',
      when: 'T-14d', blocks: ['menu', 'cook_schedule'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive',
      priorityBasis: { rationale: 'It decides whether the host is at the stove when guests arrive.', tier: 'reasoned' },
      why: 'The same eggs either way (about 2 a guest); what changes is when they cook. A baked dish is assembled the night before and baked the morning of; a station needs a helper at the stove the whole time.' },
    { id: 'sweet_savory', costViaLines: true, label: 'How much of the spread is sweet?', options: ['Savory-leaning (about 60/40)', 'Half sweet, half savory', ALL_SAVORY], default: 'Savory-leaning (about 60/40)',
      defaultWhy: 'About 60% savory to 40% sweet is the usual balance (hostpartyplay): the eggs and ham, plus one sweet bake. Change it if your crowd leans sweet, or skip the sweet dish.',
      when: 'T-14d', blocks: ['food', 'menu'], weight: 'low', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive',
      priorityBasis: { rationale: 'It adds or drops the sweet bake from the list.', tier: 'reasoned' },
      why: 'The sweet dish is a French toast bake, assembled the night before. All savory drops it.' },
    { id: 'drinks', drinksCall: true, guestsBring: { option: 'Guests bring their own', ownDrinks: true }, costViaLines: true, ask: 'A mimosa bar, a Bloody Mary bar too, or no alcohol?', label: 'Drinks', options: [MIMOSA, BLOODY, DRY, 'Guests bring their own'], default: MIMOSA,
      defaultWhy: 'A mimosa bar is the default: sparkling wine and juice, with the juice doubling as the no-alcohol pour. Change it if your guests don\'t drink.',
      when: 'T-14d', blocks: ['beverage_purchases'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive',
      priorityBasis: { rationale: 'It sets the bottles and glassware, and it is easy to change at the store.', tier: 'reasoned' },
      why: 'Coffee, tea and juice are on the list whatever you pick. A mimosa bar adds sparkling wine; a Bloody Mary bar adds vodka, mix and garnish.' },
    { id: 'allergies', ask: 'Does anyone have a food allergy?', label: 'Allergies', decisionType: 'multi', timingCategory: 'invitation', options: [...ALLERGY_OPTIONS], default: null, when: 'T-14d', blocks: ['menu'], weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'Eggs, dairy and wheat are in most brunch dishes, so an allergy has to be known before the menu locks.', tier: 'reasoned' }, why: 'Eggs, milk and wheat are three of the nine major allergens and most brunch dishes carry all three. Ask with the invite and label every dish card.' },
    { id: 'dietary', ask: 'Any vegetarians or diets to cook around?', label: 'Diets and preferences', decisionType: 'multi', timingCategory: 'invitation', options: ['Vegetarian', 'Vegan', 'Pescatarian', 'Dairy-free', 'Halal', 'Kosher', 'Alcohol-free'], default: null, when: 'T-14d', blocks: ['menu'], weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'A diet is a preference, not a danger, but a table with no main for a guest is a failed menu; ask before it locks.', tier: 'reasoned' }, why: 'A vegetarian, vegan, halal or kosher guest needs a main they can eat, not just the sides. Ask with the invite, and plan that dish before the menu locks.' },
  ],

  milestones: [
    { id: 'br_setdate', name: 'Set date + guest count', facts: ['date-set'], offsetDays: 21, owner: 'host', category: 'planning', risk: null },
    { id: 'br_invite', name: 'Send invites + ask dietary/allergy + RSVP', offsetDays: 18, owner: 'host', dependsOn: ['br_setdate'], category: 'guest', risk: { ifDelayed: 'Low RSVP visibility → wrong egg and food quantities', severity: 'med' } },
    { id: 'br_menu', name: 'Lock the menu (egg dish, sweet bake, a vegetarian main)', offsetDays: 14, owner: 'host', dependsOn: ['br_invite'], category: 'food', risk: { ifDelayed: 'No shopping list or bake plan', severity: 'high' } },
    { id: 'br_rentals', name: 'Confirm plates, mugs, flutes and seating', offsetDays: 7, owner: 'host', dependsOn: ['br_menu'], category: 'rental', risk: { ifDelayed: 'Not enough mugs or flutes on the morning', severity: 'med' } },
    { id: 'br_rsvp_close', name: 'Confirm final headcount (chase the maybes)', nameByMode: { count: 'Confirm final headcount' }, offsetDays: 3, owner: 'host', dependsOn: ['br_invite'], category: 'guest', risk: { ifDelayed: 'Over or under-buy eggs and food', severity: 'high' } },
    { id: 'br_shop', name: 'Shop: groceries, coffee, juice, sparkling; bake any breads', offsetDays: 2, owner: 'host', dependsOn: ['br_menu', 'br_rsvp_close'], category: 'shopping', risk: { ifDelayed: 'A morning-of store run', severity: 'med' } },
    { id: 'br_prep_ahead', name: 'Night before: assemble the bakes, cut fruit, chill drinks, set the buffet', offsetDays: 1, owner: 'host', dependsOn: ['br_shop'], category: 'food', risk: null },
    { id: 'event', name: 'The brunch', offsetDays: 0, owner: 'host', dependsOn: ['br_prep_ahead'], category: 'event', risk: null },
  ],

  tasks: [
    { id: 't_invite', target: 'invite', facts: ['invites-out'], milestoneId: 'br_invite', phase: 'guest', label: 'Send the invite with the date, a late-morning start time, the address, an allergy ask and an RSVP-by date', when: 'T-18d' },
    { id: 't_rsvp_chase', target: 'chase', facts: ['replies-chased'], milestoneId: 'br_rsvp_close', phase: 'guest', label: 'Chase non-responders; lock the count', when: 'T-3d' },
    { id: 't_shop', target: 'list', facts: [], shopClock: true, milestoneId: 'br_shop', phase: 'shopping', label: 'Shop the groceries and drinks on your list', when: 'T-2d' },
    { id: 't_assemble', target: 'none', facts: [], milestoneId: 'br_prep_ahead', phase: 'food', whenChoice: { id: 'eggs', in: [BAKED, BOTH_EGGS] }, label: 'Assemble the strata or frittata mix and refrigerate it unbaked', when: 'T-1d evening' },
    { id: 't_french_toast', target: 'none', facts: [], milestoneId: 'br_prep_ahead', phase: 'food', whenChoice: { id: 'sweet_savory', not: [ALL_SAVORY] }, label: 'Assemble the French toast bake and refrigerate it overnight', when: 'T-1d evening' },
    { id: 't_station_helper', target: 'none', facts: [], milestoneId: 'br_prep_ahead', phase: 'food', whenChoice: { id: 'eggs', in: [STATION, BOTH_EGGS] }, label: 'Ask one person to run the egg station so you are not at the stove when guests arrive', when: 'T-3d' },
    { id: 't_fruit', target: 'none', facts: [], milestoneId: 'br_prep_ahead', phase: 'food', label: 'Cut melon, pineapple and grapes (berries wait for the morning)', when: 'T-1d evening' },
    { copyByAnswer: { '@noBar': 'Chill the juice' }, id: 't_chill', target: 'none', facts: [], milestoneId: 'br_prep_ahead', phase: 'beverage', label: 'Chill the sparkling wine and the juice', when: 'T-1d evening' },
    { id: 't_bloody_base', target: 'none', facts: [], milestoneId: 'br_prep_ahead', phase: 'beverage', whenChoice: { id: 'drinks', in: [BLOODY] }, label: 'Mix the Bloody Mary base without the vodka and refrigerate it', when: 'T-1d evening' },
    { id: 't_table', target: 'none', facts: [], milestoneId: 'br_prep_ahead', phase: 'setup', label: 'Set the buffet in order: plates, the egg dish, the meat, the sweet dish, fruit, napkins and cutlery; drinks on their own table', when: 'T-1d evening' },
    { id: 't_labels', protects: 'diet', target: 'day', facts: [], milestoneId: 'event', phase: 'food', label: 'Put a card on every dish that names its eggs, dairy, wheat and nuts', when: 'T0 -1h' },
    { id: 't_hot', target: 'day', facts: [], milestoneId: 'event', phase: 'food', label: 'Hot dishes to the buffet; keep them hot and refill with small platters', when: 'T0 -0:10' },
    { id: 't_putaway', target: 'day', facts: [], milestoneId: 'event', phase: 'cleanup', label: 'Leftovers into the fridge within two hours of going out (1 hour above 90°F)', when: 'T0 +2:00' },
  ],

  purchases: [
    // ── Mains ──
    { id: 'p_eggs', item: 'Eggs (for the egg dish or the station)', category: 'food', qtyPerGuest: 2, unit: 'eggs', where: ['Grocery', 'Costco'], unitCostRange: [0.18, 0.18], essential: true, buyAt: 'T-2d',
      note: 'About 2 eggs a guest, whether they are baked into a strata or frittata or cooked to order. If a quiche is also served, cut back.',
      provenance: { tier: 'heuristic', confidence: 'medium', verificationStatus: 'synthesized', sources: [], note: `${SIZING_NOTE} Eggs 2 per adult guest: webstaurantstore, nicolet college, getpauly; 2.5 when eggs are the whole main (a private chef).` },
      costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['bls-staples-2026'], lastVerified: '2026-12-12', claim: 'BLS US city average, June 2026: eggs $2.14 a dozen, about $0.18 an egg (our division).', sufficientWhen: 'A dozen at the host\'s own store.' } },
    // The ham is repast's spiral-ham row: same band, same sources, same claim.
    reuse(repast, 'p_protein_ham', {
      // Grocery, not butcher: both ham sources are grocery shelf prices (storeKind
      // 'grocery'). Repast's band also prices chicken, so the ham carries its own
      // band from the two ham sources alone: the USDA average to the Whole Foods
      // half ham (the $0.85 promo floor is left out, as repast's claim says).
      item: 'Spiral ham (sliced, warmed)', priceBase: 'grocery', qtyPerGuest: 0.33, buyAt: 'T-2d', unitCostRange: [2.25, 5.6],
      costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['ham-usda-2026', 'ham-retailer-2026'], lastVerified: '2026-12-12', claim: 'Bone-in spiral ham per pound: the USDA weekly retail report puts a conventional bone-in spiral-sliced half ham at $2.25/lb across 30,425 stores (Easter week 2026); retailer prices run up to about $5.60/lb (Whole Foods bone-in half ham). The $0.85 store-brand floor is a holiday loss-leader, so the band starts at the USDA average.', sufficientWhen: 'A spiral ham shelf price outside a holiday promotion.' }, where: ['Grocery', 'Costco', 'Butcher'],
      alternatives: ['Bacon or breakfast sausage (2 to 3 slices or links a guest)'],
      note: 'About a third of a pound a guest: the eggs share the plate. Warms in the oven while the egg dish bakes.',
      provenance: { tier: 'heuristic', confidence: 'medium', verificationStatus: 'synthesized', sources: [], lastVerified: '2026-12-12', note: 'One source, so not claimed as researched: webstaurant-protein-2026 puts bone-in ham at 5-8 oz a person as a main; 0.33 lb (about 5 oz) is its low end because the eggs are the other protein.', claim: 'About 0.33 lb of bone-in ham a guest at a brunch where eggs are also served', sufficientWhen: 'A brunch catering guide states a ham portion per guest.' },
    }),
    // ── Sides ──
    reuse(friendsgiving, 'p_potatoes', {
      item: 'Breakfast potatoes (diced, roasted)', qtyPerGuest: 0.35, buyAt: 'T-2d', whenChoice: undefined, friendsBringWhen: undefined,
      note: 'About 5 to 6 ounces of raw potatoes a guest, roasted on a sheet pan.',
      provenance: { tier: 'heuristic', confidence: 'medium', verificationStatus: 'synthesized', sources: [], note: `${SIZING_NOTE} Breakfast potatoes about 5-6.4 oz a guest (getpauly; a private chef): 0.35 lb, the middle.` },
    }),
    reuse(housewarming, 'p_fruit', {
      item: 'Fruit platter (melon, grapes, berries)', qtyPerGuest: 0.31, buyAt: 'T-2d',
      note: 'About 5 ounces a guest. Cut melon and grapes the night before; berries the morning of.',
      provenance: { tier: 'heuristic', confidence: 'medium', verificationStatus: 'synthesized', sources: [], note: `${SIZING_NOTE} Fruit 4-6 oz (nicolet), about 5 oz (getpauly, hostpartyplay).` },
    }),
    reuse(dinnerParty, 'p_bread', {
      item: 'Bread for the French toast bake (brioche or challah)', qtyFlat: 1, qtyPer: 6, unit: 'loaf per 6 guests', essential: true, buyAt: 'T-2d',
      whenChoice: { id: 'sweet_savory', not: [ALL_SAVORY] },
      alternatives: ['Store-brand sandwich bread — the cheapest loaf, still soaks well'],
      note: 'A loaf per 6 guests is about 2 slices each. Soaked overnight in the eggs and milk, baked the morning of.',
      provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: `${SIZING_NOTE} French toast 1-2 pieces a guest (webstaurantstore); a 12-slice loaf for 6 guests is our arithmetic.` },
    }),
    // ── Drinks ──
    reuse(bridalShower, 'p_coffee', { item: 'Ground coffee (a 40-cup urn per ~25 guests)', note: 'Coffee is the workhorse at a brunch: 1 to 2 cups a guest (webstaurantstore, thepartyideashub). Start it brewing 30 minutes before the doors.' }),
    reuse(bridalShower, 'p_coffee_tea'),
    reuse(bridalShower, 'p_coffee_cream'),
    reuse(bridalShower, 'p_coffee_sugar'),
    reuse(bridalShower, 'p_juice', {
      item: 'Orange juice (and a second flavor)', qtyPerGuest: 0.15, essential: true,
      note: 'About 1 to 2 cups a guest to drink (webstaurantstore) plus about 3 ounces in each mimosa: 0.15 gal a guest. Real 100% juice, not a juice drink.',
      provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: `${SIZING_NOTE} Juice 1-2 cups a guest; a mimosa is 3 oz sparkling + 3 oz juice (a private chef).` },
    }),
    reuse(bridalShower, 'p_bubbly', { friendsBringWhen: { id: 'drinks', in: ['Guests bring their own'] }, whenChoice: { id: 'drinks', in: [MIMOSA, BLOODY, 'Guests bring their own'] }, dependsOnDecision: 'drinks' }),
    // The Bloody Mary bar is Dinner Party's cocktail batch (one mid-shelf bottle,
    // mixers and citrus, cited), split per product the way that line is.
    reuse(dinnerParty, 'p_cocktail', {
      id: 'p_bloody', item: 'Bloody Mary mixer', qtyFlat: 1, qtyPer: 10, unit: 'batch (serves ~10)',
      whenChoice: { id: 'drinks', in: [BLOODY] }, dependsOnDecision: 'drinks',
      note: 'One batch per about 10 guests. Mix the base the night before without the vodka.',
    }),
    reuse(dinnerParty, 'p_cocktail_spirits', { id: 'p_bloody_vodka', partOf: 'p_bloody', pricedWith: 'p_bloody', item: 'Vodka for the Bloody Marys', qtyPer: 10, whenChoice: { id: 'drinks', in: [BLOODY] }, dependsOnDecision: 'drinks' }),
    reuse(dinnerParty, 'p_cocktail_garnish', { id: 'p_bloody_garnish', partOf: 'p_bloody', pricedWith: 'p_bloody', item: 'Celery for the garnish', qtyPer: 10, where: ['Grocery'], whenChoice: { id: 'drinks', in: [BLOODY] }, dependsOnDecision: 'drinks' }),
    reuse(dinnerParty, 'p_water', { buyAt: 'T-2d' }),
    reuse(bridalShower, 'p_ice', { note: 'About 1.5 lb a guest: the juice and sparkling on ice, and cold platters kept cold.' }),
    // ── Supplies ──
    reuse(bridalShower, 'p_tableware'),
    reuse(bridalShower, 'p_tableware_cups'),
    reuse(bridalShower, 'p_tableware_flutes', { whenChoice: { id: 'drinks', in: [MIMOSA, BLOODY] } }),
    reuse(bridalShower, 'p_tableware_napkins'),
    reuse(bridalShower, 'p_tableware_cutlery'),
    reuse(dinnerParty, 'p_flowers'),
    reuse(dinnerParty, 'p_paper'),
    reuse(bridalShower, 'p_cleanup'),
    reuse(bridalShower, 'p_cleanup_towels'),
  ],

  rentalsGap: [
    { item: 'Plates', qtyPerGuest: 1.5, note: 'a second plate for going back to the buffet' },
    { item: 'Coffee mugs', qtyPerGuest: 1, note: 'the real constraint at a brunch; borrow if short' },
    { whenChoice: { bar: true }, item: 'Champagne flutes', qtyPerGuest: 1, note: 'for the mimosa bar' },
    { item: 'Chafing dishes or warming trays', qtyFlat: 2, note: 'to hold the egg dish and the ham at 140°F or above' },
    { item: 'Serving platters + utensils', qtyFlat: 5, note: 'egg dish, meat, sweet bake, potatoes, fruit' },
  ],

  // The run of show for an 11 a.m. start, back-timed from the doors (thepartyideashub).
  schedules: {
    cooking: [
      { when: 'T0 -3h', what: 'Oven on; fill the coffee urn so it is ready to switch on' },
      { when: 'T0 -2:30', what: 'Casseroles (strata, French toast bake) out of the fridge' },
      { when: 'T0 -2h', what: 'Bake the egg dish' },
      { when: 'T0 -1:15', what: 'Ham into the oven to warm; potatoes on sheet pans' },
      { when: 'T0 -0:45', what: 'Plate the fruit (berries now)' },
      { when: 'T0 -0:30', what: 'Coffee brewing; ice, juice and sparkling out' },
      { when: 'T0 -0:15', what: 'Egg dish out of the oven' },
    ],
    setup: [
      { when: 'T0 -1:30', what: 'Chafing dishes or warming trays on the buffet' },
      { when: 'T0 -0:50', what: 'Mugs and flutes out on the drinks table' },
    ],
    program: [
      { copyByAnswer: { '@noBar': 'Doors: coffee or juice in every hand' }, when: 'T0', what: 'Doors: coffee or a mimosa in every hand' },
      { when: 'T0 +0:15', what: 'The buffet opens' },
      { copyByAnswer: { '@noBar': 'A toast, with an orange juice' }, when: 'T0 +0:45', what: 'A toast, with a mimosa or an orange juice' },
      { when: 'T0 +1:00', what: 'Refill the platters with small fresh batches' },
      { when: 'T0 +1:30', what: 'Second cup of coffee' },
      { when: 'T0 +2:30', what: 'Wind down' },
    ],
    cleanup: [
      { when: 'during', what: 'Swap platters for fresh small ones instead of topping up a warm one' },
      { when: 'T0 +2:00', what: 'Leftovers into containers, run the dishwasher, bottles to recycling' },
    ],
  },

  vendors: [
    // Drop-off catering is Dinner Party's cited row.
    { ...dinnerParty.vendors.find((v) => v.category === 'Catering'), altToDIY: 'Drop-off brunch catering (the egg dish and the meat) takes the oven timing off the host' },
  ],

  risks: [
    { id: 'r_dietary', hazard: 'allergy', target: 'allergy', trigger: 'Menu locked before allergies collected', severity: 'critical', mitigation: 'Ask with the invite, plan one vegetarian main, and put a card on every dish naming what is in it, since most have eggs, milk or wheat.' },
    { id: 'r_eggs_timing', target: 'food', trigger: 'Scrambled eggs cooked to order for a crowd', severity: 'high', mitigation: 'Bake the eggs (strata, frittata or quiche) unless someone can run the stove the whole time.' },
    { id: 'r_buffet_time', hazard: 'food-poisoning', target: 'food', trigger: 'Egg dishes and fruit sitting out past two hours (1 hour above 90°F)', severity: 'critical', mitigation: 'Nothing perishable out more than two hours (one above 90°F); hot food at 140°F or above, cold food on ice; refill with small platters (USDA FSIS).' },
  ],

  contingencies: [
    { id: 'c_eggs_late', trigger: 'The egg dish is not set when guests arrive', plan: 'Open with coffee, fruit and the sweet bake; the eggs follow in 15 minutes. Nobody minds a slower brunch.', severity: 'med' },
    { id: 'c_coffee_out', trigger: 'Coffee runs out', plan: 'Start a second pot as soon as the urn is half empty; tea and juice carry the gap.', severity: 'low' },
    { id: 'c_unknownallergy', sources: ['fsis-big9'], trigger: 'A guest reveals a restriction you didn\'t know about', plan: `${ALLERGY_CHECK} ${ALLERGY_SEALED}`, severity: 'critical' },
  ],

  dayOfChecklist: [
    { id: 'food', label: 'Food safety', detail: 'Hot dishes at 140°F or above, cold ones on ice, nothing perishable out longer than ' + TIME_OUT_LIMIT + '.', severity: 'high' },
    { id: 'allergies', label: 'Allergy cards on every dish', detail: 'A card on every dish naming its eggs, dairy, wheat and nuts. Guests with an allergy ask before they eat; a card flags a dish to check and never clears it. Have the vegetarian main ready for guests who eat that way.', severity: 'high' },
    { id: 'kitchen', label: 'Oven plan', detail: 'The egg dish, the ham and the sweet bake fit the oven in the order you planned.', severity: 'med' },
    { id: 'cleanup', label: 'Cleanup ready', detail: 'An empty dishwasher and a bin for the platters coming back.', severity: 'low' },
  ],

  knowledge: {
    governanceVersion: '1.1.0',
    verificationStatus: 'cited',
    note: 'Authored 12/12/2026. Prices: every priced line reuses another playbook\'s cited line or a registered COST_SOURCES entry (bls-staples-2026 for eggs, salmon-retail-2026 for the pescatarian main). Sizing and timing: research relayed 12/12/2026 (URLs in the data/brunch.js header), not registered, so labeled heuristic. Food safety: USDA FSIS.',
    sources: ['fsis-danger-zone', 'fsis-temp-chart', 'fsis-leftovers'],
  },
};

export default brunch;
