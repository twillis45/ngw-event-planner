// ─── A GUEST WITH NO MEAL EATS STANDARD (owner, 12/15/2026: "default guests to standard meal") ───
// One reader (lib/guestMeal) answers for the food tally, the table breakdown and the guest sheet's
// picker. A guest who explicitly picks a meal keeps it; old guests (no field, '' or the old '—') read
// as Standard without their stored data being rewritten; the counts add up to the people coming.
import { guestMeal, plusOneMeal, STANDARD_MEAL } from '../guestMeal';
import { mealTally } from '../dietRows';
import { buildSeatingPlan } from '../seatingPlan';
import { addNamesEdit, MEAL_PICKS } from '../guestEdits';
import { MEALS } from '../dietOptions';

const g = (i, extra) => ({ id: 'g' + i, name: 'Guest ' + i, rsvp: 'Yes', ...extra });

test('the standard meal is the app\'s own Standard option, not a new one', () => {
  expect(STANDARD_MEAL).toBe('Standard');
  expect(MEALS).toContain(STANDARD_MEAL);
});

test('a new guest, an old guest with no field, and the old "not answered" all read as Standard', () => {
  const added = addNamesEdit({ guests: [] }, [{ name: 'Ana Cole', contact: '' }]).patch.guests[0];
  expect(guestMeal(added)).toBe('Standard');
  expect(guestMeal({ name: 'Old' })).toBe('Standard');
  expect(guestMeal({ meal: '' })).toBe('Standard');
  expect(guestMeal({ meal: '—' })).toBe('Standard');
  expect(guestMeal(null)).toBe('Standard');
  expect(plusOneMeal({ plusOneMeal: '—' })).toBe('Standard');
});

test('an explicit meal wins, and stored data is not rewritten', () => {
  const old = Object.freeze({ id: 'x', name: 'Ben', meal: 'Vegan' });
  expect(guestMeal(old)).toBe('Vegan');
  expect(plusOneMeal({ plusOneMeal: 'Vegetarian' })).toBe('Vegetarian');
  const gs = Object.freeze([Object.freeze({ id: 'y', name: 'Old' })]);
  mealTally({ guests: gs });
  expect(gs[0].meal).toBeUndefined();
});

test('the food counts add up to the people coming: no unassigned bucket', () => {
  const ev = { guests: [g(0), g(1, { meal: 'Vegetarian' }), g(2, { meal: '—' }), g(3, { plusOne: 'Plus', plusOneMeal: 'Vegan' }), g(4, { plusOne: 'Plus2' }), g(5, { rsvp: 'No' })] };
  const t = mealTally(ev);
  expect(t.counts).toEqual({ Standard: 5, Vegetarian: 1, Vegan: 1 });
  expect(t.answered).toBe(7); // 5 coming rows (one said no) + 2 plus-ones
  expect(t.unanswered).toBe(0);
});

test('an imported or pasted list is Standard in the counts', () => {
  const ed = addNamesEdit({ guests: [] }, [{ name: 'A One', contact: '' }, { name: 'B Two', contact: '' }, { name: 'C Three', contact: '' }]);
  const ev = { guests: ed.patch.guests.map((x) => ({ ...x, rsvp: 'Yes' })) };
  expect(mealTally(ev).counts).toEqual({ Standard: 3 });
});

test('the table breakdown counts the guest with no pick as Standard, so a table adds up', () => {
  const ev = { tables: 1, guests: [g(0, { table: 1 }), g(1, { table: 1, meal: 'Vegetarian' }), g(2, { table: 1, plusOne: 'P' })] };
  const t = buildSeatingPlan(ev).tables[0];
  expect(t.meals).toEqual({ Standard: 3, Vegetarian: 1 });
});

test('the guest sheet offers no "not answered" entry', () => {
  expect(MEAL_PICKS).not.toContain('—');
  expect(MEAL_PICKS[0]).toBe('Standard');
});
