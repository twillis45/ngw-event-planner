// ─── THE MENU NEVER CLAIMS AN ALLERGY IS SAFE (owner 12/13/2026: "allergies are dangerous") ───
// C24's "On your menu" row matches DISH NAMES against a need. A name match is a lead, never a guarantee: a sauce, a
// hidden ingredient or cross-contact is invisible to it. So when no dish name matches an ALLERGY, the row must not say
// "nothing with shellfish" (an all-clear); it says no dish NAME matches and that this is not a check. A preference may
// keep the plainer line. Made-up guests; nothing real.
import { dietReopen } from '../dietReopen';

const ev = (allergens, diets = []) => ({
  id: 'e1', type: 'Dinner Party', name: 'Supper', date: '2027-03-06', guestMode: 'list', dietaryNoted: true, dietaryNotedTags: [],
  guests: [{ id: 'g1', name: 'Robin Ellis', rsvp: 'Yes', allergens, diets }],
});
const plan = { list: [{ item: 'Roast chicken', short: 'Chicken' }, { item: 'Green salad' }] };
const row = (r) => (r && r.rows.find((x) => x.label === 'On your menu')) || null;

test('no dish name matches a shellfish allergy: the row is NOT an all-clear', () => {
  const v = row(dietReopen(ev(['Shellfish']), plan));
  expect(v).not.toBeNull();
  expect(v.value).not.toMatch(/nothing with|none|safe|clear|fine/i);
  expect(v.value).toMatch(/name/i);
  expect(v.value).toMatch(/label|ingredient|ask|check/i);
});

test('a dish name that matches an allergy still says to check it', () => {
  const v = row(dietReopen(ev(['Shellfish']), { list: [{ item: 'Shrimp cocktail', short: 'Shrimp' }] }));
  expect(v.value).toMatch(/^check /);
});

test('the same holds for every allergy the row can name', () => {
  for (const a of ['Nut allergy', 'Egg allergy', 'Soy allergy', 'Sesame allergy', 'Fish allergy']) {
    const r = row(dietReopen(ev([a]), plan));
    if (r) expect(r.value).not.toMatch(/nothing with|none|safe|clear|fine/i);
  }
});
