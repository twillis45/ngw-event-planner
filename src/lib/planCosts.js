// ─── THE SHOP'S "ALL IN": ONE SUM (six root causes, cause 3) ─────────────────
//
// Thanksgiving walkthrough P1-6: the Shop sheet read "$135–$355, estimate, all
// in" while the seating sheet priced about $77 of chairs, a kids table and
// cooler space that Your money counts as Rentals. "All in" left out a plan
// cost the money sheet counted, and the shell summed food + supplies inline in
// four places.
//
//   listTotal  — the shopping list: food, drinks and supplies.
//   allInTotal — the list plus the seating sheet's gear (playbookCapacity),
//                counted exactly when hostSpending counts it as Rentals: once
//                the plan has a real head count.
//   perHeadLine — what a figure is a head, over the one count, named.

import { perHeadFor, perHeadBasis } from './perHead';
import { sizingRange } from './playbooks';
import { moneyRange } from './moneyRange';
import { bringRows } from './bringRows';
import { shoppingBar, walkInRange } from './shoppingPriceRule';
import { shoppingLineIsFirm, unpricedText } from './shoppingSpent';
import { MONEY_LABELS } from './moneyFigures';

export function listTotal(foodPlan) {
  const fp = foodPlan || {};
  return {
    low: (fp.foodLow || 0) + (fp.suppliesLow || 0),
    high: (fp.foodHigh || 0) + (fp.suppliesHigh || 0),
  };
}

export function allInTotal(foodPlan, capacity) {
  const list = listTotal(foodPlan);
  const counts = !!(foodPlan && foodPlan.hasRealCount && capacity);
  const gearLow = counts ? Math.max(0, Number(capacity.costLow) || 0) : 0;
  const gearHigh = counts ? Math.max(0, Number(capacity.costHigh) || 0) : 0;
  return { low: list.low + gearLow, high: list.high + gearHigh, gearLow, gearHigh };
}

// ─── ONE PER-HEAD LINE (live check of v2026.12.05.17) ─────────────────────────
// The food page read "$19–$36 a head · 6 guests" over a roster whose sheet
// said "0–6 guests" and, once replied, "7 guests": the page called perHeadFor
// without the sizing range, so it divided by the six rows. The money sheet
// divided the food total by the plan's buy-to count (16) beside a food sheet
// that said 15. Every per-head line is this call, which always passes
// sizingRange(event), so no caller can hand it a count of its own.
const sizedFor = (event) => { try { return sizingRange(event); } catch (_e) { return null; } };

export function perHeadLine(low, high, event, fmt) {
  return perHeadFor(low, high, event, fmt, sizedFor(event));
}

// ─── THE COUNT THE PLAN IS SIZED FOR (owner, 12/6/2026) ──────────────────────
// "For the budget question, per head figures, the budget should follow — should
// not count guest rows." The budget question sized its band and divided its
// tiers by guestCountFor, the six ROWS, beside a food sheet that said 7. It
// reads this now: the count every per-head line divides by (the top of a reply
// range, "5–7" is 7) and the words that name it. → { heads, label } | null
export function plannedHeads(event) {
  return perHeadBasis(event, sizedFor(event));
}

// ─── THE FOOD TOTAL IS THE SHOPPING LIST (owner-approved mock-up, 12/29/2026) ─
// The headline counted the seating sheet's gear beside the list and still said
// "estimate" after everything was paid. It counts the list only now, and says
// what the figure is. Gear has its own line while any is still needed. The
// Food page and the Food & supplies sheet print this and nothing of their own.
//
// It composes the readers above and on the list, and adds no sum of its own:
// listTotal is a range that knows no ticks, shoppingBar gives paid and midpoint
// figures, walkInRange the range still to buy. None of them answers alone.
//
//   state  'list'  nothing bought: the list's range
//          'part'  paid, plus the estimate for every line not paid
//          'paid'  all bought and all priced: what she paid
//          'about' all bought, some not priced
// → { state, low, high, done, figure, sentence, gear: { low, high, words } | null }
export function foodTotalReading({ event, foodPlan, capacity, allIn, plan, storeTotals, fmt }) {
  const list = plan && Array.isArray(plan.list) ? plan.list : [];
  const bar = shoppingBar(event, plan, storeTotals);
  // The engine's own tally too: a line the bar leaves out (the crab order) still has to be bought.
  const done = bar.allBought && !((foodPlan && foodPlan.shoppingBought) < (foodPlan && foodPlan.shoppingCount));
  let state = 'list';
  let { low, high } = listTotal(foodPlan);
  if (done) {
    state = bar.estimated > 0 ? 'about' : 'paid';
    low = high = state === 'paid' ? bar.paid : Math.round(bar.paid + bar.estimated);
  } else if (bar.paid > 0) {   // "what you've paid" needs something paid: a tick with no price is still our estimate
    state = 'part';
    const got = (event && event.foodGot) || {};
    const rest = walkInRange(list.filter((it) => !(got[it.id] && shoppingLineIsFirm(it, event))), null, storeTotals);
    low = Math.floor(bar.paid + rest.lo);
    high = Math.ceil(bar.paid + rest.hi);
  }
  const perHead = high > 0 ? perHeadLine(low, high, event, fmt) : '';
  const head = perHead ? ' · ' + perHead : '';
  const sentence = {
    list: 'estimate for your list' + head,
    part: 'what you’ve paid plus our estimate for the rest' + head,
    paid: 'paid for everything on your list' + head,
    about: 'everything’s bought · ' + (bar.paid > 0 ? fmt(bar.paid) + ' paid, ' : '') + 'about ' + fmt(Math.round(bar.estimated)) + ' is our estimate',
  }[state];
  const figure = state === 'paid' ? fmt(low) : state === 'about' ? 'About ' + fmt(low) : moneyRange(low, high, fmt);
  // Gear is shown while any of it is still to be borrowed or rented.
  const needed = !!(allIn && allIn.gearHigh > 0) && bringRows(event, capacity).some((r) => r.remaining > 0);
  const gear = needed ? { low: allIn.gearLow, high: allIn.gearHigh, words: 'Also to borrow or rent: ' + moneyRange(allIn.gearLow, allIn.gearHigh, fmt) + ' est. ›' } : null;
  return { state, low, high, done, figure, sentence, gear };
}

// A cost row on Your money: whether its figure is still an estimate, and what a
// row she has paid in full says instead (hostSpending sets `paid`).
export const costRowIsEstimate = (r) => !!r && r.source === 'estimate' && !r.paid && !['crabs', 'lodging'].includes(r.kind);
export const paidRowWords = (r) => (r && r.paid ? (r.fromList ? 'paid · from your shopping list' : 'paid') : '');
// A row with ticked lines she has not priced: "$52 paid · 2 prices to add" (owner 12/26/2026); '' when none.
export const unpricedRowWords = (r, fmt) => (r && r.unpriced > 0 && costRowIsEstimate(r) ? [r.got > 0 ? `${fmt(r.got)} ${MONEY_LABELS.spent}` : '', unpricedText(r.unpriced)].filter(Boolean).join(' · ') : '');
