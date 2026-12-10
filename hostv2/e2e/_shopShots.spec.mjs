// Env-guarded render tool (SHOP_SHOTS=dir): 390px, 2x, the shopping list, flag on and off, light and dark. Not a test.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const DIR = process.env.SHOP_SHOTS;
test.skip(!DIR, 'render tool');
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

const PLAN = { id: 'shop-shots', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707', sourcing: 'butcher' };

const boot = async (page, theme, flag) => {
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [PLAN, theme]);
  await page.goto('?elegant=1&parts=new&shell=new' + (flag ? '&neu=1' : ''));
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]').last();
};
const pickBiggest = async (sheet) => {
  await sheet.locator('[data-store-pick] .store-line').click();
  const rows = sheet.locator('.store-menu [role="menuitemradio"]');
  let best = { i: 1, n: -1 };
  for (let i = 1; i < await rows.count(); i += 1) { const c = Number(await rows.nth(i).locator('.sm-n').innerText()); if (c > best.n) best = { i, n: c }; }
  await rows.nth(best.i).click();
};
const shot = async (page, name) => { await page.waitForTimeout(700); await page.screenshot({ path: `${DIR}/${name}.png` }); };

for (const [flag, theme] of [[true, 'light'], [true, 'dark'], [false, 'dark']]) {
  const tag = (flag ? 'neu' : 'off') + '-' + theme;
  test('shots ' + tag, async ({ page }) => {
    const sheet = await boot(page, theme, flag);
    await shot(page, `sh1-list-all-${tag}`);
    await pickBiggest(sheet);
    await sheet.locator('[data-food-row] .fcheck, [data-food-row] button[aria-label^="Mark"]').first().click();
    await shot(page, `sh1-list-store-${tag}`);
    // the opened item: the second row's body
    await sheet.locator('[data-food-row] .fname, [data-food-row] .f-main, [data-food-row]').nth(1).click({ position: { x: 120, y: 10 } });
    await page.locator('[data-food-open]').first().scrollIntoViewIfNeeded().catch(() => {});
    await shot(page, `sh3-item-open-${tag}`);
    if (flag) {
      await page.keyboard.press('Escape').catch(() => {});
    }
  });
  test('add ' + tag, async ({ page }) => {
    const sheet = await boot(page, theme, flag);
    await sheet.locator('.fold-btn', { hasText: /Add/ }).first().click();
    await sheet.locator('[data-food-add-name]').fill('Napkins\nPaper plates\nLimes');
    await sheet.locator('[data-food-add-name]').scrollIntoViewIfNeeded();
    await shot(page, `sh4-add-items-${tag}`);
  });
}
