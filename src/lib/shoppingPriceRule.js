// ─── WHICH PRICE COUNTS ON THE SHOPPING LIST (shopping package #63, 12/4/2026) ─
//
// THE RULE (owner decision 3, approved renders): a store's total LEADS a line,
// and counts in her total, only where it can be computed in the same unit as
// the plan: packs × shelf price (wings 12 lbs ÷ 3-lb packs = 4 × $10.00 = $40).
// priceLayers.layerForLine already answers that question (`total` is null
// unless lib/knowledge/storeUnitMap reconciled the units); this module only
// decides what COUNTS once it has. Everywhere else the estimate leads and
// counts, and the store's shelf price sits under it as a reference.
//
// What she typed always wins: a price she paid, a low/high-end pick, or the
// cost of a line she added herself. A store total never overrides her.
//
// ONE PLACE, SO THE ROW, THE RUN LINE AND THE BAR CANNOT DISAGREE. The list's
// store is session-only (the picker writes nothing to the plan), so a caller
// passes the store totals it has: `storeTotalsOf(list, layerOf)`. With none,
// every figure here is exactly lib/shoppingSpent's. PURE.

import { shoppingLineIsFirm, pricedInItsDish } from './shoppingSpent';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const cents = (n) => Math.max(0, Math.round(n * 100) / 100);

/** True when the line's figure is hers: a typed price, a range-end pick, a line she added. */
const hersFixed = (it) => !!(it && (it.added || it.locked != null));

/**
 * What an estimated row prints (budget audit class J, owner-approved
 * 12/5/2026): the one figure its totals count, then the range it came from:
 * "about $50 ($20–$80) est.", so skipping it ("$50 off") and the total agree
 * with the row. One number when both ends match ("$15–$15" read as a glitch).
 * `fmt` is the surface's money formatter.
 */
export function lineFigureText(it, storeTotals, fmt) {
  const p = lineFigureParts(it, storeTotals, fmt);
  return `${p.figure} ${p.rest}`;
}

/**
 * The same words in their two unbreakable pieces, `figure` "about $50" and
 * `rest` "($20–$80) est.", so a narrow row can wrap between them and never
 * inside either (live check of v2026.12.05.17: on one line it took the name's
 * column at 390). lineFigureText is the two joined by a space.
 */
export function lineFigureParts(it, storeTotals, fmt) {
  const f = lineFigure(it, storeTotals);
  const lo = Math.round(f.lo); const hi = Math.round(f.hi);
  const range = lo > 0 && hi > 0 && lo !== hi ? `(${fmt(lo)}–${fmt(hi)}) ` : '';
  return { figure: `about ${fmt(f.count)}`, rest: `${range}est.` };
}

/**
 * The store totals that count: { [lineId]: dollars }. `layerOf(it)` is the
 * caller's priceLayers.layerForLine for that line. Only a store layer with a
 * computed total counts; a caterer's quote, a shelf price with no total, and
 * a line she fixed herself are left out.
 */
export function storeTotalsOf(list, layerOf) {
  const out = {};
  if (typeof layerOf !== 'function') return out;
  for (const it of Array.isArray(list) ? list : []) {
    if (!it || it.skipped || hersFixed(it) || it.pricedWith) continue;
    // A bundle's head carries its parts' price too (priceCovers); a shelf total
    // for its one product would undercount it, until splitBundles has shared it.
    if (Array.isArray(it.priceCovers) && it.priceCovers.length && !it.shelfShare) continue;
    const L = layerOf(it);
    if (L && L.layer === 'store' && num(L.total) > 0) out[it.id] = cents(num(L.total));
  }
  return out;
}

/**
 * One line's price, by the rule. `leads`: 'store' when the store total counts,
 * 'hers' when she fixed it, else 'estimate'. `count` is the one figure that
 * goes in her totals; `lo`/`hi` are what a walk-in range adds up.
 */
export function lineFigure(it, storeTotals) {
  if (!it) return { leads: 'estimate', count: 0, lo: 0, hi: 0 };
  if (hersFixed(it)) {
    const v = it.locked != null ? num(it.locked) : num(it.low);
    return { leads: 'hers', count: v, lo: v, hi: v };
  }
  const st = storeTotals && num(storeTotals[it.id]);
  if (st > 0) return { leads: 'store', count: st, lo: st, hi: st };
  const lo = num(it.low); const hi = num(it.high);
  const count = hi <= 0 && lo <= 0 ? 0 : hi <= 0 ? lo : lo <= 0 ? hi : Math.round((lo + hi) / 2);
  return { leads: 'estimate', count, lo, hi };
}

/** A line hers to buy and counted: not skipped, not someone else's, not tracked apart. */
export const countsOnList = (it) => !!(it && !it.skipped && !it.excludeFromFoodTotal && !it.friendBrings && !it.broughtByCommunity);

