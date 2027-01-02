// THE PLAN PARTS' PATHS (owner, 11/29/2026: "Use your recommendations to finish
// the development"; renders https://claude.ai/artifact/FgRvZoqgSx56wfua5etj1m).
// Food, drinks & supplies, Venue and Your money, each declared for the shared
// engine (lib/partPath) the way Guests is (lib/guestPath): the questions still
// to ask, the steps start to finish, and the one button for the step that is
// now. Every value is read from the lib the old sheet already reads, so the
// page and the sheet never disagree (UX_11 rule 12).
import { vendorKind, owesNoPaperwork, VENDOR_KINDS } from './vendorKinds';
import { moneyFigures, moneyText, expectedLabel, notPricedText, NOTHING_PRICED, beforeMealText } from './moneyFigures';
import { unpricedText } from './shoppingSpent';
import { foodApproach, whoCooksCallId, openFoodChoices, dietaryNoted, allergiesNoted, isDietaryChoice, menuCallsIn, getPlaybook, playbookFoodPlan } from './playbooks';
import { boardDecisionND } from './decisionND';
import { decisionIdentityFor } from './selectedAction';
import { actionRoute } from './taskRoute';
import { resolveRoute } from './routeResolver';
import { bringingTally } from './foodBringing';
import { dietCountsFor, guestsSilentOnDiet, mealTally, mealsOpenLine, unnotedGuestNeeds, needLabelLower, declaredAllergens } from './dietRows';
import { guestsAsked } from './invitesOut';
import { venueFor } from './venueFor';
import { venueParked } from './venuePark';
import { derivePlaceIntelligence } from './placeIntelligence';
import { isVendorBooked, isVendorConfirmed, hiredVendors, vendorCounts, vendorDepositOwed, isVendorNamed, isVenueVendor } from './workstreams';
import { coiNextAction, coiHoldsStep } from './vendorIntelligence';
import { SURFACES } from './surfaceRegistry';
import { buildVendorPlan, vendorFitsRole } from './vendorPlan';
import { budgetFor } from './budgetFor';
import { formatCurrency, formatMoney } from './currency';
import { partQuestions, partPath, answerLabel } from './partPath';
import { groupBStepFor } from './partPathsB';
import { tripWord, tripKind } from './tripCopy';
import { isTripEvent } from './venueFor';
import { stayTypeOf } from './stayTypes';
import { STAY_ASK_PREFIX } from './playbooks/stayFood';
import { groceriesAsked } from './tripFood';
import { afterStepFor } from './afterPart';

const picksOf = (ev) => ((ev && ev.foodChoices && typeof ev.foodChoices === 'object') ? ev.foodChoices : {});
const safe = (fn, dflt) => { try { const v = fn(); return v == null ? dflt : v; } catch { return dflt; } };
const plural = (n, one, many) => (n === 1 ? one : many);

// ── FOOD, DRINKS & SUPPLIES ──────────────────────────────────────────────────
// Cooking or potluck → the menu → dietary needs → who brings what → the
// shopping list → bought. "Who brings what" only when someone else carries a
// dish; the list steps only where there is a kitchen (lib/foodSpan).
const approachIdOf = (ev) => safe(() => whoCooksCallId(ev && ev.type), null);
/** The approach answer in a few words: "Potluck — host makes the main…" → "Potluck". */
export const shortPick = (pick) => String(pick || '').split(/\s+—\s+|,\s+|;\s+/)[0].trim();

// The menu step's key, named for the work: one place, so a lit key never says "Open the food plan" while calls are open.
// A STAY THAT SERVES THE MEALS (all-inclusive, a cruise) has no menu to make: its open calls are the stay's own (dinners out, food needs told, drinks and
// tips; stayTypes STAY_ASKS), so the key and the step say that, never "menu" beside "Meals included" (12/16/2026, neighbor check of the couples-meals merge).
// OWNER 12/16/2026: the words follow the calls, not the stay's meal service. A trip whose open calls are the stay's own (stay_*: a rental's "Who cooks?",
// a hotel's "Is breakfast included?") has no menu to plan either, so its key names the real work, "Answer the 3 meal questions" (foodPathState.stayCalls).
export const menuCallsLabel = (n, stayCalls = false) => (stayCalls
  ? answerLabel(n, 'meal')
  : n === 1 ? 'Make the menu call' : 'Make the ' + n + ' menu calls');
// "Dietary needs" is the host noting what guests cannot eat for a menu or a list. When the stay cooks, the stay is told by its own call ("Has the stay been
// told about food needs?"), so the row is kept only when something is on it: a recorded restriction, a reported need, a guest who has not answered.
const dietStillUseful = (s) => !s.stayServes || s.dietNoted || !!s.dietPicked || !!s.dietLine || (s.dietNew || []).length > 0 || (s.dietUnknown ?? s.dietSilent) > 0;

