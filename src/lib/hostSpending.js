// ─── hostSpending — the ONE spending source for a host event ──────────────────
//
// The host Budget and the Food Plan used to disagree: the Budget hero summed only
// the manual budget rows' `actual`, while the Food Plan tracked its own estimate +
// bought-so-far. A host with a real food plan still saw "$0 of $1,200" because the
// food never flowed into the budget.
//
// hostSpending(event, priceFactor) is the single derivation every host budget
// surface reads, so the hero and the Budget tab can never disagree again. PURE —
// it derives from the event's REAL budget rows AND the SAME playbookFoodPlan the
// food panel renders (no parallel food math). When there is no food plan, the food
// terms are 0 and behavior is byte-identical to the old "sum of row.actual" rule.
//
// desired (`total`) is the host's budget. `expected` is a forecast, resolved per
// category: contract, else host allocation, else NGW estimate. `committed` counts
// contracts and purchases, not allocations or unbought estimates. `spent` reads
// vendor payments for contracted categories and manual actuals elsewhere.
// `categories` exposes that ownership; differing manual/vendor payments are
// disclosed in `moneyDiscrepancies`, never silently added or reconciled.

import { tipsTotal } from './tips';
import { budgetTotal } from './budgetFor';
import { roundCurrency } from './currency';
import { guestCountIsConfirmed } from './guestCountFor';
import { playbookFoodPlan, playbookCapacity } from './playbooks';
import { buildCrabPlan } from './crabPlan';
import { vendorOutstanding, moneyCategories, vendorIsCommitted } from './vendorMoney';
import { usesAreaPrices } from './nationalNote';
import { buildVendorPlan, vendorFitsRole, STAY_ROLE, TRAVEL_ROLE } from './vendorPlan';
import { tripRowPrices } from './tripBudget';
import { tripKind } from './tripCopy';
import { venueFor, isTripEvent } from './venueFor';
import { vendorDisplayName } from './vendorDisplayName';
import { lodgingCommitted, lodgingIsHeld } from './lodgingIntel';
import { foodSpanNote } from './foodSpan';
import { tripMealsPlanned } from './tripFood';
import { priceSourceNote } from './priceBasis';
import { shoppingSpent, rentalsSpent } from './shoppingSpent';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const mid = (lo, hi) => {
  const l = num(lo);
  const h = num(hi);
  if (h <= 0 && l <= 0) return 0;
  if (h <= 0) return l;
  if (l <= 0) return h;
  return Math.round((l + h) / 2);
};

// foodBought — the $ of food the host has checked off — is lib/shoppingSpent,
// the one sum the list's own bar reads too (12/2/2026).

/** The one name of the planned-meals estimate row, so every reader finds it by this, not by a copy. */
export const MEALS_OUT_LABEL = 'Meals out (planned)';

// `itemFactors` (added 2026-08-16) carries the backend's PER-ITEM regional
// factors alongside the basket mean. Optional and additive: every existing
// two-argument caller keeps today's behavior exactly, because an absent map means
// every line takes the mean, which is what they already got.
/** "3 meals not priced": the trip's meals with no price source, named in Budget (never a silent $0). Null when none. */
export const mealsNotPricedLine = (n) => (n > 0 ? `${n} meal${n === 1 ? '' : 's'} not priced` : null);

/** How much of one category's expected cost is still our estimate: none once she has typed real prices for all of it. */
export function stillEstimated(c) {
  if (!c || c.source !== 'estimate' || ['Lodging', 'Crab order'].includes(c.label)) return 0;
  const n = (v) => Number(v) || 0;
  return Math.max(0, n(c.expected) - n(c.spent));
}

