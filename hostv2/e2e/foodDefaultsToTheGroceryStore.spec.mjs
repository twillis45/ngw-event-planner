// FOOD DEFAULTS TO THE GROCERY STORE (owner ruling, 12/5/2026: "Default food
// source should be grocery store not butcher"). A plan with no sourcing pick
// shows the grocery store as its pick and offers no butcher store run; a host
// who picked butcher keeps it. The engine side is held by
// src/lib/__tests__/foodDefaultsToTheGroceryStore.test.js; this proves the
// runtime UI reads it.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const PLAN = { id: 'grocery-default', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const boot = async (page, [w, h], extra = {}) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...PLAN, ...extra });
  await page.goto('?elegant=1&parts=new&shell=new');
  await settled(page);
  await openSectionByName(page, nameRe(PART_NAME.food), { settle: 700 });
};

const storeRows = async (page) => {
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  const sheet = page.locator('.sheet[role="dialog"]').last();
  await sheet.locator('[data-store-pick] .store-line').click();
  const menu = sheet.locator('.store-menu[role="menu"]');
  await expect(menu).toBeVisible();
  return (await menu.locator('[role="menuitemradio"]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
};

for (const vp of [[390, 844], [1194, 834]]) {
  test.describe(`${vp[0]}`, () => {
    test('no pick yet: "How it’s sourced" is the grocery store, as our pick', async ({ page }) => {
      await boot(page, vp);
      const row = page.locator('[data-parts-kit="food"] [data-row]', { hasText: 'How it’s sourced' }).first();
      await expect(row).toContainText('Grocery · one-stop');
      await expect(row).toContainText('Our pick');
      await expect(row).not.toContainText(/butcher|day-before/i);
    });

    test('no pick yet: one grocery run, so no store picker and no butcher anywhere on the list', async ({ page }) => {
      // Every Watch Party line's first store is now the grocery store, so the
      // list has one store and the "All stores ⌄" picker (shown for 2+ stores)
      // is not drawn. On main the wings led with "Butcher" and the picker
      // offered a butcher run.
      await boot(page, vp);
      await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      await expect(sheet.locator('[data-food-section="list"]')).toBeVisible();
      await expect(sheet.locator('[data-store-pick]')).toHaveCount(0);
      await expect(sheet).not.toContainText(/butcher/i);
    });

    test('a host who picked butcher keeps the butcher run', async ({ page }) => {
      await boot(page, vp, { sourcing: 'butcher' });
      const rows = await storeRows(page);
      expect(rows.some((t) => /^Butcher\b/.test(t))).toBe(true);
    });
  });
}