export const FOOD_PART = {
  key: 'food',
  questions: [
    // How the food happens is the playbook's own call; asked until she picks it
    // (the authored default steers the list meanwhile, as it does today).
    { k: 'approach', ask: (ev) => { const id = approachIdOf(ev); return !!id && picksOf(ev)[id] == null; } },
  ],
  steps: [
    { k: 'approach', label: 'Cooking or potluck', when: (s) => !!s.approachCall, done: (s) => s.approachPicked,
      value: (s) => shortPick(s.approach.pick) || 'Not decided' },
    { k: 'menu', label: (s) => (s.stayCalls ? 'Meal questions' : 'The menu'), done: (s) => s.menuOpen.length === 0,
      value: (s) => (s.menuOpen.length ? s.menuOpen.length + ' to decide' : s.menuAsked ? 'All set' : 'Nothing to decide here') },
    // SAFETY FACTS SIT ON THE PAGE (flip triage, 12/2/2026): what the host
    // recorded (Vegetarian, Nut allergy) and what guests reported read here,
    // word for word; "Noted" alone only when there is nothing more to say.
    // Done when noted, or when she recorded the restrictions themselves
    // (decision relayed 12/2/2026: the step asks whether they are noted, and a
    // recorded "Vegetarian, Nut allergy" is). The shopping gate is not this:
    // dietaryResolved still needs the guests (theChipsReachTheSpread).
    // And the meals guests have not named yet ride the step, as on the old
    // sheet's Dietary needs row (owner, 11/24/2026, lib/dietRows mealTally):
    // said there, and the step stays open while any are.
    // A need a guest reported after noting reopens the step and leads its line
    // (owner, 12/6/2026: a guest's shellfish allergy was ignored once Food was done).
    { k: 'diet', label: 'Dietary needs', when: dietStillUseful, done: (s) => (s.dietNoted || (!!s.dietPicked && !(s.dietNew || []).length)) && !s.mealsOpen && !s.allergiesOpen,
      value: (s) => [(s.dietNew || []).length ? 'New from a reply: ' + s.dietNew.map((t) => needLabelLower(t, s.dietDeclared)).join(', ') : null,
        s.dietPicked || s.dietLine || (s.dietNoted ? 'Diets noted' : 'Not noted yet'),
        mealsOpenLine(s.mealsOpen) || null,
        // Diets noted is not Allergies noted: the step is not done while the Allergies call is open, and says so (12/22/2026).
        s.allergiesOpen ? 'Allergies still open' : null].filter(Boolean).join(' · ') },
    { k: 'bring', label: 'Who brings what', when: (s) => s.bring.total > 0, done: (s) => s.bring.named >= s.bring.total,
      value: (s) => s.bring.named + ' of ' + s.bring.total + ' named' },
    // On a trip with no meal cooked in yet there is nothing to count, so it says a dash and asks, not "Nothing to buy yet" (groceriesAsked).
    { k: 'list', label: 'The shopping list', when: (s) => !s.noKitchen, done: (s) => s.lines > 0,
      value: (s) => (s.lines ? s.lines + plural(s.lines, ' line', ' lines') : s.groceriesAsked ? 'Nothing to buy yet' : '—'),
      ask: (s) => (s.groceriesAsked ? '' : 'Which meals are cooked in?') },
    { k: 'bought', label: 'Bought', when: (s) => !s.noKitchen && s.lines > 0, done: (s) => s.bought >= s.lines,
      value: (s) => s.bought + ' of ' + s.lines + ' bought' },
  ],
  action: (s, current) => {
    if (current === 'menu') return { step: 'menu', kind: 'menu', label: menuCallsLabel(s.menuOpen.length, s.stayCalls) };
    if (current === 'diet') return { step: 'diet', kind: 'diet', label: 'Note dietary needs' };
    if (current === 'bring') { const left = s.bring.total - s.bring.named; return { step: 'bring', kind: 'bring', label: left === 1 ? 'Name who brings the last dish' : 'Name who brings ' + left + ' dishes' }; }
    if (current === 'list') return { step: 'list', kind: 'add', label: 'Add an item' };
    if (current === 'bought') return { step: 'bought', kind: 'shop', label: 'Shop the list' };
    return null;
  },
};

/**
 * The food plan as the path reads it. `plan` is playbookFoodPlan(ev), the one
 * the shell already holds; `noKitchen` is foodSpanNote's listApplies === false.
 */
export function foodPathState(ev, plan, { noKitchen = false } = {}) {
  const picks = picksOf(ev);
  const approachId = approachIdOf(ev);
  const approachCall = approachId ? ((plan && plan.choices) || []).find((c) => c && c.id === approachId) || null : null;
  const approach = safe(() => foodApproach(ev), {});
  const open = safe(() => openFoodChoices(ev, plan || null), []) || [];
  const menuOpen = menuCallsIn(open, approachId).map((c) => c.id);
  const counts = safe(() => dietCountsFor(ev), {});
  const dietLine = Object.keys(counts).map((k) => [k, Number(counts[k]) || 0]).filter(([, n]) => n > 0)
    .slice(0, 2).map(([k, n]) => n + ' ' + String(k).toLowerCase()).join(' · ');
  return {
    qs: approachCall ? partQuestions(FOOD_PART, ev) : [],
    approachId, approachCall, approach,
    approachPicked: !!approachId && picks[approachId] != null,
    menuOpen,
    // Was any menu question asked? A headcount is not one (words approved 1/2/2027: "All set" only where there was a choice).
    menuAsked: menuCallsIn((plan && plan.choices) || [], approachId).some((c) => c.id !== 'headcount'),
    // A need a guest reported and the host has not seen reopens the step, as it always did (an allergy too: the step asks to see it).
    dietNoted: safe(() => dietaryNoted(ev) && !unnotedGuestNeeds(ev).length, false),
    dietNew: safe(() => unnotedGuestNeeds(ev), []),
    dietDeclared: safe(() => declaredAllergens(ev), null),
    allergiesOpen: safe(() => !allergiesNoted(ev), false),
    dietLine,
    // The restrictions the host recorded on the dietary question's chips, as
    // picked; "Nobody has one" says nothing to show, and a single "how many"
    // answer is not a restriction.
    dietPicked: Object.keys(picks).filter((id) => safe(() => isDietaryChoice({ id }), false) && Array.isArray(picks[id]))
      .flatMap((id) => picks[id])
      .map((x) => String(x || '').trim()).filter((x) => x && !/^\s*(nobody|no one|none)\b/i.test(x)).join(', '),
    // "Haven't said" is only ever counted over the people asked (H6); whether the row is still useful looks at everyone.
    dietSilent: safe(() => guestsSilentOnDiet({ guests: guestsAsked(ev) }), 0),
    dietUnknown: safe(() => guestsSilentOnDiet(ev), 0),
    mealsOpen: safe(() => mealTally(ev).unanswered, 0),
    bring: safe(() => bringingTally(plan), { named: 0, total: 0 }),
    lines: Number(plan && plan.shoppingCount) || 0,
    bought: Number(plan && plan.shoppingBought) || 0,
    noKitchen: !!noKitchen,
    // Every open call is the stay's own (stayFood STAY_ASK_PREFIX): no menu to plan, so the step and its key say meal questions.
    stayCalls: menuOpen.length > 0 && menuOpen.every((id) => String(id).startsWith(STAY_ASK_PREFIX)),
    stayServes: (() => { const st = safe(() => stayTypeOf(ev), null); return !!st && st.meals === 'all'; })(),
    groceriesAsked: safe(() => groceriesAsked(ev), true),
  };
}

