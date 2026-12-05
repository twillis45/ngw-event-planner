// ─── shoppingSpent — what the host has bought off the shopping list ──────────
//
// ONE FUNCTION, TWO READERS (owner, 12/2/2026: "What's spent not being
// tracked"). The list's pinned bar said "$80 in the cart" from the plan's own
// low-end, $5-rounded sum, while Your money summed the same ticks a second
// way (each line's midpoint) and dropped them entirely when the host hadn't
// given a headcount: "$0 spent", "Room left $300". Now the bar and
// hostSpending both read this, so the two figures cannot disagree.
//
// A ticked line (event.foodGot) is money the host says she spent. Its figure
// is the price she typed (event.foodLocked with event.foodReal), the cost of a
// line she added herself, or else the line's estimate (locked price, else the
// low/high midpoint). The estimate is still an estimate and is reported as
// one (`estimated`), never presented as paid; a typed price replaces it.
// Unticking a line takes its figure back out. PURE.

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const mid = (lo, hi) => {
  const l = num(lo);
  const h = num(hi);
  if (h <= 0 && l <= 0) return 0;
  if (h <= 0) return l;
  if (l <= 0) return h;
  return Math.round((l + h) / 2);
};
const cents = (n) => Math.max(0, Math.round(n * 100) / 100);

/** One line's figure: the host's own price when she gave one, else a store
 *  total that counts (lib/shoppingPriceRule: same unit only), else the estimate. */
export function shoppingLineCost(it, storeTotals) {
  if (!it) return 0;
  if (it.locked != null) return num(it.locked);
  const st = !it.added && storeTotals ? num(storeTotals[it.id]) : 0;
  return st > 0 ? st : mid(it.low, it.high);
}

/** True when the line's figure is the host's, not an estimate. */
export function shoppingLineIsFirm(it, event) {
  const real = (event && event.foodReal && typeof event.foodReal === 'object') ? event.foodReal : {};
  return !!(it && (it.added || (it.locked != null && real[it.id] === true)));
}

/**
 * @param {object} event  the plan (reads foodGot, foodReal)
 * @param {object} plan   playbookFoodPlan(event, …) — the SAME list the sheet renders
 * @returns {{ food, drinks, supplies, total, firm, estimated, toBuy, bought, listed, listTotal }}
 *   food/drinks/supplies: { total, firm }. `food` is every non-Supplies line
 *   (drinks included), the convention hostSpending's Catering row splits.
 *   `toBuy` is the figure for lines not yet ticked, the bar's "to go".
 */
export function shoppingSpent(event, plan, opts) {
  // The list's store is session-only; the list passes the store totals it has
  // (lib/shoppingPriceRule storeTotalsOf). Without them, the estimate counts.
  const storeTotals = opts && opts.storeTotals;
  const zero = () => ({ total: 0, firm: 0 });
  const out = { food: zero(), drinks: zero(), supplies: zero(), toBuy: 0, bought: 0 };
  const left = { food: 0, drinks: 0, supplies: 0 };
  const list = plan && Array.isArray(plan.list) ? plan.list : [];
  const got = (event && event.foodGot && typeof event.foodGot === 'object') ? event.foodGot : {};
  for (const it of list) {
    if (!it || it.skipped) continue;
    if (it.excludeFromFoodTotal) continue; // the crab order is tracked on its own (crabBought)
    if (it.friendBrings || it.broughtByCommunity) continue; // someone else's dish, not her money (hostBuysLine)
    const c = shoppingLineCost(it, storeTotals);
    if (!got[it.id]) {
      out.toBuy += c;
      if (it.group === 'Supplies') left.supplies += c;
      else { left.food += c; if (it.cat === 'beverage') left.drinks += c; }
      continue;
    }
    out.bought += 1;
    const firm = shoppingLineIsFirm(it, event);
    const add = (b) => { b.total += c; if (firm) b.firm += c; };
    if (it.group === 'Supplies') add(out.supplies);
    else {
      add(out.food);
      if (it.cat === 'beverage') add(out.drinks);
    }
  }
  for (const k of ['food', 'drinks', 'supplies']) out[k] = { total: cents(out[k].total), firm: cents(out[k].firm) };
  const total = cents(out.food.total + out.supplies.total);
  const firm = cents(out.food.firm + out.supplies.firm);
  // `listed`: the whole list's figure by group, bought and still to buy, the
  // forecast Your money's expected reads (owner ruling 12/2/2026).
  const listed = { food: cents(out.food.total + left.food), drinks: cents(out.drinks.total + left.drinks), supplies: cents(out.supplies.total + left.supplies) };
  return { ...out, toBuy: cents(out.toBuy), total, firm, estimated: cents(total - firm), listed, listTotal: cents(listed.food + listed.supplies) };
}

// A line the receipt can be shared across: ticked, hers to buy, priced, and
// still counted at its estimate (a price she typed is kept).
const splittable = (it, event, got) => !!(it && !it.skipped && got[it.id] && !it.friendBrings && !it.broughtByCommunity
  && !it.excludeFromFoodTotal && !shoppingLineIsFirm(it, event) && shoppingLineCost(it) > 0);

