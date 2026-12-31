// A LINE SOMEONE ELSE BRINGS IS NOT A BUY (owner's phone 12/11/2026 5:58: "Does the plan say that
// beer is missing because it was assigned to a helper"). Beer named for a helper stays on the list
// ($0, her name), but no step asks the host to buy it, and its soda and water parts go with it.
import { playbookTasks, playbookFoodPlan } from '../playbooks';

const day = new Date('2026-12-11T12:00:00');
const base = { id: 'wp1', type: 'Watch Party', name: 'Game night', date: '2026-12-13', time: '16:00', guestCount: 10, guests: [], foodChoices: { potluck: 'Host provides all' } };
const buys = (ev) => playbookTasks(ev, day).filter((t) => /^Buy /.test(t.title)).map((t) => t.id.replace('pb-wp1-', ''));

test('with no one named, the host is asked to buy the beer', () => {
  expect(buys(base).includes('p_drinks')).toBe(true);
});

// Owner 12/30/2026 ("Approve the split"): soda and water have their own price
// and are asked for on their own, so naming the beer leaves them hers.
test('beer named for a helper: no buy step for beer; soda and water are still hers', () => {
  const ev = { ...base, foodOwner: { p_drinks: 'Renna' } };
  const b = buys(ev);
  expect(b.includes('p_drinks')).toBe(false);
  expect(b.includes('p_drinks_soda')).toBe(true);
  expect(b.includes('p_drinks_water')).toBe(true);
});

test('NEGATIVE CONTROL: the beer line is still on the list, with her name', () => {
  const ev = { ...base, foodOwner: { p_drinks: 'Renna' } };
  const line = playbookFoodPlan(ev).list.find((i) => i.id === 'p_drinks');
  expect(!!line).toBe(true);
  expect(line.broughtBy).toBe('Renna');
});

test('NEGATIVE CONTROL: "I will get it myself" puts the buy back', () => {
  expect(buys({ ...base, foodOwner: { p_drinks: false } }).includes('p_drinks')).toBe(true);
});

test('the watch party default ("guests bring drinks") asks the host for no drinks', () => {
  const b = buys({ ...base, foodChoices: {} });
  expect(b.some((id) => /^p_drinks/.test(id))).toBe(false);
  expect(b.includes('p_wings')).toBe(true);
});

test('the guests-bring default, overridden to "I will get it": beer is hers again', () => {
  expect(buys({ ...base, foodChoices: {}, foodOwner: { p_drinks: false } }).includes('p_drinks')).toBe(true);
});
