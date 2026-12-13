// ─── EVERY REPLIED DIET HAS A PLATE: THE MATRIX (owner OK, 12/2/2026) ────────
// Every playbook × every diet a guest can reply with. Two guests reply with
// the diet; the host is cooking. Each case asserts the rule in
// lib/dietAlternatives.js through the food plan's own output:
//   mains    a main they can eat is on the list, or the meatless main counts them
//   staples  a bread/bun line has a gluten-free stand-in
//   dessert  when every dessert names the allergen, a stand-in is added
//   drinks   when every drink is alcohol, a non-alcoholic one is added
// Plans with no grocery food (caterer-only) have nothing to assert.
import { playbookFoodPlan, ALL_PLAYBOOKS } from '../index';
import { isProteinLine, isGlutenStaple, EXCLUDES, _test } from '../../dietAlternatives';
import { localISO } from '../../dates';

const date = (() => { const d = new Date(); d.setDate(d.getDate() + 40); return localISO(d); })();
const N = 2;
const plan = (type, dietCounts) => playbookFoodPlan({
  id: 'e', type, date, guestMode: 'count', guestCount: 20, guestEstimate: 20,
  foodChoices: { sourcing: 'We cook it ourselves' }, dietCounts,
});
const live = (p) => (p.list || []).filter((i) => !i.skipped);
const mainsOf = (p) => live(p).filter((i) => i.group === 'Food' && !i.dietDerived && !i.dietSwap && isProteinLine(i.item));
const meatless = (p) => live(p).find((i) => i.id === 'diet-veg');
const catered = (p) => live(p).some((i) => /^Catering/.test(i.item)) || !live(p).some((i) => i.group === 'Food');

const MAIN_DIETS = ['Vegetarian', 'Vegan', 'Pescatarian', 'Halal', 'Kosher', 'Shellfish', 'Fish allergy'];
const DESSERT_DIETS = [['Gluten-free', _test.GLUTEN], ['Dairy-free', _test.DAIRY], ['Egg allergy', _test.EGG], ['Nut allergy', /\b(peanuts?|almonds?|pecans?|walnuts?|cashews?|pistachios?|hazelnuts?|praline|nuts?)\b/i]];

const types = ALL_PLAYBOOKS.map((pb) => pb.type);

test('premise: the matrix covers every playbook', () => {
  expect(types.length).toBeGreaterThanOrEqual(47);
});

describe.each(types)('%s', (type) => {
  const base = plan(type, {});
  if (catered(base)) {
    test('caterer-only or no grocery food: the caterer covers diets', () => {
      expect(catered(base)).toBe(true);
    });
    return;
  }

  test.each(MAIN_DIETS)('%s: has a main', (diet) => {
    const p = plan(type, { [diet]: N });
    const mains = mainsOf(p);
    const safe = mains.filter((m) => !EXCLUDES[diet](m.item));
    const veg = meatless(p);
    const alwaysJoin = diet === 'Vegetarian' || diet === 'Vegan';
    if (alwaysJoin) {
      expect(veg && veg.qty).toBe(N);
    } else if (mains.length && !safe.length && diet === 'Pescatarian') {
      // Pescatarians alone: a fish main sized to them, not the meatless main
      // (owner decision, option B, 12/3/2026).
      const fish = live(p).find((i) => i.id === 'diet-fish');
      expect(fish && fish.qty).toBeGreaterThan(0);
      expect(fish.item).toMatch(new RegExp(`\\(for ${N} pescatarian guests\\)$`));
      expect(veg).toBeUndefined();
    } else if (mains.length && !safe.length) {
      // Every main is off-limits: they join the meatless main.
      expect(veg && veg.qty).toBe(N);
    } else {
      // A main they can eat is on the list (or there is no main to replace).
      expect(veg).toBeUndefined();
      expect(live(p).find((i) => i.id === 'diet-fish')).toBeUndefined();
    }
  });

  test('Gluten-free: every bun, roll or bread staple has a stand-in', () => {
    const p = plan(type, { 'Gluten-free': N });
    const staples = live(p).filter((i) => i.group === 'Food' && !i.dietSwap && !i.dietDerived && isGlutenStaple(i.item));
    const swaps = live(p).filter((i) => i.dietSwap && i.dietSwap.tag === 'Gluten-free' && i.id !== 'diet-dessert');
    for (const s of staples) expect(swaps.map((w) => w.dietSwap.standsInFor)).toContain(s.id);
  });

  test.each(DESSERT_DIETS)('%s: a dessert they can eat', (diet, has) => {
    const p = plan(type, { [diet]: N });
    const desserts = live(p).filter((i) => (i.group === 'Dessert' || i.group === 'Food') && !i.dietSwap && _test.DESSERT.test(i.item));
    if (!desserts.length) return;                       // no dessert on this menu to stand in for
    const allHave = desserts.every((d) => has.test(d.item));
    const added = live(p).find((i) => i.id === 'diet-dessert');
    if (allHave) expect(added && added.qty).toBeGreaterThan(0);
    else expect(added).toBeUndefined();
  });

  test('Alcohol-free: something to drink', () => {
    const p = plan(type, { 'Alcohol-free': N });
    const drinks = live(p).filter((i) => i.group === 'Drinks' && !/^ice\b/i.test(i.item) && !i.dietSwap);
    if (!drinks.length) return;
    const allAlcohol = drinks.every((d) => _test.ALCOHOL.test(d.item) && !_test.NON_ALCOHOLIC.test(d.item));
    const added = live(p).find((i) => i.id === 'diet-na-drink');
    if (allAlcohol) expect(added && added.qty).toBeGreaterThan(0);
    else expect(added).toBeUndefined();
  });
});
