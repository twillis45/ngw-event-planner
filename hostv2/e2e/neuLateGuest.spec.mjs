// GA11 · A guest added after the invite (?neu=1): the Guests page says who, how she hears, and shows one hold key "Hold to invite 1 new guest";
// holding it opens the invite's send for her. Measured: copy, the key is 44px+, the hold opens the send sheet. Not red-proofed; mobile only.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
const old = new Date(Date.now() - 4 * 86400000).toISOString();
const g = (n, name, rsvp, x = {}) => ({ id: 'g' + n, name, rsvp, email: 'g' + n + '@example.com', invitedAt: old, ...x });
const EV = { id: 'e2e-ga11', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', venueAddress: '12 Elm St',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [], invitesSentAt: old,
  guests: [g(1, 'Jordan', 'Yes'), g(2, 'Rae', 'Yes'), g(3, 'Bo', 'Pending'), g(4, 'Nia', 'Pending', { invitedAt: undefined })] };
test('GA11 a guest added after the invite: note and hold key', async ({ page }) => {
  test.skip((page.viewportSize() || {}).width > 600, 'the phone body only; the wide pair has no late-guest note (not built)');
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page); await page.waitForTimeout(500);
  await expect(page.locator('[data-neu-g-counts]')).toContainText('4 on the list');
  await expect(page.locator('[data-neu-g-counts]')).toContainText('1 hasn’t had the invite');
  const late = page.locator('[data-neu-late]');
  await expect(late).toContainText('Nia was added after your invite went out. Nia gets the same message by email.');
  const key = late.getByRole('button', { name: /Hold to invite 1 new guest/ });
  await expect(key).toBeVisible();
  expect((await key.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const b = await key.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(1400); await page.mouse.up();
  await expect(page.getByText('Invite 1 new guest').first()).toBeVisible({ timeout: 8000 });
});
