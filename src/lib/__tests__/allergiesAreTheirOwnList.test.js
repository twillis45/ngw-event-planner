// Stage 2: the food step reads allergies and diets as two lists (owner, 12/13/2026).
import { allergyChoicesOf, dietChoicesOf, isAllergyChoice } from '../dietRows';

const ev = (fc) => ({ foodChoices: fc });

test('the allergies answer is the allergy list, the dietary answer is the diet list', () => {
  const e = ev({ allergies: ['Nut allergy', 'Egg allergy'], dietary: ['Vegetarian', 'Halal'] });
  expect(allergyChoicesOf(e)).toEqual(['Nut allergy', 'Egg allergy']);
  expect(dietChoicesOf(e)).toEqual(['Vegetarian', 'Halal']);
});

test('an allergy stored on the old combined answer still lands in the allergy list', () => {
  const e = ev({ dietary: ['Nut allergy', 'Vegetarian', 'Shellfish', 'Gluten-free'] });
  // 12/22/2026: Gluten-free in the old combined answer is a DIET (Celiac is the allergy chip), so it never settles the Allergies.
  expect(allergyChoicesOf(e)).toEqual(['Nut allergy', 'Shellfish']);
  expect(dietChoicesOf(e)).toEqual(['Vegetarian', 'Gluten-free']);
});

test('one guest, several allergies and several diets, kept as two lists', () => {
  const e = ev({ allergies: 'Nut allergy', dietary: ['Vegetarian', 'Kosher'] });
  expect(allergyChoicesOf(e)).toEqual(['Nut allergy']);
  expect(dietChoicesOf(e)).toEqual(['Vegetarian', 'Kosher']);
  expect(allergyChoicesOf(ev({}))).toEqual([]);
  expect(allergyChoicesOf(null)).toEqual([]);
});

test('celiac and milk allergy are allergies; Gluten-free by name is a diet (12/22/2026), Dairy-free is a diet', () => {
  expect(isAllergyChoice('Celiac')).toBe(true);
  expect(isAllergyChoice('Milk allergy')).toBe(true);
  expect(isAllergyChoice('Gluten-free')).toBe(false);   // 12/22/2026: a diet; only Celiac is the allergy chip
  expect(isAllergyChoice('Dairy-free')).toBe(false);
  expect(isAllergyChoice('Vegan')).toBe(false);
});

// ── A milk allergy is an allergy (the invite's own allergen "Milk"), never read as the diet Dairy-free.
import { personNeeds, dietCountsFor, ALLERGY_TAGS } from '../dietRows';
import { dietReopen } from '../dietReopen';

const milkGuest = { id: 'g1', name: 'Robin Ellis', rsvp: 'Yes', allergens: ['Milk'], diets: ['Vegetarian'] };
test('a guest who picked the allergen Milk has a Milk allergy, and the Vegetarian diet beside it', () => {
  const [p] = personNeeds(milkGuest);
  expect(p.allergies).toEqual(['Milk allergy']);
  expect(p.tags).toEqual(expect.arrayContaining(['Milk allergy', 'Vegetarian']));
  expect(ALLERGY_TAGS).toContain('Milk allergy');
  expect(p.allergies).not.toContain('Vegetarian');
});
test('the Dairy-free diet is still a diet, not an allergy', () => {
  const [p] = personNeeds({ id: 'g2', name: 'Pat Lee', rsvp: 'Yes', diets: ['Dairy-free'] });
  expect(p.allergies).toEqual([]);
  expect(p.tags).toEqual(['Dairy-free']);
});
test('a host tally of 0 cannot erase a reported milk allergy', () => {
  const e = { guests: [milkGuest], dietCounts: { 'Milk allergy': 0 } };
  expect(dietCountsFor(e)['Milk allergy']).toBe(1);
});
test('a late milk allergy reopens Food and the menu row is no all-clear', () => {
  const e = { id: 'e', dietaryNoted: true, dietaryNotedTags: [], guests: [{ ...milkGuest, diets: [] }] };
  const r = dietReopen(e, { list: [{ item: 'Green salad' }] });
  const row = r.rows.find((x) => x.label === 'On your menu');
  expect(row.value).not.toMatch(/nothing with|none|safe|clear|fine/i);
  expect(row.value).toMatch(/label/i);
});
test('the reopen card says which kind it is, allergies first and marked', () => {
  const e = { id: 'e', dietaryNoted: true, dietaryNotedTags: [], guests: [
    { id: 'a', name: 'Sam', rsvp: 'yes', diets: ['Vegetarian'] },
    { id: 'b', name: 'Kim', rsvp: 'yes', allergens: ['Shellfish', 'Peanut'] },
  ] };
  const r = dietReopen(e, null);
  // Only the diets were noted on this plan, so the card does not say the allergies were (12/22/2026); with the allergies' own word it does.
  expect(r.line).toMatch(/^A guest reported an allergy\./);
  expect(dietReopen({ ...e, allergiesNoted: true }, null).line).toMatch(/^Allergies were noted\./);
  expect(r.chips.map((c) => c.label)).toEqual(['Nut allergy', 'Shellfish allergy', 'Vegetarian']);
  expect(r.chips.filter((c) => c.allergy).map((c) => c.label)).toEqual(['Nut allergy', 'Shellfish allergy']);
  const dietOnly = dietReopen({ id: 'e', dietaryNoted: true, dietaryNotedTags: [], guests: [{ id: 'a', name: 'Sam', rsvp: 'yes', diets: ['Vegetarian'] }] }, null);
  expect(dietOnly.line).toMatch(/^Diets were noted\./);
});
