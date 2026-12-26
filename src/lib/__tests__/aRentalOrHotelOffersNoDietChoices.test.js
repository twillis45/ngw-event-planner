// A trip staying at a hotel or a rented house offers no diet choices; the allergies are always asked (owner 12/25/2026, tracker ruling 8).
import { dietGroupsFor, DIET_TAGS, isAllergenRow } from '../dietRows';
import { STAY_TYPES } from '../stayTypes';

const APART = ['Vegetarian', 'Vegan', 'Pescatarian'];   // the meal types the food sheet shows as their own group
const trip = (stayType, extra = {}) => ({ type: 'Couples Trip', stayType, guests: [], ...extra });
const groups = (ev) => dietGroupsFor(ev, { expanded: true, apart: APART });
const choices = (g) => [...g.apart, ...g.diets.active, ...g.diets.quick, ...g.diets.rest];
const NONE = ['hotel', 'rental'];
const ALLERGENS = DIET_TAGS.filter(isAllergenRow);

test.each(NONE)('a %s trip offers no meal type and no diet, and every allergy', (stay) => {
  const g = groups(trip(stay));
  expect(g.offered).toBe(false);
  expect(choices(g)).toEqual([]);
  expect([...g.allergies].sort()).toEqual([...ALLERGENS].sort());
});

test.each(STAY_TYPES.map((s) => s.id).filter((id) => !NONE.includes(id)))('a %s trip keeps the diet choices', (stay) => {
  const g = groups(trip(stay));
  expect(g.offered).toBe(true);
  expect([...choices(g), ...g.allergies].sort()).toEqual([...DIET_TAGS].sort());
});

test('a diet already counted stays on the screen: it is an answer, not a choice', () => {
  const g = groups(trip('rental', { dietCounts: { Vegan: 2, 'Gluten-free': 1, 'No pork': 1 } }));
  expect(choices(g).sort()).toEqual(['Gluten-free', 'No pork', 'Vegan']);
});

test('the stay read from "How are guests staying?" counts too', () => {
  expect(groups({ type: 'Group Trip', foodChoices: { dest_lodging: 'A room block, no commitment' }, guests: [] }).offered).toBe(false);
});

test.each(['Wedding', 'Couples Shower'])('a party (%s) with a room block still has a menu, so it keeps them', (type) => {
  expect(groups({ type, stayType: 'hotel', guests: [] }).offered).toBe(true);
});
