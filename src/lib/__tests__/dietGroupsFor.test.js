// ─── ONE GROUPING, BOTH SCREENS: THE DIETS HOLD NO ALLERGEN (owner, 12/13 and 12/22/2026) ───────────────
// The Calls "Diets and preferences" row used to fold the allergens behind its "+ N more" door with the diets. The one
// grouping both screens read (dietRows dietGroupsFor) keeps every allergen row out of the diets, whatever the counts.
import { DIET_TAGS, dietGroupsFor, isAllergyChoice } from '../dietRows';
import { ALLERGY_OPTIONS } from '../dietOptions';

const ev = (dietCounts) => ({ id: 'g', type: 'Birthday', dietCounts });
const ALLERGENS = DIET_TAGS.filter((t) => ALLERGY_OPTIONS.includes(t));

test('(premise) seven vocabulary tags are allergens; Gluten-free and Dairy-free are diets', () => {
  expect(ALLERGENS).toEqual(['Nut allergy', 'Shellfish', 'Egg allergy', 'Soy allergy', 'Fish allergy', 'Sesame allergy', 'Milk allergy']);
  expect(isAllergyChoice('Gluten-free')).toBe(false);
  expect(isAllergyChoice('Dairy-free')).toBe(false);
  expect(isAllergyChoice('Celiac')).toBe(true);
});

test('THE FIX: an untouched event offers two diets and a door of seven diets, and no allergen anywhere in them', () => {
  const g = dietGroupsFor(ev({}));
  expect(g.diets.active).toEqual([]);
  expect(g.diets.quick).toEqual(['Vegetarian', 'Vegan']);
  expect(g.diets.rest).toEqual(['Pescatarian', 'Gluten-free', 'Dairy-free', 'Halal', 'Kosher', 'Alcohol-free', 'Diabetic-friendly']);
  for (const a of ALLERGENS) expect([...g.diets.active, ...g.diets.quick, ...g.diets.rest]).not.toContain(a);
});

test('the allergies are listed whole, answered first, and are never in the fold', () => {
  const g = dietGroupsFor(ev({ Shellfish: 3 }));
  expect(g.allergies[0]).toBe('Shellfish');
  expect(g.allergies.slice().sort()).toEqual(ALLERGENS.slice().sort());
  expect(dietGroupsFor(ev({})).allergies).toEqual(ALLERGENS);
  expect(g.allergiesAnswered).toEqual(['Shellfish']);
  expect(g.diets.active).toEqual([]);
});

test('A COUNT IS AN ANSWER: a counted diet leads and is never folded; a counted allergen stays in the allergies', () => {
  const g = dietGroupsFor(ev({ Kosher: 3, 'Nut allergy': 1 }));
  expect(g.diets.active).toEqual(['Kosher']);
  expect(g.diets.rest).not.toContain('Kosher');
  expect(g.allergiesAnswered).toEqual(['Nut allergy']);
  expect(g.totalActive).toBe(4);
});

test('expanded shows every diet and leaves nothing behind the door', () => {
  const g = dietGroupsFor(ev({}), { expanded: true });
  expect(g.diets.quick).toHaveLength(9);
  expect(g.diets.rest).toEqual([]);
});

test('a surface that shows the meal types apart takes them out of the diets (the food sheet)', () => {
  const g = dietGroupsFor(ev({}), { apart: ['Vegetarian', 'Vegan', 'Pescatarian'] });
  expect(g.diets.quick).toEqual(['Gluten-free', 'Dairy-free']);
  expect(g.diets.rest).toEqual(['Halal', 'Kosher', 'Alcohol-free', 'Diabetic-friendly']);
});

test('every tag is in exactly one group: nothing is dropped, nothing is listed twice', () => {
  const g = dietGroupsFor(ev({}), { expanded: true, apart: ['Vegetarian', 'Vegan', 'Pescatarian'] });
  const listed = [...g.allergies, ...g.apart, ...g.diets.active, ...g.diets.quick, ...g.diets.rest];
  expect(listed.slice().sort()).toEqual([...DIET_TAGS].sort());
  expect(new Set(listed).size).toBe(listed.length);
});
