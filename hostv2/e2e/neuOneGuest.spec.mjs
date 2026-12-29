// GA1 · One guest (?neu=1): the guest sheet carries the three reply keys, the +1 row saying "Coming · name not given", how to reach
// them, and the quiet acts "Nudge <first>" and "Remove <name>". Measured: tap targets, nothing sideways. Made-up plan. Not red-proofed.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
const g = (n, name, rsvp, x = {}) => ({ id: 'g' + n, name, rsvp, email: 'g' + n + '@example.com', ...x });
const EV = { id: 'e2e-ga1', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
  invitesSentAt: new Date(Date.now() - 4 * 86400000).toISOString(),
  guests: [g(1, 'Jordan Ellis', 'Yes', { plusOneMeal: 'Standard' }), g(2, 'Dee Park', 'Pending', { phone: '555-0102', invitedAt: new Date(Date.now() - 4 * 86400000).toISOString() })] };
test('GA1 one guest: +1 row, nudge and remove', async ({ page }) => {
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
  await page.getByRole('button', { name: /Dee/ }).first().click();
  const sheet = page.locator('[data-neu-guest]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-nudge-one]')).toContainText('Nudge Dee');
  await expect(sheet.getByRole('button', { name: /^Remove Dee Park/ })).toBeVisible();
  const small = await sheet.locator('button, input').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => ({ t: (e.textContent || e.getAttribute('aria-label') || '').slice(0, 20), h: e.getBoundingClientRect().height })).filter((x) => x.h < 44));
  expect(small, 'tap targets under 44px').toEqual([]);
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Jordan/ }).first().click();
  await expect(page.locator('[data-neu-row="plus"]')).toContainText('Coming · name not given');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
