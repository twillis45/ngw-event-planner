import { channelRanges } from '../shoppingChannelRanges';
import { playbookFoodPlan } from '../playbooks';

// A fake engine: a protein line moves with the pick, everything else does not.
const fake = (table) => (ev) => ({ list: [{ id: 'p', low: table[(ev.foodWhere || {}).p || '_'][0], high: table[(ev.foodWhere || {}).p || '_'][1] }] });
const line = { id: 'p', where: ['Costco', 'Grocery', 'Butcher'] };

describe('Buy it at: a range per store only where the engine has one', () => {
  test('a pick that moves the figure lists each store with its own range', () => {
    const t = { _: [90, 144], Costco: [54, 72], Grocery: [90, 144], Butcher: [72, 126] };
    expect(channelRanges({ event: {}, line, buyingAt: 'Grocery', buildPlan: fake(t) })).toEqual([
      { where: 'Costco', low: 54, high: 72 }, { where: 'Grocery', low: 90, high: 144 }, { where: 'Butcher', low: 72, high: 126 },
    ]);
  });

  test('a line the pick does not move shows nothing at all', () => {
    const t = { _: [10, 20], Costco: [10, 20], Grocery: [10, 20], Butcher: [10, 20] };
    expect(channelRanges({ event: {}, line, buyingAt: 'Grocery', buildPlan: fake(t) })).toEqual([]);
  });

  test('a store that merely repeats the unpicked figure is left out unless the line is already there', () => {
    const t = { _: [90, 144], Costco: [54, 72], Grocery: [90, 144], Butcher: [90, 144] };
    const out = channelRanges({ event: {}, line, buyingAt: 'Grocery', buildPlan: fake(t) });
    expect(out.map((c) => c.where)).toEqual(['Costco', 'Grocery']);
  });

  test('a swapped line, a one-store line and a broken engine give nothing', () => {
    const t = { _: [1, 2], Costco: [3, 4], Grocery: [5, 6], Butcher: [7, 8] };
    expect(channelRanges({ event: {}, line: { ...line, swappedFrom: 'Ribs' }, buyingAt: null, buildPlan: fake(t) })).toEqual([]);
    expect(channelRanges({ event: {}, line: { id: 'p', where: ['Grocery'] }, buyingAt: null, buildPlan: fake(t) })).toEqual([]);
    expect(channelRanges({ event: {}, line, buyingAt: null, buildPlan: () => { throw new Error('x'); } })).toEqual([]);
  });

  test('the real engine: a non-protein line has no per-channel row, never a made-up one', () => {
    const ev = { id: 'x', name: 'Game night', type: 'Watch Party', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], sourcing: 'butcher' };
    const plan = playbookFoodPlan(ev);
    const multi = (plan.list || []).filter((l) => Array.isArray(l.where) && l.where.filter((w) => /costco|butcher|grocery/i.test(w)).length >= 2);
    expect(multi.length).toBeGreaterThan(0);
    const results = multi.map((l) => ({ l, c: channelRanges({ event: ev, line: l, buyingAt: null, buildPlan: playbookFoodPlan }) }));
    for (const { l, c } of results) {
      // Whatever it returns is either nothing or at least two different, real ranges.
      expect(c.length === 0 || new Set(c.map((x) => x.low + '-' + x.high)).size >= 2).toBe(true);
      if (!/chicken|rib|wing|brisket|beef|pork|sausage|hot dog|burger|turkey|shrimp|salmon|steak/i.test(l.item)) expect(c).toEqual([]);
    }
  });
});
