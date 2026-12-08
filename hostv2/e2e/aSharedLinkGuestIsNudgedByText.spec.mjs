// ─── A SHARED-LINK GUEST IS NUDGED BY TEXT, NOT EMAIL (owner, 12/3/2026) ────
// "Texts now, email later." A plan shared by link (a send stamp, no per-guest
// record), Ada said yes, Bo has only an email, Cy has a phone. The nudge texts
// Cy from the host's own Messages app; the app's email never goes to a guest
// who only got the shared link (until the attorney answers who the sender is),
// so Bo is named apart with what would reach them. Both sheets: the Guests kit
// and the old Guests sheet (?guests=old, kept one release).
// THE HARNESS is the rsvpsync bundle (5277): a fake Supabase session, every
// request answered here, sms: links stopped. Made-up names; nothing is sent.
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';
import { dateIn, settled, sheetSettled, openSectionByName, withGuestsOld } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const CODE = 'e2elinknudgetext0001';
const T_LOADED = '2026-11-21T12:00:00.000000+00:00';
const fakeSession = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'host@example.invalid', aud: 'authenticated', role: 'authenticated' },
});
const EV = {
  id: 'link-nudge-text', name: 'Supper at ours', type: 'Dinner Party', date: dateIn(12), createdAt: '2026-11-01T10:00:00.000Z',
  startTime: '19:00', startTimeSource: 'host', venue: 'The Willow Room', venueCity: 'Annapolis, MD',
  rsvpCode: CODE, rsvpDeadline: dateIn(2), guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only',
  invitesSentAt: new Date(Date.now() - 5 * 864e5).toISOString(), invitesSentVia: 'link',
  budget: [], vendors: [], timeline: [],
  guests: [
    { id: 'g1', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' },
    { id: 'g2', name: 'Bo Reed', email: 'bo@example.com' },
    { id: 'g3', name: 'Cy Lane', phone: '(410) 555-0100' },
  ],
};

const boot = async (page, url) => {
  const posts = [];
  await page.route(`${PROJECT}/**`, async (route) => {
    const req = route.request(); const u = req.url();
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (u.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (u.includes('/rest/v1/events')) return req.method() !== 'GET' ? json([{ id: EV.id, updated_at: T_LOADED }]) : json([{ id: EV.id, data: EV, updated_at: T_LOADED }]);
    return json(u.includes('/auth/v1/') ? {} : []);
  });
  await page.route(`${API}/**`, (r) => { if (r.request().method() !== 'GET') posts.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); });
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({
    status: 200, json: { ok: true, event: { id: EV.id, name: EV.name, type: EV.type, date: EV.date, rsvpCode: CODE, goingCount: 1 } },
  }));
  await page.addInitScript(([sess, e, stamp]) => {
    window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"]'); if (a) x.preventDefault(); }, true);
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ ...e, _cloudUpdatedAt: stamp }]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
  }, [fakeSession(), EV, T_LOADED]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await settled(page);
  return posts;
};

test('the Guests kit: "Nudge the one you can reach" texts Cy and names Bo apart; no email goes out', async ({ page }) => {
  const posts = await boot(page, BASE + '?elegant=1');
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await expect(kit.locator('.action .primary')).toHaveText('Nudge the one you can reach', { timeout: 10_000 });
  await kit.locator('.action .primary').click();
  const sheet = page.getByRole('dialog').last();
  await expect(sheet.locator('[data-who="text"]')).toContainText('Cy Lane');
  await expect(sheet.locator('[data-who="email"]')).toHaveCount(0);
  await expect(sheet.locator('[data-nudge-email]')).toHaveCount(0);
  await expect(sheet.locator('[data-link-email-only]')).toContainText('Bo Reed');
  await sheet.locator('[data-nudge-texts]').click();
  // MIGRATED (coordinator ruling, 12/4/2026: the nudge texts are the kit's
  // swipe list, TextQueue): Cy's row, with Text lit on it.
  const cy = sheet.locator('[data-text-guest]').filter({ hasText: 'Cy Lane' });
  await expect(cy.locator('[data-text-one]')).toHaveText('Text');
  expect(posts.filter((u) => /message|email/i.test(u))).toEqual([]);
});

test('the old Guests sheet: the same three, by the same rule', async ({ page }) => {
  await boot(page, withGuestsOld(BASE + '?elegant=1'));
  await openSectionByName(page, PART_NAME.guests);
  await sheetSettled(page);
  await page.getByRole('button', { name: 'Nudge the 1 who hasn’t replied', exact: true }).first().click();
  await sheetSettled(page);
  const sheet = page.locator('.sheet').last();
  await expect(sheet.locator('[data-nudge-list]')).toBeVisible();
  await expect(sheet.locator('[data-nudge-email]')).toHaveCount(0);
  await expect(sheet.locator('[data-link-email-only]')).toContainText('Bo Reed');
  await sheet.locator('[data-nudge-texts]').click();
  await expect(sheet.locator('[data-nudge-text-one]')).toContainText('Cy Lane');
});
