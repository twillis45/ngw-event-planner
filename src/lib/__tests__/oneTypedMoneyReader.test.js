// TYPED MONEY HAS ONE READER (12/29/2026). "12,50" saved as $1,250: each money box stripped commas its own way. lib/vendorMoney typedMoney
// reads every one now (no second reader: hostv2/test/oneMoneyReader), and refuses what is not clear. The words are the owner's ("Type it like 12.50 or 1,200.", 12/29/2026).
const { typedMoney, MONEY_HINT } = require('../vendorMoney');
const { tripMoney } = require('../tripBudget');
const { receiptSplit } = require('../shoppingSpent');

test('clear amounts are read as typed', () => {
  const read = { '12.50': 12.5, '$1,200': 1200, '1,200.50': 1200.5, '$ 40': 40, '.5': 0.5, '12.': 12, 0: 0 };
  for (const [typed, n] of Object.entries(read)) expect([typed, typedMoney(typed)]).toEqual([typed, n]);
  expect(typedMoney('')).toBe('');
  expect(typedMoney(4800.5)).toBe(4800.5);
});

test('unclear amounts are refused, never guessed', () => {
  for (const typed of ['12,50', '1,20', '12,5', '1.200,50', '-5', '12.345', '12k', 'about 40', '1 200']) {
    expect([typed, typedMoney(typed)]).toEqual([typed, null]);
    expect([typed, tripMoney(typed)]).toEqual([typed, null]);
  }
});

test('a receipt total or an amount taken off that is not clear shares nothing and says how to type it', () => {
  const plan = { list: [{ id: 'a', item: 'Ice', low: 4, high: 6 }] };
  const event = { foodGot: { a: true } };
  for (const [total, notForParty] of [['12,50', 0], ['40', '2,50']]) {
    const r = receiptSplit(event, plan, total, { notForParty });
    expect(r.ids).toEqual([]);
    expect(r.refused).toBe(MONEY_HINT);
  }
  expect(receiptSplit(event, plan, '12.50').patch.foodLocked.a).toBe(12.5);
});
