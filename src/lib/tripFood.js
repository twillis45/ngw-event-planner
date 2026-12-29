// ─── tripFood — the celebration's parts and the trip's food money ────────────
//
// Owner decision 11/21/2026 ("B with A's money"). The playbook-aware half of
// the trip-food model; the leaf half (days, the night, the meals) is
// tripMeals.js, which the guest invite can load.
//
// ONE CALCULATION, TWO LAYERS. `tripFoodMoney` is the only place the trip's
// food is added up. The Spread and Your money both render it:
//   "The celebration" — the dinner: the Spread's live estimate (the caller
//     passes the number the Spread shows), or, when the dinner is at a
//     restaurant, the restaurant rate before drinks, tax and tip.
//   "Around it" — the trip's other meals: on-your-own is $0 to the host; a
//     meal out where each person pays (or the table splits) is $0 to the host;
//     a DINNER out the host covers is the restaurant rate per head; breakfast
//     or lunch out the host covers, and meals at the house, have no price
//     source here, so they are counted and named — never priced by invention.
import { getPlaybook, decisionAnswered, isMenuDecision } from './playbooks';
import { guestCountFor, guestCountIsConfirmed } from './guestCountFor';
import { hasSeat, tableCountOf } from './seatingPlan';
import { foodSpanNote } from './foodSpan';
import { accessNeedsFor } from './accessNeeds';
import { venueFor } from './venueFor';
import { placeKindOfName, venueKindOf } from './knownFacts';
import {
  celebrationAppliesWith, celebrationNight, celebrationTitle, celebrationPlace,
  aroundMeals, mealsOutPayer, placeWithArticle, tripIsMultiDay, RESTAURANT_DINNER, restaurantBand,
} from './tripMeals';
import { stayTypeOf } from './stayTypes';
import { tripWord } from './tripCopy';

/** The celebration dinner applies to this event (destination, multi-day, a type with one). */
export function celebrationApplies(event) {
  const pb = (() => { try { return getPlaybook(event && event.type); } catch { return null; } })();
  return celebrationAppliesWith(event, pb);
}

// RESTAURANT_DINNER lives in tripMeals (the leaf the invite loads), with the one sentence that names it; re-exported here for the money.
export { RESTAURANT_DINNER };

/**
 * The dinner is at a restaurant only when the place's name or kind says so,
 * read by the one kind reader (knownFacts.placeKindOfName). The booked venue's
 * kind, when its name says one, outranks the kind she said at creation; a hall
 * booked later is priced as a hall. Anything else (a courtyard, a house, a
 * hall) is priced by the Spread's line rules.
 */
export function celebrationAtRestaurant(event) {
  const ev = event || {};
  const venue = (() => { try { return venueKindOf(ev); } catch { return null; } })();
  const kind = (venue && venue.isHome) ? 'home' : ((venue && venue.kind) || placeKindOfName(celebrationPlace(ev)));
  return kind === 'restaurant';
}

const n0 = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : null);

/**
 * tripFoodMoney(event, { foodEstimate: { low, high } }) → {
 *   celebration: { title, low, high, basis: 'spread'|'restaurant', guests } | null,
 *   around: { plan, total, planned, rows: [{ mode, count, low, high, payer?, needsPriceSource, unpriced }] },
 *   totalLow, totalHigh, unpricedMeals, sources,
 * }
 */
