// GA10 · Updates and questions (?neu=1), the two parts the first GA10 commit left out: the question waiting longest is quoted over an "Answer <name>" field
// (a tap opens the conversation), and guests who opened the invite are raised initial tokens. NOT built: the board's sunken tokens for guests who have
// NOT opened it - the server names only guests who replied or asked, so "not yet" would claim what it cannot know. Mocked at the fake host. Mobile and desktop; not red-proofed.
import { test, expect, settled, dateIn, openSectionByName, SUBPIXEL } from './fixtures.mjs';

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


test('GA10 the waiting question is quoted over an Answer field; guests who opened the invite are raised tokens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const posts = [];
  await page.route(`${API}/api/events/${ID}/announcements`, (r) => {
    if (r.request().method() === 'POST') { const body = r.request().postDataJSON().body; posts.push(body);
      return r.fulfill({ status: 200, json: { ok: true, announcement: { id: 'a1', body, created_at: '2026-11-28T15:00:00Z', removed: false }, emailing: 7, limits: { today: 1, total: 1, per_day: 3, per_event: 20 } } }); }
    return r.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 7, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
  });
  await page.route(`${API}/api/events/${ID}/guest-threads`, (r) => r.fulfill({ status: 200, json: [{ id: 'T1', guest_name: 'Lena Cho', unanswered: true, blocked: false, last_guest_at: '2026-11-26T20:00:00Z', last_host_at: null, created_at: '2026-11-26T20:00:00Z', last_author: 'guest', last_body: 'Is there parking on the street?', message_count: 1, email_notices: false }] }));
  await page.route(`${API}/api/events/${ID}/guest-threads/T1`, (r) => r.fulfill({ status: 200, json: { ok: true, thread: { id: 'T1', guest_name: 'Lena Cho', unanswered: true, blocked: false, last_body: 'Is there parking on the street?' }, messages: [{ author: 'guest', body: 'Is there parking on the street?', created_at: '2026-11-26T20:00:00Z' }] } }));
  await page.route(`${API}/api/events/${ID}/invite-opens`, (r) => r.fulfill({ status: 200, json: { guests: [{ guest_name: 'Jordan Ellis', last_opened_at: '2026-11-25T20:00:00Z' }, { guest_name: 'Ana Dias', last_opened_at: '2026-11-25T21:00:00Z' }], days: [] } }));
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
  await expect(view.locator('[data-answer-first] .gk-ans-q')).toContainText('“Is there parking on the street?” — Lena');
  const field = view.locator('[data-answer-open]');
  await expect(field).toHaveText('Answer Lena');
  expect((await field.boundingBox()).height).toBeGreaterThanOrEqual(44 - SUBPIXEL);
  const toks = view.locator('[data-opened-token]');
  await expect(toks).toHaveText(['JE', 'AD']);
  for (const bb of await toks.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))) expect(bb).toBeGreaterThanOrEqual(44 - SUBPIXEL);
  expect(await toks.first().evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none');
  await field.click();
  await expect(page.getByRole('heading', { name: 'Lena Cho' })).toBeVisible();
});