// ── WHERE A FOOD DOOR OPENS: THE PATH'S LIT STEP (coordinator ruling, 12/2/2026)
// One reader for the food door and the food page's lit step. Ruling under the
// owner's standing rules: "Naming who brings what before shopping is the
// better order for a host. You can't finish a shopping list until you know
// which 8 dishes friends are covering, and shopping first risks buying what
// someone is already bringing. #221's point was one source, not that order."
// So the old sheet's section is derived from the path (approach, menu and
// dietary needs → Your choices; who brings what → Bringing; the list and
// buying → the list), and lib/foodBringing's ordering no longer decides.
const FOOD_DOOR = { approach: 'foodplan', menu: 'foodplan', diet: 'foodplan', bring: 'bringing', list: 'food', bought: 'food' };
export function foodDoorKind(ev, plan, opts) {
  let p = plan;
  if (p === undefined) p = safe(() => playbookFoodPlan(ev), null);
  if (!p) return 'food';
  const cur = safe(() => partPath(FOOD_PART, foodPathState(ev, p, opts || {}), {}).current, null);
  return FOOD_DOOR[cur] || 'food';
}

// ── VENUE ────────────────────────────────────────────────────────────────────
// Where → the address → the space and access → booked. At home there is
// nothing to book: the last step is "Your home, confirmed".
export { isVenueVendor };
const venueBooked = (ev) => ((ev && ev.vendors) || []).some((x) => isVenueVendor(x) && isVendorBooked(x));

// "All set" is for a space she told us something about; with nothing to check it says that (words approved 1/2/2027).
const SPACE_CHECKS = ['parking', 'rain', 'loadIn', 'contact', 'rules'];
const nothingMissing = (s) => (s.place.noted ? 'All set' : 'Nothing to check here');

export const VENUE_PART = {
  key: 'venue',
  questions: [
    // THE KIND IS ASKED FIRST (owner ruling 12/20/2026): every event is asked for the venue OR its type, because a host may
    // know it is a restaurant, or a private home, without having picked the place. Then WHERE, once the kind is said and the
    // name is still pending. A described place ("a private room at a restaurant") already says it is a venue, and a booked
    // venue answers it; a parked venue is asked nothing until it is put back.
    { k: 'kind', ask: (ev) => { const vf = venueFor(ev); return vf.kindState !== 'answered' && !vf.isDescription && !venueBooked(ev) && (!!vf.display || !venueParked(ev)); } },
    { k: 'where', ask: (ev) => { const vf = venueFor(ev); return !vf.display && !venueParked(ev) && vf.kindState !== 'unanswered'; } },
  ],
  steps: [
    { k: 'where', label: 'Where', done: (s) => !!s.vf.display, now: (s) => !s.vf.display && !s.parked,
      value: (s) => (s.vf.display ? s.vf.name || s.vf.display : s.parked ? 'Later' : 'Not set') },
    { k: 'address', label: 'The address', done: (s) => !!s.vf.display && !!s.vf.findable && !s.vf.needsCityForWeather,
      now: (s) => !!s.vf.display && !(s.vf.findable && !s.vf.needsCityForWeather),
      value: (s) => (s.vf.display ? s.vf.townLine || (s.vf.needsCityForWeather ? 'Add the town' : '') : ''),
      sub: (s) => s.vf.address || '' },
    { k: 'space', label: 'The space and access', done: (s) => s.place.status === 'handled', now: (s) => !!s.vf.display && s.place.status !== 'handled',
      value: (s) => (s.place.missing ? s.place.missing + ' to check' : nothingMissing(s)) },
    // A public place has no one to book (venueFor.isPublic): the step is not on its path.
    { k: 'booked', when: (s) => !s.vf.isPublic, label: (s) => (s.vf.isHome ? 'Confirmed' : 'Booked'), done: (s) => (s.vf.isHome ? !!s.vf.confirmed : s.booked),
      now: (s) => !!s.vf.display && !(s.vf.isHome ? s.vf.confirmed : s.booked),
      value: (s) => (s.vf.isHome ? (s.vf.confirmed ? 'Your home, confirmed' : 'Not confirmed') : s.booked ? 'Booked' : 'Not booked yet') },
  ],
  action: (s, current) => {
    if (current === 'where') return { step: 'where', kind: 'where', label: 'Add the place' };
    if (current === 'address') return { step: 'address', kind: 'address', label: 'Add the town' };
    if (current === 'space') return { step: 'space', kind: 'space', label: 'Check the space' };
    if (current === 'booked') return s.vf.isHome ? { step: 'booked', kind: 'kind', label: 'Confirm it’s your home' } : { step: 'booked', kind: 'book', label: 'Book the venue' };
    if (!current && s.parked) return { step: null, kind: 'unpark', label: 'Put it back on my list' };
    return null;
  },
};

