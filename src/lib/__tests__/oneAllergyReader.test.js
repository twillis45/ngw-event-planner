// ONE READER of "what does this person need to avoid". The same guest data must
// give the same answer in every JS reader: the caterer count, the table list,
// the day-of alert, the dietary note and the food-plan flags. Before this, each
// picked its own fields (and its own idea of an allergy), so one guest could be
// an allergy to one surface and nobody to the next. Fake names only.
import * as dietRows from '../dietRows';
import { computeDayAlerts } from '../dayAlerts';
import { draftDietaryNote } from '../doItForMe';
import { playbookFoodPlan } from '../playbooks';

const { dietTagFor, guestDietCounts, tableNeeds, ALLERGY_TAGS } = dietRows;
// Read through the namespace so the suite fails by assertion, not by import, before the fix.
const personNeeds = (g) => dietRows.personNeeds(g);

describe('free text is tagged by the allergen inside the phrase', () => {
  test.each([
    ['severe nut allergy', 'Nut allergy'],
    ['allergic to peanuts', 'Nut allergy'],
    ['tree nut allergy', 'Nut allergy'],
    ['no nuts', 'Nut allergy'],
    ['gluten free please', 'Gluten-free'],
    ['celiac', 'Gluten-free'],
    ['shellfish allergy - epipen', 'Shellfish'],
  ])('%s -> %s', (text, tag) => { expect(dietTagFor(text)).toBe(tag); });

  test.each(['nutmeg', 'coconut', 'doughnut', 'fishing trip'])('%s names no allergen', (text) => {
    expect(dietTagFor(text)).toBeNull();
  });

  test('a phrase naming two allergens tags both', () => {
    const [p] = personNeeds({ name: 'Ana Test', needs: 'peanut and shellfish allergy' });
    expect(p.tags).toEqual(expect.arrayContaining(['Nut allergy', 'Shellfish']));
  });
});

describe('personNeeds: a guest and a plus-one are two people', () => {
  const g = {
    name: 'Ana Test', needs: 'Peanut', allergens: ['Peanut'], diets: ['Vegan'], meal: 'Vegetarian',
    plusOneNeeds: 'nut allergy', plusOneMeal: 'Vegan',
  };
  test('reads needs, allergens, diets, meal and the plus-one separately', () => {
    const [guest, plusOne] = personNeeds(g);
    expect(guest.who).toBe('guest');
    expect(guest.name).toBe('Ana Test');
    expect(guest.tags).toEqual(expect.arrayContaining(['Nut allergy', 'Vegan', 'Vegetarian']));
    expect(guest.allergies).toEqual(['Nut allergy']);
    expect(guest.text).toBe('Peanut');
    expect(plusOne.who).toBe('plusOne');
    expect(plusOne.tags).toEqual(expect.arrayContaining(['Nut allergy', 'Vegan']));
    expect(plusOne.allergies).toEqual(['Nut allergy']);
    expect(plusOne.text).toBe('nut allergy');
  });
  test('allergies are the ALLERGY_TAGS subset only', () => {
    for (const p of personNeeds(g)) p.allergies.forEach((a) => expect(ALLERGY_TAGS).toContain(a));
  });
  test('no plus-one notes means one person', () => {
    expect(personNeeds({ name: 'Ben Test', needs: 'no nuts' })).toHaveLength(1);
  });
});

describe('guestDietCounts counts heads', () => {
  test('guest Peanut + plus-one "nut allergy" = 2', () => {
    const ev = { guests: [{ name: 'Ana Test', rsvp: 'Yes', allergens: ['Peanut'], plusOneNeeds: 'nut allergy' }] };
    expect(guestDietCounts(ev)['Nut allergy']).toBe(2);
  });
  test('free-text phrases count', () => {
    const ev = { guests: [{ name: 'Ben Test', rsvp: 'Yes', needs: 'severe nut allergy' }] };
    expect(guestDietCounts(ev)['Nut allergy']).toBe(1);
  });
  test('a guest who said no still does not count', () => {
    const ev = { guests: [{ name: 'Cy Test', rsvp: 'No', needs: 'severe nut allergy', plusOneNeeds: 'shellfish' }] };
    expect(guestDietCounts(ev)).toEqual({});
  });
});

describe('tableNeeds includes plus-ones', () => {
  test('the plus-one is named under their own need', () => {
    const ev = { guests: [{ name: 'Ana Test', rsvp: 'Yes', plusOneNeeds: 'shellfish allergy' }] };
    expect(tableNeeds(ev)).toEqual([{ need: 'Shellfish', names: ['Ana Test +1'] }]);
  });
  test('a need the tags do not cover is kept as written', () => {
    const ev = { guests: [{ name: 'Ben Test', rsvp: 'Yes', needs: 'no onions' }] };
    expect(tableNeeds(ev)).toEqual([{ need: 'no onions', names: ['Ben Test'] }]);
  });
});

