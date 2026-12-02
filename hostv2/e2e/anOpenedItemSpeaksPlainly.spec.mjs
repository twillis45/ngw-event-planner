// ─── AN OPENED ITEM SPEAKS PLAINLY (owner, 12/2/2026: "Make sure items has
// host speak"; approved artifact EkmYWitsoeA3FpUtsRMP4W) ─────────────────────
// Open an item on the shopping list: under Amount, one sentence a host would
// say; "Where this number came from" folds the sum, what could change it and
// what it is based on; the price is one plain phrase; and no research word
// reaches the screen. 390 and 1194. Made-up plan.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'speak', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 600,
  foodChoices: { food_style: 'Cook/grill yourself' } };
const BANNED = /directly sourced|LIMITATION|CAVEAT|publisher|playbook|Recommended with assumption|source-stated|Grounded to|Planning baseline|\b[a-z]+(?:-[a-z0-9]+)+-20\d\d\b|Regional average · area average/i;

const openItem = async (page, [w, h], group, name) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  const sheet = page.locator('.sheet[role="dialog"]').last();
  const b = sheet.getByRole('button', { name: new RegExp('^' + group + ' \\d+ of \\d+ bought') });
  if (!(await b.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await b.click();
  await sheet.getByRole('button', { name: 'Open ' + name, exact: true }).click();
  const item = sheet.locator('[data-food-open]');
  await expect(item).toBeVisible();
  return item;
};

for (const vp of [[1194, 834], [390, 844]]) {
  test.describe(`${vp[0]}`, () => {
    test('Ice: one sentence, the working folded, a plain price', async ({ page }) => {
      const item = await openItem(page, vp, 'Drinks', 'Ice');
      const amount = item.locator('[data-fo-sec="amount"]');
      await expect(amount.locator('[data-host-say]')).toHaveText('About 1½ lb a guest covers chilling drinks and filling glasses. Grab an extra bag if it’s hot or the coolers are opened a lot.');
      const fold = amount.locator('details[data-where-from]');
      await expect(fold.locator('summary')).toHaveText('Where this number came from');
      await expect(fold).not.toHaveAttribute('open', '');
      await fold.locator('summary').click();
      await expect(fold).toContainText(/1½ lb a guest × \d+ guests = [\d½.]+ lbs/);
      await expect(fold).toContainText('What could change it: hot weather, a party outdoors or running long, or a venue that already supplies ice.');
      await expect(fold).toContainText(/Based on /);
      await expect(item.locator('[data-fo-sec="price"], .fo-sec').filter({ hasText: 'Price' }).first()).toContainText(/National average price|Average price for your area|Average price for this item in your area/);
      expect(await item.innerText()).not.toMatch(BANNED);
    });

    test('Paper plates: the research note is gone; its useful part is plain', async ({ page }) => {
      const item = await openItem(page, vp, 'Supplies', 'Paper plates');
      await expect(item.locator('[data-host-say]')).toHaveText('About 1½ sets a guest, since people take a second plate for dessert or seconds. Napkins go faster: plan on about 3 a guest.');
      await item.locator('details[data-where-from] summary').click();
      await expect(item.locator('details[data-where-from]')).toContainText(/1½ sets a guest × \d+ guests = \d+ sets/);
      expect(await item.innerText()).not.toMatch(BANNED);
    });
  });
}
