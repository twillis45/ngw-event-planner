// Env-guarded render tool (SHOP_SHOTS=dir): 390px, 2x, the shopping list, flag on and off, light and dark. Not a test.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const DIR = process.env.SHOP_SHOTS;
test.skip(!DIR, 'render tool');
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

const PLAN = { id: 'shop-shots', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707', sourcing: 'butcher' };

const boot = async (page, theme, flag, plan = PLAN) => {
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [plan, theme]);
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

const GROCERY = { ...PLAN, id: 'shop-shots-g', sourcing: undefined };
for (const [flag, theme] of [[true, 'light'], [true, 'dark'], [false, 'dark']]) {
  const tag = (flag ? 'neu' : 'off') + '-' + theme;
  test('list ' + tag, async ({ page }) => {
    const sheet = await boot(page, theme, flag);
    await shot(page, `sh1-list-all-${tag}`);
    await pickBiggest(sheet);
    await sheet.locator('[data-food-row] .fcheck, [data-food-row] button[aria-label^="Mark"]').first().click();
    await page.waitForTimeout(5200); // the toast goes
    await sheet.evaluate((el) => { el.scrollTop = 0; });
    await shot(page, `sh1-list-store-${tag}`);
  });
  test('item ' + tag, async ({ page }) => {
    const sheet = await boot(page, theme, flag, GROCERY);
    const g = sheet.locator('.fgroup', { has: page.locator('.fg-label', { hasText: /^Food/ }) }).first();
    if (!(await g.locator('[data-food-row]').count())) await g.locator('.fg-head').click();
    await sheet.getByRole('button', { name: /^Open Chicken wings/ }).first().click();
    const open = sheet.locator('[data-food-open]').first();
    await open.scrollIntoViewIfNeeded();
    await shot(page, `sh3-item-top-${tag}`);
    await open.locator('[data-fo-sec="price"]').scrollIntoViewIfNeeded();
    if (flag) await open.locator('[data-price-from] summary').click();
    await shot(page, `sh3-item-price-${tag}`);
    await open.locator('[data-channel-ranges], .fo-skip').first().scrollIntoViewIfNeeded();
    await shot(page, `sh3-item-buy-${tag}`);
  });
  test('add ' + tag, async ({ page }) => {
    const sheet = await boot(page, theme, flag);
    await sheet.locator('.fold-btn', { hasText: /Add/ }).first().click();
    await sheet.locator('[data-food-add-name]').fill('Napkins\nPaper plates\nLimes');
    await sheet.locator('[data-food-add-name]').scrollIntoViewIfNeeded();
    await shot(page, `sh4-add-items-${tag}`);
  });
  test('send ' + tag, async ({ page }) => {
    const sheet = await boot(page, theme, flag);
    await sheet.locator('[data-shop-share]').first().click();
    await shot(page, `sh7-share-${tag}`);
    if (flag) {
      await page.locator('[data-share-act="Send a run to a helper"]').click();
      await shot(page, `sh11-send-run-${tag}`);
    }
  });
}
