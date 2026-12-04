// A GUEST IS NEVER "UNANSWERED" (owner's iPad review, 12/4/2026).
//
// Food's Dietary needs row read "1 pescatarian · 3 meals unanswered". What it
// counts (lib/dietRows mealTally) is guests on the list who have not picked a
// meal, once anyone has. So it says that, plainly: "3 guests haven't picked a
// meal". A guest who said no isn't coming and has no meal to pick, so they are
// not counted.
import { mealTally, mealsOpenLine } from '../dietRows';
import { foodPathState, FOOD_PART } from '../partPaths';
import { partPath } from '../partPath';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

useFrozenClock();

// A made-up watch party: 13 guests, 2 days out.
const watchParty = (guests) => ({
  id: 'wp-meals', name: 'Finals watch party', type: 'Watch Party', date: daysFromNow(2),
  guestMode: 'list', guests, vendors: [], budget: [], timeline: [], createdAt: new Date().toISOString(),
});
const g = (i, extra) => ({ id: 'g' + i, name: 'Guest ' + (i + 1), rsvp: 'Yes', ...extra });

test('the count is guests who have not picked a meal', () => {
  const ev = watchParty([g(0, { meal: 'Pescatarian' }), ...Array.from({ length: 12 }, (_, i) => g(i + 1, i < 9 ? { meal: 'Standard' } : {}))]);
  expect(mealTally(ev).unanswered).toBe(3);
});

test('a guest who said no is not counted as not having picked', () => {
  const ev = watchParty([g(0, { meal: 'Standard' }), g(1, {}), g(2, { rsvp: 'No' })]);
  expect(mealTally(ev).unanswered).toBe(1);
});

test('the line names the guests, never "unanswered"', () => {
  expect(mealsOpenLine(3)).toBe('3 guests haven’t picked a meal');
  expect(mealsOpenLine(1)).toBe('1 guest hasn’t picked a meal');
  expect(mealsOpenLine(0)).toBe('');
});

test('the food page step says it that way', () => {
  const ev = watchParty([g(0, { meal: 'Pescatarian' }), ...Array.from({ length: 12 }, (_, i) => g(i + 1, i < 9 ? { meal: 'Standard' } : {}))]);
  const step = partPath(FOOD_PART, foodPathState(ev, null), {}).steps.find((x) => x.k === 'diet');
  expect(step.val).toMatch(/3 guests haven’t picked a meal/);
  expect(step.val).not.toMatch(/unanswered/i);
});
