// EVERY PATH THAT SAYS A GUEST IS VEG, VEGAN OR PESC ADDS THE DISH
// (owner, 12/12/2026): "App should be adding veg and pesc dishes when the app
// says what type for guests."
//
// Four doors carry a meal type into the food plan:
//   (a) a guest row's meal (and a plus-one's), typed by the host;
//   (b) the host's own count (dietCounts, the diet steppers);
//   (c) the Dietary DECISION answer ("Vegetarian" ticked). An answer says a
//       need exists, never how many: OWNER RULING (12/12/2026) the app asks
//       "How many?" and, once answered, adds the dish. It never invents a
//       count, so an unanswered tick adds nothing and is listed to ask;
//   (d) an RSVP reply (the server row), merged onto the guest list.
// One shared meatless main when it covers both; the fish main for
// pescatarians alone when the menu has none; never added twice; the list
// line says who it is for ("for 3 vegetarian guests").
// Also: a meal named "Fish" is a dish she chose, not a fish allergy.
// Made-up names only.
import { playbookFoodPlan, dietaryCountsToAsk } from '../index';
import { guestDietCounts } from '../../dietRows';
import { mergeGuestReplies, replyFromServerRow } from '../../guestMerge';
import { localISO } from '../../dates';

const future = (() => { const d = new Date(); d.setDate(d.getDate() + 40); return localISO(d); })();
const ev = (type, extra) => ({ id: 'e', type, date: future, guestMode: 'count', guestCount: 20, guestEstimate: 20, ...extra });
const line = (plan, id) => (plan.list || []).find((x) => x.id === id);
const dietLines = (plan) => (plan.list || []).filter((x) => x.id === 'diet-veg' || x.id === 'diet-fish');

describe('(a) guest rows', () => {
  test('a vegetarian and her vegan plus-one share one meatless main for 2', () => {
    const plan = playbookFoodPlan(ev('Cookout', { guests: [{ id: 'g1', name: 'Ana', rsvp: 'Yes', meal: 'Vegetarian', plusOne: 'Bo', plusOneMeal: 'Vegan' }] }));
    expect(line(plan, 'diet-veg').qty).toBe(2);
    expect(line(plan, 'diet-veg').item).toMatch(/\(for 2 vegan and vegetarian guests\)$/);
    expect(line(plan, 'diet-fish')).toBeUndefined();
  });
});

describe('(b) the host count', () => {
  test('3 vegetarians: the main says "for 3 vegetarian guests"', () => {
    const plan = playbookFoodPlan(ev('Cookout', { dietCounts: { Vegetarian: 3 } }));
    expect(line(plan, 'diet-veg').qty).toBe(3);
    expect(line(plan, 'diet-veg').item).toMatch(/\(for 3 vegetarian guests\)$/);
  });
  test('1 pescatarian at a cookout gets the fish main, said of her', () => {
    const plan = playbookFoodPlan(ev('Cookout', { dietCounts: { Pescatarian: 1 } }));
    expect(line(plan, 'diet-fish').item).toMatch(/\(for 1 pescatarian guest\)$/);
    expect(line(plan, 'diet-veg')).toBeUndefined();
  });
  test('the host count and the same guest on the list are not added twice', () => {
    const plan = playbookFoodPlan(ev('Cookout', {
      dietCounts: { Vegetarian: 1 },
      guests: [{ id: 'g1', name: 'Ana', rsvp: 'Yes', meal: 'Vegetarian' }],
    }));
    expect(dietLines(plan).filter((l) => l.id === 'diet-veg')).toHaveLength(1);
    expect(line(plan, 'diet-veg').qty).toBe(1);
  });
});

describe('(c) the Dietary decision answer', () => {
  const ticked = ev('Dinner Party', { foodChoices: { dietary: ['Vegetarian', 'Pescatarian', 'Nut allergy'] } });

  test('a tick with no count adds no dish (it never invents a count)', () => {
    expect(line(playbookFoodPlan(ticked), 'diet-veg')).toBeUndefined();
    expect(line(playbookFoodPlan(ticked), 'diet-fish')).toBeUndefined();
  });
  test('it asks "How many?" for each meal type ticked without a count, never an allergy', () => {
    expect(dietaryCountsToAsk(ticked)).toEqual(['Vegetarian', 'Pescatarian']);
  });
  test('once answered (the count), the dish is added and the ask closes', () => {
    const answered = { ...ticked, dietCounts: { Vegetarian: 2 } };
    expect(line(playbookFoodPlan(answered), 'diet-veg').qty).toBe(2);
    expect(dietaryCountsToAsk(answered)).toEqual(['Pescatarian']);
  });
  test('a guest on the list already says how many: no ask', () => {
    const fromList = { ...ticked, guests: [{ id: 'g1', name: 'Ana', rsvp: 'Yes', meal: 'Vegetarian' }] };
    expect(dietaryCountsToAsk(fromList)).toEqual(['Pescatarian']);
  });
  test('a host answer of 0 is an answer', () => {
    expect(dietaryCountsToAsk({ ...ticked, dietCounts: { Vegetarian: 0, Pescatarian: 0 } })).toEqual([]);
  });
});

describe('(d) an RSVP reply reaches the guest row before the food plan', () => {
  test('a new replier and her plus-one: the meatless main for 2', () => {
    const reply = replyFromServerRow({ guest_name: 'Cara Doe', rsvp: 'Yes', meal: 'Vegetarian', plus_one: 'Dee', plus_one_meal: 'Vegetarian', idempotency_key: 'k1' });
    const { guests } = mergeGuestReplies([], [reply]);
    const plan = playbookFoodPlan(ev('Cookout', { guestMode: 'roster', guests }));
    expect(line(plan, 'diet-veg').qty).toBe(2);
  });
  test('a reply onto a row the host had: the pescatarian gets the fish main', () => {
    const reply = replyFromServerRow({ guest_name: 'Eli Roe', rsvp: 'Yes', meal: 'Pescatarian', idempotency_key: 'k2' });
    const { guests } = mergeGuestReplies([{ id: 'g1', name: 'Eli Roe', rsvp: '', meal: '—' }], [reply]);
    const plan = playbookFoodPlan(ev('Cookout', { guestMode: 'roster', guests }));
    expect(line(plan, 'diet-fish').qty).toBeGreaterThan(0);
  });
});

describe('a meal named "Fish" is a dish, not an allergy', () => {
  test('it counts no fish allergy', () => {
    expect(guestDietCounts({ guests: [{ name: 'Fay', rsvp: 'Yes', meal: 'Fish' }] })['Fish allergy']).toBeUndefined();
  });
  test('the allergen chip "Fish" still is one', () => {
    expect(guestDietCounts({ guests: [{ name: 'Fay', rsvp: 'Yes', allergens: ['Fish'] }] })['Fish allergy']).toBe(1);
  });
  test('the fish fry flags no line for a guest who chose the fish', () => {
    const plan = playbookFoodPlan(ev('Fish Fry', { guests: [{ id: 'g1', name: 'Fay', rsvp: 'Yes', meal: 'Fish' }] }));
    expect((plan.list || []).filter((l) => (l.dietFlags || []).length)).toEqual([]);
  });
});
