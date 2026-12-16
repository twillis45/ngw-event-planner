// ─── YOUR INVITE SAYS WHO IT GOES TO (invite audit I9, 12/15/2026) ───────────────────────────────────────────
// Measured on the Your invite page with 84 guests: no count and no channel anywhere on it. The depth look's Next step card says
// "To 9 guests · 6 by email, 2 by text, 1 to reach" (NeuInviteStep routeLine); the page that SENDS said nothing, so the host
// learned who the invite reaches only after opening the Send sheet (and, signed out, never). One line above Send, from the same
// function (lib/inviteBatch routeLine): once. Made-up guests at example.com; nothing is sent.
import { test, expect, dateIn, settled } from './fixtures.mjs';

const guests = (n) => Array.from({ length: n }, (_, i) => {
  const g = { id: 'g' + i, name: 'Guest ' + String.fromCharCode(65 + (i % 26)) + 'Smith' + i };
  if (i % 10 < 7) g.email = 'g' + i + '@example.com'; else if (i % 10 < 9) g.phone = '(703) 555-01' + String(i % 100).padStart(2, '0');
  return g;
});
const EV = (over = {}) => ({
  id: 'inv-route', name: 'Rosa and Dev’s Wedding', type: 'Wedding', createdAt: '2026-11-20', rsvpCode: 'route-code-000000000001',
  date: dateIn(60), startTime: '16:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Dana Reyes', hostContact: '(703) 555-0142', rsvpDeadline: dateIn(10), guestMode: 'list', guestEstimate: 20, guests: guests(20), vendors: [], budget: [], timeline: [], ...over,
});
const open = async (page, ev) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&noanalytics=1&open=invite');
  await settled(page);
  await expect(page.locator('[data-guests-kit="invite"]')).toBeVisible({ timeout: 10_000 });
};

test('the page that sends says who it goes to, by channel, once', async ({ page }) => {
  await open(page, EV());
  // 20 guests: 14 with an email, 4 with only a phone, 2 with neither.
  const line = page.locator('[data-guests-kit="invite"] [data-send-route]');
  await expect(line).toHaveCount(1);
  await expect(line).toHaveText('To 20 guests · 14 by email, 4 by text, 2 to reach');
  await expect(page.locator('[data-guests-kit="invite"]')).toContainText('To 20 guests', { timeout: 2000 });
  expect(await page.locator('[data-guests-kit="invite"]').innerText().then((t) => (t.match(/To 20 guests/g) || []).length)).toBe(1);
});

test('nobody left to invite says nothing, and the line follows the list', async ({ page }) => {
  const sent = guests(3).map((g) => ({ ...g, invitedAt: '2026-12-10T12:00:00Z', invitedVia: 'email' }));
  await open(page, EV({ guests: sent, invitesSentAt: '2026-12-10T12:00:00Z' }));
  await expect(page.locator('[data-guests-kit="invite"] [data-send-route]')).toHaveCount(0);
});