/**
 * What another page's "The place" row says: never a count the venue page it opens does not list (preview walk, 12/29/2026).
 * That page asks "Where is it?" first, then the address, and shows its checks only after both; a home's space step asks without a list.
 */
export function placeRowValue(s) {
  const vf = s.vf || {};
  const trip = !!s.trip;
  if (s.qs.length || (!vf.display && !s.parked)) return trip ? 'Where are you staying?' : 'Where is it?';
  if (!vf.display) return 'Parked';
  if (vf.needsCityForWeather) return 'Add the town';
  if (!vf.findable) return 'Add the address';
  if (!s.place.missing) return nothingMissing(s);
  return vf.isHome && !trip ? 'To check' : s.place.missing + ' to check';
}

export function venuePathState(ev) {
  const vf = venueFor(ev);
  const pi = safe(() => derivePlaceIntelligence(ev), { status: 'attention', missingItems: [], sections: [] });
  return {
    qs: partQuestions(VENUE_PART, ev),
    trip: isTripEvent(ev),
    vf,
    parked: venueParked(ev),
    booked: venueBooked(ev),
    place: { status: pi.status, missing: (pi.missingItems || []).length, items: pi.missingItems || [], keys: pi.missingKeys || [],
      noted: (pi.sections || []).some((x) => SPACE_CHECKS.includes(x.key) && x.state === 'handled') },
  };
}

// ── YOUR MONEY ───────────────────────────────────────────────────────────────
// Your budget → what it should cost → what's spent → owed to vendors. "Owed to
// vendors" is vendorOutstanding (deposits and balances on booked vendors), not
// "Still to pay" (expected − spent), which keeps its own name (MONEY_LABELS).
const money = (n) => formatCurrency(Math.round(Number(n) || 0));

/** Said once on a page with nothing priced: Food's lead line and Money's hero. */
export { NOTHING_PRICED };

export const MONEY_PART = {
  key: 'money',
  questions: [{ k: 'budget', ask: (ev) => !budgetFor(ev).isSet }],
  steps: [
    { k: 'budget', label: 'Your budget', done: (s) => s.isSet, value: (s) => (s.isSet ? moneyText(s.mf, 'planned') : 'Not set') },
    // Done only once something is priced (owner, 12/2/2026): a done check
    // beside "Nothing yet" said the opposite of its own value.
    // The cost and vendor rows show once they have a figure (owner 12/25/2026, money option A); the count follows the rows.
    { k: 'cost', label: (s) => expectedLabel(s.mf, 'What it should cost'), when: (s) => s.expected > 0, done: (s) => s.isSet && s.expected > 0 && s.expected <= s.budget && !s.mf.notPriced, now: (s) => s.isSet && s.expected > s.budget,
      value: (s) => moneyText(s.mf, 'expected'),
      sub: (s) => (!s.isSet ? '' : s.mf.notPriced && s.expected <= s.budget ? notPricedText(s.mf.notPriced) : s.mf.beforeMeal ? beforeMealText(s.mf) : moneyText(s.mf, 'headroom') + (s.expected <= s.budget ? ' left in your budget' : ' over your budget')) },
    // What is ticked with no price says so (owner ruling 1, 12/16/2026).
    { k: 'spent', label: 'What’s spent', done: (s) => s.spent > 0, value: (s) => (s.spent > 0 ? moneyText(s.mf, 'spent') + ' so far' : unpricedText(s.unpricedItems) || 'Nothing yet'),
      sub: (s) => unpricedNote(s) },
    { k: 'owed', label: (s) => (s.trip ? tripWord({ type: s.trip }, 'owed') : 'Owed to vendors'), when: (s) => s.committed > 0 || s.owed > 0, done: (s) => s.committed > 0 && s.owed <= 0, now: (s) => s.owed > 0,
      value: (s) => (s.owed > 0 ? formatMoney(s.owed) : s.committed > 0 ? 'Nothing owed' : 'Nothing booked yet'),
      sub: (s) => (s.owed > 0 ? 'Deposits and balances' : '') },
  ],
  action: (s, current) => {
    if (current === 'budget') return { step: 'budget', kind: 'budget', label: 'Set your budget' };
    if (current === 'cost') return { step: 'cost', kind: 'recover', label: 'Find a way back under' };
    if (current === 'spent') return { step: 'spent', kind: 'pay', label: 'Log a payment' };
    if (current === 'owed') return { step: 'owed', kind: 'vendors', label: 'Review vendor payments' };
    return null;
  },
};

/**
 * The line under What’s spent while something is ticked with no price: "3 prices
 * to add · about $51", or "about $46" when the value already says how many
 * (nothing priced). '' when every ticked thing has a price.
 */
export function unpricedNote(s) {
  if (!s || !(s.unpricedItems > 0)) return '';
  const about = 'about ' + formatMoney(s.unpricedPlanned, { estimate: true });
  return s.spent > 0 ? unpricedText(s.unpricedItems) + ' · ' + about : about;
}

/** `spend` is hostSpending(ev, …), the shell's memo: the sheet's own numbers. */
export function moneyPathState(ev, spend) {
  const b = budgetFor(ev);
  const sp = spend || {};
  // The one money model (budget audit class E, 12/5/2026), each figure printed
  // by its kind, so the steps print what the sheet and its bar print.
  const mf = moneyFigures({ planned: b.total, expected: sp.expected, committed: sp.committed, spent: sp.spent, booked: sp.booked, notBooked: sp.notBooked, leftOut: sp.leftOut, listOnly: sp.listOnly, mealToPrice: sp.mealToPrice });
  return {
    trip: tripKind(ev) ? String((ev && ev.type) || '') : null,
    qs: partQuestions(MONEY_PART, ev),
    isSet: !!b.isSet,
    budget: mf.planned,
    expected: mf.expected,
    spent: mf.spent,
    mealToPrice: sp.mealToPrice || null,
    unpricedItems: Number(sp.unpricedItems) || 0,
    unpricedPlanned: Number(sp.unpricedPlanned) || 0,
    committed: mf.committed,
    booked: mf.booked,
    notBooked: mf.notBooked,
    leftOut: sp.leftOut || [],
    listOnly: !!sp.listOnly,
    owed: Number(sp.vendorOwed) || 0,
    mf,
  };
}