export function tripFoodMoney(event, { foodEstimate } = {}) {
  const ev = event || {};
  const cel = celebrationApplies(ev);
  // A DOLLAR NEEDS THE HOST'S HEADCOUNT (12/17/2026, D2). guestCountFor returns the playbook's typical
  // number (40) when the host gave none; hostSpending's own gate (guestCountIsConfirmed) refuses to
  // make money from it, so the trip panel may not either, or the two screens disagree by thousands.
  const guests = (() => { try { return guestCountIsConfirmed(ev) ? (guestCountFor(ev).count || null) : null; } catch { return null; } })();
  const sources = [];

  let celebration = null;
  if (cel) {
    if (celebrationAtRestaurant(ev)) {
      // A restaurant dinner is priced per head: with no confirmed count there is no figure ("needs a guest count"), not the Spread's.
      celebration = guests
        ? { title: celebrationTitle(ev), low: RESTAURANT_DINNER.low * guests, high: RESTAURANT_DINNER.high * guests, basis: 'restaurant', guests }
        : { title: celebrationTitle(ev), low: null, high: null, basis: 'restaurant', guests: null, needs: 'guestCount' };
      if (guests) sources.push(RESTAURANT_DINNER.source);
    } else if ((() => { try { const f = foodSpanNote(ev); return !!f && f.listApplies === false; } catch { return false; } })()) {
      // D3 (12/17/2026): the Spread IS a shopping list. On a stay that KNOWS it has no kitchen (a hotel, all-inclusive,
      // a cruise) hostSpending withholds the list and its Budget terms (foodSpanNote.listApplies === false), so the panel
      // may not print that grocery estimate as the dinner. No number, and it says why.
      celebration = { title: celebrationTitle(ev), low: null, high: null, basis: 'spread', guests, needs: 'priceSource' };
    } else {
      const lo = n0(foodEstimate && foodEstimate.low);
      const hi = n0(foodEstimate && foodEstimate.high);
      celebration = { title: celebrationTitle(ev), low: lo, high: hi, basis: 'spread', guests };
    }
  }

  const a = aroundMeals(ev, { celebration: cel });
  const payer = mealsOutPayer(ev);
  const outSlots = a.slots.filter((s) => s.mode === 'out');
  const outDinners = outSlots.filter((s) => s.meal === 'dinner').length;
  const hostPays = payer === 'host';
  // Nobody said who pays (no pick): every meal out is unpriced, never "$0 to you" and never the host's (D6).
  const outUnpriced = payer == null ? outSlots.length : hostPays ? outSlots.length - outDinners : 0;
  let outLow = 0;
  let outHigh = 0;
  if (hostPays && outDinners) {
    if (guests) {
      outLow = RESTAURANT_DINNER.low * guests * outDinners;
      outHigh = RESTAURANT_DINNER.high * guests * outDinners;
      sources.push(RESTAURANT_DINNER.source);
    } else { outLow = null; outHigh = null; }
  }
  const rows = [
    { mode: 'out', count: a.counts.out, payer, low: outLow, high: outHigh, needsPriceSource: outUnpriced > 0 || outLow == null, unpriced: outUnpriced },
    { mode: 'house', count: a.counts.house, low: null, high: null, needsPriceSource: a.counts.house > 0, unpriced: a.counts.house },
    { mode: 'own', count: a.counts.own, low: 0, high: 0, needsPriceSource: false, unpriced: 0 },
  ];

  const celLow = celebration && celebration.low != null ? celebration.low : 0;
  const celHigh = celebration && celebration.high != null ? celebration.high : 0;
  const totalLow = celLow + (a.counts.out && outLow ? outLow : 0);
  const totalHigh = celHigh + (a.counts.out && outHigh ? outHigh : 0);
  return {
    celebration,
    around: { plan: a.plan, total: a.total, planned: a.planned, rows },
    totalLow,
    totalHigh,
    unpricedMeals: rows.reduce((s, r) => s + (r.unpriced || 0), 0),
    sources: [...new Set(sources)],
  };
}

/**
 * tripMealsPlanned(event, { foodEstimate }) → { low, high, unpricedMeals, basis }
 * The PLANNED dinners the host pays for: dinners out when she covers them, and a restaurant celebration.
 * ONE reader for the trip panel and the Budget (hostSpending), a thin view of tripFoodMoney so they cannot
 * disagree. It is NOT the Spread's grocery layer (hostSpending counts that through Catering, Bar and Supplies:
 * adding it here would count it twice). basis: 'restaurant' (dollars from the restaurant band, a confirmed
 * count), 'needsGuestCount' (a dinner is planned but no confirmed count: low and high null, never a guess),
 * 'none' (nothing the host pays for). unpricedMeals counts meals with no price source, never priced.
 */
export function tripMealsPlanned(event, { foodEstimate } = {}) {
  const ev = event || {};
  const none = { low: 0, high: 0, unpricedMeals: 0, basis: 'none' };
  if (!tripIsMultiDay(ev)) return none;
  const m = tripFoodMoney(ev, { foodEstimate });
  const cel = m.celebration && m.celebration.basis === 'restaurant' ? m.celebration : null;
  const out = m.around.rows.find((r) => r.mode === 'out');
  const outPriced = !!(out && out.payer === 'host' && out.count > 0);
  const needsCount = (cel && cel.low == null) || (outPriced && out.low == null);
  if (needsCount) return { low: null, high: null, unpricedMeals: m.unpricedMeals, basis: 'needsGuestCount' };
  const low = (cel ? cel.low : 0) + (outPriced ? out.low : 0);
  const high = (cel ? cel.high : 0) + (outPriced ? out.high : 0);
  return { low, high, unpricedMeals: m.unpricedMeals, basis: high > 0 ? 'restaurant' : 'none' };
}

/** The trip row's second line for meals out, by who pays: "planned" is the word (a plan, not a price she was quoted). */
export function mealsOutPayerLine(payer) {
  if (payer === 'host') return `You cover them · dinners planned at ${restaurantBand()} a head`;
  if (payer === 'split') return 'Split evenly at the table';
  if (payer == null) return 'Who pays for dinners out? Pick one in Your days.';
  return `Each pays · planned at about ${restaurantBand()} a head a dinner`;
}

/** "1 out together · 4 at the house · 2 on your own" — the around layer in words. A trip for two says "cooked in", never "the house". */
export function aroundSummary(money, ev) {
  const by = Object.fromEntries(((money && money.around && money.around.rows) || []).map((r) => [r.mode, r.count]));
  const out = tripWord(ev, 'mealsOutSummary', (n) => `${n} out together`);
  const inn = tripWord(ev, 'mealsInSummary', (n) => `${n} at the house`);
  return [
    by.out ? out(by.out) : null,
    by.house ? inn(by.house) : null,
    by.own ? `${by.own} on your own` : null,
  ].filter(Boolean).join(' · ');
}