// THE HIDING RULE (owner ruling 12/29/2026; review 12/30/2026). A plan is a booking plan when its Hiring list has a role
// it requires, or someone booked has no price. On such a plan every Hiring role stays listed until its price is IN THE
// TOTAL (a committed vendor's price, a budget line she typed, a chosen stay) or she is doing it herself (a friend helping
// counts; a home needs no venue). A quote is not in the total. A TRIP (owner approved 12/31/2026) lists its stay and travel
// the same way, until each is priced or she says it is not hers to pay (doing it herself, or her answer that guests
// book or get there on their own). Any other plan lists nothing, and "left" stands.
function bookingsNotPriced(ev, unpricedBooked, stay) {
  let rows = [];
  try { const p = buildVendorPlan(ev); rows = p && p.relevant ? p.categories.filter(Boolean) : []; } catch (_e) { rows = []; }
  let home = false;
  try { home = !!venueFor(ev).isHome; } catch (_e) { home = false; }
  rows = rows.filter((r) => !(home && /venue/i.test(r.category)));
  const vendors = (Array.isArray(ev.vendors) ? ev.vendors : []).filter(Boolean);
  const lines = (Array.isArray(ev.budget) ? ev.budget : []).filter((b) => b && Number(b.budgeted) > 0);
  const inTotal = (v) => vendorIsCommitted(v) && (Number(v.cost) > 0 || (v.cost === 0 && v.costAgreed === true));
  const names = rows.map((r) => r.category);
  const covers = (cat, r) => vendorFitsRole(cat, r.category, names);
  const fits = (v, r) => covers(v.category, r);
  const unpriced = unpricedBooked.filter((u) => !vendors.some((v) => v.id === u.id && inTotal(v)));
  const every = rows.some((r) => r.required || r.notPricedForTwo) || unpriced.length > 0;
  const trip = !!ev.isDestination || isTripEvent(ev) || !!tripKind(ev);
  if (!every && !trip) return [];
  const leg = (r) => STAY_ROLE.test(r.category) || TRAVEL_ROLE.test(r.category);
  const open = rows.filter((r) => (every || leg(r)) && !(ev.vendorDiy && ev.vendorDiy[r.category])
    && !vendors.some((v) => fits(v, r) && (inTotal(v) || v.isInformal))
    && !lines.some((b) => covers(b.category, r) || tripRowPrices(b, r.category))
    && !(stay > 0 && STAY_ROLE.test(r.category)));
  const extra = unpriced.filter((u) => !vendors.some((v) => v.id === u.id && open.some((r) => fits(v, r))));
  return [...open.map((r) => r.category), ...extra.map((u) => u.name)];
}

