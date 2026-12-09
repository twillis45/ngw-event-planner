// ─── EACH GUEST GETS ONE LINE, AND EACH FAILURE ONE THING TO DO (Guests path
// audit 12/3/2026: F-07, F-08, F-11, F-12) ──────────────────────────────────
// F-07 / F-08: a guest with no email or phone was dropped from the send, and a
// guest with a mistyped address was named twice in two ways that contradict.
// Now each is named once, with the right reason, in the kit's sheet and the
// old one (the old sheet's change is an integrity exception to its freeze).
// F-11: a refused email said "not saved to your account yet" for every 403,
// and stopped there. Now the server's reason is said in host words, and only
// the guests a second try can reach get "Try again".
// F-12: signed out, the old sheet's reply-link box lights Sign in, not a
// "Try again" that can't work.
// Made-up guests at @example.com; every request is answered here, nothing is
// sent anywhere. Its own viewports, 390 and 1194, on its own 5277 bundle.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' },
});
const EV = (guests, extra = {}) => ({
  id: 'one-line', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'one-line-code-00001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 4, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10), hostName: 'Dana Lane', hostContact: '(555) 010-2299',
  vendors: [], budget: [], timeline: [], guests, ...extra,
});
const FOUR = [
  { id: 'a', name: 'Avery Stone', email: 'avery@example.com' },
  { id: 't', name: 'Taylor Brooks', email: 'taylor@example' },   // mistyped, no phone
  { id: 'r', name: 'Riley Park' },                               // no email, no phone
  { id: 'c', name: 'Casey Moore', phone: '(555) 010-3333' },
];
const CHECK = 'Check the address — fix it in Guests.';
const NONE = 'No email or phone yet — add how to reach them in Guests.';

