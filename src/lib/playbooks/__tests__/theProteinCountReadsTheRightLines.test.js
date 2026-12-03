// ─── THE PROTEIN COUNT READS THE RIGHT LINES (owner OK, 12/2/2026) ───────────
// Found while specifying diet alternatives (artifact WBsfHEE6FC9YhhczVXQ942):
//   1. "Burger + hot dog buns / bread" matched the protein pattern on
//      "burger", so every vegetarian or pescatarian took buns off the list,
//      though they eat a burger too (the cookout's meatless main is a
//      portobello burger).
//   2. "Hot dogs" never matched it, so they never shrank for those guests.
//   3. Burger patties and hot dogs carried no "not pesc." / "not veg" flag.
// Made-up names only.
import { playbookFoodPlan, itemDietaryFlags } from '../index';
import { localISO } from '../../dates';

const future = (() => { const d = new Date(); d.setDate(d.getDate() + 40); return localISO(d); })();
const rows = (meals) => meals.map((meal, i) => ({ id: `g${i}`, name: `Guest ${i}`, rsvp: 'Yes', meal }));
const ev = (meals) => ({ id: 'e', type: 'Cookout', date: future, guestMode: 'count', guestCount: 20, guestEstimate: 20, foodChoices: { sourcing: 'We cook it ourselves' }, guests: rows(meals) });
const qty = (plan, id) => ((plan.list || []).find((x) => x.id === id) || {}).qty;

const base = playbookFoodPlan(ev(['', '', '', '']));
const veg = playbookFoodPlan(ev(['Vegetarian', 'Vegetarian', 'Pescatarian', 'Pescatarian']));

test('premise: the cookout has buns, burger patties and hot dogs', () => {
  for (const id of ['p_buns', 'p_burgers_dogs', 'p_burgers_dogs_hotdogs']) expect(qty(base, id)).toBeGreaterThan(0);
});

test('buns keep the full count: vegetarians and pescatarians eat a burger too', () => {
  expect(qty(veg, 'p_buns')).toBe(qty(base, 'p_buns'));
});

test('hot dogs shrink like the other meat', () => {
  expect(qty(veg, 'p_burgers_dogs_hotdogs')).toBeLessThan(qty(base, 'p_burgers_dogs_hotdogs'));
});

test('burger patties still shrink', () => {
  expect(qty(veg, 'p_burgers_dogs')).toBeLessThan(qty(base, 'p_burgers_dogs'));
});

describe('meat lines are flagged for the diets that skip them', () => {
  for (const name of ['Burger patties', 'Hot dogs']) {
    test(`${name}: not pesc., not veg, not vegan`, () => {
      expect(itemDietaryFlags(name, ['Pescatarian', 'Vegetarian', 'Vegan']).sort()).toEqual(['not pesc.', 'not veg', 'not vegan']);
    });
  }
  for (const name of ['Grilled portobello burgers', 'Veggie burgers', 'Plant-based patties', 'Black bean burgers', 'Burger + hot dog buns / bread']) {
    test(`${name} is not flagged as meat`, () => {
      expect(itemDietaryFlags(name, ['Pescatarian', 'Vegetarian'])).toEqual([]);
    });
  }
});
