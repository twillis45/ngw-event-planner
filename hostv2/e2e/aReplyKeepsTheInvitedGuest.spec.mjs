// ─── A REPLY THROUGH HER OWN INVITE KEEPS HER ROW (owner bug 12/4/2026) ──────
// "Host sent invite by email and guest put different name and contact
// information. App picked it up as new guest." The emailed invite names her
// row (guest_id → her own link, migration 036); her reply carries that link's
// token whatever name or phone she types; the host's list keeps ONE row, says
// what she gave ("Replied as …"), and keeps the host's own details until the
// host chooses "Use these details".
// Made-up guests at @example.com, 555-01XX phones. Every request is answered
// here; nothing is sent anywhere. Its own viewports, 390 and 1194, on its own
// 5277 bundle.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const TOKEN = 'MaggieAveryToken_012345';
const CODE = 'kept-guest-code-00001';
const HOST_PHONE = '(555) 010-0111';
const SHE_TYPED = { name: 'Maggie A.', phone: '(555) 010-0142' };
const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' },
});
const EV = () => ({
  id: 'kept-guest', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: CODE,
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 2, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Lane', hostContact: '(555) 010-2299', vendors: [], budget: [], timeline: [],
  guests: [
    { id: 'm1', name: 'Margaret Avery', email: 'margaret@example.com', phone: HOST_PHONE },
    { id: 'b1', name: 'Blake Rivers', email: 'blake@example.com' },
  ],
});

