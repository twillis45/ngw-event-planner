// An amount she paid is proof she bought it (owner's Galaxy markups, GALAXY-DIAG section 1, 12/28/2026): typing amounts in the opened
// item ticks those lines, the footer counts and totals them, the list holds still while an item is open, and an old plan with paid,
// unticked lines is repaired on load. Its own viewports, 360 to 3440.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'paid-is-bought', name: 'Sunday brunch', type: 'Brunch', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300 };

const boot = async (page, vp, plan = PLAN) => {
  await page.setViewportSize({ width: vp[0], height: vp[1] });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
};
const openList = async (page) => {
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
};
const openFirst = async (page, list) => {
  await list.locator('.frow.food-row').first().getByRole('button', { name: /^Open / }).click();
  const item = page.locator('[data-shop-item-sheet], [data-food-open]').first();
  await expect(item).toBeVisible();
  return item;
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);

for (const vp of [[360, 740], [390, 844], [820, 1180], [1180, 820], [1440, 900], [3440, 1440]]) {
  test(`four amounts typed are four lines bought · ${vp[0]}`, async ({ page }) => {
    await boot(page, vp);
    const list = await openList(page);
    const item = await openFirst(page, list);
    const box = item.locator('.fo-paid');
    const rowOrder = () => list.locator('.frow.food-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-food-row')));
    const before = await rowOrder();
    for (const [i, amt] of ['50', '10', '12', '5'].entries()) {
      await box.fill(amt);
      if (i < 3) { await box.press('ArrowDown'); await expect(box).toHaveValue(''); } else await box.press('Enter');
    }
    await expect.poll(async () => Object.values((await saved(page)).foodGot || {}).filter(Boolean).length).toBe(4);
    expect(await rowOrder(), 'the list holds still while an item is open').toEqual(before);
    await expect(page.locator('[data-shop-bar] .ft-a')).toHaveText(/^\$77 paid · about \$[\d,]+ still estimated$/);
    await expect(list.locator('.frow.food-row.got')).toHaveCount(4);
  });
}

test('a paid line saved without its tick is bought on load; one she unticked stays unticked', async ({ page }) => {
  await boot(page, [390, 844]);
  const list = await openList(page);
  const ids = await list.locator('.frow.food-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-food-row')));
  expect(ids.length).toBeGreaterThan(1);
  const [a, b] = ids;
  await page.evaluate(([x, y]) => {
    const all = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
    Object.assign(all[0], { foodLocked: { [x]: 9, [y]: 4 }, foodReal: { [x]: true, [y]: true }, foodGot: { [y]: false } });
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(all));
  }, [a, b]);
  await page.reload();
  await settled(page);
  await expect.poll(async () => (await saved(page)).foodGot).toEqual({ [a]: true, [b]: false });
});

test('unticking a paid line takes the tick and the amount out, and Undo puts both back', async ({ page }) => {
  await boot(page, [390, 844]);
  const list = await openList(page);
  const row = list.locator('.frow.food-row').first();
  const id = await row.getAttribute('data-food-row');
  await list.locator(`[data-row-paid="${id}"]`).fill('9');
  await list.locator(`[data-row-paid="${id}"]`).press('Enter');
  const pair = async () => { const e = await saved(page); return [(e.foodGot || {})[id], (e.foodLocked || {})[id]]; };
  await expect.poll(pair).toEqual([true, 9]);
  await list.locator(`[data-row-paid="${id}"]`).blur();
  await list.locator(`[data-food-row="${id}"] .fcheck-hit`).click();
  await expect.poll(pair).toEqual([false, undefined]);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(pair).toEqual([true, 9]);
});