/** `refuseFirst`: the first email is refused with the server's "not saved" detail, the rest go. */
const boot = async (page, [w, h], ev, { signedIn = true, refuseFirst = false, q = '?elegant=1&guests=kit' } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  const posts = [];
  await page.route(`${PROJECT}/**`, (route) => {
    const url = route.request().url();
    const json = (b) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    return json(url.includes('/auth/v1/') ? {} : []);
  });
  await page.route(`${API}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.startsWith('/api/public/invite/')) {
      if (!signedIn) return route.fulfill({ status: 404, json: { detail: 'not found' } });
      return route.fulfill({ status: 200, json: { ok: true, event: { id: ev.id, name: ev.name, type: ev.type, date: ev.date, rsvpCode: ev.rsvpCode, goingCount: 0 } } });
    }
    // The host's invitation picture is uploaded before an email goes out; the server answers with the card's version (backend invite_cards).
    if (req.method() === 'POST' && url.pathname === `/api/events/${ev.id}/invite-card`) return route.fulfill({ status: 200, json: { ok: true, version: 'e2e-card-v1' } });
    if (req.method() === 'POST' && /\/communication\/channels\/CLIENT\/messages$/.test(url.pathname)) {
      posts.push(String((req.postDataJSON() || {}).recipient_email || ''));
      if (refuseFirst && posts.length === 1) return route.fulfill({ status: 403, json: { detail: 'Only an address saved on this event can be emailed.' } });
      return route.fulfill({ status: 200, json: { id: 'm' + posts.length, metadata: { delivery: { status: 'accepted' } } } });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.addInitScript(([sess, e]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    if (sess) localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [signedIn ? session() : null, ev]);
  await page.goto(BASE + q);
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  return posts;
};

const kitSend = async (page) => {
  await page.locator('[data-guests-kit] [data-step="invite"]').click();
  await page.locator('[data-guests-kit="invite"] [data-open-send]').click();
  const sheet = page.getByRole('dialog', { name: 'Send the invite' });
  await expect(sheet).toBeVisible();
  return sheet;
};

const oldSend = async (page) => {
  await page.getByRole('button', { name: /^Invite your guest list/ }).first().click();
  const list = page.locator('[data-invite-list]');
  await expect(list).toBeVisible();
  return list;
};

for (const vp of [[390, 844], [1194, 834]]) {
  const at = `${vp[0]}`;

  test(`the kit's sheet: each guest once, with the right reason · ${at}`, async ({ page }) => {
    await boot(page, vp, EV(FOUR));
    const sheet = await kitSend(page);
    await expect(sheet.locator('[data-who="none"]')).toContainText('Riley Park');
    await sheet.getByRole('button', { name: 'Send to one guest at a time' }).click();
    const one = sheet.locator('[data-one]');
    const row = (name) => one.locator('.row', { hasText: name });
    await expect(row('Taylor Brooks')).toContainText(CHECK);
    await expect(row('Taylor Brooks')).not.toContainText('No email or phone');
    await expect(row('Riley Park')).toContainText(NONE);
    await expect(row('Avery Stone')).not.toContainText(CHECK);
    // Taylor is named once more, above, with the same reason, not a different one.
    await expect(sheet.getByText(/Taylor Brooks: the address doesn’t look right/)).toHaveCount(1);
  });

  test(`guests added after the invite went out: the sheet is named like its button (F-10) · ${at}`, async ({ page }) => {
    const sentAt = new Date(Date.now() - 3 * 864e5).toISOString();
    await boot(page, vp, EV([
      { id: 'a', name: 'Avery Stone', email: 'avery@example.com', invitedAt: sentAt, invitedVia: 'email' },
      { id: 'b', name: 'Blake Rivers', email: 'blake@example.com' },
      { id: 'c', name: 'Casey Moore', email: 'casey@example.com' },
    ], { invitesSentAt: sentAt, invitesSentVia: 'email' }));
    await page.locator('[data-guests-kit] [data-step="invite"]').click();
    const go = page.locator('[data-guests-kit="invite"] [data-open-send]');
    await expect(go).toHaveText('Invite 2 new guests');
    await go.click();
    const sheet = page.getByRole('dialog', { name: 'Invite 2 new guests' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('heading', { name: 'Invite 2 new guests' })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Send the invite' })).toHaveCount(0);
  });

  test(`a refused email says why, and Try again goes to just that guest · ${at}`, async ({ page }) => {
    const posts = await boot(page, vp, EV([{ id: 'a', name: 'Avery Stone', email: 'avery@example.com' }, { id: 'b', name: 'Blake Rivers', email: 'blake@example.com' }]), { refuseFirst: true });
    const sheet = await kitSend(page);
    await sheet.locator('[data-send-email]').click();
    const result = sheet.locator('[data-send-result]');
    await expect(result).toHaveText('Emailed 1 guest. Avery Stone didn’t get it: their new email is still saving — try again in a moment.', { timeout: 15_000 });
    await expect(result).not.toContainText('saved to your account');
    const again = sheet.locator('[data-send-retry]');
    await expect(again).toHaveText('Try again for Avery Stone');
    await again.click();
    await expect(result).toHaveText('Emailed 2 guests.', { timeout: 15_000 });
    await expect(sheet.locator('[data-send-retry]')).toHaveCount(0);
    expect(posts).toEqual(['avery@example.com', 'blake@example.com', 'avery@example.com']);
  });

  test(`the old sheet: each guest once, with the right reason (freeze exception F-07) · ${at}`, async ({ page }) => {
    await boot(page, vp, EV(FOUR), { q: '?elegant=1&guests=old' });
    const list = await oldSend(page);
    await expect(list).toContainText('Riley Park: no email or phone yet — add how to reach them in Guests.');
    await list.locator('[data-invite-one-open]').click();
    const row = (id) => list.locator(`[data-invite-guest="${id}"]`);
    await expect(row('t')).toContainText(CHECK);
    await expect(row('t')).not.toContainText('No email or phone');
    await expect(row('r')).toContainText(NONE);
  });

  test(`signed out, the old sheet lights Sign in, not Try again (freeze exception F-12) · ${at}`, async ({ page }) => {
    await boot(page, vp, EV([{ id: 'a', name: 'Avery Stone', email: 'avery@example.com' }], { rsvpCode: 'short' }), { signedIn: false, q: '?elegant=1&guests=old' });
    await page.getByRole('button', { name: /^Invite your guest list/ }).first().click();
    const box = page.locator('[data-link-not-ready]');
    await expect(box).toContainText('Sign in to save this plan, then try again.');
    await expect(box.getByRole('button', { name: 'Sign in to save' })).toHaveClass(/\bcta\b/);
    await expect(box.getByRole('button', { name: 'Try again' })).not.toHaveClass(/\bcta\b/);
  });
}