/**
 * The walk-in range for the lines still to buy: store totals where they exist,
 * estimate ranges for the rest. Whole dollars ("walk in expecting about
 * $119–$154"): the low end rounded down, the high end up.
 */
export function walkInRange(lines, event, storeTotals) {
  const got = (event && event.foodGot) || {};
  let lo = 0; let hi = 0; let n = 0;
  for (const it of Array.isArray(lines) ? lines : []) {
    if (!countsOnList(it) || got[it.id]) continue;
    const f = lineFigure(it, storeTotals);
    lo += f.lo; hi += f.hi; n += 1;
  }
  return { left: n, lo: Math.floor(lo + 1e-9), hi: Math.ceil(hi - 1e-9) };
}

/**
 * The bottom bar: what is paid (typed by her), what is still estimated (ticked
 * with no price, plus everything still to buy), how many ticked are unpriced, and
 * the plan (the list as the plan priced it: estimates only, no store, nothing
 * typed). "$8.47 paid · about $136 still estimated", then "3 prices to add" (owner 12/26/2026).
 */
export function shoppingBar(event, plan, storeTotals) {
  const list = plan && Array.isArray(plan.list) ? plan.list : [];
  const got = (event && event.foodGot) || {};
  let paid = 0; let estimated = 0; let planned = 0; let bought = 0; let lines = 0; let unpriced = 0;
  for (const it of list) {
    if (!countsOnList(it)) continue;
    lines += 1;
    const typed = shoppingLineIsFirm(it, event);
    const f = lineFigure(it, storeTotals);
    if (got[it.id]) bought += 1;
    if (got[it.id] && typed) paid += f.count; else { estimated += f.count; if (got[it.id] && !pricedInItsDish(it)) unpriced += 1; }
    // The plan's own figure: the estimate midpoint, or the cost of her own line.
    planned += it.added ? num(it.low) : lineFigure({ ...it, locked: null }, null).count;
  }
  return { paid: cents(paid), estimated: cents(estimated), plan: cents(planned), bought, lines, unpriced, allBought: lines > 0 && bought === lines };
}

/**
 * A BUNDLE SPLITS BY SHELF SHARE. A dish that carries the parts priced with it
 * (`priceCovers`: paper goods → plates, napkins, cups, cutlery) holds the
 * whole band while each part reads $0. Once the store has a shelf price for
 * the dish AND every part, the band is shared across them in proportion to
 * those shelf prices: paper goods $35 → plates $7, napkins $8, cups $10,
 * cutlery $10. The plan's own estimate is split, never replaced, so the list's
 * total does not move. Whole dollars, each rounded to the nearest; the largest
 * share takes whatever that leaves over or under.
 * `shelfOf(it)` is the caller's shelf price for a line, or null. A bundle with
 * any part unpriced is left as it was ("priced with the brownies").
 * Returns a new list; lines it split carry `shelfShare: true`.
 */
export function splitBundles(list, shelfOf) {
  const src = Array.isArray(list) ? list : [];
  if (typeof shelfOf !== 'function') return src;
  const byId = new Map(src.filter(Boolean).map((it) => [it.id, it]));
  const patch = new Map();
  for (const dish of src) {
    if (!dish || !Array.isArray(dish.priceCovers) || !dish.priceCovers.length || dish.locked != null) continue;
    const members = [dish, ...dish.priceCovers.map((id) => byId.get(id))];
    if (members.some((m) => !m)) continue;
    const w = members.map((m) => num(shelfOf(m)));
    if (w.some((x) => !(x > 0))) continue;
    const share = (whole) => {
      const sum = w.reduce((a, b) => a + b, 0);
      const out = w.map((x) => Math.round((whole * x) / sum));
      out[w.indexOf(Math.max(...w))] += whole - out.reduce((a, b) => a + b, 0);
      return out;
    };
    const lo = share(Math.round(num(dish.low)));
    const hi = share(Math.round(num(dish.high)));
    members.forEach((m, i) => patch.set(m.id, { low: lo[i], high: hi[i] }));
  }
  if (!patch.size) return src;
  return src.map((it) => {
    const p = it && patch.get(it.id);
    if (!p) return it;
    const out = { ...it, low: p.low, high: p.high, shelfShare: true };
    // A part has its own price now; it no longer says where its price is.
    if (out.pricedWith) { delete out.pricedWith; out.priceNote = null; }
    if (Array.isArray(out.priceCovers)) out.priceNote = null;
    return out;
  });
}

const money = (n) => '$' + (Math.round(n * 100) % 100 === 0 ? String(Math.round(n)) : n.toFixed(2));
/**
 * The math line under a store total, the pack size first (round 7): "3-lb
 * packs · 4 × $10.00 = $40", "48-ct packs · 1 × $4.39 = $4.39". A line sold by
 * weight has no whole packs and keeps priceLayers' own sentence. With `full`
 * (the opened item), whole packs that round up keep the disclosure of what she
 * takes home: "… = $14.95 — covers 30, you take home 35 lbs". Null when the
 * store gave no computable total.
 */
