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

// SUPERSEDED 12/15/2026 (owner: "default guests to standard meal"): a guest who has not picked a meal eats
// Standard, so no guest is "open" and the tally counts none. The words (mealsOpenLine) stay for a count of 0.
test('guests who have not picked a meal are Standard, so none are open', () => {
  const ev = watchParty([g(0, { meal: 'Pescatarian' }), ...Array.from({ length: 12 }, (_, i) => g(i + 1, i < 9 ? { meal: 'Standard' } : {}))]);
  expect(mealTally(ev).unanswered).toBe(0);
  expect(mealTally(ev).counts.Standard).toBe(12);
});

test('a guest who said no has no meal at all', () => {
  const ev = watchParty([g(0, { meal: 'Standard' }), g(1, {}), g(2, { rsvp: 'No' })]);
  expect(mealTally(ev).counts).toEqual({ Standard: 2 });
});

test('the line names the guests, never "unanswered"', () => {
  expect(mealsOpenLine(3)).toBe('3 guests haven’t picked a meal');
  expect(mealsOpenLine(1)).toBe('1 guest hasn’t picked a meal');
  expect(mealsOpenLine(0)).toBe('');
});

test('the food page step no longer says guests haven\u2019t picked a meal', () => {
  const ev = watchParty([g(0, { meal: 'Pescatarian' }), ...Array.from({ length: 12 }, (_, i) => g(i + 1, i < 9 ? { meal: 'Standard' } : {}))]);
  const step = partPath(FOOD_PART, foodPathState(ev, null), {}).steps.find((x) => x.k === 'diet');
  expect(step.val).not.toMatch(/haven.t picked a meal/);
  expect(step.val).not.toMatch(/unanswered/i);
});