describe('dayAlerts reads the same allergies', () => {
  const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const NOON = new Date(2026, 6, 8, 12, 0, 0);
  beforeEach(() => { jest.useFakeTimers(); jest.setSystemTime(NOON); });
  afterEach(() => { jest.useRealTimers(); });
  const ev = (guests) => ({
    id: 'e1', date: localDate(NOON), guests,
    vendors: [{ id: 'v1', name: 'Test Catering', category: 'Catering', status: 'Confirmed', arrivalTime: '23:00', arrivalStatus: 'pending' }],
  });
  const dietary = (guests) => computeDayAlerts(ev(guests)).find((a) => a.id === 'dietary');

  test('a chosen allergen (no "allerg" in the text) with a booked caterer alerts', () => {
    const a = dietary([{ name: 'Ana Test', rsvp: 'Yes', needs: 'Peanut', allergens: ['Peanut'] }]);
    expect(a).toBeTruthy();
    expect(a.headline).toBe('1 guest with allergies');
  });
  test('a plus-one allergy counts as a second guest', () => {
    const a = dietary([{ name: 'Ana Test', rsvp: 'Yes', allergens: ['Peanut'], plusOneNeeds: 'shellfish allergy' }]);
    expect(a.headline).toBe('2 guests with allergies');
  });
  test('a preference is not an allergy alert', () => {
    expect(dietary([{ name: 'Ben Test', rsvp: 'Yes', needs: 'Vegan', diets: ['Vegan'] }])).toBeUndefined();
  });
  test('only guests who said Yes count', () => {
    expect(dietary([{ name: 'Cy Test', rsvp: 'Maybe', allergens: ['Peanut'] }])).toBeUndefined();
  });
  test('the caterer-booked condition is unchanged: no caterer, no alert', () => {
    const e = ev([{ name: 'Ana Test', rsvp: 'Yes', allergens: ['Peanut'] }]);
    e.vendors = [];
    expect(computeDayAlerts(e).find((a) => a.id === 'dietary')).toBeUndefined();
  });
});

describe('draftDietaryNote names what the reader finds', () => {
  test('a chosen allergen is not "No special dietary needs"', () => {
    const { body } = draftDietaryNote({ guests: [{ name: 'Ana Test', rsvp: 'Yes', allergens: ['Shellfish'] }] }, {});
    expect(body).not.toMatch(/No special dietary needs/);
    expect(body).toMatch(/Ana Test: Shellfish/);
  });
  test('a plus-one is named', () => {
    const { body } = draftDietaryNote({ guests: [{ name: 'Ana Test', rsvp: 'Yes', plusOneNeeds: 'shellfish allergy' }] }, {});
    expect(body).toMatch(/Ana Test \+1: shellfish allergy/);
  });
  test('a chip answer typed in both places is said once', () => {
    const { body } = draftDietaryNote({ guests: [{ name: 'Ana Test', needs: 'Peanut', allergens: ['Peanut'] }] }, {});
    expect(body).toMatch(/• Ana Test: Peanut$/m);
  });
  test('no needs still says so', () => {
    const { body } = draftDietaryNote({ guests: [{ name: 'Ben Test', rsvp: 'Yes' }] }, {});
    expect(body).toMatch(/No special dietary needs/);
  });
});

describe('the food plan flags a plus-one allergy', () => {
  const crab = (guests) => ({ id: 'e', type: 'Crab Feast', date: '2026-10-10', guestMode: 'roster', guestCount: 12, guests, foodChoices: {} });
  const flagged = (ev) => (playbookFoodPlan(ev).list || []).filter((i) => i && i.dietFlags && i.dietFlags.length).map((i) => i.short);
  test('plus-one shellfish allergy flags the crab lines', () => {
    expect(flagged(crab([{ id: 'g1', name: 'Ana Test', plusOneNeeds: 'shellfish allergy' }]))).toEqual(['Blue crabs', 'Steamed shrimp']);
  });
});

// A MEAL PICK IS A CHOICE, NOT AN ALLERGY (review of this branch, 12/7/2026):
// "Shrimp pasta" or "Crab cakes" from the menu must not count her as a
// shellfish allergy. A meal still names a diet the old way ("Vegetarian").
describe('a meal pick names a diet, never an allergen by the dish', () => {
  test.each([['Shrimp pasta'], ['Crab cakes'], ['Grilled fish'], ['Eggs Benedict']])('meal %s is not an allergy', (meal) => {
    const [p] = personNeeds({ name: 'Ana Test', rsvp: 'Yes', meal });
    expect(p.allergies).toEqual([]);
    expect(guestDietCounts({ guests: [{ name: 'Ana Test', rsvp: 'Yes', meal }] })).toEqual({});
  });
  test('a plus-one meal of shrimp is not an allergy either', () => {
    const people = personNeeds({ name: 'Ana Test', rsvp: 'Yes', plusOneMeal: 'Shrimp pasta' });
    expect(people.flatMap((p) => p.allergies)).toEqual([]);
  });
  test('a meal of Vegetarian still counts as vegetarian', () => {
    expect(personNeeds({ name: 'Ana Test', rsvp: 'Yes', meal: 'Vegetarian' })[0].tags).toEqual(['Vegetarian']);
  });
});

test('the table list still names a dish she chose, as before', () => {
  expect(tableNeeds({ guests: [{ name: 'Ana Test', rsvp: 'Yes', meal: 'Shrimp pasta' }] })).toEqual([{ need: 'Shrimp pasta', names: ['Ana Test'] }]);
});
