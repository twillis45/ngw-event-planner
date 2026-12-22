// ─── A LATE ALLERGY REOPENS FOOD (owner, iPad, 12/6/2026) ───────────────────
// "Guest replied as shellfish allergy and app ignored after food and shopping
// was marked done." Two rules hid it:
//   1. Dietary needs read as noted forever once the host noted them (or picked
//      "Nobody has one"), so a need a guest reported AFTERWARD never reopened
//      the Food step.
//   2. The host's own tally won for every tag she had given a number to, zero
//      included, so a host's "Shellfish 0" erased the guest's shellfish.
// Now a guest's reported ALLERGY can't be erased by a lower host count (a
// preference still can: she may correct a mistaken Vegetarian), and
// noting records which needs it covered; a need reported later reopens the
// step until the host notes it. Made-up guests; nothing real.
import { dietCountsFor, unnotedGuestNeeds, notedDietsPatch, notedAllergiesPatch } from '../dietRows';
import { dietaryNoted as dietsNoted, allergiesNoted } from '../playbooks';
// This file is about a reply reopening what was noted. The host here noted EVERYTHING (diets and allergies), so "noted" reads both words (12/22/2026).
const dietaryNoted = (e) => dietsNoted(e) && allergiesNoted(e);
const notedDietaryPatch = (e) => { const d = notedDietsPatch(e); return { ...d, ...notedAllergiesPatch({ ...e, ...d }) }; };
import { foodPathState } from '../partPaths';

const base = (over = {}) => ({
  id: 'ev-late-allergy', type: 'Dinner Party', name: 'Supper at ours', date: '2027-03-06',
  guestMode: 'list',
  guests: [{ id: 'g1', name: 'Casey Morgan', rsvp: 'Yes' }],
  ...over,
});
const shellfishReply = { id: 'g2', name: 'Robin Ellis', rsvp: 'Yes', allergens: ['Shellfish'] };

test('a host count of 0 cannot erase a guest’s reported shellfish', () => {
  const ev = base({ dietCounts: { Shellfish: 0 }, guests: [...base().guests, shellfishReply] });
  expect(dietCountsFor(ev).Shellfish).toBe(1);
});

test('celiac is an allergy: a guest who wrote "celiac" counts as gluten-free, and a host 0 cannot erase it', () => {
  const ev = base({ dietCounts: { 'Gluten-free': 0 }, guests: [...base().guests, { ...shellfishReply, allergens: [], needs: 'Celiac' }] });
  expect(dietCountsFor(ev)['Gluten-free']).toBe(1);
  expect(dietaryNoted({ ...ev, dietaryNoted: true, allergiesNoted: true })).toBe(false);
});

test('a preference keeps the host’s word, zero included', () => {
  const ev = base({ dietCounts: { Vegan: 0 }, guests: [...base().guests, { ...shellfishReply, allergens: [], diets: ['Vegan'] }] });
  expect(dietCountsFor(ev).Vegan).toBe(0);
});

test('a host count above the guests’ stays hers', () => {
  const ev = base({ dietCounts: { Shellfish: 3 }, guests: [...base().guests, shellfishReply] });
  expect(dietCountsFor(ev).Shellfish).toBe(3);
});

test('noted, then a guest replies with shellfish: the step reopens and names it', () => {
  const noted = { ...base(), ...notedDietaryPatch(base()) };
  expect(dietaryNoted(noted)).toBe(true);
  const after = { ...noted, guests: [...noted.guests, shellfishReply] };
  expect(unnotedGuestNeeds(after)).toEqual(['Shellfish']);
  expect(dietaryNoted(after)).toBe(false);
  expect(foodPathState(after, null).dietNoted).toBe(false);
});

test('an event noted before this rule (no record) reopens for a need the host never counted', () => {
  const ev = base({ dietaryNoted: true, allergiesNoted: true, guests: [...base().guests, shellfishReply] });
  expect(dietaryNoted(ev)).toBe(false);
});

test('an event noted before this rule keeps a preference noted', () => {
  const ev = base({ dietaryNoted: true, allergiesNoted: true, guests: [...base().guests, { ...shellfishReply, allergens: [], diets: ['Vegan'] }] });
  expect(dietaryNoted(ev)).toBe(true);
});

test('with the record, a later preference reopens it too', () => {
  const noted = { ...base(), ...notedDietaryPatch(base()) };
  const after = { ...noted, guests: [...noted.guests, { ...shellfishReply, allergens: [], diets: ['Vegan'] }] };
  expect(unnotedGuestNeeds(after)).toEqual(['Vegan']);
});

test('noting again covers it', () => {
  const ev = base({ dietaryNoted: true, allergiesNoted: true, guests: [...base().guests, shellfishReply] });
  const renoted = { ...ev, ...notedDietaryPatch(ev) };
  expect(unnotedGuestNeeds(renoted)).toEqual([]);
  expect(dietaryNoted(renoted)).toBe(true);
});

test('a need the host counted herself is covered', () => {
  const ev = base({ dietaryNoted: true, allergiesNoted: true, dietCounts: { Shellfish: 1 }, guests: [...base().guests, shellfishReply] });
  expect(dietaryNoted(ev)).toBe(true);
});

test('a guest who said no does not reopen it', () => {
  const ev = base({ dietaryNoted: true, allergiesNoted: true, guests: [...base().guests, { ...shellfishReply, rsvp: 'No' }] });
  expect(dietaryNoted(ev)).toBe(true);
});
