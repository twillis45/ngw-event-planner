// "12,50" is refused where she types it, keeps her text, saves nothing, and says how to type it (owner-approved words, 12/29/2026).
// It was saved as $1,250. The boxes a shopper meets, at a phone and a wide screen; the reader itself is jest oneTypedMoneyReader.
import { test, expect, settled, quietDateIn, openSectionByName, toFoodSheet } from './fixtures.mjs';

const HINT = 'Type it like 12.50 or 1,200.';
const PLAN = { id: 'comma', name: 'Sunday brunch', type: 'Brunch', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 600 };

const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await toFoodSheet(page);
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const said = (page) => page.getByText(HINT).and(page.locator(':not(.neu-ax-live)')).first();

for (const vp of [[390, 844], [1194, 834]]) {
  test(`${vp[0]} · a paid box refuses a comma and keeps it, then takes the clear amount`, async ({ page }) => {
    await boot(page, vp);
    const sheet = page.locator('.sheet[role="dialog"]').last();
    const box = sheet.locator('[data-row-paid]').first();
    // On the wide layout the selected row has its box in the pane instead.
    const paid = (await box.count()) ? box : page.locator('input.fo-paid').first();
    await paid.fill('12,50');
    await paid.press('Enter');
    await paid.blur();
    await expect(said(page)).toBeVisible();
    await expect(paid).toHaveValue('12,50');
    expect(Object.keys((await saved(page)).foodLocked || {})).toEqual([]);
    await paid.fill('12.50');
    await paid.press('Enter');
    await expect.poll(async () => Object.values((await saved(page)).foodLocked || {})).toEqual([12.5]);
  });

  // The box saves after a pause, so "12", a pause, then ",50" had already kept $12 (review, 12/29/2026). Refused: the line is as it was.
  for (const where of ['row', 'opened item']) {
    test(`${vp[0]} · ${where}: a pause in the middle of a comma price keeps nothing`, async ({ page }) => {
      await boot(page, vp);
      const sheet = page.locator('.sheet[role="dialog"]').last();
      let paid = sheet.locator('[data-row-paid]').first();
      if (where === 'opened item') {
        await sheet.locator('.frow.food-row').first().getByRole('button', { name: /^Open / }).click();
        paid = page.locator('[data-shop-item-sheet] .fo-paid, [data-food-open] .fo-paid').first();
      }
      await paid.click();
      await paid.pressSequentially('12');
      await expect.poll(async () => Object.values((await saved(page)).foodLocked || {})).toEqual([12]);
      await paid.pressSequentially(',50');
      await paid.blur();
      await expect(said(page)).toBeVisible();
      await expect(paid).toHaveValue('12,50');
      await expect.poll(async () => { const e = await saved(page); return [e.foodLocked, e.foodReal, e.foodGot, e.foodPaidQty].flatMap((m) => Object.keys(m || {})); }).toEqual([]);
    });
  }

  // Escape after a pause save left the older snapshot behind, so a later refusal brought back an amount from before it (12/29/2026).
  for (const where of ['row', 'opened item']) {
    test(`${vp[0]} · ${where}: after Escape, a refused price keeps the amount the line holds`, async ({ page }) => {
      await boot(page, vp);
      const sheet = page.locator('.sheet[role="dialog"]').last();
      const open = () => sheet.locator('.frow.food-row').first().getByRole('button', { name: /^Open / }).click();
      let paid = sheet.locator('[data-row-paid]').first();
      if (where === 'opened item') { await open(); paid = page.locator('[data-shop-item-sheet] .fo-paid, [data-food-open] .fo-paid').first(); }
      const held = async () => Object.values((await saved(page)).foodLocked || {});
      await paid.fill('1200');
      await paid.blur();
      await expect.poll(held).toEqual([1200]);
      await paid.fill('40');
      await expect.poll(held).toEqual([40]);   // the pause saved it
      await paid.press('Escape');
      if (where === 'opened item' && !(await paid.isVisible())) await open();
      await paid.blur();
      await paid.fill('12,50');
      await paid.blur();
      await expect(said(page)).toBeVisible();
      expect(await held()).toEqual([40]);
    });
  }

  test(`${vp[0]} · an added item's cost refuses a comma and adds nothing`, async ({ page }) => {
    await boot(page, vp);
    const sheet = page.locator('.sheet[role="dialog"]').last();
    await sheet.getByRole('button', { name: /Add an item you.re bringing or buying/ }).click();
    const cost = sheet.locator('[data-food-add-cost]');
    await sheet.locator('textarea').first().fill('Candles');
    await cost.fill('12,50');
    await sheet.locator('[data-food-add-commit]').click();
    await expect(said(page)).toBeVisible();
    await expect(cost).toHaveValue('12,50');
    expect((await saved(page)).foodAdd || []).toEqual([]);
  });
}
