// ─── THE NEW SHELL AND THE PART PAGES ARE THE DEFAULT (owner, 12/1/2026) ─────
// "Go with recommendations": with no flag in the address, everyone gets the
// new shell (the phone's four tabs, the iPad's sidebar) and the plan parts open
// as their pages. For one release ?shell=old and ?parts=old keep the views they
// replaced, as ?guests=old kept the old Guests sheet. ?shell=new and ?parts=new
// still read as new, so a link from before the flip lands where it always did.
// Phone 390x844 and iPad 1194x834. Made-up plan; no real names.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = {
  id: 'cust-flip', name: 'Book club dinner', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(20),
  startTime: '18:00', venueKind: 'home', guestMode: 'count', guestEstimate: 8, guestCountSource: 'host',
  totalBudget: 600, guests: [], vendors: [], budget: [], timeline: [],
};

const boot = async (page, w, h, q) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(q);
  await settled(page);
};
// Budget's door, wherever the shell keeps it: Your plan's row on the
// phone's new shell, the side list on the iPad's, the section list otherwise.
const openMoney = async (page) => {
  const tab = page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.count() && await tab.isVisible()) {
    await tab.click();
    await page.locator('[data-your-plan] [data-yp-section="budget"]').click();
    return;
  }
  const side = page.locator('[data-shell-side] [data-side-section="budget"]');
  if (await side.count() && await side.isVisible()) { await side.click(); return; }
  await openSectionByName(page, PART_NAME.budget, { settle: 700 });
};

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`no flag: the new shell and the part pages (${w})`, async ({ page }) => {
    await boot(page, w, h, '?elegant=1');
    if (w === 390) {
      await expect(page.locator('[data-shell-tabs]')).toBeVisible();
      await expect(page.locator('[data-shell-tabs]').getByRole('button')).toHaveText(['Next step', 'Your plan', 'The Day', 'After']);
      await expect(page.locator('[data-tt-bar]')).toHaveCount(0);
    } else {
      await expect(page.locator('[data-shell-side]')).toBeVisible();
    }
    await openMoney(page);
    await expect(page.locator('[data-parts-kit="money"]')).toBeVisible({ timeout: 8000 });
  });

  test(`?shell=old&parts=old: the views they replaced (${w})`, async ({ page }) => {
    await boot(page, w, h, '?elegant=1&shell=old&parts=old');
    await expect(page.locator('[data-shell-tabs]')).toHaveCount(0);
    await expect(page.locator('[data-shell-side]')).toHaveCount(0);
    if (w === 390) await expect(page.locator('[data-tt-bar]')).toBeVisible();
    await openMoney(page);
    await expect(page.locator('#sheet-title')).toHaveText('Budget', { timeout: 8000 });
    await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
  });

  test(`each fallback stands alone: ?shell=old keeps the part pages, ?parts=old keeps the new shell (${w})`, async ({ page }) => {
    await boot(page, w, h, '?elegant=1&shell=old');
    await expect(page.locator('[data-shell-tabs]')).toHaveCount(0);
    await expect(page.locator('[data-shell-side]')).toHaveCount(0);
    await openMoney(page);
    await expect(page.locator('[data-parts-kit="money"]')).toBeVisible({ timeout: 8000 });
    await page.goto('?elegant=1&parts=old');
    await settled(page);
    await expect(page.locator(w === 390 ? '[data-shell-tabs]' : '[data-shell-side]')).toBeVisible();
    await openMoney(page);
    await expect(page.locator('#sheet-title')).toHaveText('Budget', { timeout: 8000 });
    await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
  });

  test(`a link from before the flip still lands on the new views (${w})`, async ({ page }) => {
    await boot(page, w, h, '?elegant=1&shell=new&parts=new');
    await expect(page.locator(w === 390 ? '[data-shell-tabs]' : '[data-shell-side]')).toBeVisible();
    await openMoney(page);
    await expect(page.locator('[data-parts-kit="money"]')).toBeVisible({ timeout: 8000 });
  });
}
