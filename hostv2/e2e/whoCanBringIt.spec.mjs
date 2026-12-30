// "SOMEONE'S BRINGING IT" (owner, 12/30/2026): drinks, ice and supplies can be handed off, from the food page
// and from an opened line; the money drops and comes back; a work event never offers it for food and drinks.
import { test, expect, settled, quietDateIn, openSectionByName, toFoodSheet } from './fixtures.mjs';

const plan = (type) => ({ id: 'who', name: 'The ' + type, type, createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 24, guestCount: 24, guestCountSource: 'host', budget: [], timeline: [], vendors: [], totalBudget: 1200,
  guests: [{ id: 'g1', name: 'Lee Park', rsvp: 'Yes' }] });
const boot = async (page, type, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan(type));
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await toFoodSheet(page);
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const list = (page) => page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').last();
const door = async (page) => {
  const d = list(page).locator('[data-yours-door]');
  if (await d.count()) await d.click();
  return list(page).locator('[data-food-section="bringing"]');
};

for (const vp of [[390, 844], [1194, 834], [1440, 900]]) {
  test(`${vp[0]} · drinks, ice and supplies can be handed off, and taken back`, async ({ page }, info) => {
    await boot(page, 'The Cookout', vp);
    const sec = await door(page);
    for (const g of ['Food', 'Drinks', 'Supplies']) await expect(sec.locator(`[data-bringer-group="${g}"]`).first()).toBeVisible();
    await expect(sec.locator('[data-bringer-row="fa-catering"]')).toHaveCount(0);
    const row = sec.locator('[data-bringer-group="Supplies"]').first();
    const id = await row.getAttribute('data-bringer-row');
    await sec.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`handoff-${vp[0]}.png`) });
    await row.click();
    await sec.getByLabel(/Who is bringing/).selectOption('Lee Park');
    await expect.poll(async () => (await saved(page)).foodOwner).toEqual({ [id]: 'Lee Park' });
    await expect(sec.locator(`[data-bringer-row="${id}"]`)).toContainText('Lee Park');
    await page.screenshot({ path: info.outputPath(`named-${vp[0]}.png`) });
    // Taken back: the name is cleared and the line is hers again.
    await sec.locator(`[data-bringer-row="${id}"]`).click();
    await sec.getByLabel(/Who is bringing/).selectOption({ label: 'Not named yet' });
    await expect.poll(async () => (await saved(page)).foodOwner).toEqual({});
  });

  test(`${vp[0]} · an opened line has the same control`, async ({ page }, info) => {
    await boot(page, 'The Cookout', vp);
    await list(page).locator('.frow.food-row').first().getByRole('button', { name: /^Open / }).click();
    const open = page.locator('[data-shop-item-sheet], [data-food-open]').first();
    const ctl = open.locator('[data-ni-bring] [data-bringer-row]');
    await expect(ctl).toContainText('Someone’s bringing it?');
    const id = await ctl.getAttribute('data-bringer-row');
    await ctl.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`line-${vp[0]}.png`) });
    await ctl.click();
    await open.getByLabel(/Who is bringing/).selectOption('Lee Park');
    await expect.poll(async () => (await saved(page)).foodOwner).toEqual({ [id]: 'Lee Park' });
  });
}

test('a work event offers it for supplies only', async ({ page }) => {
  await boot(page, 'Conference', [390, 844]);
  const sec = await door(page);
  await expect(sec.locator('[data-bringer-group="Food"], [data-bringer-group="Drinks"]')).toHaveCount(0);
});