export function storeMathLine(L, opts) {
  if (!L || L.layer !== 'store' || !(Number(L.total) > 0)) return null;
  const packs = Number(L.packs);
  if (L.byWeight || !Number.isInteger(packs) || packs <= 0) return L.math || null;
  const m = String(L.size || '').trim().match(/^([\d.]+)\s*([a-z][a-z .]*)$/i);
  const size = m ? `${m[1]}-${m[2].trim().replace(/\s+/g, ' ')} packs` : (L.size ? `${L.size} packs` : null);
  const sum = `${packs} × $${Number(L.exact).toFixed(2)} = ${money(Number(L.total))}`;
  const rounded = opts && opts.full ? (String(L.math || '').match(/ — covers [^]*?(?=\.?$)/) || [''])[0] : '';
  return (size ? `${size} · ${sum}` : sum) + rounded;
}

/**
 * NO BUNDLES ON THE LIST (owner 12/10/2026, "stop bundling"). A part that read "with the
 * burger patties" now carries its own share of the dish's estimate. With no shelf prices to
 * weigh by, the band is shared by quantity when every part is counted in the same unit
 * (lbs with lbs), else evenly. It is the plan's own estimate, shared; nothing is added.
 * A dish the host already priced keeps that price, and its parts take their share of the
 * dish's estimate. Runs after splitBundles, so a shelf-price split wins.
 * Returns a new list; lines it split carry `bundleShare: true`.
 */
export function shareBundles(list, event) {
  const src = Array.isArray(list) ? list : [];
  const byId = new Map(src.filter(Boolean).map((it) => [it.id, it]));
  const patch = new Map();
  for (const dish of src) {
    if (!dish || !Array.isArray(dish.priceCovers) || !dish.priceCovers.length) continue;
    // Owner 12/26 ("keep old saved prices"): an unmarked saved dish price still covers its parts.
    if (event && dish.locked != null && !(event.foodLinePrice && event.foodLinePrice[dish.id])) continue;
    const members = [dish, ...dish.priceCovers.map((id) => byId.get(id))];
    if (members.some((m) => !m) || members.some((m) => m.shelfShare)) continue;
    const units = new Set(members.map((m) => String(m.unit || '')));
    const w = units.size === 1 && members.every((m) => num(m.qty) > 0) ? members.map((m) => num(m.qty)) : members.map(() => 1);
    const sum = w.reduce((a, b) => a + b, 0);
    const share = (whole) => {
      const out = w.map((x) => Math.round((whole * x) / sum));
      out[w.indexOf(Math.max(...w))] += whole - out.reduce((a, b) => a + b, 0);
      return out;
    };
    const lo = share(Math.round(num(dish.low))), hi = share(Math.round(num(dish.high)));
    members.forEach((m, i) => patch.set(m.id, { low: lo[i], high: hi[i] }));
  }
  if (!patch.size) return src;
  return src.map((it) => {
    const p = it && patch.get(it.id);
    if (!p) return it;
    const out = { ...it, low: p.low, high: p.high, bundleShare: true };
    if (out.pricedWith) { delete out.pricedWith; out.priceNote = null; }
    if (Array.isArray(out.priceCovers)) { delete out.priceCovers; out.priceNote = null; }
    return out;
  });
}

// ONE LIST (owner 12/10 "stop bundling", restated 12/26): under the preview
// look (?neu=1) every part is its own line, on the list AND in Your money. The
// shell says so once; lib/playbooks' playbookFoodPlan is the one reader.
let separate = false;
export const setSeparatePrices = (on) => { separate = !!on; };
export const separatePrices = () => separate;

/**
 * KEEP OLD SAVED PRICES (owner 12/26). The one mark for a price written from
 * now on, on the separate list: event.foodLinePrice[id]. Called at the shell's
 * one write path. A marked dish price covers only its own line; an unmarked one
 * keeps covering its parts, so no saved plan's totals move. A write of a price
 * carries foodReal; a changed amount re-scaling a saved price does not, and an
 * Undo hands foodLinePrice back itself.
 */
export function markNewPrices(event, patch) {
  if (!separate || !patch || !patch.foodLocked || !patch.foodReal || 'foodLinePrice' in patch) return patch;
  const was = (event && event.foodLocked) || {}; const wasReal = (event && event.foodReal) || {};
  const ids = Object.keys(patch.foodLocked).filter((id) => patch.foodLocked[id] !== was[id] || patch.foodReal[id] !== wasReal[id]);
  if (!ids.length) return patch;
  return { ...patch, foodLinePrice: { ...((event && event.foodLinePrice) || {}), ...Object.fromEntries(ids.map((id) => [id, true])) } };
}
