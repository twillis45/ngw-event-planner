// WHAT A BUY IS BUYING SURVIVES TO THE HERO (owner's phone, 12/11/2026 3:31 AM:
// "Get the food." over "Cards + dominoes — 2 sets today", after the supplies ask
// had shipped). The playbook buy stamps its purchase category as `phase`; the
// top-action rebuild in eventPlan is a whitelist, and it dropped the field, so
// every buy reached the shell with no phase and heroAskFor called it food.
import { eventPlan } from '../../CommandCenter';
import { heroAskFor } from '../heroAsk';
import { playbookFoodPlan, playbookTasks } from '../playbooks';

const isoIn = (days) => {
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

test('a playbook buy at the top of the plan still says what it is buying', () => {
  const ev = { id: 'ev-buy', type: 'Cookout', date: isoIn(1), time: '15:30', venue: 'Our place', guestMode: 'count', guestCount: 10, totalBudget: 800 };
  const buys = (eventPlan(ev, [], {}).nextActions || []).filter((a) => /operational:p_/.test(String(a.id || '')));
  expect(buys.length > 0).toBe(true);
  buys.forEach((a) => expect(typeof a.phase).toBe('string'));
  // …and the ask follows it: the same buy, as a supply, is not the food.
  expect(heroAskFor({ ...buys[0], phase: 'logistics' }, ev)).toBe('Get the supplies.');
});

test('a buy step only names a line the list shows (optional supplies are off the list)', () => {
  // Three days out the cookout's optional cards + dominoes (T-3d) fall due.
  const ev = { id: 'ev-cards', type: 'Cookout', date: isoIn(1), time: '15:30', guestMode: 'count', guestCount: 10, totalBudget: 800 };
  const listed = new Set((playbookFoodPlan(ev).list || []).filter((x) => x && !x.skipped).map((x) => x.id));
  expect(listed.has('p_cards')).toBe(false);
  const tasks = playbookTasks(ev);
  expect(tasks.some((t) => /p_cards$/.test(String(t.id)))).toBe(false);
  tasks.forEach((t) => expect(listed.has(t.primaryRoute.foodFocus)).toBe(true));
});
