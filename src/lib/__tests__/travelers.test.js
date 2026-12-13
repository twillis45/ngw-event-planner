// ─── WHO'S GOING, FOR A TRIP FOR TWO (owner 12/13/2026: "do the recommended for couples") ───
// Two travelers, each with the facts a trip needs: the name as it is on their ID, a passport expiry DATE (never a number),
// a birthday, allergies and diets apart (several of each), access needs, an emergency contact. Allergies and diets feed the
// food plan's own answers, so the menu sees them. Nothing here holds a passport, ID or loyalty NUMBER.
import { travelersOf, setTraveler, toggleIn, travelerFoodPatch, travelerGaps, TRAVELER_ALLERGIES, TRAVELER_DIETS } from '../travelers';
import { dietChoicesOf, allergyChoicesOf } from '../dietRows';

const trip = { type: 'Couples Trip', date: '2027-06-10', endDate: '2027-06-14', venueCountry: 'MX' };

test('a trip for two always has exactly two travelers, blank until filled', () => {
  const t = travelersOf({});
  expect(t).toHaveLength(2);
  expect(t[0]).toEqual({ name: '', birthday: '', passportExpiry: '', allergies: [], diets: [], access: '', emergency: '' });
  expect(travelersOf({ travelers: [{ name: 'Sam Lee' }] })[1].name).toBe('');
  expect(travelersOf({ travelers: [{ name: 'A' }, { name: 'B' }, { name: 'C' }] })).toHaveLength(2);
});

test('editing one traveler changes only that traveler', () => {
  const a = travelersOf({});
  const b = setTraveler(a, 1, { name: 'Jo Park' });
  expect(b[1].name).toBe('Jo Park');
  expect(b[0]).toEqual(a[0]);
  expect(a[1].name).toBe('');
});

test('allergies and diets each hold several, and tapping again lets one go', () => {
  let l = toggleIn([], 'Nut allergy');
  l = toggleIn(l, 'Shellfish');
  expect(l).toEqual(['Nut allergy', 'Shellfish']);
  expect(toggleIn(l, 'Nut allergy')).toEqual(['Shellfish']);
});

test('the two vocabularies never overlap, so an allergy is never filed as a diet', () => {
  expect(TRAVELER_ALLERGIES.filter((a) => TRAVELER_DIETS.includes(a))).toEqual([]);
});

test('the travelers\' allergies and diets become the food plan\'s answers, kept apart', () => {
  let t = travelersOf({});
  t = setTraveler(t, 0, { allergies: ['Nut allergy'], diets: ['Vegetarian'] });
  t = setTraveler(t, 1, { allergies: ['Shellfish', 'Nut allergy'], diets: ['Vegetarian', 'Halal'] });
  const ev = { foodChoices: { other: 'kept' }, ...travelerFoodPatch({ foodChoices: { other: 'kept' } }, t) };
  expect(ev.foodChoices.other).toBe('kept');
  expect(allergyChoicesOf(ev).sort()).toEqual(['Nut allergy', 'Shellfish']);
  expect(dietChoicesOf(ev).sort()).toEqual(['Halal', 'Vegetarian']);
});

test('no traveler needs: the patch says nothing about food', () => {
  const p = travelerFoodPatch({ foodChoices: { allergies: ['Egg allergy'] } }, travelersOf({}));
  expect(p.foodChoices.allergies).toEqual([]);
});

test('gaps: a passport that ends before the trip, or inside six months of it abroad, is named; a number is never asked', () => {
  let t = setTraveler(travelersOf({}), 0, { name: 'Sam Lee', passportExpiry: '2027-08-01' });
  t = setTraveler(t, 1, { name: 'Jo Park', passportExpiry: '2027-06-01' });
  const g = travelerGaps(trip, t);
  expect(g.map((x) => x.who)).toEqual(['Sam Lee', 'Jo Park']);
  expect(g[0].text).toMatch(/six months/i);
  expect(g[1].text).toMatch(/expires before|ends before/i);
  const text = JSON.stringify(g);
  expect(text).not.toMatch(/number/i);
});

test('inside the country, a passport date is not chased; a missing name is asked once', () => {
  const home = { type: 'Couples Trip', date: '2027-06-10', endDate: '2027-06-14' };
  const t = setTraveler(travelersOf({}), 0, { name: 'Sam Lee', passportExpiry: '2027-06-01' });
  expect(travelerGaps(home, t)).toEqual([]);
  expect(travelerGaps(trip, travelersOf({})).map((x) => x.text).join(' ')).toMatch(/name as it is on/i);
});
