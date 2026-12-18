// ─── A CONTACT ADDED AFTER THE INVITE BRINGS "SEND YOUR INVITE" BACK (owner report 12/18/2026) ──
// The invite went out by "Share the link" while one guest had no email or phone.
// The host adds an email to that guest; the Guests path's key must say
// "Send your invite" again, for that guest only. Before the add there is no such
// key (R1). Made-up plan, @example.com, nothing is sent (every non-GET request is aborted).
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const EV = { id: 'gk-late-contact', name: 'Pie night', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(18),
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), vendors: [], budget: [], timeline: [],
  invitesSentAt: '2026-12-10T11:00:00.000Z', invitesSentVia: 'link',
  guests: [{ id: 'g1', name: 'Rosa Lane', email: 'rosa@example.com' }, { id: 'g2', name: 'Theo Park' }] };

test('a link-shared plan: an email added to a guest with none brings "Send your invite" back', async ({ page }) => {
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
  await page.goto('?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await expect(kit.locator('[data-path]')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('button', { name: 'Send your invite' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Add how to reach them' }).first().click();
  await expect(page.getByRole('heading', { name: 'Theo Park' })).toBeVisible();
  const email = page.locator('input[aria-label="Email"]');
  await email.fill('theo@example.com');
  await email.blur();
  await expect(page.getByRole('button', { name: 'Send your invite' }).first()).toBeVisible({ timeout: 10_000 });
  expect(errors).toEqual([]);
});
