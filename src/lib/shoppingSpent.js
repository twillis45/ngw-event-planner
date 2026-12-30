// ─── shoppingSpent — what the host has bought off the shopping list ──────────
//
// ONE FUNCTION, TWO READERS (owner, 12/2/2026: "What's spent not being
// tracked"). The list's pinned bar said "$80 in the cart" from the plan's own
// low-end, $5-rounded sum, while Your money summed the same ticks a second
// way (each line's midpoint) and dropped them entirely when the host hadn't
// given a headcount: "$0 spent", "Room left $300". Now the bar and
// hostSpending both read this, so the two figures cannot disagree.
//
// ONLY A PRICE THE HOST PAID COUNTS AS SPENT (owner ruling 1, 12/16/2026;
// approved 12/26). A ticked line (event.foodGot) is spent only when its figure
// is hers: a price she typed (event.foodLocked with event.foodReal, a receipt's
// share included) or the cost of a line she added. A ticked line without one (an
// estimate, a "Use typical prices" figure, a store total, a line she added with
// no cost) is UNPRICED: it adds nothing to spent, stays in the plan at its
// planned figure, and is counted so a surface can say how many, in the one
// phrase below. Rentals follow the same rule (rentalsSpent). PURE.

import { settleClaim } from './statusBasis';
import { MONEY_HINT, typedMoney } from './vendorMoney';
import { MONEY_LABELS } from './moneyFigures';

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

/** True when the line's figure is a price she paid or entered: the one test of "spent". */
export function shoppingLineIsFirm(it, event) {
  if (!it) return false;
  const real = (event && event.foodReal && typeof event.foodReal === 'object') ? event.foodReal : {};
  if (it.locked != null) return real[it.id] === true;
  return !!it.added && num(it.low) > 0;
}

/** A line hers to buy and counted on the list's money: not skipped, not someone else's dish, not the crab order. */
const hersOnList = (it) => !!(it && !it.skipped && !it.excludeFromFoodTotal && !it.friendBrings && !it.broughtByCommunity);

/**
 * A part priced with its dish (cups with the tableware, ketchup with the
 * condiments) reads $0–$0: its dish holds the price, so there is none to add and
 * nothing of it is planned. A price she typed, or a shelf share, makes it a line.
 */
export const pricedInItsDish = (it) => !!(it && it.pricedWith && it.locked == null && !it.added && !num(it.low) && !num(it.high));

/** "$52 paid · about $59 still estimated" (words approved 12/29/2026): whichever of the two is there, in the surface's own money format. */
export function paidEstimatedText(paid, estimated, fmt, allBought = false) {
  return [paid > 0 ? `${fmt(paid)} ${MONEY_LABELS.spent}` : '', estimated > 0 ? `about ${fmt(Math.round(estimated))} ${allBought ? MONEY_LABELS.estimatedAll : MONEY_LABELS.estimated}` : ''].filter(Boolean).join(' · ');
}

/** The one phrase for ticked things with no price she paid: "1 price to add" / "3 prices to add"; '' for none (owner 12/26/2026). */
export function unpricedText(n) {
  return n > 0 ? `${n} price${n === 1 ? '' : 's'} to add` : '';
}

/**
 * The rentals list by the same rule: a ticked rental counts at the price she
 * entered (capacityLocked, or the cost of one she added); without one it is
 * unpriced. An owned rental costs nothing and is neither. `cap` is
 * playbookCapacity(event).
 */
export function rentalsSpent(event, cap) {
  const got = (event && event.capacityChecked && typeof event.capacityChecked === 'object') ? event.capacityChecked : {};
  let total = 0; let unpriced = 0; let planned = 0; let needed = 0; let priced = 0;
  for (const it of (cap && cap.items) || []) {
    if (!it || it.skipped || it.owned) continue;
    needed += 1;
    if (!got[it.key]) continue;
    if (it.locked != null || it.ownCost) priced += 1;
    if (it.locked != null) total += num(it.locked);
    else if (it.ownCost) total += num(it.costLow);
    else { unpriced += 1; planned += mid(it.costLow, it.costHigh); }
  }
  return { total: cents(total), unpriced, unpricedPlanned: cents(planned), paid: needed > 0 && priced === needed };
}

