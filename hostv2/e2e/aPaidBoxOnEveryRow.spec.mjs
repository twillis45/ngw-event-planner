// "Build shopping" (owner, 12/28/2026; owner/SHOP-proposed.png): a Paid box on every row she buys, the estimate under it; an amount
// there is the same paid edit as the opened item; no row moves while she types; the price button says "See prices at a store near you" and
// opens today's store picker. Its own viewports, 360 to 1440, dark and light.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'paid-rows', name: 'Sunday brunch', type: 'Brunch', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300 };
const SHOTS = process.env.SHOP_SHOTS;

const boot = async (page, vp, theme) => {
  await page.setViewportSize({ width: vp[0], height: vp[1] });
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);

for (const vp of [[360, 740], [390, 844], [820, 1180], [1180, 820], [1440, 900]]) {
  for (const theme of ['light', 'dark']) {
    test(`a Paid box on the row marks it bought, and nothing jumps · ${vp[0]} ${theme}`, async ({ page }) => {
      const list = await boot(page, vp, theme);
      const boxes = list.locator('[data-row-paid]');
      const rows = list.locator('.frow.food-row:not(.skipped)');
      await expect(boxes.first()).toBeVisible();
      const ids = await boxes.evaluateAll((els) => els.map((e) => e.getAttribute('data-row-paid')));
      expect(ids.length).toBeGreaterThan(5);
      await expect(list.locator(`[data-paid-row="${ids[0]}"] .f-price-s`)).toHaveText(/^about \$[\d,]+$/);
      const box = list.locator(`[data-row-paid="${ids[0]}"]`);
      const size = await box.boundingBox();
      expect(size.height).toBeGreaterThanOrEqual(44);
      await box.click();
      const order = await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-food-row')));
      const at = (await box.boundingBox()).y;
      await page.keyboard.type('18.50');
      await expect.poll(async () => (await saved(page)).foodGot?.[ids[0]]).toBe(true);
      expect((await saved(page)).foodLocked[ids[0]]).toBe(18.5);
      await expect(box).toBeFocused();
      await expect(list.locator(`[data-paid-row="${ids[0]}"] .f-price-s`)).toHaveText('you paid');
      expect(await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-food-row'))), 'no row moves under her').toEqual(order);
      expect(Math.abs((await box.boundingBox()).y - at), 'the box stays where her finger is').toBeLessThanOrEqual(2);
      // On to the next box: still no move.
      await list.locator(`[data-row-paid="${ids[1]}"]`).click();
      await page.keyboard.type('4');
      await expect.poll(async () => (await saved(page)).foodGot?.[ids[1]]).toBe(true);
      expect(await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-food-row')))).toEqual(order);
      await expect(page.locator('[data-shop-bar] .ft-a')).toHaveText(/^\$22\.50 paid · about \$[\d,]+ still estimated$/);
      const sideways = await list.evaluate((e) => e.scrollWidth - e.clientWidth);
      expect(sideways).toBeLessThanOrEqual(0);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/rows-${vp[0]}-${theme}.png` });
    });
  }
}

test('the price button says See prices at a store near you and opens the store picker', async ({ page }) => {
  const list = await boot(page, [360, 740], 'light');
  const btn = list.locator('[data-price-change]');
  await expect(btn).toContainText('See prices at a store near you');
  await expect(btn).toContainText('Kroger, Harris Teeter and more. We show the product and price we find for each item.');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/button-360.png` });
  await btn.click();
  await expect(page.locator('.sheet[role="dialog"]').last()).toContainText('A store near you');
});
