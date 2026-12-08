// ─── A SIGNED-IN HOST IS NEVER TOLD TO SIGN IN (owner's iPad, 12/8/2026) ─────
// "Nudge the one you can reach" said "Your reply link isn't ready. Sign in to
// send it." with a Sign in button, to a host who WAS signed in, on a sample
// plan. One chooser now (src/guestsKit/linkNotReady):
//   signed in, own plan not public yet -> the truth + Try again (which asks again);
//   sample plan                        -> says it is a sample, no button;
//   signed out                         -> Sign in, as before.
// THE HARNESS is the rsvpsync bundle (5277): a fake Supabase session, every
// request answered here. Made-up names, @example.com, 555-01XX; nothing is sent.
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';
import { dateIn, settled, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const CODE = 'e2esignedinnodead01';
const T_LOADED = '2026-11-21T12:00:00.000000+00:00';
const fakeSession = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'alex@example.com', aud: 'authenticated', role: 'authenticated' },
});
const EV = {
  id: 'signed-in-no-dead-end', name: 'Supper at ours', type: 'Dinner Party', date: dateIn(12), createdAt: '2026-11-01T10:00:00.000Z',
  startTime: '19:00', startTimeSource: 'host', venue: 'The Willow Room', venueCity: 'Annapolis, MD',
  rsvpCode: CODE, rsvpDeadline: dateIn(2), guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only',
  invitesSentAt: new Date(Date.now() - 5 * 864e5).toISOString(), invitesSentVia: 'link',
  budget: [], vendors: [], timeline: [],
  guests: [
    { id: 'g1', name: 'Sam Pine', rsvp: 'Yes', email: 'sam@example.com' },
    { id: 'g3', name: 'Cy Lane', phone: '(410) 555-0100' },
  ],
};

// What the host did on the sample: chose "by name", answered the guest questions, shared the link.
const SAMPLE_PATCH = {
  guestMode: 'list', guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(2),
  startTime: '19:00', startTimeSource: 'host', invitesSentAt: new Date(Date.now() - 5 * 864e5).toISOString(), invitesSentVia: 'link',
  guests: [{ id: 'trfc-g1', name: 'Sam Pine', rsvp: 'Yes', email: 'sam@example.com' }, { id: 'trfc-g5', name: 'Cy Lane', phone: '(410) 555-0100' }],
};

// own: seed the plan as the host's; published: whether the public lookup finds it; signedIn: a stored session.
const boot = async (page, { own, published, signedIn, unsynced = false }) => {
  const state = { published };
  await page.route(`${PROJECT}/**`, async (route) => {
    const req = route.request(); const u = req.url();
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (u.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (u.includes('/rest/v1/events') && unsynced) return route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }); // the plan never reaches the account
    if (u.includes('/rest/v1/events')) return req.method() !== 'GET' ? json([{ id: EV.id, updated_at: T_LOADED }]) : json(own ? [{ id: EV.id, data: EV, updated_at: T_LOADED }] : []);
    return json(u.includes('/auth/v1/') ? {} : []);
  });
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => (state.published
    ? r.fulfill({ status: 200, json: { ok: true, event: { id: EV.id, name: EV.name, type: EV.type, date: EV.date, rsvpCode: CODE, goingCount: 1 } } })
    : r.fulfill({ status: 404, json: { ok: false } })));
  await page.addInitScript(([sess, e, stamp, own_, signedIn_, samplePatch]) => {
    window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"]'); if (a) x.preventDefault(); }, true);
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (signedIn_) localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    if (own_) {
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ ...e, _cloudUpdatedAt: stamp }]));
      localStorage.setItem('ngw-hostv2-last-event', e.id);
    } else {
      // A sample with replies still out (hostv2/src/eventPool.js): never published, by design.
      localStorage.setItem('ngw-hostv2-last-event', 'test-roster-final-count');
      // The host chose "by name" and the invite went by link, as on the owner's iPad.
      localStorage.setItem('ngw-hostv2-patch-test-roster-final-count', JSON.stringify(samplePatch));
    }
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Alex Ramos' }));
  }, [fakeSession(), EV, T_LOADED, own, signedIn, SAMPLE_PATCH]);
  await page.goto(BASE + '?elegant=1');
  await settled(page);
  return state;
};

const openNudge = async (page) => {
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await kit.locator('.action .primary').click();
  return page.getByRole('dialog').last();
};

const openUpdates = async (page) => {
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await kit.locator('[data-step="updates"]').click();
  return page.locator('[data-view="updates"]');
};

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`${w}: Updates, signed in, plan not in the account yet: no Sign in; Try again is there`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, { own: true, published: false, signedIn: true, unsynced: true });
    const view = await openUpdates(page);
    const line = view.locator('[data-updates-signed-out]');
    await expect(line).toBeVisible({ timeout: 10_000 });
    await expect(line).toContainText(/saved online yet/i);
    await expect(view.getByRole('button', { name: /sign in/i })).toHaveCount(0);
    await expect(line.locator('[data-updates-try-again]')).toBeVisible();
  });

  test(`${w}: Updates, a sample says it is a sample: no Sign in, no action`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, { own: false, published: false, signedIn: true });
    const view = await openUpdates(page);
    const line = view.locator('[data-updates-signed-out]');
    await expect(line).toContainText(/sample plan/i, { timeout: 10_000 });
    await expect(line.getByRole('button')).toHaveCount(0);
    await expect(view).not.toContainText(/sign in/i);
  });

  test(`${w}: Updates, signed out: Sign in, as before`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, { own: true, published: false, signedIn: false, unsynced: true });
    const view = await openUpdates(page);
    await expect(view.locator('[data-updates-signed-out]').getByRole('button', { name: 'Sign in' })).toBeVisible({ timeout: 10_000 });
  });

  test(`${w}: signed in, own plan not public yet: the truth and Try again, never Sign in; Try again re-checks`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const state = await boot(page, { own: true, published: false, signedIn: true });
    const sheet = await openNudge(page);
    const box = sheet.locator('[data-link-missing]');
    await expect(box).toBeVisible({ timeout: 10_000 });
    await expect(box).toContainText('Your reply link isn’t ready.');
    await expect(sheet.getByRole('button', { name: /sign in/i })).toHaveCount(0);
    await expect(sheet).not.toContainText(/sign in/i);
    state.published = true;                                   // the plan reached the account meanwhile
    await sheet.getByRole('button', { name: 'Try again' }).click();
    await expect(sheet.locator('[data-link-missing]')).toHaveCount(0, { timeout: 10_000 });
  });

  test(`${w}: a sample plan says it is a sample, with no button and no Sign in`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, { own: false, published: false, signedIn: true });
    await openSectionByName(page, PART_NAME.guests, { settle: 700 });
    const kit = page.locator('[data-guests-kit]');
    await expect(kit).toBeVisible({ timeout: 10_000 });
    await expect(kit.locator('[data-path]')).toBeVisible({ timeout: 10_000 });
    await kit.locator('.action .primary').first().click();
    const sheet = page.getByRole('dialog').last();
    const box = sheet.locator('[data-sample-plan]');
    await expect(box).toBeVisible({ timeout: 10_000 });
    await expect(box).toContainText(/sample plan/i);
    await expect(sheet.getByRole('button', { name: /sign in|try again/i })).toHaveCount(0);
    await expect(sheet).not.toContainText(/sign in/i);
  });

  test(`${w}: signed out, own plan not public yet: Sign in, as before`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, { own: true, published: false, signedIn: false });
    const sheet = await openNudge(page);
    await expect(sheet.getByRole('button', { name: 'Sign in' })).toBeVisible({ timeout: 10_000 });
  });
}
