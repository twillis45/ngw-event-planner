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
