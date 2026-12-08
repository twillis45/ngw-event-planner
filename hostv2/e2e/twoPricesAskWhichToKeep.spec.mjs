// ─── TWO PRICES ASK WHICH TO KEEP (owner decision 7, #492 review, 12/5/2026) ──
//
// When two devices each typed a different "what you paid" for one item, the
// merge (src/lib/mergePlan.js) keeps both in `paidConflicts` and the item
// counts at its estimate. This pins the ask that reads and clears it:
//   1. the shopping row says "Two prices entered";
//   2. the opened item offers one "Keep $X" per amount;
//   3. a tap records that amount as paid and clears the conflict.
// No network: the plan is local only.

import { test, expect, settled, dateIn, openSectionByName, sheetSettled, partSurface, toFoodSheet } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const seed = {
  id: 'e2e-two-prices', name: 'Our Thanksgiving', type: 'Thanksgiving Hosting', date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Bel Air, MD 21014', venueCity: '21014',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 60000,
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + (i + 1), rsvp: 'Yes' })),
  budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(),
  foodChoices: {
    hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts',
    turkey_method: 'Roasted in the oven',
    dietary_table: 'Nobody — the traditional menu works for everyone',
    service_style: 'Sit-down — everyone at the table',
    serve_time: 'Late afternoon, around 4 or 5',
    overnight_guests: 'No — everyone is local',
  },
  paidConflicts: { p_turkey: { amounts: [42.5, 39] } },
};

test('two prices for one item ask which to keep, and the pick clears the ask', async ({ page }) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, seed);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, nameRe(PART_NAME.food));
  await toFoodSheet(page);
  await sheetSettled(page);
  const sheet = partSurface(page);
  const g = sheet.locator('.fgroup', { has: page.locator('.fg-label', { hasText: /^Food/ }) }).first();
  if (!(await g.locator('[data-food-row]').count())) await g.locator('.fg-head').click();
  const row = sheet.locator('.frow[data-food-row="p_turkey"]');
  await expect(row).toBeVisible();

  await expect(row.locator('[data-paid-conflict-row="p_turkey"]')).toHaveText(/Two prices entered/);
  await row.getByRole('button', { name: /^Open Turkey/ }).click();
  const ask = sheet.locator('[data-food-open="p_turkey"] [data-paid-conflict]');
  await expect(ask).toContainText('Two prices were entered');
  await expect(ask.getByRole('button', { name: 'Keep $42.50' })).toBeVisible();
  await ask.getByRole('button', { name: 'Keep $39.00' }).click();
  await settled(page);

  const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
  expect(ev.foodLocked.p_turkey).toBe(39);
  expect(ev.foodReal.p_turkey).toBe(true);
  expect(ev.paidConflicts.p_turkey).toBeUndefined();
  await expect(sheet.locator('[data-paid-conflict]')).toHaveCount(0);
  await expect(row.locator('[data-paid-conflict-row]')).toHaveCount(0);
});

test('typing what she paid on that item settles the two-price ask too (N6)', async ({ page }) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, seed);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, nameRe(PART_NAME.food));
  await toFoodSheet(page);
  await sheetSettled(page);
  const sheet = partSurface(page);
  const g = sheet.locator('.fgroup', { has: page.locator('.fg-label', { hasText: /^Food/ }) }).first();
  if (!(await g.locator('[data-food-row]').count())) await g.locator('.fg-head').click();
  const row = sheet.locator('.frow[data-food-row="p_turkey"]');
  await row.getByRole('button', { name: /^Open Turkey/ }).click();
  const box = sheet.locator('[data-food-open="p_turkey"]').getByLabel('What you paid for Turkey');
  await box.fill('41.00'); await box.press('Enter');
  await settled(page);
  const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
  expect(ev.foodLocked.p_turkey).toBe(41);
  expect((ev.paidConflicts || {}).p_turkey).toBeUndefined();
  await expect(sheet.locator('[data-paid-conflict]')).toHaveCount(0);
});
