import { tripKind, isTripAsk } from './tripCopy';  // itself import-free, so this stays a leaf the guest invite can load
// ─── THE STAY TYPES, ONE TABLE (owner 12/15/2026: "for trips food seems incomplete for types of stays") ─────────────
// A trip's food is not one shape. An all-inclusive resort covers the meals; a hotel covers a room and maybe breakfast; a rental
// house has a kitchen and someone cooking; a cruise has dining and a specialty request. Before this table the app could record
// only two of those (a room block, a host-arranged Airbnb) and read one fact from them, the kitchen.
//
// ONE TABLE, ONE READER. Every stay type is a row below. The stay is ONE field on the event (`event.stayType`, an id from this
// table); an old event with none reads as before: `stayTypeOf` falls back to the "How are guests staying?" answer, and with
// neither it is null, which is today's behavior (nothing here changes). The food page, the food asks, the kitchen and the
// meal plans offered all read this table; nothing else lists a stay type. A LEAF: no imports but tripCopy's one trip test, so the guest invite can load it.
//
// Fields, per stay:
//   kitchen   true | false | null   a kitchen the host cooks in (null: unknown, the host is asked)
//   meals     'all' | 'some' | 'none'   whether the stay itself serves the meals ('all': the page says so and plans the exceptions)
//   plans     the meal plans offered (tripMeals MEAL_PLANS ids), or [] when the stay settles it
//   asks      ids in STAY_ASKS: the questions this stay raises for the food, in order
//   diets     false: a trip with this stay offers no diet choices (dietChoicesOffered); absent: it does. The allergies are asked on every stay
//   pick      the "How are guests staying?" answer that reads as this stay for an old event with no stayType, or null
export const STAY_TYPES = [
  { id: 'allInclusive', label: 'An all-inclusive resort', sub: 'Meals and drinks are in the price', kitchen: false, meals: 'all', plans: [], asks: ['exceptions', 'dietaryTold', 'extras'], pick: null },
  { id: 'hotel', label: 'A hotel or room block', sub: 'A room, maybe breakfast', diets: false, kitchen: false, meals: 'some', plans: ['own', 'dinners'], asks: ['breakfast', 'dinnersOut', 'foodBudget'], pick: 'A room block, no commitment' },
  { id: 'rental', label: 'A house we rent', sub: 'Airbnb, Vrbo, a house with a kitchen', kitchen: true, meals: 'none', plans: ['own', 'dinners', 'house'], asks: ['cook', 'groceries', 'foodBudget'], pick: 'A host-arranged Airbnb' },
  { id: 'cabin', label: 'A cabin or campsite', sub: 'Cooking on a stove or a fire', kitchen: true, meals: 'none', plans: ['own', 'house'], asks: ['cook', 'groceries', 'gear'], pick: null },
  { id: 'cruise', label: 'A cruise', sub: 'Dining is on the ship', kitchen: false, meals: 'all', plans: [], asks: ['cruiseDining', 'dietaryTold', 'extras'], pick: null },
  { id: 'hostel', label: 'A hostel', sub: 'A shared kitchen, or a place nearby', kitchen: null, meals: 'none', plans: ['own', 'dinners'], asks: ['breakfast', 'dinnersOut', 'foodBudget'], pick: null },
  { id: 'family', label: 'With family or friends', sub: 'Someone is hosting you', kitchen: true, meals: 'some', plans: ['own', 'dinners', 'house'], asks: ['hosting', 'cook', 'foodBudget'], pick: null },
  { id: 'dayTrip', label: 'A day trip, no overnight', sub: 'Back home the same day', kitchen: false, meals: 'none', plans: ['own', 'dinners'], asks: ['dinnersOut', 'foodBudget'], pick: null },
  { id: 'mix', label: 'A mix of places', sub: 'Different stays on different nights', kitchen: null, meals: 'some', plans: ['own', 'dinners', 'house'], asks: ['dinnersOut', 'foodBudget'], pick: null },
];

// The questions a stay raises. Each is an ordinary optioned call (settled inline like any other), built by stayFoodDecisionsFor.
export const STAY_ASKS = {
  exceptions: { ask: 'Any dinners out to reserve?', label: 'Dinners out', options: ['Yes, a specialty dinner or two', 'No, everything is in the resort'], why: 'Meals are covered, so the only food questions left are the dinners you want a table for.' },
  dietaryTold: { ask: 'Has the stay been told about food needs?', label: 'Food needs told to the stay', options: ['Yes, they have the list', 'Not yet', 'No one has food needs'], why: 'A resort or a ship can plan for an allergy only if it is told before you arrive.' },
  extras: { ask: 'Are drinks and tips in the price?', label: 'Drinks and tips', options: ['Yes, all in the price', 'Drinks cost extra', 'Tips cost extra', 'Both cost extra'], why: 'This is the part of an all-in price that people pay for on top.' },
  breakfast: { ask: 'Is breakfast included?', label: 'Breakfast', options: ['Yes, it comes with the room', 'No, we find our own'], why: 'It changes whether the first meal of each day is planned.' },
  dinnersOut: { ask: 'How do you handle dinners out?', label: 'Dinners out', options: ['Reserve a group table', 'Each person on their own', 'A mix of both'], why: 'A table for the whole group needs a booking; the rest can wait.' },
  foodBudget: { ask: 'About what is each person spending on food a day?', label: 'Food a day, each', options: ['Under $50', '$50 to $100', 'Over $100'], why: 'One number everyone can plan around, written down before the trip.' },
  cook: { ask: 'Who cooks?', label: 'Who cooks', options: ['We take turns', 'One person cooks', 'A private chef', 'Mostly we eat out'], why: 'A kitchen only helps if someone owns each meal.' },
  groceries: { ask: 'How do the groceries get bought?', label: 'Groceries', options: ['One person shops, then we split it', 'Everyone brings something', 'A grocery delivery'], why: 'The shopping list is the plan when there is a kitchen. Someone has to own it.' },
  gear: { ask: 'Who is bringing the cooking gear?', label: 'Cooking gear', options: ['Everyone brings their own', 'One person brings it for the group', 'The place provides it'], why: 'A stove, a cooler and a pan are the three things nobody remembers until dinner.' },
  hosting: { ask: 'How will you thank the people hosting you?', label: 'Thanking the hosts', options: ['Bring a gift', 'Take them out to dinner', 'Cook a night', 'Cover the groceries'], why: 'Staying with family or friends is a favor, and a plan for the thanks keeps it one.' },
  cruiseDining: { ask: 'What dining does the fare include?', label: 'Dining on the ship', options: ['Main dining only', 'Main dining and a specialty night', 'All dining is included'], why: 'Most cruisers pay for something past the fare, and specialty dining is the usual one.' },
};