// ── PEOPLE YOU'RE HIRING (Wave 2 spec §3, frozen 11/30/2026) ─────────────────
// Who you need → booked → deposits paid → insurance → they have the details →
// confirmed for the day. The counts are lib/workstreams' one vendor count
// (hired vendors only: a friend helping out is help, not a hire), the deposit
// rule is vendorDepositOwed, insurance is coiNextAction: the same readers the
// sheet's hero and cards use. A step shows done only from a saved fact; "They
// have the details" counts the shared details link (briefSharedVendorIds) and
// nothing else, since a note sent by hand leaves no record to read.
const vname = (v) => String((v && (v.name || vendorKind(v).name || v.category)) || 'this vendor').trim();
export const possessive = (n) => n + (/s$/i.test(n) ? '’' : '’s');
export const VENDORS_PART = {
  key: 'vendors',
  questions: [],
  steps: [
    // Who she needs is her list AND the key roles the engine says are still
    // open with no one on it (s.toBook, surfaceRegistry 'vendor-unbooked'), so
    // the page never reads "all booked" over the engine's "not booked yet".
    { k: 'who', label: (s) => (s.trip ? tripWord({ type: s.trip }, 'vendorsNeed') : 'Who you need'), done: (s) => (s.total > 0 || (s.diyRoles || []).length > 0) && !(s.toBook || []).length,
      value: (s) => (s.total ? s.total + ' on your list' : (s.diyRoles || []).length ? 'You’re doing it yourself' : 'No one yet') + (s.total && (s.diyRoles || []).length ? ' · ' + s.diyRoles.length + ' you’re doing' : ''),
      sub: (s) => [(s.toBook || []).length ? (s.toBook.length === 1 ? '1 key role to fill' : s.toBook.length + ' key roles to fill') : '',
        s.helping ? s.helping + ' helping, not hired' : ''].filter(Boolean).join(' · ') },
    { k: 'booked', label: 'Booked', when: (s) => s.total > 0, done: (s) => s.booked === s.total + (s.toBook || []).length,
      value: (s) => s.booked + ' of ' + (s.total + (s.toBook || []).length) + ' booked' },
    { k: 'paid', label: 'Deposits paid', when: (s) => s.withDeposit > 0, done: (s) => !s.owed.length,
      value: (s) => (s.owed.length ? s.owed.length + ' owed' : 'All paid') },
    { k: 'paperwork', label: 'Insurance', when: (s) => s.coi.length > 0 || s.coiDone, done: (s) => !s.coi.length,
      value: (s) => (s.coi.length ? s.coi.length + ' to get' : 'All set') },
    { k: 'details', label: (s) => (s.trip ? tripWord({ type: s.trip }, 'vendorsDetails') : 'They have the details'), when: (s) => s.toSend > 0, done: (s) => !s.unsent.length,
      value: (s) => (s.toSend - s.unsent.length) + ' of ' + s.toSend + ' sent' },
    { k: 'confirmed', label: (s) => (s.trip ? tripWord({ type: s.trip }, 'vendorsConfirmed') : 'Confirmed for the day'), when: (s) => s.total > 0, done: (s) => s.confirmed === s.total,
      value: (s) => s.confirmed + ' of ' + s.total + ' confirmed' },
  ],
  action: (s, current) => {
    const one = (step, list, label, section) => (list[0] ? { step, kind: step, label: label(vname(list[0])), id: list[0].id, section: section || null } : null);
    if (current === 'who') return { step: 'who', kind: 'who', label: 'Add who you’re hiring' };
    // A key role with no one on the list yet (s.toBook) is booked by adding who: the engine can lead this step with no vendor to name.
    if (current === 'booked') return one('booked', s.unbooked, (n) => (n === VENDOR_KINDS.rides.name ? 'Set the plan for rides home' : 'Book ' + n)) || ((s.toBook || [])[0] ? { step: 'booked', kind: 'who', label: 'Book ' + s.toBook[0] } : null);
    if (current === 'paid') return one('paid', s.owed, (n) => 'Pay ' + possessive(n) + ' deposit', 'payment');
    if (current === 'paperwork') return one('paperwork', s.coi, (n) => 'Get ' + possessive(n) + ' insurance', 'coi');
    if (current === 'details') return one('details', s.unsent, (n) => 'Send ' + n + ' the details');
    if (current === 'confirmed') return one('confirmed', s.unconfirmed, (n) => 'Confirm ' + n);
    return null;
  },
};

