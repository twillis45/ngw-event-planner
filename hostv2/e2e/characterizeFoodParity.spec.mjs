// ─── CHARACTERIZATION: food behavior the parity rebuild must keep (docs/audits/2026-12-12c_FOOD_FUNCTIONALITY_INVENTORY.md) ─
// Written and run against origin/neu-trips BEFORE the rebuild; each test must pass there and still pass after.
// Selectors are the behavior's, not the rebuild's wording, so a deliberate copy change does not break them.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'food-char', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const bootFood = async (page, query, plan = PLAN) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new&shell=new' + query);
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
};
const openList = async (page) => {
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
};

test('F09 (?neu=1): an amount typed off the aim offers "Back to N", and one tap restores it', async ({ page }) => {
  await bootFood(page, '&neu=1');
  const sheet = await openList(page);
  await sheet.getByRole('button', { name: /^Open Chicken wings/ }).first().click();
  const item = page.locator('[data-shop-item-sheet]');
  const qty = item.locator('[data-qty-edit]');
  const before = (await qty.innerText()).trim();
  await qty.click();
  await item.locator('.ni-qty-edit input').fill('97');
  await item.locator('.ni-qty-edit input').press('Enter');
  await expect(item.locator('[data-qty-edit]')).toHaveText(/^97 /);
  const back = item.getByRole('button', { name: /^Back to / });
  await expect(back).toBeVisible();
  await back.click();
  await expect(item.locator('[data-qty-edit]')).toHaveText(before);
  await expect(item.getByRole('button', { name: /^Back to / })).toHaveCount(0);
});

test('F15 (?neu=1): a swap re-prices the line under its own name, and one tap goes back to the original', async ({ page }) => {
  await bootFood(page, '&neu=1');
  const sheet = await openList(page);
  await sheet.getByRole('button', { name: /^Open Chicken wings/ }).first().click();
  const item = page.locator('[data-shop-item-sheet]');
  const swaps = item.locator('[data-swaps]');
  await swaps.locator('summary').click();
  const chip = swaps.locator('.chips .chip').first();
  const swapName = (await chip.innerText()).replace(/ · .*$/, '').trim();
  await chip.click();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1).foodSwap || {});
  await expect.poll(async () => Object.values(await saved()).includes(swapName)).toBe(true);
  const back = swaps.getByRole('button', { name: /^back to /i });
  await expect(back).toHaveCount(1);
  await back.click();
  await expect.poll(async () => Object.keys(await saved()).length).toBe(0);
  await expect(swaps.getByRole('button', { name: /^back to /i })).toHaveCount(0);
});

// F41/F42: with how the food happens answered and menu calls open, the page names them, the menu step opens the choices
// sheet, and taking an answer there writes it to foodChoices (the sheet's own write).
test('F41 (?neu=1, phone): the menu step opens the open calls, and an answer taken there is saved', async ({ page }) => {
  test.skip((page.viewportSize() || {}).width > 600, 'phone page');
  const plan = { ...PLAN, id: 'menu-char', name: 'Cookout', type: 'The Cookout', foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything' } };
  await bootFood(page, '&neu=1', plan);
  const kit = page.locator('[data-parts-kit="food"]');
  const fold = kit.locator('[data-path-fold] button');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await expect(kit.locator('[data-step="menu"]')).toBeVisible();
  await expect(kit.locator('[data-step="menu"]')).toContainText(/\d to decide/);
  await kit.locator('[data-step="menu"]').click();
  const sheet = page.locator('.sheet[role="dialog"]').last();
  await expect(sheet).toBeVisible();
  const before = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1).foodChoices || {}).length);
  await sheet.getByText('Full bar + punch', { exact: false }).first().click();
  await expect.poll(() => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1).foodChoices || {}).length)).toBeGreaterThan(before);
});
