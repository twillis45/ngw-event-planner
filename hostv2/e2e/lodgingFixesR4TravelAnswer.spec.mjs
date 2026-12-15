// Independent score 12/15/2026, item 4: "No, it stays local" must stick, and a plan that already has a typed town and no
// saved answer is not asked (a typed town counts as yes).
import { test, expect } from './fixtures.mjs';
import { dateIn, dateAfter } from './lodgingFixesSeed.mjs';

const START = dateIn(100);
const REUNION = (over = {}) => ({ id: 'e2e-lf-reunion', name: 'Family reunion', type: 'Reunion', guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host',
  date: START, endDate: dateAfter(START, 3), totalBudget: 3000, vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', ...over });
const seed = async (page, ev) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('lfseeded')) return; sessionStorage.setItem('lfseeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1');
  }, ev);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {});

test('R4 "No, it stays local" is saved, and reopening shows the answer, not the question', async ({ page }) => {
  await seed(page, REUNION());
  await page.goto('./?demo=lodging');
  await expect(page.locator('[data-travel-question]')).toContainText(/Is anyone traveling in/);
  await page.getByRole('button', { name: /No, it stays local/ }).click();
  await page.waitForTimeout(500);
  expect((await stored(page)).isDestination).toBe(false);
  await page.goto('./?demo=lodging');
  await expect(page.locator('[data-travel-question]')).toContainText(/Everyone is local/);
});

test('R4 a plan with a typed town and no saved answer is not asked', async ({ page }) => {
  await seed(page, REUNION({ venueCity: 'Asheville', venueState: 'NC' }));
  await page.goto('./?demo=lodging');
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-travel-question]')).toHaveCount(0);
  await expect(page.locator('.lc-h1').first()).toBeVisible();
  expect((await stored(page)).isDestination).toBe(true);
});
