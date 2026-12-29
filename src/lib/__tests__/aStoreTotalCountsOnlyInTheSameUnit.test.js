// ─── A STORE TOTAL COUNTS ONLY IN THE SAME UNIT (shopping package #63, 12/4/2026)
// The approved renders: the Harris Teeter total leads, and counts in her total,
// only where packs × shelf price is computable in the plan's unit (demo wings:
// 12 lbs ÷ 3-lb packs = 4 × $10.00 = $40; plates 1 × $4.39). Chips, dips, bags
// and towels can't be, so the estimate leads and counts. The walk-in range and
// the bottom bar follow the same rule. A bundle splits by shelf share. Demo
// data only.
import { storeTotalsOf, lineFigure, walkInRange, shoppingBar, splitBundles, storeMathLine } from '../shoppingPriceRule';
import { shoppingSpent } from '../shoppingSpent';

const wings = { id: 'wings', item: 'Chicken wings', group: 'Food', qty: 12, unit: 'lbs', low: 36, high: 60 };
const plates = { id: 'plates', item: 'Paper plates', group: 'Supplies', qty: 26, unit: 'ct', low: 5, high: 9 };
const chips = { id: 'chips', item: 'Chips', group: 'Food', qty: 13, unit: 'servings', low: 7, high: 15 };
const ice = { id: 'ice', item: 'Ice', group: 'Drinks', added: true, low: 6, high: 6, locked: null };
const LAYERS = {
  wings: { layer: 'store', exact: 10, total: 40, packs: 4 },
  plates: { layer: 'store', exact: 4.39, total: 4.39, packs: 1 },
  chips: { layer: 'store', exact: 2, total: null }, // 13 servings vs 8 oz: no total
};
const layerOf = (it) => LAYERS[it.id] || { layer: 'national', total: null };
const plan = { list: [wings, plates, chips, ice] };

describe('storeTotalsOf', () => {
  test('only lines whose store total is computable count', () => {
    expect(storeTotalsOf(plan.list, layerOf)).toEqual({ wings: 40, plates: 4.39 });
  });
  test('a quote, a skipped line, and a line she fixed herself never take a store total', () => {
    const list = [{ ...wings, locked: 30 }, { ...plates, skipped: true }];
    expect(storeTotalsOf(list, layerOf)).toEqual({});
    expect(storeTotalsOf(plan.list, () => ({ layer: 'quote', total: 99 }))).toEqual({});
  });
});

describe('lineFigure', () => {
  const st = storeTotalsOf(plan.list, layerOf);
  test('the store total leads and counts where computable', () => {
    expect(lineFigure(wings, st)).toEqual({ leads: 'store', count: 40, lo: 40, hi: 40 });
  });
  test('otherwise the estimate leads and counts', () => {
    expect(lineFigure(chips, st)).toEqual({ leads: 'estimate', count: 11, lo: 7, hi: 15 });
  });
  test('what she typed wins over a store total', () => {
    expect(lineFigure({ ...wings, locked: 31.5 }, st)).toMatchObject({ leads: 'hers', count: 31.5 });
  });
});

describe('walkInRange', () => {
  const st = storeTotalsOf(plan.list, layerOf);
  test('computed store totals where they exist, estimate ranges for the rest', () => {
    expect(walkInRange(plan.list, {}, st)).toEqual({ left: 4, lo: 40 + 4 + 7 + 6, hi: 40 + 5 + 15 + 6 });
  });
  test('bought lines leave the range', () => {
    expect(walkInRange(plan.list, { foodGot: { wings: true } }, st)).toMatchObject({ left: 3, lo: 17 });
  });
  test('with no store, it is the estimate range', () => {
    expect(walkInRange(plan.list, {}, {})).toEqual({ left: 4, lo: 36 + 5 + 7 + 6, hi: 60 + 9 + 15 + 6 });
  });
});

describe('shoppingBar', () => {
  const st = storeTotalsOf(plan.list, layerOf);
  test('paid is what she typed; the rest is still estimated, by the rule', () => {
    const ev = { foodGot: { chips: true }, foodLocked: { chips: 8.47 }, foodReal: { chips: true } };
    const pl = { list: [wings, plates, { ...chips, locked: 8.47 }, ice] };
    const b = shoppingBar(ev, pl, st);
    expect(b.paid).toBe(8.47);
    expect(b.estimated).toBe(40 + 4.39 + 6);
  });
  test('the plan figure is the plan’s own estimate: no store, nothing typed', () => {
    const b = shoppingBar({}, plan, st);
    expect(b.plan).toBe(48 + 7 + 11 + 6);
  });
  test('all bought is reported', () => {
    const all = { foodGot: { wings: true, plates: true, chips: true, ice: true } };
    expect(shoppingBar(all, plan, st).allBought).toBe(true);
  });
});

