// ─── W4 · NOTE DIETARY NEEDS, W9 · SHOP THE LIST: the step's sentence under its title (canvas W4, W9, ?neu=1) ────
// The next step says what is true now, from the page's own counts: what is noted and who has not said, or how much
// is bought and what is left. Pure; the phone food page draws what this returns.
import { describe, it, expect } from 'vitest';
import { foodStepWhy, boughtMoney } from '../../src/lib/foodStepWhy.js';

const list = (...xs) => xs.map(([item, high, got], i) => ({ id: 'x' + i, item, low: high - 5, high, got: !!got }));

describe('foodStepWhy', () => {
  it('diet: what is noted so far and who has not said', () => {
    expect(foodStepWhy('diet', { dietLine: '1 nut allergy', mealsOpen: 3 })).toBe('1 nut allergy so far; 3 guests haven’t picked a meal.');
    expect(foodStepWhy('diet', { dietLine: '1 nut allergy', mealsOpen: 0 })).toBe('1 nut allergy so far.');
    // W4 (canvas): "1 nut allergy so far; 3 haven't said."
    expect(foodStepWhy('diet', { dietLine: '1 nut allergy', dietSilent: 3 })).toBe('1 nut allergy so far; 3 haven’t said.');
    expect(foodStepWhy('diet', { dietLine: '1 nut allergy', dietSilent: 1 })).toBe('1 nut allergy so far; 1 hasn’t said.');
    expect(foodStepWhy('diet', { dietLine: '', dietSilent: 2, mealsOpen: 2 })).toBe('2 haven’t said; 2 guests haven’t picked a meal.');
    expect(foodStepWhy('diet', { dietLine: '', mealsOpen: 0 })).toBe('Nothing noted yet.');
  });
  it('shopping: the count, then what is left by name when three or fewer remain', () => {
    const items = list(['Ribs', 90, 0], ['Chicken', 40, 0], ['Burger patties', 30, 0], ['Chips', 5, 1]);
    expect(foodStepWhy('bought', { lines: 4, bought: 1 }, items)).toBe('1 of 4 bought. Ribs, Chicken and Burger patties are left.');
  });
  it('shopping: with more than three left, names the biggest three', () => {
    const items = list(['Ribs', 90, 0], ['Chicken', 40, 0], ['Burger patties', 30, 0], ['Chips', 5, 0], ['Napkins', 3, 0]);
    expect(foodStepWhy('list', { lines: 5, bought: 0 }, items)).toBe('0 of 5 bought. Biggest to buy: Ribs, Chicken and Burger patties.');
  });
  it('bring: how to read the dish tokens', () => {
    expect(foodStepWhy('bring', {})).toBe('Raised: someone’s bringing it. Sunken: no one yet.');
  });
  it('says nothing for a step it has nothing true to add to', () => {
    expect(foodStepWhy('menu', { lines: 4, bought: 1 })).toBeNull();
    expect(foodStepWhy('list', { lines: 0, bought: 0 })).toBeNull();
  });
});

describe('boughtMoney (W9: "$310.30 paid / about $60 still estimated")', () => {
  const items = [
    { item: 'Ribs', low: 40, high: 80, got: true, locked: 64.65, real: true },
    { item: 'Buns', low: 10, high: 20, got: true },
    { item: 'Slaw', low: 10, high: 30, got: false },
    { item: 'Chips', low: 4, high: 6, got: false, locked: 5.5 },
    { item: 'Napkins', low: 3, high: 5, got: false, skipped: true },
  ];
  it('paid is a bought line at her own figure; every other line is still estimated, at its entered price or the middle of its range', () => {
    expect(boughtMoney(items)).toEqual({ paid: 64.65, left: 40.5 });
  });
  it('is null when no line has a price at all', () => {
    expect(boughtMoney([{ item: 'A', got: false }])).toBeNull();
    expect(boughtMoney([])).toBeNull();
  });
});
