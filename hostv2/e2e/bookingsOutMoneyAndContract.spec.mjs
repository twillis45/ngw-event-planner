// Review round 2 (12/30/2026): the contract step had no control to finish it, and "13 bookings" ran into the
// The well / Line by line switch at 1440 and up. Made-up wedding only.
import { test, expect, settled, dateIn, openSectionByName, openVendorCards } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const TOK = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const W = (vendors = []) => ({ id: 'bo', name: 'Sam & Lee Wedding', type: 'Wedding', date: dateIn(200), startTime: '4:00 PM', guestMode: 'count', guestEstimate: 120, guestCount: 120, guestCountSource: 'host', venue: 'Willow Barn', location: 'Richmond, VA', totalBudget: 30000, guests: [], budget: [], timeline: [], vendors });
const boot = async (page, plan, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
};

test('Mark contract signed finishes the step', async ({ page }) => {
  await boot(page, W([{ id: 'v1', name: 'DJ Ray', category: 'DJ', status: 'Booked', cost: 2000, contractFileName: 'ray.pdf' }]), [390, 844]);
  await openVendorCards(page);
  await page.locator('.vcard[data-vid="v1"]:visible .vc-name').first().click();
  const card = page.locator('.vcard[data-vid="v1"]:visible').first();
  await expect(card.locator('[data-vnext]')).toContainText('Get DJ Ray’s contract signed.');
  // The card opens on Paperwork, where the step's own tab is.
  await card.getByRole('button', { name: 'Mark contract signed' }).click();
  // She stays where she tapped: the row she changed is still in front of her.
  await expect(card.locator('#v-contract-v1')).toBeVisible();
  await expect(card.locator('#v-contract-v1')).toContainText('signed contract');
  await expect(card).not.toContainText('Get DJ Ray’s contract signed.');
  await expect(card.getByRole('button', { name: 'Mark contract signed' })).toHaveCount(0);
});

for (const [w, h] of [[1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]]) {
  test(`the bookings headline clears the view switch at ${w}`, async ({ page }) => {
    await boot(page, W(), [w, h]);
    await openSectionByName(page, 'Your money');
    await expect(page.locator('[data-money-views]')).toBeVisible();
    const gap = await page.evaluate(() => {
      const v = document.querySelector('[data-money-views]').getBoundingClientRect();
      const fig = [...document.querySelectorAll('.neu-vp-fig')].find((e) => /bookings/.test(e.textContent));
      const r = document.createRange(); r.selectNodeContents(fig); const t = r.getBoundingClientRect();
      return Math.max(v.left - t.right, t.left - v.right, v.top - t.bottom, t.top - v.bottom);
    });
    expect(gap).toBeGreaterThanOrEqual(TOK.space.gap);
  });
}

test('no cell label on the money sheet is cut off', async ({ page }) => {
  await boot(page, W(), [360, 780]);
  await openSectionByName(page, 'Your money');
  await page.locator('[data-how]:visible').first().click();
  await expect(page.locator('.neu-mh-cell small').first()).toBeVisible();
  // A cut label's words run past their cell, whether they are clipped or not.
  const cut = await page.locator('.neu-mh-cell small').evaluateAll((els) => els.filter((e) => {
    const r = document.createRange(); r.selectNodeContents(e);
    return r.getBoundingClientRect().right > e.closest('.neu-mh-cell').getBoundingClientRect().right + 0.5;
  }).map((e) => e.textContent));
  expect(cut).toEqual([]);
  await expect(page.locator('.neu-mh-cell small').first()).toHaveCSS('font-size', TOK.type.note + 'px');
});
