// ─── MONEY ALREADY PAID STAYS COUNTED (release review of push2, 12/31/2026) ───
// Ice ticked at $12 paid, then Lee named for it: "spent" fell to $0. A row she
// has paid for is hers. It is not offered to anyone, and neither a name nor a
// potluck pick takes her money out of the count.
import { playbookFoodPlan } from '../playbooks';
import { handOffRows, nameFoodPatch } from '../whoBrings';
import { shoppingSpent } from '../shoppingSpent';
import { hostSpending } from '../hostSpending';

const base = {
  id: 'mp', type: 'The Cookout', date: '2027-06-12', guestMode: 'count', guestEstimate: 24, guestCountSource: 'host',
  guests: [{ id: 'g1', name: 'Lee Park', rsvp: 'Yes' }],
};
const paid = (ev, id, amount) => ({ ...ev, foodGot: { [id]: true }, foodLocked: { [id]: amount }, foodReal: { [id]: true } });
const spent = (ev) => shoppingSpent(ev, playbookFoodPlan(ev)).total;
const money = (ev) => hostSpending(ev, playbookFoodPlan(ev));

// One row of each kind on the list: a dish, a drink, ice, a supply.
const list = playbookFoodPlan(base).list;
const PICKS = [
  list.find((r) => r.group === 'Food' && r.low > 0 && !r.partOf),
  list.find((r) => r.group === 'Drinks' && r.low > 0 && !r.partOf && r.id !== 'p_ice'),
  list.find((r) => r.id === 'p_ice'),
  list.find((r) => r.group === 'Supplies' && r.low > 0 && !r.partOf),
];

test('premise: a paid row of each kind is in "spent"', () => {
  for (const r of PICKS) expect([r.id, spent(paid(base, r.id, 12))]).toEqual([r.id, 12]);
});

test.each(PICKS.map((r) => [r.id, r]))('%s: a paid row is not offered to anyone', (id) => {
  const ev = paid(base, id, 12);
  expect(handOffRows(ev, playbookFoodPlan(ev)).map((r) => r.id)).not.toContain(id);
});

test.each(PICKS.map((r) => [r.id, r]))('%s: naming someone keeps what she paid', (id) => {
  const ev = paid(base, id, 12);
  const named = { ...ev, ...nameFoodPatch(ev, id, 'Lee Park') };
  expect(spent(named)).toBe(12);
  expect(money(named)).toEqual(money(ev));
});

test('a potluck pick made after she paid keeps it too', () => {
  const t = { ...base, type: 'Get-Together', foodChoices: { potluck: 'Host provides all' } };
  const ev = paid(t, 'p_drinks', 40);
  const later = { ...ev, foodChoices: { potluck: 'Host grills, guests bring drinks' } };
  expect(spent(later)).toBe(40);
});

test.each([
  ['Watch Party', 'alcohol', 'BYOB', 'p_drinks'],
  ['The Cookout', 'drinks', 'Guests bring their own', 'p_grown_folks'],
])('%s: a drinks answer picked after she paid keeps it too', (type, call, pick, id) => {
  const ev = paid({ ...base, type }, id, 30);
  expect(spent({ ...ev, foodChoices: { [call]: pick } })).toBe(30);
});