describe('shoppingSpent with store totals', () => {
  // Ruling 12/16/2026: a store total is not a price she paid, so it is planned, never spent.
  test('a bought line with no price she paid is unpriced, planned at its store total when there is one', () => {
    const ev = { foodGot: { wings: true } };
    const pl = { list: [wings, chips] };
    expect(shoppingSpent(ev, pl)).toMatchObject({ total: 0, unpriced: 1, unpricedPlanned: 48 });
    expect(shoppingSpent(ev, pl, { storeTotals: { wings: 40 } })).toMatchObject({ total: 0, unpriced: 1, unpricedPlanned: 40 });
    expect(shoppingSpent(ev, pl, { storeTotals: { wings: 40 } }).toBuy).toBe(11);
  });
});

describe('splitBundles', () => {
  // The paper goods bundle: the plan's $35 shared by Harris Teeter shelf share.
  const paper = { id: 'paper', item: 'Paper goods', group: 'Supplies', low: 35, high: 35, priceCovers: ['napkins', 'cups', 'cutlery'] };
  const parts = ['napkins', 'cups', 'cutlery'].map((id) => ({ id, item: id, group: 'Supplies', low: 0, high: 0, pricedWith: 'paper', priceNote: 'Priced with the paper goods' }));
  const SHELF = { paper: 3.5, napkins: 4, cups: 5, cutlery: 5 };
  test('the band is shared across the dish and its parts by shelf price; the total holds', () => {
    const out = splitBundles([paper, ...parts], (it) => SHELF[it.id]);
    const by = Object.fromEntries(out.map((it) => [it.id, it.low]));
    expect(by).toEqual({ paper: 7, napkins: 8, cups: 10, cutlery: 10 });
    expect(out.reduce((t, it) => t + it.high, 0)).toBe(35);
    expect(out.every((it) => it.shelfShare)).toBe(true);
    expect(out.find((it) => it.id === 'cups').pricedWith).toBeUndefined();
  });
  test('a range splits at both ends (chips and dips $19–$38 → $7–$15 and $12–$23)', () => {
    const cd = { id: 'chips', item: 'Chips', low: 19, high: 38, priceCovers: ['dips'] };
    const dips = { id: 'dips', item: 'Dips', low: 0, high: 0, pricedWith: 'chips' };
    const out = splitBundles([cd, dips], (it) => ({ chips: 2, dips: 3.13 })[it.id]);
    expect(out.map((it) => [it.low, it.high])).toEqual([[7, 15], [12, 23]]);
  });
  test('any part without a shelf price leaves the bundle as it was', () => {
    const out = splitBundles([paper, ...parts], (it) => (it.id === 'cups' ? null : SHELF[it.id]));
    expect(out.find((it) => it.id === 'cups').pricedWith).toBe('paper');
    expect(out.find((it) => it.id === 'paper').low).toBe(35);
  });
});

describe('storeMathLine', () => {
  test('the pack size leads the math line', () => {
    expect(storeMathLine({ layer: 'store', exact: 10, total: 40, packs: 4, size: '3 lb' })).toBe('3-lb packs · 4 × $10.00 = $40');
    expect(storeMathLine({ layer: 'store', exact: 4.39, total: 4.39, packs: 1, size: '48 ct' })).toBe('48-ct packs · 1 × $4.39 = $4.39');
  });
  test('in the opened item, packs that round up still say what she takes home', () => {
    const L = { layer: 'store', exact: 2.99, total: 14.95, packs: 5, size: '7 lb', math: '5 × 7 lb at $2.99 = $14.95 — covers 30, you take home 35 lbs.' };
    expect(storeMathLine(L, { full: true })).toBe('7-lb packs · 5 × $2.99 = $14.95 — covers 30, you take home 35 lbs');
    expect(storeMathLine(L)).toBe('7-lb packs · 5 × $2.99 = $14.95');
  });
  test('a line sold by weight keeps its own sentence, even at a whole number of pounds', () => {
    const L = { layer: 'store', exact: 4.99, total: 44.91, packs: 9, byWeight: true, size: '1 lb', math: '9 lbs at $4.99 per 1 lb = $44.91.' };
    expect(storeMathLine(L)).toBe('9 lbs at $4.99 per 1 lb = $44.91.');
  });
  test('no computable total, no math line', () => {
    expect(storeMathLine({ layer: 'store', exact: 2, total: null })).toBeNull();
  });
});

describe('a bundle head', () => {
  test('takes no store total until its bundle is split', () => {
    const head = { id: 'paper', item: 'Paper plates', low: 35, high: 35, priceCovers: ['cups'] };
    const L = () => ({ layer: 'store', total: 4.39 });
    expect(storeTotalsOf([head], L)).toEqual({});
    expect(storeTotalsOf([{ ...head, shelfShare: true }], L)).toEqual({ paper: 4.39 });
  });
});