/**
 * @param {object} event  the plan (reads foodGot, foodReal)
 * @param {object} plan   playbookFoodPlan(event, …) — the SAME list the sheet renders
 * @returns {{ food, drinks, supplies, total, unpriced, unpricedPlanned, unpricedIds, toBuy, bought, listed, listTotal, paid }}
 *   food/drinks/supplies: { total (paid), unpriced }. `food` is every
 *   non-Supplies line (drinks included), the convention hostSpending's Catering
 *   row splits. `toBuy` is the figure for lines not yet ticked, the bar's "to
 *   go".
 */
export function shoppingSpent(event, plan, opts) {
  // The list's store is session-only; the list passes the store totals it has
  // (lib/shoppingPriceRule storeTotalsOf). Without them, the estimate counts.
  const storeTotals = opts && opts.storeTotals;
  const zero = () => ({ total: 0, unpriced: 0 });
  const out = { food: zero(), drinks: zero(), supplies: zero(), toBuy: 0, bought: 0, unpricedPlanned: 0, unpricedIds: [] };
  const left = { food: 0, drinks: 0, supplies: 0 };
  // PAID IN FULL, by Your money's three rows (owner, 12/29/2026): every counted line of the row is ticked at her own figure.
  const lineCount = { food: 0, drinks: 0, supplies: 0 };
  const paidCount = { food: 0, drinks: 0, supplies: 0 };
  const list = plan && Array.isArray(plan.list) ? plan.list : [];
  const got = (event && event.foodGot && typeof event.foodGot === 'object') ? event.foodGot : {};
  for (const it of list) {
    if (!hersOnList(it)) continue;
    const c = shoppingLineCost(it, storeTotals);
    const supplies = it.group === 'Supplies';
    const drink = !supplies && it.cat === 'beverage';
    const ticked = !!got[it.id];
    const paid = ticked && shoppingLineIsFirm(it, event);
    // A part priced inside its dish has nothing of its own to pay.
    if (!pricedInItsDish(it)) {
      const row = supplies ? 'supplies' : drink ? 'drinks' : 'food';
      lineCount[row] += 1;
      if (paid) paidCount[row] += 1;
    }
    if (ticked) out.bought += 1; else out.toBuy += c;
    const buckets = supplies ? ['supplies'] : drink ? ['food', 'drinks'] : ['food'];
    if (paid) { for (const k of buckets) out[k].total += c; continue; }
    for (const k of buckets) left[k] += c;
    if (ticked && !pricedInItsDish(it)) {
      out.unpricedIds.push(it.id);
      out.unpricedPlanned += c;
      for (const k of buckets) out[k].unpriced += 1;
    }
  }
  for (const k of ['food', 'drinks', 'supplies']) out[k].total = cents(out[k].total);
  const total = cents(out.food.total + out.supplies.total);
  // `listed`: the whole list's figure by group, bought and still to buy, the
  // forecast Your money's expected reads (owner ruling 12/2/2026).
  const listed = { food: cents(out.food.total + left.food), drinks: cents(out.drinks.total + left.drinks), supplies: cents(out.supplies.total + left.supplies) };
  const paid = Object.fromEntries(Object.keys(lineCount).map((k) => [k, lineCount[k] > 0 && paidCount[k] === lineCount[k]]));
  // With no food of hers on the list (all of it brought), the food row is only rounding: it follows the drinks.
  if (!lineCount.food) paid.food = paid.drinks;
  return { ...out, toBuy: cents(out.toBuy), total, unpriced: out.unpricedIds.length, unpricedPlanned: cents(out.unpricedPlanned), listed, listTotal: cents(listed.food + listed.supplies), paid };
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
// NaN when the amount is not clear (lib/vendorMoney typedMoney).
const toCents = (v) => { const n = typedMoney(v); return n === null ? NaN : Math.round(Number(n) * 100); };

// ── A RECEIPT IS KEPT (owner designs R1–R4 and R6, 12/5/2026; solo host) ──────
// event.foodReceipts [{ id, store, at, total, notForParty, lineIds }]: one entry
// per receipt she saved. `lineIds` are the lines it covered: the ones it priced
// (foodPaidFrom 'receipt') and the ones she typed, which it kept. A line is on
// one receipt only, so a later receipt leaves those lines alone. No payer yet
// (owner decision 7: co-hosts and helpers wait for sync).
/** The saved receipts, oldest first. */
export function foodReceiptsOf(event) {
  const l = event && Array.isArray(event.foodReceipts) ? event.foodReceipts : [];
  return l.filter((r) => r && r.id && Array.isArray(r.lineIds));
}
/** The saved receipt that covers any of these lines (a store run's), or null. */
export function receiptFor(event, ids) {
  const want = new Set(ids || []);
  return foodReceiptsOf(event).find((r) => r.lineIds.some((id) => want.has(id))) || null;
}
// The plan as if receipt `id` had never priced its lines: they read their
// estimates again, so an Edit re-shares them instead of keeping them as typed.
function withoutReceipt(ev, id) {
  const rec = id ? foodReceiptsOf(ev).find((r) => r.id === id) : null;
  const locked = { ...(ev.foodLocked || {}) };
  const real = { ...(ev.foodReal || {}) };
  const from = { ...(ev.foodPaidFrom || {}) };
  let n = 0;
  if (rec) {
    for (const lid of rec.lineIds) {
      if (from[lid] !== 'receipt') continue;
      delete locked[lid]; delete real[lid]; delete from[lid]; n += 1;
    }
  }
  return { ev: rec ? { ...ev, foodLocked: locked, foodReal: real, foodPaidFrom: from } : ev, rec, n };
}

/** What a receipt would share across: the lines at an estimate, and the lines
 *  (and dollars) already on it at her own figure, taken off first. `opts.lineIds`
 *  scopes it to a store run; lines on another saved receipt are left out;
 *  `opts.receiptId` is the receipt being edited (its own shares count again). */
export function receiptLines(event, plan, opts) {
  const o = opts || {};
  const { ev } = withoutReceipt(event || {}, o.receiptId);
  const got = (ev.foodGot && typeof ev.foodGot === 'object') ? ev.foodGot : {};
  const scope = Array.isArray(o.lineIds) ? new Set(o.lineIds) : null;
  const taken = new Set(foodReceiptsOf(ev).filter((r) => r.id !== o.receiptId).flatMap((r) => r.lineIds));
  const all = (plan && Array.isArray(plan.list) ? plan.list : []).filter((it) => it && (!scope || scope.has(it.id)) && !taken.has(it.id));
  const kept = all.filter((it) => typedOnReceipt(it, ev, got));
  const typedC = kept.reduce((t, it) => t + Math.round(shoppingLineCost(it) * 100), 0);
  return { lines: all.filter((it) => splittable(it, ev, got)), kept, typed: typedC / 100, ev };
}

/** The amount and total at the moment a line was paid, so a later change of amount can be said (the price line). `{}` when the line has no amount. */
export function paidQtyPatch(event, it, total) {
  const q = Number(it && it.qty);
  return q > 0 ? { foodPaidQty: { ...((event && event.foodPaidQty) || {}), [it.id]: { qty: q, total } } } : {};
}

// ── PAID IS BOUGHT (12/28/2026) ──────────────────────────────────────────────
// An amount she paid is proof she bought it. THIS is the one typed-amount write:
// the amount, its receipt mark and the tick, in one patch, so one Undo takes all
// of it back. `it` is the line (or { id }); $0 is an amount.
export function paidEdit(event, it, amount) {
  const ev = event || {};
  return {
    ...claims(ev, [['shopLocked:' + it.id, amount], ['shopGot:' + it.id, true]]),
    ...paidQtyPatch(ev, it, amount),
  };
}

/** Put one line back the way `before` held it: the box saved a half-typed price on a pause, and what she finished typing was refused. */
export function restoreLinePatch(before, current, id) {
  const patch = {};
  const put = (k, entries) => {
    const was = (before && before[k]) || {};
    const now = { ...((current && current[k]) || {}) };
    entries.forEach((e) => { if (e in was) now[e] = was[e]; else delete now[e]; });
    patch[k] = now;
  };
  ['foodLocked', 'foodReal', 'foodPaidFrom', 'foodGot', 'foodPaidQty', 'foodLinePrice'].forEach((k) => put(k, [id]));
  put('statusBasis', ['shopLocked:' + id, 'shopGot:' + id]);
  if (before && before.paidConflicts && before.paidConflicts[id] !== undefined) put('paidConflicts', [id]);
  return patch;
}

// Several of her words in one patch, each stored with what it rests on (lib/statusBasis settleClaim).
const claims = (ev, list) => list.reduce((out, [fact, value]) => ({ ...out, ...settleClaim({ ...ev, ...out }, fact, value, 'host_claim') }), {});

/** Tick or untick lines. A tick writes only the tick (bought at its estimate).
 *  Unticking a line she priced by hand takes the amount out too; a line priced
 *  from a saved receipt keeps its share (the receipt still lists it). */
export function tickEdit(event, ids, on) {
  const ev = event || {};
  const real = ev.foodReal || {};
  const typed = on ? [] : ids.filter((id) => real[id] === true && !paidFromReceipt(ev, id));
  const patch = claims(ev, [...ids.map((id) => ['shopGot:' + id, !!on]), ...typed.map((id) => ['shopLocked:' + id, null])]);
  if (!typed.length) return patch;
  const paidQty = { ...(ev.foodPaidQty || {}) };
  typed.forEach((id) => delete paidQty[id]);
  return { ...patch, foodPaidQty: paidQty };
}

/** A plan saved before PAID IS BOUGHT: tick each paid line whose tick was never
 *  set. A line she unticked (false) stays unticked. null when nothing to do. */
export function repairPaidTicks(event) {
  const ev = event || {};
  const real = ev.foodReal || {};
  const locked = ev.foodLocked || {};
  const got = ev.foodGot || {};
  const ids = Object.keys(real).filter((id) => real[id] === true && locked[id] != null && got[id] === undefined);
  return ids.length ? tickEdit(ev, ids, true) : null;
}

/**
 * receiptSplit(event, plan, amount, opts) — ONE RECEIPT TOTAL FOR A STORE RUN
 * (owner, 12/2/2026). The amount is the WHOLE receipt. The part that wasn't for
 * the party (`opts.notForParty`, R2 12/5/2026) comes off first, then the bought
 * lines she already has a figure for (a typed price, a line she added: shopping
 * package, 12/4/2026: a full receipt was counting a typed line twice). The rest
 * is shared across the ticked lines still at an estimate, in proportion to
 * their estimates, to the cent (the largest line takes the rounding), and each
 * is written as what she paid: the same foodLocked + foodReal receipt a typed
 * row price writes. `opts.lineIds` keeps it to one store run (R2: only this
 * run's lines share); without it, every bought line on the list.
 * Returns { ids, patch, typed, forParty, kept, refused, empty }. ids is empty,
 * and patch carries no change, when there is nothing to split (`empty`), no
 * usable amount, or the amount does not cover what she already typed; in that
 * last case `refused` says why in plain words.
 */
export function receiptSplit(event, plan, amount, opts) {
  const o = opts || {};
  const { lines, kept, typed, ev } = receiptLines(event, plan, o);
  const locked = { ...(ev.foodLocked || {}) };
  const real = { ...(ev.foodReal || {}) };
  // Where a paid figure came from: 'receipt' for an allocation, so a surface
  // can say "from your receipt" and never pass it off as a typed price.
  const from = { ...(ev.foodPaidFrom || {}) };
  const typedC = Math.round(typed * 100);
  const total = toCents(amount);
  const notC = Math.max(0, toCents(o.notForParty) || 0);
  const forC = total - notC;
  const base = { typed: typedC / 100, kept: kept.map((it) => it.id), total: total > 0 ? total / 100 : 0, notForParty: notC / 100, forParty: forC > 0 ? forC / 100 : 0 };
  const none = (extra) => ({ ids: [], patch: { foodLocked: locked, foodReal: real, foodPaidFrom: from }, ...base, ...extra });
  if (!lines.length) return none({ empty: true });
  if (Number.isNaN(total) || typedMoney(o.notForParty) === null) return none({ refused: MONEY_HINT, total: 0, notForParty: 0, forParty: 0 });
  if (!(total > 0)) return none();
  if (forC <= 0) {
    return none({ refused: `${dollars(notC)} not for the party is the whole receipt${notC > total ? ' and more' : ''}, which leaves nothing for the party. Check the amounts.` });
  }
  const restC = forC - typedC;
  if (restC <= 0) {
    const n = lines.length;
    const what = notC > 0 ? `${dollars(forC)} for the party` : dollars(total);
    return none({ refused: restC < 0
      ? `${what} is less than the ${dollars(typedC)} you already entered for items on this list. Check the receipt total.`
      : `${what} is what you already entered for items on this list, which leaves nothing for the other ${n === 1 ? 'item' : n + ' items'}. Check the receipt total.` });
  }
  const weights = lines.map(shoppingLineCost);
  const sum = weights.reduce((a, b) => a + b, 0);
  const shares = weights.map((w) => Math.floor((restC * w) / sum));
  const big = weights.indexOf(Math.max(...weights));
  shares[big] += restC - shares.reduce((a, b) => a + b, 0);
  let paidQty = { ...(ev.foodPaidQty || {}) };
  lines.forEach((it, i) => { locked[it.id] = shares[i] / 100; real[it.id] = true; from[it.id] = 'receipt'; paidQty = paidQtyPatch({ foodPaidQty: paidQty }, it, shares[i] / 100).foodPaidQty || paidQty; });
  return { ...base, ids: lines.map((it) => it.id), patch: { foodLocked: locked, foodReal: real, foodPaidFrom: from, foodPaidQty: paidQty } };
}

/**
 * receiptSave(event, plan, { id, store, at, total, notForParty, lineIds, photo }) —
 * shares the receipt (receiptSplit) and keeps it as a record, in ONE patch, so
 * the app's normal edit (patchEvent) saves it and its Undo takes it back. An
 * existing id is an Edit: it re-shares across the same lines and keeps its day.
 * Returns { ok, patch, record, ids, forParty } or { ok: false, refused, empty }.
 */
export function receiptSave(event, plan, rec) {
  const r0 = rec || {};
  const old = foodReceiptsOf(event).find((x) => x.id === r0.id) || null;
  const r = receiptSplit(event, plan, r0.total, { lineIds: r0.lineIds, notForParty: r0.notForParty, receiptId: old ? old.id : undefined });
  if (!r.ids.length) return { ok: false, refused: r.refused || null, empty: !!r.empty, forParty: r.forParty, typed: r.typed };
  const record = { id: r0.id, store: r0.store || null, at: old ? old.at : (r0.at || null), total: r.total, notForParty: r.notForParty,
    lineIds: [...r.ids, ...r.kept] };
  // The kept photo of the receipt, by its path (photo receipts, 12/8/2026): never image bytes,
  // and no key at all when there is none, so a receipt without one is exactly as before.
  if (typeof r0.photo === 'string' && r0.photo) record.photo = r0.photo;
  const list = foodReceiptsOf(event);
  const foodReceipts = old ? list.map((x) => (x.id === old.id ? record : x)) : [...list, record];
  return { ok: true, patch: { ...r.patch, foodReceipts }, record, ids: r.ids, forParty: r.forParty };
}

/** receiptDelete(event, id) — drops the record and puts the lines it priced back
 *  to their estimates (a price she typed since stays). Returns { patch, n }. */
export function receiptDelete(event, id) {
  const { ev, rec, n } = withoutReceipt(event || {}, id);
  if (!rec) return { patch: {}, n: 0 };
  return { patch: { foodLocked: ev.foodLocked, foodReal: ev.foodReal, foodPaidFrom: ev.foodPaidFrom, foodReceipts: foodReceiptsOf(event).filter((x) => x.id !== id) }, n, record: rec };
}

/**
 * groupMoney(event, lines) — one group of the list: what she paid, what is still
 * planned (every line not paid, ticked or not) and how many ticked lines are
 * unpriced. The same per-line rule as shoppingSpent, so a group header and the
 * bar cannot disagree.
 */
export function groupMoney(event, lines) {
  const got = (event && event.foodGot && typeof event.foodGot === 'object') ? event.foodGot : {};
  let paid = 0; let planned = 0; let unpriced = 0;
  for (const it of lines || []) {
    if (!hersOnList(it)) continue;
    const ticked = !!got[it.id];
    if (ticked && shoppingLineIsFirm(it, event)) { paid += shoppingLineCost(it); continue; }
    planned += shoppingLineCost(it);
    if (ticked && !pricedInItsDish(it)) unpriced += 1;
  }
  return { paid: cents(paid), planned: cents(planned), unpriced };
}

/** True when a line's paid figure is its share of a receipt total, not a price she typed. */
export function paidFromReceipt(event, id) {
  return !!(event && event.foodPaidFrom && event.foodPaidFrom[id] === 'receipt');
}
/** The patch field that makes a typed price hers (drops any receipt mark). */
export function paidFromTyped(event, id) {
  const m = { ...((event && event.foodPaidFrom) || {}) }; delete m[id]; return m;
}
