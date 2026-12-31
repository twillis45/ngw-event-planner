// ─── ONE DRINK COUNT, SHARED BY BEER, SODA AND WATER (owner, 12/30/2026) ─────
// "Approve the split." The 11/23 split of "Beer, soda & water" copied the whole
// drinks-a-guest figure onto all three rows, so the screen asked for it three
// times over, and soda and water had no price of their own.
import { playbookFoodPlan } from '../playbooks';

const GUESTS = 30;
const rows = (type) => playbookFoodPlan({
  id: 'ds', type, date: '2026-12-12', guestEstimate: GUESTS, guestMode: 'count', guestCountSource: 'host', foodChoices: { potluck: 'Host provides all' },
}).list.filter((l) => /^p_drinks(_soda|_water)?$/.test(l.id));

describe.each([
  // [playbook, drinks a guest, beer, soda, water]
  ['Get-Together', 5, 2, 1, 2],
  ['Watch Party', 4, 2, 1, 1],
])('%s', (type, total, beer, soda, water) => {
  test('the three rows add up to one drink count', () => {
    const got = Object.fromEntries(rows(type).map((l) => [l.id, l.qty]));
    // The head count the plan buys for (the invited 30, plus any margin it adds).
    const heads = got.p_drinks_soda / soda;
    expect(heads).toBeGreaterThanOrEqual(GUESTS);
    expect(heads).toBeLessThan(GUESTS * 1.2);
    expect(got).toEqual({ p_drinks: beer * heads, p_drinks_soda: soda * heads, p_drinks_water: water * heads });
    expect(beer + soda + water).toBe(total);
  });

  test('each row has its own price', () => {
    for (const l of rows(type)) {
      expect([l.id, l.low > 0, l.partOf || null]).toEqual([l.id, true, null]);
    }
  });
});
