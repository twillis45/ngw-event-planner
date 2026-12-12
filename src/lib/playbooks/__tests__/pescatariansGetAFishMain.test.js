// ─── PESCATARIANS GET A FISH MAIN WHEN THEY'RE THE ONLY ONES (owner, 12/3/2026)
//
// Owner decision, option B (12/3/2026, about 5:47 PM EST):
//   - when the only guests the menu doesn't cover are pescatarians (no one else
//     needs the meatless main), add a FISH main sized to the pescatarian count
//     instead of putting them on the meatless main;
//   - when vegetarian or vegan guests also need the meatless main, pescatarians
//     keep joining it (one added dish, never two);
//   - a menu that already has fish or seafood adds nothing, as before.
//
// The fish main's amount, price band and sources are the Fish Fry playbook's
// researched fish row (p_fish), read from that row, never typed here.
// Made-up names only.
import { playbookFoodPlan } from '../index';
import fishFry from '../data/fishFry';
import { meatlessMainGuests, isShellfishLine, isFishLine, EXCLUDES } from '../../dietAlternatives';
import { foodShopItems } from '../../foodShopItems';
import { storeSearchTerm } from '../../knowledge/storeUnitMap';
import { itemHostVoice } from '../../itemHostVoice';
import { localISO } from '../../dates';

const future = (() => { const d = new Date(); d.setDate(d.getDate() + 40); return localISO(d); })();
const rows = (meals) => meals.map((meal, i) => ({ id: `g${i}`, name: `Guest ${i}`, rsvp: 'Yes', meal }));
const ev = (type, extra) => ({ id: 'e', type, date: future, guestMode: 'count', guestCount: 20, guestEstimate: 20, ...extra });
const line = (plan, id) => (plan.list || []).find((x) => x.id === id);
const qty = (plan, id) => { const r = line(plan, id); return r ? r.qty : null; };
const SRC = fishFry.purchases.find((p) => p.id === 'p_fish');

test('premise: the Fish Fry fish row is researched and cited', () => {
  expect(SRC.qtyPerGuest).toBe(0.5);
  expect(SRC.unit).toBe('lb');
  expect(SRC.unitCostRange).toEqual([3, 7]);
  expect(SRC.costProvenance.verificationStatus).toBe('cited');
});

describe('pescatarians only, and no fish on the menu (a cookout)', () => {
  const base = playbookFoodPlan(ev('Cookout', { guests: rows(['', '']) }));
  const pesc = playbookFoodPlan(ev('Cookout', { guests: rows(['Pescatarian', 'Pescatarian']) }));
  const fish = line(pesc, 'diet-fish');

  test('one fish main, sized to their count', () => {
    expect(fish).toBeTruthy();
    expect(fish.group).toBe('Food');
    expect(fish.dietDerived).toBe(true);
    expect(fish.qty).toBe(2 * SRC.qtyPerGuest);
    expect(fish.unit).toBe('lb');
    expect(fish.item).toMatch(/\(for 2 pescatarian guests\)$/);
    expect(isFishLine(fish.item)).toBe(true);
  });

  test('priced from the fish row\'s own band, with its sources', () => {
    expect(fish.perUnitLow).toBe(SRC.unitCostRange[0]);
    expect(fish.perUnitHigh).toBe(SRC.unitCostRange[1]);
    expect(fish.low).toBe(Math.round(fish.qty * SRC.unitCostRange[0]));
    expect(fish.high).toBe(Math.round(fish.qty * SRC.unitCostRange[1]));
    expect(fish.costProvenance).toEqual(SRC.costProvenance);
    expect(fish.provenance).toEqual(SRC.provenance);
  });

  test('no meatless main is added for them', () => {
    expect(line(pesc, 'diet-veg')).toBeUndefined();
  });

  test('the meat is taken out for them', () => {
    expect(qty(pesc, 'p_ribs')).toBeLessThan(qty(base, 'p_ribs'));
    expect(qty(pesc, 'p_chicken')).toBeLessThan(qty(base, 'p_chicken'));
  });

  test('the note says who it is for', () => {
    expect(fish.note).toMatch(/^So your pescatarian guests have a real main, not just sides\./);
    expect(itemHostVoice(fish, { guests: 20 }).diet).toBe(fish.note);
  });

  test('opened, its amount reads for them, not the whole party', () => {
    const v = itemHostVoice(fish, { guests: 20 });
    expect(v.head).toBe('½ lb a guest · 2 guests');
    expect(v.sum).toBe('½ lb × 2 guests = 1 lb');
  });

  test('the food total carries it', () => {
    expect(pesc.foodHigh).toBeGreaterThan(0);
  });

  test('a host count works in headcount mode', () => {
    const p = playbookFoodPlan(ev('Cookout', { dietCounts: { Pescatarian: 4 } }));
    expect(qty(p, 'diet-fish')).toBe(4 * SRC.qtyPerGuest);
    expect(line(p, 'diet-veg')).toBeUndefined();
  });
});