/**
 * tripFoodReading(event, money) → { kind: 'included' | 'amount' | 'notSet' }
 * What the "Food across the trip" figure may SAY. A number is printed only when it is a real one:
 *   included — the stay serves the meals (all-inclusive, a cruise) and there is no dinner of the host's to price: the meals are in
 *              the stay's price, which this app does not know, so it says so instead of "$0".
 *   amount   — something is priced, or every planned meal is genuinely $0 to the host (each pays, on their own) with none unpriced.
 *   notSet   — nothing is planned, or what is planned has no price source: a $0 here would be a number nobody entered or measured.
 */
export function tripFoodReading(event, money) {
  const m = money || {};
  const stay = stayTypeOf(event);
  if (stay && stay.meals === 'all' && !m.celebration) return { kind: 'included' };
  const planned = (m.around && m.around.planned) || 0;
  if ((m.totalHigh || 0) > 0) return { kind: 'amount' };
  if (planned > 0 && !(m.unpricedMeals > 0) && !(m.celebration && m.celebration.low == null)) return { kind: 'amount' };
  return { kind: 'notSet' };
}

/**
 * What the Food page's price line (the lead under its title) may SAY on a trip, from the one reading above (owner 12/16/2026):
 *   'included' — the stay serves the meals;  'estimate' — an amount, and there is an estimate to explain;
 *   'none'     — nothing planned (or nothing to explain): no line, never "Nothing is priced yet" and never a placeholder;
 *   'legacy'   — no reading (not a trip): the page keeps its own line.
 */
export function foodLeadReading(reading, hasEstimate) {
  if (!reading) return 'legacy';
  if (reading.kind === 'included') return 'included';
  return hasEstimate ? 'estimate' : 'none';   // a real estimate is explained wherever it exists (the hero prints it too); with none, nothing is said
}

/**
 * Whether the groceries question (the Food page's "How it's sourced" row, the shopping list's count) has anything to ask yet.
 * A trip with dates asks it only once a meal is cooked in (an at-the-stay meal that needs groceries); before that the row answered a question
 * nobody had raised and the list said "Nothing to buy yet" (12/16/2026, neighbor check of the couples-meals merge). Any other event: always asked, as before.
 */
export function groceriesAsked(event) {
  if (!tripIsMultiDay(event)) return true;
  return aroundMeals(event, { celebration: celebrationApplies(event) }).counts.house > 0;
}

/**
 * dinnerParts(event) → the dinner's parts, each OWNED by another sheet. The
 * dinner sheet shows each part's state and links to its owner; it edits none
 * of them (01_PRODUCT_ARCHITECTURE_GUARDRAILS: no second command center).
 *   { id, label, set, goes, sub?, stepFree? }
 */
export function dinnerParts(event) {
  const ev = event || {};
  const pb = (() => { try { return getPlaybook(ev.type); } catch { return null; } })();
  const decs = (pb && Array.isArray(pb.decisions)) ? pb.decisions : [];
  const night = celebrationNight(ev);
  const place = celebrationPlace(ev);
  const vf = (() => { try { return venueFor(ev); } catch { return null; } })();
  const drinks = decs.find((d) => d && d.drinksCall === true) || null;
  const cake = decs.find((d) => d && /^cake/i.test(String(d.id || ''))) || null;
  const foodId = (pb && pb.cookLever && pb.cookLever.decision)
    || ((decs.find((d) => d && isMenuDecision(d) && d !== drinks && d !== cake && !/diet|headcount|guest/i.test(d.id))) || {}).id
    || null;
  const stepFree = (() => {
    try { const r = accessNeedsFor(ev).requirements.find((x) => x.kind === 'step-free'); return r ? (r.phrase || 'a step-free need') : null; } catch { return null; }
  })();
  const walkDone = (Array.isArray(ev.timeline) ? ev.timeline : []).some((t) => t && t.id === `pbt-${ev.id}-dest_t_access` && t.done);
  const seated = (Array.isArray(ev.guests) ? ev.guests : []).some((g) => hasSeat(g, tableCountOf(ev)));

  const parts = [
    { id: 'night', label: 'The night', set: night.picked, goes: 'night' },
    { id: 'place', label: 'The place', set: !!(vf && vf.isSet && !vf.isHome), goes: 'venue', sub: place ? `You wrote “${placeWithArticle(place)}” — which one?` : null },
    foodId ? { id: 'food', label: 'Who makes the dinner', set: decisionAnswered(ev, foodId), goes: 'foodplan', decision: foodId } : null,
    drinks ? { id: 'drinks', label: 'Drinks', set: decisionAnswered(ev, drinks.id), goes: 'foodplan', decision: drinks.id } : null,
    cake ? { id: 'cake', label: cake.label || 'The cake', set: decisionAnswered(ev, cake.id), goes: 'foodplan', decision: cake.id } : null,
    { id: 'seats', label: 'Seats and the path in', set: stepFree ? walkDone : seated, goes: 'seating', stepFree },
  ];
  return parts.filter(Boolean);
}