export function hostSpending(event, priceFactor, itemFactors, { foodRegional } = {}) {
  const ev = event || {};

  // THE RULE MOVED OUT, NOT AWAY (2026-09-18). This line carried the most honest
  // of three rules in the tree for "what is the budget", and five other readers
  // had each picked a different one — see lib/budgetFor.js for the measured
  // damage. It lives there now, named, and this file reads it like everyone
  // else. Byte-identical: budgetFor returns null where this returned 0, and
  // `total` has always been a number here.
  const total = num(budgetTotal(ev));

  // The SAME food plan the food panel renders — single source, no parallel math.
  let plan = null;
  try {
    plan = playbookFoodPlan(ev, {
      priceFactor: num(priceFactor) > 0 ? num(priceFactor) : 1,
      itemFactors: (itemFactors && typeof itemFactors === 'object') ? itemFactors : undefined,
    });
  } catch (_e) { plan = null; }

  // ENGINE RULE: never create a food budget without a real guest count. The food plan
  // sizes to a guessed "typical" headcount when none is set (guestCountOf falls back to
  // ~8) — that guess is fine for a labeled preview, but it must NOT become budget money.
  // So the budget's food contribution is 0 until the host has a real count (an entered
  // number, a roster, or a resolved RSVP count).
  //
  // ── AND "REAL" MEANS THE HOST'S, NOT MERELY PRESENT (2026-10-18, P0-2) ────
  // This gate asked whether a number EXISTS. The creation seam writes one even
  // when the host gave none — a playbook typical, recorded as
  // `guestCountSource: 'playbook-typical'` (HostShellV2:8155). So an event the
  // host never put a headcount on still carried `guestEstimate: 40`, sailed
  // through `num(ev.guestEstimate) > 0`, and turned the app's own guess into
  // budget money — the precise thing the paragraph above forbids.
  //
  // `guestCountIsConfirmed` is the existing twin of `startTimeIsConfirmed` and
  // is the repo's answer to this question; it was simply never adopted here. A
  // locked `guestCount` and a hand-entered roster both resolve to the host by
  // construction, so neither is affected — only the substituted estimate is.
  // The `guestCountResolved(ev).resolved` branch that used to be OR'd in here
  // is GONE, deliberately. It answers a different question — "are the RSVPs
  // settled?" — and resolves an estimate-only event to true (playbooks:566,
  // "we won't block a host who already gave a number"), so it routed straight
  // around this gate. Everything it legitimately admitted is already admitted:
  // a locked `guestCount` and a hand-entered roster are both the host by
  // construction inside `guestCountFor`, and it cannot be true when no count
  // exists at all (playbooks:551 returns resolved:false for n <= 0).
  //
  // CONSERVATIVE FOR LEGACY, BY DESIGN: `fromHost` is false only when the
  // source was explicitly recorded as 'playbook-typical'. An older event with
  // no provenance recorded still counts as the host's, so this withholds money
  // only where we KNOW the number is ours.
  const hasRealCount = guestCountIsConfirmed(ev);
  // ── THE BUDGET FOLLOWS THE LIST (2026-09-22) ──────────────────────────────
  // `foodSpanNote` withholds the shopping list entirely when it KNOWS there is
  // no kitchen — a room block, a hotel — and the food sheet has honoured that
  // since the kitchen gate landed. This file did not. Measured on the Santa Fe
  // 80th (10 guests, Jun 17-21, room block answered): foodEstimate $280 and
  // suppliesEstimate $53 were identical whether the host had a whole house or a
  // hotel room, so the budget carried $333 of groceries for a kitchen the app
  // itself had just finished saying does not exist. Every OTHER item change the
  // host makes already flows through here correctly — measured: skipping a food
  // line moves $280 -> $105, skipping a supply $53 -> $48, locking a price
  // $280 -> $115 — so the withheld list was the one thing the budget could not
  // see.
  //
  // WHAT IS NOT DONE HERE, DELIBERATELY: no restaurant figure replaces it.
  // People still eat on a hotel trip, and it very likely costs MORE than the
  // groceries being removed — but all 226 cost citations in the corpus price
  // GROCERY lines, and a restaurant band for these ten people is a number
  // nobody researched. Inventing one, or quietly leaving the grocery one in
  // place and calling it "food", are the same error wearing different clothes.
  //
  // So the term is withdrawn AND the hole is REPORTED rather than papered over
  // — `foodUnpriced` below. That matters more than usual here: dropping $333
  // makes `uncommitted` LARGER, and a host reading more headroom than they have
  // is worse off than one reading the wrong basis. The flag is what lets the
  // surface say so. Same "report, don't resolve" contract as
  // `belowRequiredVendors` and `belowLodgingFloor` in totalEstimate.js.
  const foodSpan = (() => { try { return foodSpanNote(ev); } catch (_e) { return null; } })();
  const foodListApplies = foodSpan ? foodSpan.listApplies : null;   // true | false | null
  const listWithheld = foodListApplies === false;

  const hasFood = hasRealCount && !listWithheld && !!(plan && (num(plan.foodLow) > 0 || num(plan.foodHigh) > 0));
  const foodEstimate = hasFood ? mid(plan.foodLow, plan.foodHigh) : 0;
  // A PRICE SHE PAID IS SPENT, WITH OR WITHOUT A HEADCOUNT (owner 12/2/2026;
  // the rule of what counts is owner ruling 1, 12/16/2026, in lib/shoppingSpent).
  // Answering "room block" after a shop does not un-spend it: only the forward
  // estimate is withdrawn. lib/shoppingSpent is the one sum: the list's bar reads it too.
  const shop = plan ? shoppingSpent(ev, plan) : null;
  // The meal at a restaurant she has not priced yet: a row with no amount, not a category (words approved 1/2/2027).
  const mealToPrice = ((plan && plan.list) || []).map((l) => (!l.skipped && l.unpricedMeal) || null).find(Boolean) || null;
  const foodBought = shop ? shop.food.total : 0;

  // SUPPLIES WIRING (2026-07-07, "seating & supplies is not wiring into budget"):
  // the spread's Supplies group and the Seating & supplies (capacity) list are
  // both REAL planned money the host checks off — they now flow into spent/
  // committed exactly like food, from their own single sources (the plan's
  // supplies* fields and playbookCapacity's cost/bought totals). Same real-count
  // gate: a guessed headcount never becomes budget money.
  // Supplies ride the SAME gate, because they ride the same list: the withheld
  // sheet takes the Supplies group down with Food and Drinks (driven: all three
  // section headers are gone). Budgeting for plates the host cannot see or check
  // off is the defect this whole change is about. If supplies should one day
  // survive a no-kitchen stay, that is a change to the GATE — and the budget
  // follows it from here for free, which is the point of reading one accessor.
  const suppliesEstimate = hasRealCount && plan && !listWithheld ? mid(plan.suppliesLow, plan.suppliesHigh) : 0;

  // ── THE EIGHTH TERM, AND THE ONLY ONE THAT IS NOT PART OF `committed` ──────
  //
  // Optional spend: what the playbook prices and the shopping list deliberately
  // leaves off — centerpiece flowers, balloons and a banner, party favors,
  // candles. Measured 2026-09-26 across 45 playbooks at 40 guests: 98 lines,
  // $3,280, invisible to every one of this file's seven terms. A host who buys
  // it has spent money the number they plan against never heard of.
  //
  // IT IS NOT ADDED TO `committed`, AND THAT IS THE POINT. Folding it in would
  // tell a host they have committed to party favors they may never buy — the
  // same invention this file's neighbours spent a day removing. A review board
  // ruled it a reported figure with its own row, never a component of the
  // headline and never in the hero, and that is what this is: `committed`,
  // `spent`, `committedEstimated` and `uncommitted` are all byte-identical with
  // this field present.
  //
  // Priced and gated inside playbookFoodPlan beside the essential rows it sits
  // next to (one formula, one set of decision/region gates), so this file adds
  // no math of its own — it carries the number the list already knows.
  const optionalLow = plan && !listWithheld ? Math.max(0, num(plan.optionalLow)) : 0;
  const optionalHigh = plan && !listWithheld ? Math.max(0, num(plan.optionalHigh)) : 0;
  const optionalEstimate = mid(optionalLow, optionalHigh);
  const optionalLines = plan && !listWithheld ? Math.max(0, num(plan.optionalLines)) : 0;
  const optionalNames = (plan && !listWithheld && plan.optionalNames) || [];
  const suppliesBought = shop ? shop.supplies.total : 0;
  // The rentals list follows the same rule (rentalsSpent); only its forward
  // estimate waits for her headcount.
  let cap = null;
  try { cap = playbookCapacity(ev); } catch (_e) { cap = null; }
  const capacityEstimate = cap && hasRealCount ? mid(cap.costLow, cap.costHigh) : 0;
  const rentals = rentalsSpent(ev, cap);
  const capacityBought = rentals.total;

  // CRAB-PRICING-1: the host's explicit crab order (event.crabPlan) is real
  // planned money — from THEIR entered prices only, never a market estimate.
  // Bought-marked lines are spent; priced-but-unbought lines are committed.
  // No crabPlan → both terms 0 (byte-identical to before).
  let crabEstimate = 0; let crabBought = 0;
  try {
    if (ev.crabPlan) {
      const crab = buildCrabPlan(ev);
      if (crab && crab.relevant) {
        crabEstimate = num(crab.totalEstimatedCost);
        crabBought = num(crab.boughtCost);
      }
    }
  } catch (_e) { /* honest zero */ }

  // Outstanding vendor balances are disclosed, not added over category totals.
  const vendorOwed = (() => { try { return Math.max(0, roundCurrency(vendorOutstanding(ev))); } catch (_e) { return 0; } })();
  // BOOKED, WITH NO PRICE ON RECORD (owner's demo, 11/15/2026). Two contracted
  // vendors and no cost on either: every money term above is honestly zero, and
  // the After screen read that as "nothing to settle up". Reported, never priced —
  // a surface can name who still needs a price instead of claiming there is none.
  const unpricedBooked = (Array.isArray(ev.vendors) ? ev.vendors : [])
    .filter((v) => v && !v.isInformal && vendorIsCommitted(v) && !(num(v.cost) > 0))
    .map((v) => ({ id: v.id, name: vendorDisplayName(v) }));

  // ── THE RENTAL HOUSE (review board 2026-07-28) ─────────────────────────────
  // The board's grep: `lodgingOptions` was read by NOTHING. A host could pick a
  // $6,400 house and the budget stayed at zero while a toast told her "the plan
  // reads it now." A rental is usually the single largest line in a destination
  // event — its absence here was the biggest hole in this function.
  //
  // Same class as vendorOwed: a COMMITMENT, not spend. Only the CHOSEN option,
  // only when it carries a real all-in price (sticker + fees). A chosen house
  // with no price contributes 0 rather than a guess — the shortlist already says
  // out loud when it couldn't weigh a cost, and inventing one here would
  // contradict that to the penny.
  const lodgingCommitted_ = (() => { try { return Math.max(0, lodgingCommitted(ev)); } catch (_e) { return 0; } })();

  // What the total does not hold (the hiding rule above).
  const leftOut = bookingsNotPriced(ev, unpricedBooked, lodgingCommitted_);

  // C1: source precedence is per category, not an addition of overlapping totals.
  // Vendor payments own contract categories; contradictory manual records remain visible.
  const drinkPlan = plan ? { list: (plan.list || []).filter(i => i.cat === 'beverage') } : null;
  const drinks = hasFood && drinkPlan ? Math.min(foodEstimate, drinkPlan.list.filter(i => !i.skipped)
    .reduce((s, i) => s + (i.locked != null ? num(i.locked) : mid(i.low, i.high)), 0)) : 0;
  const drinkBought = shop ? shop.drinks : { total: 0, unpriced: 0 };
  // ── EXPECTED READS THE LIST (owner ruling, 12/2/2026) ─────────────────────
  // Your money said "nothing priced yet" and "$0 expected" while the shopping
  // list priced $85 of it. Where the list applies, its own figure (every line,
  // bought or not, at the price the list shows) is the forecast, so Money and
  // the list's bar cannot disagree, with or without a headcount. It is an
  // estimate and is reported as one (`listExpected`), and a withheld list (no
  // kitchen) still contributes nothing forward.
  // With a headcount of hers, the plan's own forecast already prices the list
  // (foodEstimate). Without one, the list's figure becomes the forecast once
  // she is USING the list: a line ticked, priced or added. An untouched list
  // sized to the typical guess stays a preview (the engine rule above).
  const listInUse = !!(shop && (shop.bought > 0
    || Object.keys(ev.foodLocked || {}).length > 0
    || (Array.isArray(ev.foodAdd) && ev.foodAdd.length > 0)));
  const useList = !!(shop && !hasFood && !listWithheld && listInUse && shop.listTotal > 0);
  // With her headcount the plan's forecast stands, but it rounds its bands to
  // $5 and can land a few dollars under the list's own total. Expected never
  // reads below what the list already shows (coordinator ruling, 12/2/2026).
  // A row she has PAID IN FULL reads what she paid, not the forecast's rounded band (owner, 12/29/2026).
  const paid = shop && !listWithheld ? shop.paid : {};
  const floor = (forecast, listed, inFull) => (shop && !listWithheld ? (inFull ? listed : Math.max(forecast, listed)) : forecast);
  const listFood = useList ? shop.listed.food - shop.listed.drinks : (hasFood ? floor(foodEstimate - drinks, shop ? shop.listed.food - shop.listed.drinks : 0, paid.food) : foodEstimate - drinks);
  const listDrinks = useList ? shop.listed.drinks : (hasFood ? floor(drinks, shop ? shop.listed.drinks : 0, paid.drinks) : drinks);
  const listSupplies = useList ? shop.listed.supplies : (hasRealCount ? floor(suppliesEstimate, shop ? shop.listed.supplies : 0, paid.supplies) : suppliesEstimate);
  // What reading the list added to the forecast (or, paid in full under it, took
  // off), so the sum of the named estimates plus this term is expected, to the dollar.
  const listFloor = useList ? 0 : roundCurrency((listFood - (foodEstimate - drinks)) + (listDrinks - drinks) + (listSupplies - suppliesEstimate));
  // ── THE MEALS THE HOST PAYS FOR, ON A TRIP (owner 12/17/2026: "planned cost of meals is tied to budget") ──
  // The note above declined a restaurant figure because none was researched. One has been since (tripFood.
  // RESTAURANT_DINNER, 11/21), and the trip panel prices the host-pays dinners with it while this file did not
  // hear of them. tripMealsPlanned is that panel's own reader (not the Spread's groceries, which Catering, Bar and
  // Supplies already carry), so the two screens cannot disagree. It is one ESTIMATE: expected is the midpoint of the
  // band like every other estimate here, spent is 0 (nothing is bought by planning a dinner), and it is not a
  // commitment. No confirmed headcount, or nobody paying yet: it is withheld, and `mealsOut.basis` says why.
  // A typed 'Meals' / 'Dining' / 'Eating out' row normalizes to 'other' and sits BESIDE this line; a typed 'Food' or
  // 'Catering' row owns the Catering estimate only. Neither replaces this line: that is moneyCategories' own rule.
  const mealsOutPlan = (() => { try { return tripMealsPlanned(ev); } catch (_e) { return { low: 0, high: 0, unpricedMeals: 0, basis: 'none' }; } })();
  const mealsOutEstimate = mealsOutPlan.basis === 'restaurant' ? mid(mealsOutPlan.low, mealsOutPlan.high) : 0;
  const categories = moneyCategories(ev, [
    { label: 'Catering', expected: listFood, spent: foodBought - drinkBought.total, unpriced: shop ? shop.food.unpriced - shop.drinks.unpriced : 0 },
    { label: 'Bar / Beverage', expected: listDrinks, spent: drinkBought.total, unpriced: drinkBought.unpriced },
    { label: 'Supplies', expected: listSupplies, spent: suppliesBought, unpriced: shop ? shop.supplies.unpriced : 0 },
    { label: 'Rentals', expected: capacityEstimate, spent: capacityBought, unpriced: rentals.unpriced },
    { label: 'Crab order', expected: crabEstimate, spent: crabBought },
    { label: 'Lodging', expected: lodgingCommitted_, spent: 0 },
    { label: MEALS_OUT_LABEL, expected: mealsOutEstimate, spent: 0 },
  ]).filter(c => c.expected > 0 || c.spent > 0);
  // A list row, or the rentals, paid in full says "paid", not "estimate" (lib/planCosts costRowIsEstimate).
  const paidRows = { Catering: paid.food, 'Bar / Beverage': paid.drinks, Supplies: paid.supplies, Rentals: rentals.paid };
  categories.forEach(c => { if (c.source === 'estimate' && paidRows[c.label]) c.paid = true; });
  // A chosen, priced stay is a commitment, unlike a generated shopping estimate.
  // It is not BOOKED until she says so: the over-budget sentence reads that
  // (`notBooked`, the part of committed that is only chosen or planned).
  categories.forEach(c => { if (['Lodging', 'Crab order'].includes(c.label) && c.source === 'estimate') c.committed = c.expected; });
  categories.forEach(c => {
    const only = c.source === 'estimate' && (c.label === 'Crab order' || (c.label === 'Lodging' && !lodgingIsHeld(ev)));
    c.notBooked = only ? roundCurrency(Math.max(0, c.committed - c.spent)) : 0;
  });
  // A tip is in the total only once she typed it (W24): her own figure, owed to a booked hire.
  const tips = tipsTotal(ev);
  if (tips > 0) categories.push({ label: 'Tips', expected: tips, committed: tips, spent: 0, source: 'vendor', notBooked: 0, vendorIds: [] });
  const sum = key => roundCurrency(categories.reduce((s, c) => s + num(c[key]), 0));
  const spent = sum('spent');
  const committed = sum('committed');
  const expected = sum('expected');
  // Ticked with no price she paid: how many, and what the plan has them at.
  const unpricedItems = (shop ? shop.unpriced : 0) + rentals.unpriced;
  const unpricedPlanned = roundCurrency((shop ? shop.unpricedPlanned : 0) + rentals.unpricedPlanned);
  const moneyDiscrepancies = categories.filter(c => c.discrepancy);
  // ── SPOKEN FOR IS NOT THE GROCERIES (owner ruling, 12/2/2026) ─────────────
  // `committed` counts what is bought as committed (a purchase is final), and
  // stays as it was for every reader that sizes off it. The words "spoken for"
  // mean money promised to someone: vendors, a budget line, a chosen stay or
  // crab order. The shopping and rentals lists' bought lines are spent, not
  // spoken for, so `spokenFor` leaves them out.
  const LIST_ROWS = ['Catering', 'Bar / Beverage', 'Supplies', 'Rentals'];
  const fromLists = categories.filter(c => c.source === 'estimate' && LIST_ROWS.includes(c.label));
  const spokenFor = Math.max(0, roundCurrency(committed - fromLists.reduce((t, c) => t + num(c.committed), 0)));
  // How much of expected is still an estimate (the lists' and the plan's
  // forecasts, less what she typed a real price for), so room left can say
  // "est." while any of it is.
  const expectedEstimated = roundCurrency(categories.reduce((t, c) => t + stillEstimated(c), 0));
  // Agreed and not paid, and her own prices nobody has agreed (a chosen stay, a crab order, a budget line): with spent and the
  // estimate they are the whole of expected, one reading for the money line and the over-budget sentence.
  const booked = roundCurrency(categories.reduce((t, c) => t + Math.max(0, num(c.committed) - num(c.spent) - num(c.notBooked)), 0));
  const notBooked = roundCurrency(Math.max(0, expected - spent - booked - expectedEstimated));
  // Headroom against actual commitments, not a forecast of the final bill.
  const uncommitted = total > 0 ? roundCurrency(total - committed) : null;

  // ── ONE HEADLINE NUMBER, TWO PRICE BASES (measured 2026-09-18) ────────────
  // `committed` sums components priced on DIFFERENT bases and said nothing
  // about it. Measured on a 150-guest Cookout across regional factors
  // 0.90 / 1.00 / 1.12:
  //
  //     foodEstimate      5080 -> 5648 -> 6323     moves
  //     suppliesEstimate   808 ->  898 -> 1003     moves
  //     capacityEstimate  1453 -> 1453 -> 1453     FLAT
  //
  // Capacity is 18.2% of `committed` on that event, priced at national
  // baseline while the food beside it is priced regionally.
  //
  // THE FIX IS NOT TO MULTIPLY CAPACITY BY THE SAME FACTOR. That factor is a
  // BLS Average Price food-commodity basket (backend/app/routers/food_prices.py
  // fetches a grocery basket and takes the mean of per-item regional ratios).
  // Chair, table and glassware rentals are not groceries; a grocery CPI ratio
  // does not predict rental pricing, and applying it would be inventing a
  // relationship nobody measured — which is the exact failure this file's
  // neighbours spent the day removing.
  //
  // What was actually missing is the DISCLOSURE. A surface can now say which
  // parts of the number are regional and which are national, instead of
  // presenting a mixed figure as uniformly priced. `vendorEstimator`'s
  // METRO_MARKETS is a services index and is the right basis for durables if
  // this is ever genuinely adjusted — noted rather than guessed at here.
  const pf = num(priceFactor) > 0 ? num(priceFactor) : 1;
  const nationalAtPlay = [capacityEstimate, vendorOwed, lodgingCommitted_, crabEstimate]
    .some((n) => num(n) > 0);
  const priceBasis = {
    factor: pf,
    // Priced through the regional food factor.
    adjusted: ['food', 'supplies'],
    // Priced at national baseline, or host-entered and therefore not ours to adjust.
    nationalBaseline: ['capacity', 'vendorOwed', 'lodging', 'crab'],
    // True only when the mixing is actually VISIBLE: a factor that is 1 mixes
    // nothing, and a component worth $0 cannot skew a total.
    mixed: pf !== 1 && nationalAtPlay,
  };

  // REPORTED, NOT RESOLVED. `foodUnpriced` is true only when there is a real
  // food cost this budget is deliberately NOT estimating: the host has a
  // countable guest list and a plan that WOULD have priced food, and the
  // no-kitchen gate withdrew it. It is false when the list applies (the estimate
  // is there), and false when there was never a food figure to withdraw — a
  // surface must be able to tell "we declined to price this" apart from
  // "nothing here to price", because only the first one owes the host a sentence.
  const foodUnpriced = listWithheld && hasRealCount
    && !!(plan && (num(plan.foodLow) > 0 || num(plan.foodHigh) > 0));

  // What the food and supply prices behind `expected` rest on (owner rule,
  // 11/22/2026): how many are estimates with no source, and any pick priced as
  // another until a source exists. Only when those prices are in the total.
  const priceSources = (hasFood || suppliesEstimate > 0) ? priceSourceNote(plan) : null;

  // The total is only the lists' rows: it is then named for them. An empty total holds nothing, so it is not.
  const listOnly = categories.length > 0 && categories.every(c => LIST_ROWS.includes(c.label));

  return { mealToPrice, areaPrices: usesAreaPrices({ priceFactor, itemFactors, foodRegional }), leftOut, listOnly, priceSources, expected, expectedEstimated, booked, notBooked, spokenFor, listFloor, categories, moneyDiscrepancies, optionalLow, optionalHigh, optionalEstimate, optionalLines, optionalNames, priceBasis, total: roundCurrency(total), spent, unpricedItems, unpricedPlanned, committed, uncommitted, vendorOwed, unpricedBooked, lodgingCommitted: lodgingCommitted_, foodEstimate, foodBought, hasFood, foodListApplies, foodUnpriced, mealsOut: { ...mealsOutPlan, estimate: mealsOutEstimate }, mealsUnpriced: num(mealsOutPlan.unpricedMeals), suppliesEstimate, suppliesBought, capacityEstimate, capacityBought, hasCapacity: !!(cap && hasRealCount && cap.hasCost), crabEstimate, crabBought };
}

export default hostSpending;
