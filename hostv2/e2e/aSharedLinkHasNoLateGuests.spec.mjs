// ─── A SHARED LINK HAS NO LATE GUESTS (live regression R1, 12/3/2026) ───────
// livecheck/25a93656: shared by link (a send stamp, no per-guest record), three
// guests with email or phone, one Yes. The Guests path lit "Your invite · Link
// shared" with "Open your invite" while 1 of 3 was already coming. The whole
// list had the link, so the invite is done ("✓ Your invite") and Replies is
// current. Made-up names; nothing is sent.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = {
  id: 'cust-link-share', name: 'Supper at ours', type: 'Dinner Party', date: '2099-12-31', startTime: '19:00',
  venue: 'The Willow Room', guestEstimate: 12, guestMode: 'list', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only',
  rsvpDeadline: '2099-12-20', invitesSentAt: '2026-11-28T11:00:00.000Z', invitesSentVia: 'link',
  vendors: [], budget: [], timeline: [],
  guests: [
    { id: 'g1', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' },
    { id: 'g2', name: 'Bo Reed', email: 'bo@example.com' },
    { id: 'g3', name: 'Cy Lane', phone: '555-0100' },
  ],
};

test('shared by link, one Yes of three: ✓ Your invite, Replies current, no "Open your invite"', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&parts=new');
  await settled(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await expect(kit.locator('[data-path]')).toBeVisible({ timeout: 10_000 });
  const invite = kit.locator('[data-step="invite"]');
  await expect(invite).toHaveAttribute('data-state', 'done');
  await expect(invite.locator('.mark')).toHaveText('✓');
  await expect(kit.locator('[data-step][aria-current="step"]')).toHaveAttribute('data-step', 'replies');
  await expect(kit.locator('.action .primary', { hasText: 'Open your invite' })).toHaveCount(0);
});
