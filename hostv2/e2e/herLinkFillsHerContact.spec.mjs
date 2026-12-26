// ─── HER LINK FILLS IN HER OWN CONTACT (owner, 12/25/2026: "just like we pulled
// the name into the invite we should also pull contact info we have") ────────
// The server sends a valid personal link that one guest's own name, phone and
// email (backend/tests/test_per_guest_link.py pins who gets nothing). Here, what
// the page does with them: fills the two "How to reach you" fields as it fills
// the name, never over a reply she already sent, never on the event's plain
// link, never into the forwarded link or this phone's storage.
// Made-up guest at @example.com, 555-01XX phones. Every request is answered
// here; nothing is sent anywhere. Its own viewport, 390, touch.
import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const CODE = 'her-contact-code-000001';
const TOKEN = 'h'.repeat(22);
const GUEST = { name: 'Rosa Lane', phone: '5550102030', email: 'rosa@example.com' };
const SHOWN = '(555) 010-2030';
const EVENT = { id: 'ev-her-contact', rsvpCode: CODE, name: 'Sam’s Winter Cookout', type: 'Cookout', date: '2027-01-16', hostName: 'Sam Example' };

/** `reply`: what this phone already sent, as /mine answers it. */
const open = async (page, { link = true, reply = null } = {}) => {
  const posts = [];
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route('https://e2e-mock.invalid/**', (r) => {
    const url = r.request().url();
    // Deliberately generous: the guest is answered on every invite request, so a page that shows it off a plain link is caught.
    if (url.includes('/api/public/invite/')) return r.fulfill({ json: { ok: true, event: { ...EVENT, guest: GUEST } } });
    if (url.endsWith('/mine')) return reply ? r.fulfill({ json: { ok: true, reply } }) : r.fulfill({ status: 404, json: {} });
    if (r.request().method() === 'POST' && url.includes('/api/public/rsvp/')) {
      posts.push(r.request().postDataJSON());
      return r.fulfill({ json: { ok: true, submitted_at: '2027-01-02T12:00:00Z' } });
    }
    return r.fulfill({ json: { ok: true } });
  });
  await page.addInitScript(([code, ev, has]) => {
    window.__shared = [];
    navigator.share = async (d) => { window.__shared.push(d); };
    if (has) localStorage.setItem('ngw-rsvp-idemp-' + ev + ':' + code, 'key-already-sent');
  }, [CODE, EVENT.id, !!reply]);
  await page.goto(`./?rsvp=${CODE}${link ? `&g=${TOKEN}` : ''}`);
  return posts;
};
const phone = (page) => page.getByRole('textbox', { name: 'Your phone — optional' });
const email = (page) => page.getByRole('textbox', { name: 'Your email — optional' });
const yes = (page) => page.getByRole('radio', { name: 'Yes, I’m in' }).tap();
const stored = (page) => page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));

test('her own link fills her phone and email, sends them unchanged, and keeps them off this phone', async ({ page }) => {
  const posts = await open(page);
  await yes(page);
  await expect(page.getByRole('textbox', { name: 'Your name' })).toHaveValue(GUEST.name);
  await expect(phone(page)).toHaveValue(SHOWN);
  await expect(email(page)).toHaveValue(GUEST.email);
  await page.getByRole('button', { name: 'Send my reply' }).tap();
  await expect.poll(() => posts.length).toBe(1);
  expect(posts[0]).toMatchObject({ name: GUEST.name, phone: SHOWN, email: GUEST.email, guest_token: TOKEN });
  // Wait for the sent state: until the server's answer is handled her reply sits in the outbox, contact and all (by design).
  await expect(page.getByRole('button', { name: 'Change my answer' })).toBeVisible();
  const kept = await stored(page);
  expect(kept).not.toContain(GUEST.email);
  expect(kept).not.toContain('010-2030');
});

test('a reply she already sent keeps what she typed, not what is on file', async ({ page }) => {
  await open(page, { reply: { guest_name: 'Rosie', rsvp: 'Yes', phone: '(555) 010-0142', email: 'rosie@example.com' } });
  await page.getByRole('button', { name: 'Change my answer' }).tap();
  await expect(phone(page)).toHaveValue('(555) 010-0142');
  await expect(email(page)).toHaveValue('rosie@example.com');
});

test('what she types stays while she changes her answer', async ({ page }) => {
  await open(page);
  await yes(page);
  await phone(page).fill('(555) 010-0177');
  await page.getByRole('radio', { name: 'Maybe' }).tap();
  await yes(page);
  await expect(phone(page)).toHaveValue('(555) 010-0177');
});

test('the event’s plain link fills nothing', async ({ page }) => {
  await open(page, { link: false });
  await yes(page);
  await expect(page.getByRole('textbox', { name: 'Your name' })).toHaveValue('');
  await expect(phone(page)).toHaveValue('');
  await expect(email(page)).toHaveValue('');
});

test('the forwarded link carries neither her token nor her contact', async ({ page }) => {
  await open(page);
  await yes(page);
  await expect(phone(page)).toHaveValue(SHOWN);
  await page.getByRole('button', { name: 'Forward this invite' }).tap();
  await expect.poll(() => page.evaluate(() => window.__shared.length)).toBe(1);
  const shared = await page.evaluate(() => JSON.stringify(window.__shared[0]));
  expect(shared).toContain(CODE);
  for (const hers of [TOKEN, GUEST.email, '010-2030', GUEST.phone]) expect(shared).not.toContain(hers);
});
