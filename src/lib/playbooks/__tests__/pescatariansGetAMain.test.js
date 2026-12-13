// PESCATARIANS GET A MAIN (owner, 12/2/2026): "make sure the food list gets
// alternatives based on guest responses. Ex. Guest is pescatarian and food
// includes pescatarian dish."
//
// Before: Vegetarian and Vegan got the meatless main and came out of the meat
// count; Pescatarian was only a "not pesc." flag. A pescatarian at a cookout had
// no main and was still bought their share of ribs and chicken.
//
// Now, read from guest responses through dietCountsFor:
//   - the menu has a fish or seafood main → nothing added; they eat that dish;
//   - it does not → they join the meatless main's count when anyone else
//     needs it; alone, they get a fish main instead (owner decision, option B,
//     12/3/2026; pescatariansGetAFishMain.test.js);
//   - either way they come out of the MEAT protein count (not the fish one).
// Made-up names only.
import { playbookFoodPlan } from '../index';
import { localISO } from '../../dates';

const future = (() => { const d = new Date(); d.setDate(d.getDate() + 40); return localISO(d); })();
const rows = (meals) => meals.map((meal, i) => ({ id: `g${i}`, name: `Guest ${i}`, rsvp: 'Yes', meal }));
const ev = (type, extra) => ({ id: 'e', type, date: future, guestMode: 'count', guestCount: 20, guestEstimate: 20, ...extra });
const line = (plan, id) => (plan.list || []).find((x) => x.id === id);
const qty = (plan, id) => { const r = line(plan, id); return r ? r.qty : null; };

describe('a cookout with two pescatarian RSVPs and no fish on the menu', () => {
  const base = playbookFoodPlan(ev('Cookout', { guests: rows(['', '']) }));
  const pesc = playbookFoodPlan(ev('Cookout', { guests: rows(['Pescatarian', 'Pescatarian']) }));

  test('premise: the cookout menu has no fish or seafood main', () => {
    const fishy = (base.list || []).filter((i) => i.group === 'Food' && /\b(fish|salmon|catfish|whiting|shrimp|crab|seafood)\b/i.test(i.item));
    expect(fishy).toEqual([]);
  });

  test('they get a fish main for 2 guests, not the meatless main (option B, 12/3/2026)', () => {
    const fish = line(pesc, 'diet-fish');
    expect(fish).toBeTruthy();
    expect(fish.item).toMatch(/\(for 2 pescatarian guests\)$/);
    expect(line(pesc, 'diet-veg')).toBeUndefined();
  });

  test('the note names who it is for', () => {
    expect(line(pesc, 'diet-fish').note).toBe('So your pescatarian guests have a real main, not just sides.');
  });

  test('the meat is reduced: they are not bought ribs or chicken', () => {
    expect(qty(pesc, 'p_ribs')).toBeLessThan(qty(base, 'p_ribs'));
    expect(qty(pesc, 'p_chicken')).toBeLessThan(qty(base, 'p_chicken'));
  });

  test('sides keep the full count', () => {
    expect(qty(pesc, 'p_slaw')).toBe(qty(base, 'p_slaw'));
  });
});

describe('vegetarians and pescatarians together, with no fish', () => {
  const plan = playbookFoodPlan(ev('Cookout', { guests: rows(['Vegetarian', 'Pescatarian', 'Pescatarian']) }));

  test('one meatless main for all three', () => {
    expect(qty(plan, 'diet-veg')).toBe(3);
    expect(line(plan, 'diet-veg').item).toMatch(/\(for 3 vegetarian and pescatarian guests\)$/);
  });

  test('the note names both groups', () => {
    expect(line(plan, 'diet-veg').note).toBe('So your vegetarian and pescatarian guests have a real main, not just sides.');
  });

  test('any vegan guest keeps the main vegan, and the note names every group', () => {
    const v = playbookFoodPlan(ev('Cookout', { guests: rows(['Vegan', 'Pescatarian']) }));
    const veg = line(v, 'diet-veg');
    expect(veg.vegan).toBe(true);
    expect(veg.qty).toBe(2);
    expect(veg.note).toMatch(/^So your vegan and pescatarian guests have a real main, not just sides\. This one is vegan:/);
  });
});

describe('a menu that already has a seafood main (Low Country Boil: shrimp and sausage)', () => {
  const base = playbookFoodPlan(ev('Low Country Boil', { guests: rows(['', '']) }));
  const pesc = playbookFoodPlan(ev('Low Country Boil', { guests: rows(['Pescatarian', 'Pescatarian']) }));

  test('premise: the menu has shrimp and sausage', () => {
    expect(line(base, 'p_shrimp')).toBeTruthy();
    expect(line(base, 'p_sausage')).toBeTruthy();
  });

  test('nothing is added; they eat the shrimp', () => {
    expect(line(pesc, 'diet-veg')).toBeUndefined();
    expect(qty(pesc, 'p_shrimp')).toBe(qty(base, 'p_shrimp'));
  });

  test('the sausage is reduced', () => {
    expect(qty(pesc, 'p_sausage')).toBeLessThan(qty(base, 'p_sausage'));
  });

  test('vegetarians still get their main, and only they are counted in it', () => {
    const both = playbookFoodPlan(ev('Low Country Boil', { guests: rows(['Vegetarian', 'Pescatarian']) }));
    expect(qty(both, 'diet-veg')).toBe(1);
    expect(line(both, 'diet-veg').note).toBe('So your vegetarian/vegan guests have a real main, not just sides.');
  });
});

describe('the RSVP moves it; the host tally still wins', () => {
  test('a host count of Pescatarian 0 overrides the rows', () => {
    const plan = playbookFoodPlan(ev('Cookout', { guests: rows(['Pescatarian']), dietCounts: { Pescatarian: 0 } }));
    expect(line(plan, 'diet-veg')).toBeUndefined();
    expect(line(plan, 'diet-fish')).toBeUndefined();
  });

  test('a host count with no rows works in headcount mode', () => {
    const plan = playbookFoodPlan(ev('Cookout', { dietCounts: { Pescatarian: 4 } }));
    expect(line(plan, 'diet-fish').item).toMatch(/\(for 4 pescatarian guests\)$/);
  });

  test('no pescatarians is unchanged', () => {
    const a = playbookFoodPlan(ev('Cookout'));
    const b = playbookFoodPlan(ev('Cookout', { guests: rows(['', '']) }));
    expect(b.foodLow).toBe(a.foodLow);
    expect(b.foodHigh).toBe(a.foodHigh);
  });
});
