// ─── TRIM MODE: THE GAP, AND THE LIST BIGGEST FIRST (shopping package slice 6,
// owner-approved 12/4/2026) ─────────────────────────────────────────────────
// The budget panel's "Trim the shopping list" opens the list in trim mode. A
// pinned line says the gap from the same figures the panel reads (hostSpending
// via budgetCopy expectedHeadroom): "$24 over, expected" (amber) until expected
// reaches the budget, then "Inside your budget" (green). The lines sort biggest
// first by the figure that counts (a computable store total, else the
// estimate), and Essential lines are never at the top of that order. Demo data.
import { trimGap, trimOrder, trimSkipNote } from '../shoppingTrim';

describe('trimGap', () => {
  test('over: amber, with the expected and the budget', () => {
    expect(trimGap({ planned: 200, expected: 224 })).toEqual({ state: 'over', over: 24, expected: 224, budget: 200,
      head: '$24 over, expected', sub: 'Expected $224 · budget $200. Skip or downsize lines to bring it in.' });
  });
  test('at or under the budget: inside', () => {
    expect(trimGap({ planned: 200, expected: 200 })).toEqual({ state: 'inside', over: 0, expected: 200, budget: 200,
      head: 'Inside your budget', sub: 'Expected $200 · budget $200' });
    expect(trimGap({ planned: 200, expected: 180.5 }).state).toBe('inside');
  });
  test('no budget set: nothing to trim against', () => {
    expect(trimGap({ planned: 0, expected: 224 })).toBeNull();
    expect(trimGap(null)).toBeNull();
  });
});

describe('trimOrder', () => {
  const list = [
    { id: 'chips', item: 'Chips', low: 7, high: 15, essential: true },
    { id: 'wings', item: 'Wings', low: 36, high: 60, essential: true },
    { id: 'dip', item: 'Dip', low: 12, high: 23 },
    { id: 'cake', item: 'Cake', low: 20, high: 40 },
    { id: 'skip', item: 'Gone', low: 90, high: 90, skipped: true },
    { id: 'bring', item: 'Brought', low: 80, high: 80, broughtByCommunity: true },
  ];
  test('biggest first by the figure that counts; Essential lines never lead', () => {
    expect(trimOrder(list, {}).map((it) => it.id)).toEqual(['cake', 'dip', 'wings', 'chips']);
  });
  test('a computable store total is the figure that counts', () => {
    expect(trimOrder(list, { dip: 50 }).map((it) => it.id)).toEqual(['dip', 'cake', 'wings', 'chips']);
  });
  test('skipped and brought lines are out of it', () => {
    expect(trimOrder(list, {}).some((it) => it.id === 'skip' || it.id === 'bring')).toBe(false);
  });
});

describe('trimSkipNote', () => {
  test('"<item> skipped · $X off"', () => {
    expect(trimSkipNote({ item: 'Cake', short: 'Cake', low: 20, high: 40 }, {})).toBe('Cake skipped · $30 off');
    expect(trimSkipNote({ id: 'dip', short: 'Dip', low: 12, high: 23 }, { dip: 4.39 })).toBe('Dip skipped · $4.39 off');
  });
});
