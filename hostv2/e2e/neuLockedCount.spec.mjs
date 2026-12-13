// GI11 · Locked (?neu=1): the count is locked at 7, the page says "Locked at 7" and "Food and seats size to 7. A late reply? Reopen it.",
// and Reopen it opens the lock sheet. Measured: copy, Reopen target 44px+, no sideways scroll. Not red-proofed; mobile only.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
const old = new Date(Date.now() - 4 * 86400000).toISOString();
const g = (n, name) => ({ id: 'g' + n, name, rsvp: 'Yes', email: 'g' + n + '@example.com', invitedAt: old });
const EV = { id: 'e2e-gi11', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'count', guestCount: 7, guestCountLocked: true, guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [], invitesSentAt: old,
  guests: ['Jordan', 'Rae', 'Bo', 'Kim', 'Lena', 'Sam', 'Nia'].map((n, i) => g(i + 1, n)) };
test('GI11 locked: the note and Reopen it', async ({ page }) => {
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page); await page.waitForTimeout(500);
  await expect(page.locator('[data-neu-g-counts]')).toContainText('Locked at');
  const note = page.locator('[data-locked-note]');
  await expect(note).toContainText('Food and seats size to 7. A late reply? Reopen it');
  const re = note.getByRole('button', { name: 'Reopen it' });
  expect((await re.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await re.click();
  await expect(page.locator('.sheethead h2')).toHaveText('Locked at 7');
});