describe('pescatarians with vegetarians or vegans: the meatless main covers both', () => {
  test('with vegetarians', () => {
    const p = playbookFoodPlan(ev('Cookout', { guests: rows(['Vegetarian', 'Pescatarian', 'Pescatarian']) }));
    expect(qty(p, 'diet-veg')).toBe(3);
    expect(line(p, 'diet-fish')).toBeUndefined();
  });

  test('with vegans', () => {
    const p = playbookFoodPlan(ev('Cookout', { guests: rows(['Vegan', 'Pescatarian']) }));
    expect(qty(p, 'diet-veg')).toBe(2);
    expect(line(p, 'diet-veg').vegan).toBe(true);
    expect(line(p, 'diet-fish')).toBeUndefined();
  });
});

describe('fish already on the menu', () => {
  test.each(['Low Country Boil', 'Fish Fry'])('%s: nothing is added', (type) => {
    const p = playbookFoodPlan(ev(type, { guests: rows(['Pescatarian', 'Pescatarian']) }));
    expect(line(p, 'diet-fish')).toBeUndefined();
    expect(line(p, 'diet-veg')).toBeUndefined();
  });
});

describe('fish- and shellfish-allergic guests are never steered to the fish main', () => {
  const p = playbookFoodPlan(ev('Cookout', { dietCounts: { Pescatarian: 2, 'Fish allergy': 1, Shellfish: 1 } }));
  const fish = line(p, 'diet-fish');

  test('it is sized to the pescatarians alone', () => {
    expect(fish.qty).toBe(2 * SRC.qtyPerGuest);
    expect(fish.item).toMatch(/\(for 2 pescatarian guests\)$/);
  });

  test('it is fin fish, never shellfish', () => {
    expect(isShellfishLine(fish.item)).toBe(false);
    expect(EXCLUDES.Shellfish(fish.item)).toBe(false);
  });

  test('its note tells the host to keep it apart for the fish allergy', () => {
    expect(fish.note).toMatch(/A guest has a fish allergy: serve this apart and keep it off their plate\./);
  });

  test('the allergic guests eat the cookout mains, so no meatless main', () => {
    expect(line(p, 'diet-veg')).toBeUndefined();
  });

  test('a fish-allergic guest at a fish fry still gets the meatless main, and no fish main is added', () => {
    const ff = playbookFoodPlan(ev('Fish Fry', { dietCounts: { Pescatarian: 2, 'Fish allergy': 1 } }));
    expect(qty(ff, 'diet-veg')).toBe(1);
    expect(line(ff, 'diet-fish')).toBeUndefined();
  });
});

describe('the rule table', () => {
  test('pescatarians alone: a fish main, not the meatless main', () => {
    const r = meatlessMainGuests(['Pork ribs (racks)', 'Chicken'], { Pescatarian: 2 });
    expect(r.n).toBe(0);
    expect(r.fishN).toBe(2);
  });

  test('anyone else on the meatless main: pescatarians join it (one added dish)', () => {
    const r = meatlessMainGuests(['Pork ribs (racks)'], { Pescatarian: 2, Halal: 1 });
    expect(r.byTag).toEqual({ Pescatarian: 2, Halal: 1 });
    expect(r.fishN).toBe(0);
  });

  test('a fish main on the list: nothing for them', () => {
    const r = meatlessMainGuests(['Catfish fillets', 'Chicken'], { Pescatarian: 2 });
    expect(r.n).toBe(0);
    expect(r.fishN).toBe(0);
  });
});

describe('the shopping list and food list show it', () => {
  const event = ev('Cookout', { guests: rows(['Pescatarian', 'Pescatarian']) });
  const plan = playbookFoodPlan(event);

  test('the shopping list has it with a quantity and a price band', () => {
    const shop = foodShopItems(plan, event).find((s) => /fish/i.test(s.name));
    expect(shop).toBeTruthy();
    expect(shop.qty).toBe(2 * SRC.qtyPerGuest);
    expect(shop.unit).toBe('lb');
    expect(shop.costLow).toBeGreaterThan(0);
    expect(shop.costHigh).toBeGreaterThan(shop.costLow);
  });

  test('the store lookup has a term for it', () => {
    expect(storeSearchTerm(line(plan, 'diet-fish'))).toBe('catfish fillets');
  });
});