export function vendorsPathState(ev) {
  const all = Array.isArray(ev && ev.vendors) ? ev.vendors.filter(Boolean) : [];
  // A row with no name is a slot the host has not filled, not a hire (isVendorNamed; NYE-25 #360): adding one keeps a finished section finished.
  const hiredAll = hiredVendors(all);
  const hired = hiredAll.filter(isVendorNamed);
  const c = vendorCounts(hired);
  const shared = new Set(Array.isArray(ev && ev.briefSharedVendorIds) ? ev.briefSharedVendorIds : []);
  const bookedList = hired.filter(isVendorBooked);
  const coiAll = bookedList.map((v) => ({ v, act: safe(() => coiNextAction(v, ev, vname(v)), null) }));
  // The key roles the engine says should be booked by now with no one on her
  // list (a shortlisted vendor is already on it, so it is not counted twice).
  const toBook = safe(() => (SURFACES.find((x) => x.id === 'vendor-unbooked').raise(ev) || [])
    .filter((r) => r && !(r.route && r.route.vendorId)).map((r) => String(r.key || '').replace(/^vendor-unbooked:/, '')).filter(Boolean), []);
  // THE ROLES THE HOST SAID SHE'LL DO HERSELF (owner 12/10, HR workflow, HR1: Hire | DIY). `event.vendorDiy = { [category]: true }`.
  // A DIY role is COVERED: it has no one on it and asks nothing (surfaceRegistry's 'vendor-unbooked' skips it, so `toBook`
  // above already leaves it out); it is counted here so the strip and the hero can say it in plain words. A role that
  // has a vendor on it is that vendor's, whatever the flag says.
  // ONE COUNT (coordinator 12/10): roles covered of roles needed, hired + DIY, read by the hero AND the strip.
  const cover = safe(() => {
    const flags = (ev && ev.vendorDiy) || {};
    const plan = buildVendorPlan(ev);
    const rows = plan && plan.relevant ? plan.categories.filter(Boolean) : [];
    // HIRED means booked (isVendorBooked) and named; a named vendor still deciding is one she is considering, and an
    // unnamed slot is an open role (12/29/2026: "1 hired · 1 of 4 covered" over one unnamed, deciding slot).
    const roleRows = rows.map((r) => {
      const fits = all.filter((v) => v.id === r.vendorId || vendorFitsRole(v.category, r.category, rows.map((x) => x.category))).filter(isVendorNamed);
      const booked = fits.find(isVendorBooked) || null;
      const on = booked || fits[0] || null;
      return { category: r.category, vendorId: on ? on.id : r.vendorId || null, hired: !!booked, named: !!on, diy: !on && !!flags[r.category] };
    });
    return { roles: rows.length, rows: roleRows, hired: roleRows.filter((r) => r.hired).length,
      considering: roleRows.filter((r) => r.named && !r.hired).length, diy: roleRows.filter((r) => r.diy).map((r) => r.category) };
  }, { roles: 0, rows: [], hired: 0, considering: 0, diy: [] });
  const diyRoles = cover.diy;
  return {
    trip: tripKind(ev) ? String((ev && ev.type) || '') : null,
    qs: [],
    toBook,
    diyRoles,
    roleCover: { roles: cover.roles, rows: cover.rows, hired: cover.hired, considering: cover.considering, diy: cover.diy.length, covered: cover.hired + cover.diy.length },
    total: c.total,
    booked: c.booked,
    confirmed: c.confirmed,
    helping: all.length - hiredAll.length,
    unbooked: hired.filter((v) => !isVendorBooked(v)),
    bookedList,
    toSend: bookedList.filter((v) => vendorKind(v).card !== 'plan').length,
    unconfirmed: hired.filter((v) => !isVendorConfirmed(v)),
    withDeposit: hired.filter((v) => Number(v.depositAmt) > 0).length,
    owed: hired.filter((v) => !owesNoPaperwork(v) && vendorDepositOwed(v)),
    coi: coiAll.filter((x) => x.act && coiHoldsStep(x.v, ev)).map((x) => x.v),
    // An insurance step stays on the path once one was asked and handled.
    coiDone: bookedList.some((v) => v.coiVerified === true || v.coiStatus === 'received'),
    unsent: bookedList.filter((v) => !shared.has(v.id) && vendorKind(v).card !== 'plan'),
  };
}

// ── CALLS TO MAKE (Wave 2 spec §3) ───────────────────────────────────────────
// Open now → comes up closer to the date → settled. The board's own
// playbookDecisionBoard: `open`, `deferred`, `locked`. The calls are the
// questions, so the part asks none of its own. `lead.pick` is our pick for the
// call the page leads with (the board's boardDecisionND), "Go with <it>".
/** Every call counted once, in one line (W15, audit batch 9): settled of all, then what is open now and what comes later. */
export function callsCountLine({ locked = 0, open = 0, deferred = 0, total = 0 } = {}) {
  const rest = [open ? `${open} to settle now` : '', deferred ? `${deferred} later` : ''].filter(Boolean).join(', ');
  return `${locked} of ${total} settled.` + (rest ? ` ${rest}.` : '');
}

export const CALLS_PART = {
  key: 'calls',
  questions: [],
  steps: [
    { k: 'now', label: 'Open now', done: (s) => !s.open, value: (s) => (s.open ? s.open + ' to settle' : 'None') },
    { k: 'soon', label: 'Comes up closer to the date', when: (s) => s.deferred > 0, now: () => false, done: () => false,
      value: (s) => String(s.deferred) },
    { k: 'settled', label: 'Settled', now: () => false, done: (s) => !s.open && s.locked > 0,
      value: (s) => s.locked + ' of ' + s.total },
  ],
  action: (s, current) => (current === 'now'
    ? { step: 'now', kind: 'call', label: s.pick ? goWithLabel(s.pick) : 'Make the call' }
    : null),
};

/** A row of the decision board that is a CALL. The board also carries the plan's foundation facts (date, venue, headcount: ids starting `f-`),
 *  which are not calls and which the Calls page does not show; the page and its counts both read this. */
export const isCall = (r) => !!r && !/^f-/.test(String(r.id || ''));

/** `board` is playbookDecisionBoard(ev, …), the shell's memo; `lead` = { pick } for the call shown first. Only calls are counted (isCall). */
export function callsPathState(board, lead) {
  const b = board || {};
  const n = (k) => (Array.isArray(b[k]) ? b[k].filter(isCall).length : 0);
  const open = n('open'), deferred = n('deferred'), locked = n('locked');
  return { qs: [], open, deferred, locked, total: open + deferred + locked, pick: (lead && lead.pick) || null };
}