// A line already on the receipt at her own figure: ticked, hers to buy, priced,
// and firm (a price she typed, or a line she added with its own cost).
const typedOnReceipt = (it, event, got) => !!(it && !it.skipped && got[it.id] && !it.friendBrings && !it.broughtByCommunity
  && !it.excludeFromFoodTotal && shoppingLineIsFirm(it, event) && shoppingLineCost(it) > 0);
const dollars = (c) => '$' + (c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2));

/** What a receipt box would share across: the lines at an estimate, and the
 *  dollars already on the receipt at her own figure (taken off first). */
export function receiptLines(event, plan) {
  const ev = event || {};
  const got = (ev.foodGot && typeof ev.foodGot === 'object') ? ev.foodGot : {};
  const all = plan && Array.isArray(plan.list) ? plan.list : [];
  const typedC = all.filter((it) => typedOnReceipt(it, ev, got)).reduce((t, it) => t + Math.round(shoppingLineCost(it) * 100), 0);
  return { lines: all.filter((it) => splittable(it, ev, got)), typed: typedC / 100 };
}

/**
 * receiptSplit(event, plan, amount) — ONE RECEIPT TOTAL FOR A STORE RUN (owner,
 * 12/2/2026). The amount is the WHOLE receipt. The bought lines she already has
 * a figure for (a typed price, a line she added) are on it too, so their amounts
 * come off first (shopping package, 12/4/2026: a full receipt was counting a
 * typed line twice). The rest is shared across the ticked lines still at an
 * estimate, in proportion to their estimates, to the cent (the largest line
 * takes the rounding), and each is written as what she paid: the same
 * foodLocked + foodReal receipt a typed row price writes.
 * Returns { ids, patch, typed, refused }. `typed` is the dollars taken off
 * first. ids is empty, and patch carries no change, when there is nothing to
 * split, no usable amount, or the amount does not cover what she already typed;
 * in that last case `refused` says why in plain words.
 */
export function receiptSplit(event, plan, amount) {
  const ev = event || {};
  const locked = { ...(ev.foodLocked || {}) };
  const real = { ...(ev.foodReal || {}) };
  // Where a paid figure came from: 'receipt' for an allocation, so a surface
  // can say "from your receipt" and never pass it off as a typed price.
  const from = { ...(ev.foodPaidFrom || {}) };
  const none = (extra) => ({ ids: [], patch: { foodLocked: locked, foodReal: real, foodPaidFrom: from }, typed: typedC / 100, ...extra });
  const { lines, typed } = receiptLines(ev, plan);
  const typedC = Math.round(typed * 100);
  const total = Math.round(Number(String(amount == null ? '' : amount).replace(/[$,\s]/g, '')) * 100);
  if (!(total > 0) || !lines.length) return none();
  const restC = total - typedC;
  if (restC <= 0) {
    const n = lines.length;
    return none({ refused: restC < 0
      ? `${dollars(total)} is less than the ${dollars(typedC)} you already entered for items on this list. Check the receipt total.`
      : `${dollars(total)} is what you already entered for items on this list, which leaves nothing for the other ${n === 1 ? 'item' : n + ' items'}. Check the receipt total.` });
  }
  const weights = lines.map(shoppingLineCost);
  const sum = weights.reduce((a, b) => a + b, 0);
  const cents = weights.map((w) => Math.floor((restC * w) / sum));
  const big = weights.indexOf(Math.max(...weights));
  cents[big] += restC - cents.reduce((a, b) => a + b, 0);
  lines.forEach((it, i) => { locked[it.id] = cents[i] / 100; real[it.id] = true; from[it.id] = 'receipt'; });
  return { ids: lines.map((it) => it.id), patch: { foodLocked: locked, foodReal: real, foodPaidFrom: from }, typed: typedC / 100 };
}

/**
 * groupMoney(event, lines) — what one group of the list has bought: the total,
 * the part she typed (firm), and the part still an estimate. The same per-line
 * rules as shoppingSpent, so a group header and the bar cannot disagree.
 */
export function groupMoney(event, lines) {
  const got = (event && event.foodGot && typeof event.foodGot === 'object') ? event.foodGot : {};
  let total = 0; let firm = 0;
  for (const it of lines || []) {
    if (!it || it.skipped || !got[it.id] || it.friendBrings || it.broughtByCommunity || it.excludeFromFoodTotal) continue;
    const c = shoppingLineCost(it);
    total += c;
    if (shoppingLineIsFirm(it, event)) firm += c;
  }
  return { total: cents(total), firm: cents(firm), estimated: cents(total - firm) };
}

/** True when a line's paid figure is its share of a receipt total, not a price she typed. */
export function paidFromReceipt(event, id) {
  return !!(event && event.foodPaidFrom && event.foodPaidFrom[id] === 'receipt');
}
/** The patch field that makes a typed price hers (drops any receipt mark). */
export function paidFromTyped(event, id) {
  const m = { ...((event && event.foodPaidFrom) || {}) }; delete m[id]; return m;
}
