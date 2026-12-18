// ─── THE OLD INVITE SHEET SENDS TO THE LATE GUEST ONLY (12/18/2026) ───────────
// The old Guests sheet (?guests=old) offered "Invite 1 new guest" and then listed
// every not-yet-invited guest, on a plan whose invite went out by a link share
// (nobody has a delivery record). It now lists the late guest only, the same list
// the guests kit's send sheet reads (lib/invitesOut sendRecipients). Made-up plan,
// @example.com, nothing is sent (every non-GET request is aborted).
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

test.use({ guestsOld: true });

const EV = { id: 'gk-old-late', name: 'Pie night', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(18), startTime: '18:00', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), vendors: [], budget: [], timeline: [],
  invitesSentAt: '2026-12-10T11:00:00.000Z', invitesSentVia: 'link',
  guests: [{ id: 'g1', name: 'Rosa Lane', email: 'rosa@example.com' },
    { id: 'g2', name: 'Theo Park', email: 'theo@example.com', contactAddedAt: '2026-12-15T10:00:00.000Z' }] };

test('the old sheet: after a link share, "Invite 1 new guest" lists the new guest only', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  await page.getByRole('button', { name: /Invite 1 new guest/ }).first().click();
  const who = page.locator('[data-invite-who="email"]');
  await expect(who).toBeVisible({ timeout: 10_000 });
  await expect(who).toContainText('Theo Park');
  await expect(who).not.toContainText('Rosa Lane');
  expect(errors).toEqual([]);
});
