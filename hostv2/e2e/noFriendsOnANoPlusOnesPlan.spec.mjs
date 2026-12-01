// ─── "BRING A FRIEND" RESPECTS THE HOST'S NO PLUS-ONES ──────────────────────
// Seen in the signed-in real-delivery check, 11/28/2026, on 2732b601: after a
// guest said yes to a plan with no plus-ones, the confirmation offered "I'm in —
// bring a friend", which shares the invite link with "come too! RSVP here". That
// recruits the very guests the host said no to. With no plus-ones it is not
// offered; with plus-ones allowed it stays. Made-up names; the reply goes to the
// e2e bundle's fake API.
import { test, expect } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const API = 'https://e2e-mock.invalid';
const EV = (policy, mode = 'list') => ({
  id: 'cust-friend-' + policy + '-' + mode, rsvpCode: 'public-friend-' + policy + '-' + mode,
  name: 'Thanksgiving at ours', type: 'Thanksgiving', date: '2027-11-25',
  startTime: '15:00', startTimeSource: 'host', venue: 'Our place', plusOnePolicy: policy,
  guestEstimate: 12, guestMode: mode, guests: [{ id: 'g1', name: 'Rosa Lane' }], vendors: [], budget: [], timeline: [],
});

const reply = async (page, event) => {
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
  }, event);
  await page.route(API + '/api/public/invite/**', (r) => r.fulfill({ status: 200, json: { ok: true, event } }));
  await page.route(API + '/api/public/rsvp/**', (r) => (r.request().method() === 'POST'
    ? r.fulfill({ status: 200, json: { ok: true, submitted_at: new Date().toISOString() } }) : r.fallback()));
  await page.goto('?rsvp=' + event.rsvpCode);
  await page.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
  await page.getByLabel(/Your name/i).first().fill('Rosa Lane');
  await page.getByRole('button', { name: /Send my reply/i }).click();
  await expect(page.locator('.inv2-ask')).toContainText('You’re in');
};

test('no plus-ones: the yes page does not offer to bring a friend', async ({ page }) => {
  await reply(page, EV('no_plus_ones'));
  await expect(page.getByRole('button', { name: /bring a friend/i })).toHaveCount(0);
});

test('plus-ones welcome: the offer stays', async ({ page }) => {
  await reply(page, EV('plus_one_ok'));
  await expect(page.getByRole('button', { name: /bring a friend/i })).toBeVisible();
});

test('an open headcount (no list by name) keeps the offer, as the owner ruled', async ({ page }) => {
  await reply(page, EV('no_plus_ones', 'count'));
  await expect(page.getByRole('button', { name: /bring a friend/i })).toBeVisible();
});

test('a closed list still offers the calendar, and nothing that forwards the link', async ({ page }) => {
  await reply(page, EV('no_plus_ones'));
  await expect(page.getByRole('link', { name: /Add to (Google|Apple) Calendar/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /bring a friend|share|forward/i })).toHaveCount(0);
});