/** The host's side, signed in. `rsvps`: what the server holds for this event. */
const host = async (page, [w, h], rsvps = []) => {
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
      const e = EV();
      return route.fulfill({ status: 200, json: { ok: true, event: { id: e.id, name: e.name, type: e.type, date: e.date, rsvpCode: e.rsvpCode, goingCount: 0 } } });
    }
    if (url.pathname === `/api/events/${EV().id}/rsvps`) return route.fulfill({ status: 200, json: rsvps });
    // The host's invitation picture is uploaded before an email goes out; the server answers with the card's version (backend invite_cards).
    if (req.method() === 'POST' && url.pathname === `/api/events/${EV().id}/invite-card`) return route.fulfill({ status: 200, json: { ok: true, version: 'e2e-card-v1' } });
    if (req.method() === 'POST' && /\/communication\/channels\/CLIENT\/messages$/.test(url.pathname)) {
      posts.push(req.postDataJSON() || {});
      return route.fulfill({ status: 200, json: { id: 'm' + posts.length, metadata: { delivery: { status: 'accepted' } } } });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.addInitScript(([sess, e]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [session(), EV()]);
  await page.goto(BASE + '?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  return posts;
};

/** The guest's side: her own link, in her own browser (nobody signed in). */
const guest = async (browser, [w, h], hostHas = 'Margaret Avery') => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const sent = [];
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.route(`${PROJECT}/**`, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route(`${API}/**`, (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.startsWith('/api/public/invite/')) {
      const e = EV();
      const ev = { id: e.id, name: e.name, type: e.type, date: e.date, startTime: e.startTime, startTimeSource: 'host', venue: 'Our place', rsvpCode: CODE, plusOnePolicy: e.plusOnePolicy, guestMode: 'list', goingCount: 0 };
      return route.fulfill({ status: 200, json: { ok: true, event: url.searchParams.get('g') === TOKEN ? { ...ev, guest: { name: hostHas } } : ev } });
    }
    if (req.method() === 'POST' && url.pathname.startsWith('/api/public/rsvp/')) {
      sent.push(req.postDataJSON());
      return route.fulfill({ status: 200, json: { ok: true, submitted_at: new Date().toISOString() } });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.goto(`${BASE}?rsvp=${CODE}&g=${TOKEN}`);
  return { page, sent, ctx };
};

// What the server holds once her reply landed through her link (rsvp.py sets
// guest_id from the token; the typed name and phone are hers).
const HER_REPLY = { guest_name: SHE_TYPED.name, phone: SHE_TYPED.phone, rsvp: 'Yes', idempotency_key: 'reply-m1', guest_id: 'm1', submitted_at: new Date().toISOString() };

for (const vp of [[390, 844], [1194, 834]]) {
  const at = `${vp[0]}`;

  test(`the emailed invite names her row; her reply through it carries her link · ${at}`, async ({ page, browser }) => {
    const posts = await host(page, vp);
    await page.locator('[data-guests-kit] [data-step="invite"]').click();
    await page.locator('[data-guests-kit="invite"] [data-open-send]').click();
    const sheet = page.getByRole('dialog', { name: 'Send the invite' });
    await expect(sheet).toBeVisible();
    await sheet.locator('[data-send-email]').click();
    await expect(sheet.locator('[data-send-result]')).toHaveText('Emailed 2 guests.', { timeout: 15_000 });
    const toHer = posts.find((p) => p.recipient_email === 'margaret@example.com');
    expect(toHer).toMatchObject({ invite: true, guest_id: 'm1', invite_card_version: 'e2e-card-v1' });   // and it names the host's picture

    // She opens HER link and answers as someone the host's list doesn't name.
    const g = await guest(browser, vp);
    await g.page.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
    const name = g.page.getByLabel(/Your name/i).first();
    await expect(name).toHaveValue('Margaret Avery');
    await name.fill(SHE_TYPED.name);
    await g.page.getByLabel(/Your phone/i).first().fill(SHE_TYPED.phone);
    await g.page.getByRole('button', { name: /Send my reply/i }).click();
    await expect(g.page.locator('.inv2-ask')).toContainText('You’re in');
    expect(g.sent).toHaveLength(1);
    expect(g.sent[0]).toMatchObject({ name: SHE_TYPED.name, rsvp: 'Yes', guest_token: TOKEN });
    await g.ctx.close();
  });

  test(`a guest the host added by email alone: her reply still carries her link · ${at}`, async ({ browser }) => {
    // The server names her row with no name to greet her by (guest_for_token).
    // The page sent her token only when it had a name, so she replied as a stranger.
    const g = await guest(browser, vp, '');
    await expect(g.page.locator('[data-guest-hello]')).toHaveCount(0);
    await g.page.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
    await g.page.getByLabel(/Your name/i).first().fill(SHE_TYPED.name);
    await g.page.getByRole('button', { name: /Send my reply/i }).click();
    await expect(g.page.locator('.inv2-ask')).toContainText('You’re in');
    expect(g.sent).toHaveLength(1);
    expect(g.sent[0]).toMatchObject({ name: SHE_TYPED.name, guest_token: TOKEN });
    await g.ctx.close();
  });

  test(`the host sees ONE row with what she gave, and keeps their own details · ${at}`, async ({ page }) => {
    await host(page, vp, [HER_REPLY]);
    // The host is asked about HER row, with what she gave, at every width.
    const ask = page.locator('[data-replied-as-ask="m1"]');
    await expect(ask).toContainText('Margaret Avery', { timeout: 15_000 });
    await expect(ask).toContainText(`Replied as “${SHE_TYPED.name}” · ${SHE_TYPED.phone}`);
    // One row each for the two invited guests: no "Maggie A." row was added,
    // on the page or in the saved list.
    await expect(page.locator('[data-guests-kit] [data-guest] .nm', { hasText: /^Maggie/ })).toHaveCount(0);
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests);
    await expect.poll(async () => (await saved()).map((x) => x.name)).toEqual(['Margaret Avery', 'Blake Rivers']);
    // The host's own phone stays on the saved row until the host accepts.
    const m = (await saved()).find((g) => g.id === 'm1');
    expect(m).toMatchObject({ name: 'Margaret Avery', phone: HOST_PHONE, rsvp: 'Yes' });

    // "Use these details": the row takes what she gave; the old name stays an alias.
    await ask.locator('[data-replied-as-use]').click();
    await expect(ask).toHaveCount(0);
    await expect.poll(async () => (await saved()).find((g) => g.id === 'm1').phone).toBe(SHE_TYPED.phone);
    const after = (await saved()).find((g) => g.id === 'm1');
    expect(after.name).toBe(SHE_TYPED.name);
    expect(after.repliedAs).toBeUndefined();
    expect((await saved()).length).toBe(2);
  });
}
