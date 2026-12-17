// SD8 · Update everyone (?neu=1): five kind keys (General, Time, Place, Parking, Rain), the chosen one pressed in; a key writes that kind's note from
// the plan into the box; the post stays the GA10 hold. Server mocked at the e2e bundle's fake host. Not built: the board's reach line wording
// ("To the 9 who got your invite") - the shared wording is kept. Mobile and desktop; not red-proofed.
import { test, expect, settled, dateIn, openSectionByName, openTheUpdateComposer } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const ID = 'gk-upd';
const EV = {
  id: ID, name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20',
  date: dateIn(20), startTime: '15:00', startTimeSource: 'host', venue: 'Pine Street Commons', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10), invitesSentAt: '2026-11-24T15:00:00.000Z',
  vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes', invitedAt: '2026-11-24T15:00:00.000Z', invitedVia: 'email' }],
};
const SENT = { emails: [{ id: 'm1', created_at: '2026-11-24T15:00:00.000Z',
  delivery: { intent: 'invite', subject: 'You’re invited — Thanksgiving at ours', recipient_email: 'rosa@example.com', status: 'delivered' } }] };


test('SD8 five kinds of update, each written from the plan; a held post sends the chosen words', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const posts = [];
  await page.route(`${API}/api/events/${ID}/announcements`, (r) => {
    if (r.request().method() === 'POST') { const body = r.request().postDataJSON().body; posts.push(body);
      return r.fulfill({ status: 200, json: { ok: true, announcement: { id: 'a1', body, created_at: '2026-11-28T15:00:00Z', removed: false }, emailing: 7, limits: { today: 1, total: 1, per_day: 3, per_event: 20 } } }); }
    return r.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 7, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
  });
  await page.route(`${API}/api/events/${ID}/guest-threads`, (r) => r.fulfill({ status: 200, json: [] }));
  await page.route(`${API}/api/events/${ID}/invite-opens`, (r) => r.fulfill({ status: 200, json: { guests: [], days: [] } }));
  await page.route(`${API}/api/events/${ID}/communication/sent`, (r) => r.fulfill({ status: 200, json: SENT }));
  await page.addInitScript(([e, id]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [id]: new Date().toISOString() }));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [EV, ID]);
  await page.goto('?elegant=1&guests=kit&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests', { settle: 700 });
  await page.locator('[data-guests-kit] [data-step="updates"]').click();
  const view = page.locator('[data-guests-kit="updates"]');
  await expect(view).toBeVisible();
  await openTheUpdateComposer(view);   // closed until she taps Write an update (12/17/2026)
  const kinds = view.locator('[data-update-kind]');
  await expect(kinds).toHaveText(['General', 'Time', 'Place', 'Parking', 'Rain']);
  for (const h of await kinds.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44);
  await view.locator('[data-update-kind="rain"]').click();
  await expect(view.locator('[data-update-kind="rain"]')).toHaveAttribute('aria-pressed', 'true');
  const box = view.getByRole('textbox', { name: 'Your update to every guest' });
  await expect(box).toHaveValue(/weather update/i);
  await view.locator('[data-update-kind="time"]').click();
  await expect(box).toHaveValue(/time reminder/i);
  await box.fill('Hi everyone, we start at 3:30 now, not 3. See you then.');
  const key = view.getByRole('button', { name: 'Hold to email 7 guests' });
  await expect(key).toBeVisible();
  const b = await key.boundingBox();
  await key.click({ delay: 50 }); await page.waitForTimeout(400);
  expect(posts).toEqual([]);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(1200); await page.mouse.up();
  await expect.poll(() => posts.length).toBe(1);
  expect(posts[0]).toContain('3:30');
});