// ── THE ENGINE'S RECOMMENDATIONS (owner, 11/29/2026: "For the step-by-step,
// don't lose the application or engine recommended") ─────────────────────────
// The pages carry what the engine recommends, read from the engine itself.

/** A playbook call's options with the engine's pick and its reason (boardDecisionND, the board's own). */
export function engineChoice(ev, id) {
  const pb = safe(() => getPlaybook(ev && ev.type), null);
  const dec = ((pb && pb.decisions) || []).find((d) => d && d.id === id);
  const nd = dec ? safe(() => boardDecisionND(ev, dec), null) : null;
  if (!nd) return null;
  return { id, options: nd.options.map((o) => o.value), notes: Object.fromEntries(nd.options.map((o) => [o.value, o.note])), proposed: nd.proposed, why: nd.why };
}

const kindOf = (ev, a) => safe(() => resolveRoute(actionRoute(ev, a)), null);

/**
 * THE ONE LIST of the parts engineStepFor answers (audit 12/17/2026). Callers
 * that loop over parts (the hero's heroWorkKey) read this, never a hand copy.
 * Order is the hero's: the first part whose step the action lands on wins.
 */
export const ENGINE_STEP_PARTS = ['food', 'venue', 'vendors', 'calls', 'date', 'space', 'helpers', 'seating', 'money'];
// 'after' answers engineStepFor too (the gift log and album routes), but it has
// no shell page path (shellPagePath), so a loop that reads a page's lit key skips it.
export const ENGINE_STEP_PARTS_NO_PAGE = ['after'];

/**
 * Which of a part's steps an engine action (a board queue row) is about, or
 * null when it is not this part's. By the action's declared decision and its
 * declared route only, never its title, except to tell a vendor payment from
 * a vendor booking.
 */
export function engineStepFor(part, a, ev, plan) {
  if (!a) return null;
  const idn = safe(() => decisionIdentityFor(a), null);
  const r = kindOf(ev, a);
  const kind = r && r.kind;
  if (part === 'food') {
    if (idn && idn.source !== 'blocker') {
      const approachId = approachIdOf(ev);
      if (idn.decisionId === 'phase:food') return approachId && picksOf(ev)[approachId] == null ? 'approach' : 'menu';
      if (idn.decisionId === approachId) return 'approach';
      const c = ((plan && plan.choices) || []).find((x) => x && x.id === idn.decisionId);
      if (c) return safe(() => isDietaryChoice(c), false) ? 'diet' : 'menu';
      return null;
    }
    if (kind === 'bringing') return 'bring';
    if (kind === 'food' || kind === 'foodplan') {
      if (r.focus === 'diet') return 'diet';
      // THE LIT STEP IS WHAT THE BUTTON DOES (live check of #367, 11/29/2026):
      // "Plan the food." opens the food sheet with no focus, and fell through to
      // 'bought' while the menu still had calls open. Only a shopping action is
      // about buying; a planning action lights the first open planning step,
      // and none when every call is made (the path then keeps its own order).
      const words = String(a.title || '') + ' ' + String(a.cta || '');
      if (/\b(buy|bought|shop|shopping|grocer(y|ies)|the list)\b/i.test(words)) return 'bought';
      const st = safe(() => foodPathState(ev, plan), null);
      if (st && st.approachId && !st.approachPicked) return 'approach';
      if (st && st.menuOpen.length) return 'menu';
      return null;
    }
    return null;
  }
  if (part === 'venue') {
    const vf = venueFor(ev);
    if (a.blockerType === 'venue-selection' || kind === 'venue') return vf.display ? 'address' : 'where';
    if (kind === 'space' || kind === 'about-place' || kind === 'rain') return 'space';
    if (kind === 'vendors' && r.focus) {
      const v = ((ev && ev.vendors) || []).find((x) => x && x.id === r.focus);
      if (v && /venue/i.test(String(v.category || '')) && !/deposit|balance|pay/i.test(String(a.title || ''))) return 'booked';
    }
    return null;
  }
  // People you're hiring: by the route's vendor and its section, never the title.
  if (part === 'vendors') {
    if (idn || kind !== 'vendors') return null;
    const vs = r.vendorSection;
    if (vs === 'payment') return 'paid';
    if (vs === 'coi' || vs === 'documents') return 'paperwork';
    if (vs === 'promises') return 'confirmed';
    const v = r.focus ? ((ev && ev.vendors) || []).find((x) => x && x.id === r.focus) : null;
    if (v) return !isVendorBooked(v) ? 'booked' : 'confirmed';
    return vendorCounts(ev).total ? 'booked' : 'who';
  }
  // Calls to make: a call on the board (not a blocker), or the Calls sheet's own route.
  if (part === 'calls') {
    if (idn) return idn.source === 'blocker' ? null : 'now';
    return kind === 'decisions' ? 'now' : null;
  }
  // Date & time, Space & gear, Helpers, Who sits where (Wave 2 group B, lib/partPathsB).
  if (part === 'date' || part === 'space' || part === 'helpers' || part === 'seating') {
    const ff = String(safe(() => actionRoute(ev, a).focusField, '') || '');
    return groupBStepFor(part, { r, ff, idn });
  }
  // After (Wave 3, lib/afterPart): the gift log and the album routes.
  if (part === 'after') return idn ? null : afterStepFor(r);
  if (part === 'money') {
    if (idn) return null;
    if (kind === 'budget' && r.focus !== 'sponsors') return budgetFor(ev).isSet ? 'cost' : 'budget';
    if (kind === 'vendors' && /deposit|balance|pay/i.test(String(a.title || ''))) return 'owed';
    if (kind === 'split' || kind === 'costshare') return 'spent';
    return null;
  }
  return null;
}

