// GI3 · A list rises as tokens (?neu=1): names pasted one per line become tokens (a couple in one tray), the counts say "On the list N / of 12 planned /
// K open seats", a name with no contact gets one amber line, the lit key says "Add N guests", and after adding a couple the page says it became two
// guests. Measured on the page's own numbers. Mobile only; not red-proofed.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
const EV = { id: 'e2e-gi3', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [], guests: [] };
test('GI3 names rise as tokens; the couple is a tray; the key says how many', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page); await page.waitForTimeout(500);
  await page.locator('#addname').fill('Marcus & Tasha Reed\nJordan jordan@example.com\nKim\nRae rae@example.com\nBo bo@example.com');
  await page.waitForTimeout(300);
  const counts = page.locator('[data-neu-g-counts]');
  const n = await page.locator('[data-neu-g-room] [data-tok]').count();
  expect(n).toBeGreaterThanOrEqual(5);
  await expect(counts).toContainText('On the list');
  await expect(counts).toContainText('of 12 planned');
  await expect(counts).toContainText(/\d+ open seats?/);
  await expect(page.locator('[data-tray-new]')).toHaveCount(1);
  await expect(page.locator('[data-tray-new] .neu-g-traylab')).toHaveText('Reed household · a couple counts as two');
  await expect(page.locator('[data-adding-note]')).toHaveText('Kim has no email or phone yet.');
  const key = page.getByRole('button', { name: /^Add \d+ guests$/ });
  await expect(key).toBeVisible();
  expect((await key.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await key.click();
  await expect(page.locator('[data-couple]')).toContainText('“Marcus & Tasha Reed” became two guests.');
});
