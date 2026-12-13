// shopCategories — the shopping list's categories (owner, 12/12/2026: "Food
// list shouldn't be flat, we need categories"). PURE.
//
// Read from what each plan line already carries, never from per-item data
// made up here: `group` (the plan's Food, Drinks, Dessert, Supplies), the
// engine's own protein reader (isProteinLine, the one that sizes the mains)
// to tell a main from a side, and the diet mains' own `dietDerived` mark
// (diet-veg, its side, diet-fish). A diet SWAP (a gluten-free bun) is a
// stand-in for a regular line, so it sits where that line would.
import { isProteinLine } from '@app/lib/dietAlternatives';

export const SHOP_CATEGORY_ORDER = Object.freeze(['Mains', 'Veg and pesc mains', 'Sides', 'Drinks', 'Dessert', 'Supplies']);

/** The category a plan line is shopped under. */
export function shopCategoryOf(it) {
  if (!it) return 'Other';
  if (it.dietDerived && !it.dietSwap) return 'Veg and pesc mains';
  const g = it.group || 'Other';
  if (g === 'Food') return isProteinLine(it.item || it.short || '') ? 'Mains' : 'Sides';
  return g;
}

/** The lines in categories, in SHOP_CATEGORY_ORDER, then any other group in
 *  the order it first appears; empty categories are left out. Each line keeps
 *  its order within its category. */
export function shopCategories(items) {
  const by = new Map();
  for (const it of Array.isArray(items) ? items : []) {
    const c = shopCategoryOf(it);
    if (!by.has(c)) by.set(c, []);
    by.get(c).push(it);
  }
  const names = [...SHOP_CATEGORY_ORDER.filter((c) => by.has(c)), ...[...by.keys()].filter((c) => !SHOP_CATEGORY_ORDER.includes(c))];
  return names.map((name) => ({ name, items: by.get(name) }));
}
