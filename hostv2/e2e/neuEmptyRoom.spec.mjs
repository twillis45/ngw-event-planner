// GI2 · The room, empty (?neu=1): a plan for 12 with nobody named shows "Planning for 12", "0 named / 12 open seats", twelve empty wells,
// the add field with its one-line hint, and "Add names" as the lit key. Checked at the project's own viewport (mobile and desktop). Not red-proofed.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
const EV = { id: 'e2e-gi2', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [], guests: [] };
test('GI2 the empty room', async ({ page }) => {
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page); await page.waitForTimeout(500);
  await page.screenshot({ path: '/private/tmp/claude-501/s/510490168880/scratchpad/grp-notes/shots/A-GI2-' + page.viewportSize().width + '.png' });
  const counts = page.locator('[data-neu-g-counts]');
  await expect(counts).toContainText('Planning for');
  await expect(counts).toContainText('12');
  await expect(counts).toContainText('0 named');
  await expect(counts).toContainText('12 open seats');
  await expect(page.locator('[data-neu-g-room] [data-tok]')).toHaveCount(0);
  await expect(page.locator('.neu-g-fine').first()).toHaveText('Paste a whole list: one guest per line. Email or phone is how the invite reaches them; a name alone is enough.');
  const key = page.getByRole('button', { name: 'Add names', exact: true });
  await expect(key).toBeVisible();
  expect((await key.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
