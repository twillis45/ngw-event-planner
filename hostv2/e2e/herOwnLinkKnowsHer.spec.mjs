// ─── HER OWN LINK KNOWS WHO SHE IS ──────────────────────────────────────────
// Owner, 11/29/2026: "Per-guest link". An emailed invite carries ?g=<token>
// (backend migration 036). The page greets her by the name the host has for her
// and fills it in. Her reply carries the token, so it lands on her row whatever
// she types. The shared link is unchanged. "Bring a friend" forwards the SHARED
// link, never hers, or the friend would answer as her. Made-up names. Every
// request goes to the e2e bundle's fake API: nothing is sent.
import { test, expect } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const API = 'https://e2e-mock.invalid';
const TOKEN = 'RosaLaneToken_0123456789';
const EV = {
  id: 'cust-herlink', rsvpCode: 'public-herlink-code-01', name: 'Thanksgiving at ours', type: 'Thanksgiving',
  date: '2027-11-25', startTime: '15:00', startTimeSource: 'host', venue: 'Our place', plusOnePolicy: 'plus_one_ok',
  guestEstimate: 12, guestMode: 'list',
};

const open = async (page, query) => {
  const asked = []; const sent = [];
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    window.__shared = [];
    navigator.share = async (d) => { window.__shared.push(d.url); };
  });
  await page.route(API + '/api/public/invite/**', (r) => {
    const g = new URL(r.request().url()).searchParams.get('g');
    asked.push(g);
    r.fulfill({ status: 200, json: { ok: true, event: g === TOKEN ? { ...EV, guest: { name: 'Rosa Lane' } } : EV } });
  });
  await page.route(API + '/api/public/rsvp/**', (r) => {
    if (r.request().method() !== 'POST') return r.fallback();
    sent.push(r.request().postDataJSON());
    return r.fulfill({ status: 200, json: { ok: true, submitted_at: new Date().toISOString() } });
  });
  await page.goto('?rsvp=' + EV.rsvpCode + query);
  return { asked, sent };
};

test('her own link greets her, fills her name, and her reply carries it', async ({ page }) => {
  const { asked, sent } = await open(page, '&g=' + TOKEN);
  await expect(page.locator('[data-guest-hello]')).toHaveText('Hi Rosa');
  expect(asked).toContain(TOKEN);
  await page.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
  await expect(page.getByLabel(/Your name/i).first()).toHaveValue('Rosa Lane');
  await page.getByRole('button', { name: /Send my reply/i }).click();
  await expect(page.locator('.inv2-ask')).toContainText('You’re in');
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ name: 'Rosa Lane', rsvp: 'Yes', guest_token: TOKEN });
});

test('the shared link is as it was: no greeting, no name, no token', async ({ page }) => {
  const { sent } = await open(page, '');
  await page.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
  await expect(page.getByLabel(/Your name/i).first()).toHaveValue('');
  await expect(page.locator('[data-guest-hello]')).toHaveCount(0);
  await page.getByLabel(/Your name/i).first().fill('Sam Ortiz');
  await page.getByRole('button', { name: /Send my reply/i }).click();
  await expect(page.locator('.inv2-ask')).toContainText('You’re in');
  expect(sent[0].guest_token).toBeUndefined();
});

test('"bring a friend" forwards the shared link, never hers', async ({ page }) => {
  await open(page, '&g=' + TOKEN + '&reply=Yes');
  await page.getByRole('button', { name: /Send my reply/i }).click();
  await expect(page.locator('.inv2-ask')).toContainText('You’re in');
  await page.getByRole('button', { name: /bring a friend/i }).click();
  await expect.poll(() => page.evaluate(() => window.__shared.length)).toBe(1);
  const url = await page.evaluate(() => window.__shared[0]);
  expect(url).toContain('rsvp=' + EV.rsvpCode);
  expect(url).not.toContain(TOKEN);
  expect(url).not.toContain('g=');
  expect(url).not.toContain('reply=');
});