// ─── THE CALL BUTTON READS AS A SENTENCE FOR EVERY OPTION (owner review, 12/10/2026) ─
// The button was "Go with " + the option, which is only grammatical when the
// option is a noun phrase ("Go with potluck"). A Couples Trip's pinned button read
// "Go with decide the budget together first". The options a playbook writes are
// of three shapes, and the ONE builder below (every caller reads it) names each
// the way it reads:
//   • a verb phrase is the act itself:        "Decide the budget together first" (but "Hire a DJ" is the pick: "Go with a DJ")
//   • a statement is the answer, quoted:      Go with “No, guests self-manage”
//   • a noun phrase keeps the old form:       "Go with potluck", "Go with Super Bowl"
// and one that would not fit a phone line (CALL_LABEL_MAX) is "Go with our pick",
// never a cut sentence: a cut can say something the option does not. No capitals
// are added; a name keeps its own.
export const CALL_LABEL_MAX = 38;
// Opens a verb phrase. Words that are also nouns (open, host, mix, split, drop, set,
// rent, cook) count only before a determiner: "Open a new relationship", not "Open bar".
const CALL_VERBS = new Set(['add', 'ask', 'assign', 'bake', 'bid', 'book', 'borrow', 'bring', 'buy', 'call', 'choose', 'come', 'create', 'decide', 'designate', 'email', 'get', 'have', 'hire', 'hold', 'invite', 'keep', 'let', 'make', 'order', 'pick', 'plan', 'propose', 'read', 'reserve', 'save', 'send', 'share', 'skip', 'source', 'tell', 'text', 'thank', 'try', 'use', 'weave', 'write']);
const CALL_MAYBE_VERBS = new Set(['cook', 'drop', 'host', 'mix', 'open', 'rent', 'set', 'split']);
const CALL_DETERMINER = /^(?:a|an|the|it|one|another|some|all|any|each|your|our|from)$/i;
// Opens a statement (an answer with its own subject): "No, …", "We …", "Everyone …".
const CALL_STATEMENT = /^(?:yes|no|not|we|i|they|everyone|each|guests|host|nobody|whoever)$/i;

/** "Go with <the pick>" (cohesion F1, owner 11/24/2026), grammatical for every option; see above. */
export function goWithLabel(label) {
  const lead = (x) => String(x).split(/[\s/]+/)[0].replace(/[,.;:—-]+$/, '').toLowerCase();
  const isVerb = (x) => { const w = String(x).split(/\s+/); return CALL_VERBS.has(lead(x)) || (CALL_MAYBE_VERBS.has(lead(x)) && !!w[1] && CALL_DETERMINER.test(w[1])); };
  // The words before a spaced slash, and never half a bracket (design pass,
  // 12/8/2026: the cookout's "Designated grill master (uncle / family pitmaster)"
  // read "Go with designated grill master (uncle"): a bracket the cut leaves open
  // goes. A slash inside a word ("beer/wine") is not a cut. A cut that would leave
  // a lone verb or a lone Yes/No/Host ("Skip / candids only") is not made.
  const whole = String(label || '').trim();
  let t = whole.replace(/\s+\/\s+.*$/, '').replace(/\s*\([^)]*$/, '').trim();
  if (!t || (!/\s/.test(t) && (CALL_VERBS.has(lead(t)) || CALL_STATEMENT.test(lead(t))))) t = whole.replace(/\s*\([^)]*$/, '').trim();
  // "Hire a DJ" on this button hired nobody: it records the pick (owner, 12/19/2026). A hire reads as what is picked, "Go with a DJ".
  t = t.replace(/^hire\s+(?=\S)/i, '');
  if (!t) return 'Go with our pick';
  const say = (x) => {
    const w = x.split(/\s+/);
    if (isVerb(x)) return x.charAt(0).toUpperCase() + x.slice(1);
    if (CALL_STATEMENT.test(lead(x)) && !/^(?:s|’s|'s)$/.test(w[1] || '')) return 'Go with “' + x.charAt(0).toUpperCase() + x.slice(1) + '”';
    // A name keeps its capitals (owner OK 12/3/2026, Guests audit F-25): "Go with
    // Super Bowl", not "Go with super Bowl". A title-cased pick (a later word is
    // Capitalized, or a number: "Daytona 500") is a name; a plain phrase still
    // reads lower case ("living-room TV": an acronym is not a title word).
    const art = /^(?:A|An|The)\s/.test(x);
    const isName = /\s(?:[A-Z][a-z]|\d)/.test(art ? x.replace(/^\S+\s+/, ' ') : x);
    return 'Go with ' + ((/^[A-Z][a-z]/.test(x) || art) && (art || !isName) ? x.charAt(0).toLowerCase() + x.slice(1) : x);
  };
  let out = say(t);
  // Too long for a phone line: drop a closed gloss (a bracket, or what follows a
  // dash or colon), which only qualifies the pick. A Yes/No answer or a one-word
  // head keeps its words, and nothing is cut mid-phrase: what still does not fit
  // is "our pick" (the answer is on the page above the button).
  for (const gloss of [/\s*\([^)]*\)\s*$/, /\s+[—–]\s+.*$/, /:\s+.*$/]) {
    if (out.length <= CALL_LABEL_MAX) break;
    const head = t.replace(gloss, '').replace(/\s*\([^)]*$/, '').trim();
    if (head !== t && !/^(?:yes|no)\b/i.test(head) && (/\s/.test(head) || !(CALL_VERBS.has(lead(head)) || CALL_STATEMENT.test(lead(head))))) { t = head; out = say(t); }
  }
  return out.length <= CALL_LABEL_MAX ? out : 'Go with our pick';
}
