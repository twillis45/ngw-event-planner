// ─── THE LIST HAS CATEGORIES (owner, 12/12/2026: "Food list shouldn't be flat,
// we need categories"). Under ?neu=1 the shopping list went flat (rework 12/10).
// Each line is grouped by what it is, read from the fields the plan already
// carries: `group` (Food, Drinks, Dessert, Supplies), the engine's own protein
// reader for a main, and the diet main's own id. No per-item data is invented.
// Demo lines only.
import { describe, it, expect } from 'vitest';
import { shopCategoryOf, shopCategories } from '../src/shopCategories.js';
import { playbookFoodPlan } from '@app/lib/playbooks/index.js';

const line = (id, group, item, extra) => ({ id, group, item, ...extra });

describe('shopCategoryOf', () => {
  it('a protein is a main; the rest of the food is a side', () => {
    expect(shopCategoryOf(line('p_ribs', 'Food', 'Ribs (racks)'))).toBe('Mains');
    expect(shopCategoryOf(line('p_slaw', 'Food', 'Coleslaw ingredients'))).toBe('Sides');
  });
  it('the diet mains have their own category, its side with it', () => {
    expect(shopCategoryOf(line('diet-veg', 'Food', 'Stuffed peppers (for 2 vegetarian guests)', { dietDerived: true }))).toBe('Veg and pesc mains');
    expect(shopCategoryOf(line('diet-veg_side', 'Food', 'Grilled veg platter (for 2 vegetarian guests)', { dietDerived: true }))).toBe('Veg and pesc mains');
    expect(shopCategoryOf(line('diet-fish', 'Food', 'Fish fillets (for 1 pescatarian guest)', { dietDerived: true }))).toBe('Veg and pesc mains');
  });
  it('drinks, dessert and supplies keep their group', () => {
    expect(shopCategoryOf(line('p_ice', 'Drinks', 'Ice'))).toBe('Drinks');
    expect(shopCategoryOf(line('p_dessert', 'Dessert', 'Pound cake'))).toBe('Dessert');
    expect(shopCategoryOf(line('p_cups', 'Supplies', 'Cups'))).toBe('Supplies');
    expect(shopCategoryOf(line('x', undefined, 'Mystery'))).toBe('Other');
  });
});

describe('shopCategories', () => {
  it('a cookout with vegetarians: every line lands once, in the fixed order', () => {
    const plan = playbookFoodPlan({ id: 'e', type: 'Cookout', date: '2027-03-01', guestMode: 'count', guestCount: 20, dietCounts: { Vegetarian: 2 } });
    const cats = shopCategories(plan.list);
    expect(cats.map((c) => c.name)).toEqual(['Mains', 'Veg and pesc mains', 'Sides', 'Drinks', 'Dessert', 'Supplies']);
    expect(cats.reduce((n, c) => n + c.items.length, 0)).toBe(plan.list.length);
    expect(cats[0].items.map((i) => i.id)).toContain('p_ribs');
    expect(cats[1].items.map((i) => i.id)).toEqual(['diet-veg', 'diet-veg_side']);
  });
  it('an empty category is left out, and a group outside the map comes last', () => {
    const cats = shopCategories([line('a', 'Kids', 'Juice boxes'), line('b', 'Drinks', 'Ice')]);
    expect(cats.map((c) => c.name)).toEqual(['Drinks', 'Kids']);
  });
});