const BY_ID = Object.fromEntries(STAY_TYPES.map((s) => [s.id, s]));
/** The table row for an id, or null. */
export const stayType = (id) => BY_ID[String(id || '')] || null;

/** The answers of "How are guests staying?" that also name a stay (the row whose `pick` it is, or a rental or room-block wording). */
const fromPick = (pick) => STAY_TYPES.find((s) => s.pick && s.pick === String(pick || '').trim())
  || (/airbnb|rental|house|cabin|villa/i.test(String(pick || '')) ? BY_ID.rental : /room block/i.test(String(pick || '')) ? BY_ID.hotel : null);

/**
 * The stay this event records: the host's own pick, else what "How are guests staying?" says, else null (today's behavior).
 * Returns the table row, or null.
 */
export function stayTypeOf(event) {
  const ev = event || {};
  const own = stayType(ev.stayType);
  if (own) return own;
  const picks = (ev.foodChoices && typeof ev.foodChoices === 'object') ? ev.foodChoices : {};
  return fromPick(picks.dest_lodging);
}

/** Whether the food screens offer the diet choices (meal types, diets, one typed in). False only on a TRIP at a hotel (owner 12/25/2026,
 *  tracker ruling 8: hotels only; a rented house and a cabin keep them); a party with a room block still has a menu, so it keeps them. Never about allergies. */
export function dietChoicesOffered(event) {
  const s = isTripAsk(event) ? stayTypeOf(event) : null;
  return !(s && s.diets === false);
}

/** The kitchen this stay tells: true, false, or null (not told, or a stay that cannot say). The one reader's first rung. */
export function kitchenFromStayType(event) {
  const s = stayTypeOf(event);
  return s ? s.kitchen : null;
}

/** The meal plans (tripMeals ids) this event offers: the stay's, or every plan when no stay is recorded. */
export function mealPlansOffered(event, allIds) {
  const s = stayTypeOf(event);
  if (!s || !s.plans.length) return s && s.meals === 'all' ? [] : allIds.slice();
  return allIds.filter((id) => s.plans.includes(id));
}

/** The event patch that records a stay: the one field. "How are guests staying?" stays its own question (how guests book). */
export const stayPatch = (id) => (stayType(id) ? { stayType: id } : null);

/** The trip's word for meals with no kitchen, ONCE (owner 12/17/2026: "Eaten out" reads as British, and in America can mean something else).
 *  DINING_OUT is the hero figure; EAT_OUT finishes a sentence ("with no kitchen, you will eat out"). Every reader takes them from here. */
export const DINING_OUT = 'Dining out';
export const EAT_OUT = 'you will eat out';

/** What the Food page says when there is no kitchen: "Dining out" unless the stay itself serves the meals (all-inclusive, a cruise).
 *  hideSourcing is true on EVERY no-kitchen stay: "How it’s sourced · Grocery · one-stop" is a shopping answer, and a hotel has nothing to shop for (12/16/2026, couples food walk gap 1). */
export function noKitchenWords(event) {
  const s = stayTypeOf(event);
  if (s && s.meals === 'all') return { figure: 'Meals included', line: 'No shopping list here: the stay serves the meals.', guide: 'The stay serves the meals, so there is nothing to shop for.', hideSourcing: true,
    // The card (?neu=1) and the sheet's line say what is true: the meals come with the stay, so no caterer and no dishes to bring (12/17/2026).
    card: { title: 'Nothing to shop for', line: 'The stay serves the meals, so there is no list to keep.', doors: false },
    sheet: 'Meals are included: the stay serves them, so there is nothing to shop for.' };
  // A TRIP with no kitchen and no meals served eats out: no caterer to hire and no dishes to bring (owner 12/17/2026). A party that is not a trip
  // (a wedding weekend with a room block) keeps the card and its doors: its day may still need a caterer.
  const trip = !!tripKind(event);
  return { figure: DINING_OUT, line: `No shopping list here: no kitchen on this trip, so ${EAT_OUT}.`, guide: 'Nothing to shop for, so there is no bought count to keep.', hideSourcing: true,
    card: trip
      ? { title: 'Nothing to shop for', line: `No kitchen on this trip, so ${EAT_OUT}. What you plan for meals is under Food across the trip.`, doors: false }
      : { title: 'No shopping list here', line: 'There is no kitchen to cook in. What the day needs is a caterer, or food people bring ready to eat.', doors: true },
    sheet: trip
      ? `Nothing to shop for: there is no kitchen on this trip, so ${EAT_OUT}.`
      : 'No shopping list here — there is no kitchen to cook in. What the day needs is a caterer, a restaurant, or a room that feeds people.' };
}
