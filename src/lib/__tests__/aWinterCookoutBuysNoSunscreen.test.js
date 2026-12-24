// A WINTER COOKOUT BUYS NO SUNSCREEN (owner screenshot, 12/11/2026, 2:33 AM):
// "Todd's Winter Cookout", Saturday December 12, led its Next step with "Bug
// spray, citronella, sunscreen, paper towels — 1 kit today, 2 days late", and
// the owner could not find it on the list. A warm-weather kit has no place in
// a December plan; in July it stays.
import { playbookTasks, choiceShown, playbookFoodPlan } from '../playbooks/index';
import { seasonShown } from '../season';

const cookout = (date) => ({ id: 'e', name: 'Cookout', type: 'The Cookout', playbookId: 'theCookout', date, startTime: '15:30', guestCount: 10 });
const hasKit = (date, asOf) => (playbookTasks(cookout(date), asOf) || []).some((t) => String(t.id || '').includes('p_comfort'));

test('December drops the bug-spray and sunscreen kit; July keeps it', () => {
  expect(hasKit('2026-12-12', '2026-12-11')).toBe(false);
  // 045ee5a40 (owner 12/11): optional supplies are not buy steps, so the kit is no task in any month. The season
  // intent is kept through the optional lines the plan carries: July keeps the warm-weather kit, December drops it.
  expect(hasKit('2026-07-12', '2026-07-08')).toBe(false);
  const optional = (date) => playbookFoodPlan(cookout(date)).optionalLines;
  // The kit is the cookout's `p_comfort` line (bug spray, citronella, sunscreen, paper towels, whenChoice season warm).
  expect(optional('2026-07-12')).toBe(2);
  expect(optional('2026-12-12')).toBe(1);
  expect(optional('2026-07-12')).toBeGreaterThan(optional('2026-12-12'));
});

test('the season gate reads the month, and shows the row when there is no date', () => {
  expect(seasonShown({ date: '2026-12-12' }, 'warm')).toBe(false);
  expect(seasonShown({ date: '2026-12-12' }, 'cold')).toBe(true);
  expect(seasonShown({ date: '2026-04-01' }, 'warm')).toBe(true);
  expect(seasonShown({ date: '2026-10-31' }, 'warm')).toBe(true);
  expect(seasonShown({ date: '2026-11-01' }, 'warm')).toBe(false);
  expect(seasonShown({}, 'warm')).toBe(true);
  expect(choiceShown({ date: '2026-01-10' }, { season: 'warm' })).toBe(false);
  expect(choiceShown({ date: '2026-01-10' }, [{ season: 'cold' }])).toBe(true);
});
