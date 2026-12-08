// ─── A TEXTED INVITE CARRIES HER OWN LINK TOO (owner GO, 12/5/2026:
// "text-invites-carry-her-link") ────────────────────────────────────────────
// Her emails carry ?rsvp=<code>&g=<token>, so a reply from them lands on her
// row whatever name she types. Her texts carried the shared link. Now the send
// sheet asks the server once for the tokens of the guests it may text, and:
//   - each one-to-one text (the list, and "Send to one guest at a time") opens
//     messages with HER link;
//   - a guest the server gives no token keeps the shared link;
//   - the nudge's texts carry her link too;
//   - when the ask fails, every text keeps the shared link and still opens.
// Signed in through the rsvpsync harness (a fake session; every request is
// answered here). sms: links are captured, never followed; any message POST is
// aborted. Made-up names, 555-01XX numbers.
import { test, expect, settled, dateIn, standInForMessages, smsOpened, openSectionByName } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';
import { PART_NAME } from './partNames.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' },
});
const TOKENS = { m1: 'MaggieAveryToken_012345', b1: 'BlakeRiversToken_067890' };
const PLAN = {
  id: 'her-text-link', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'her-text-link-code-01',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Lane', vendors: [], budget: [], timeline: [],
  guests: [
    { id: 'm1', name: 'Margaret Avery', phone: '(555) 010-0101' },
    { id: 'b1', name: 'Blake Rivers', phone: '(555) 010-0102' },
    { id: 'n1', name: 'Noor Hale', phone: '(555) 010-0103' },     // not on the saved event yet: no token
  ],
};
const NINE = new Date(Date.now() - 9 * 864e5).toISOString();
const NUDGE = {
  ...PLAN, id: 'her-text-link-nudge', rsvpCode: 'her-text-link-nudge-1', invitesSentAt: NINE, invitesSentVia: 'delivered',
  guests: PLAN.guests.slice(0, 2).map((g) => ({ ...g, invitedAt: NINE, invitedVia: 'text' })),
};

const boot = async (page, [w, h], plan = PLAN, { fail = false } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  const asks = [];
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
      return route.fulfill({ status: 200, json: { ok: true, event: { id: plan.id, name: plan.name, type: plan.type, date: plan.date, rsvpCode: plan.rsvpCode, goingCount: 0 } } });
    }
    if (req.method() === 'POST' && url.pathname.endsWith('/communication/guest-links')) {
      asks.push({ path: url.pathname, body: req.postDataJSON(), auth: req.headers()['authorization'] || '' });
      if (fail) return route.fulfill({ status: 500, json: { detail: 'down' } });
      const ids = req.postDataJSON().guest_ids || [];
      return route.fulfill({ status: 200, json: { links: Object.fromEntries(ids.filter((i) => TOKENS[i]).map((i) => [i, TOKENS[i]])) } });
    }
    // Never send: any message POST is recorded and aborted.
    if (req.method() === 'POST' && /\/messages$/.test(url.pathname)) { posts.push(url.pathname); return route.abort(); }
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
  }, [session(), plan]);
  await page.goto(BASE + (plan === PLAN ? '?parts=new&open=invite' : '?elegant=1'));
  await settled(page);
  await standInForMessages(page);
  return { asks, posts };
};
const openSend = async (page) => {
  const inv = page.locator('[data-guests-kit="invite"]');
  await expect(inv).toBeVisible();
  await inv.locator('[data-open-send]').click();
  const send = page.getByRole('dialog', { name: 'Send the invite' });
  await expect(send).toBeVisible();
  return send;
};
const row = (s, id) => s.locator(`[data-text-guest="${id}"]`);
const words = (href) => decodeURIComponent(String(href).split('?&body=')[1] || '');
const hers = (code, id) => `?rsvp=${code}&g=${TOKENS[id]}`;

for (const vp of [[390, 844], [1194, 834]]) {
  const at = vp[0];

  test(`each texted invite carries her own link; a guest with no token keeps the shared one · ${at}`, async ({ page }) => {
    const { asks, posts } = await boot(page, vp);
    const send = await openSend(page);
    // One ask, signed in, for the guests who have a phone.
    await expect.poll(() => asks.length).toBe(1);
    expect(asks[0].path).toBe(`/api/events/${PLAN.id}/communication/guest-links`);
    expect(asks[0].auth).toMatch(/^Bearer /);
    expect(asks[0].body.guest_ids.sort()).toEqual(['b1', 'm1', 'n1']);

    await send.locator('[data-send-texts]').click();
    const m = row(send, 'm1').locator('[data-text-one]');
    await expect(m).toHaveAttribute('href', /%26g%3D/);
    const mHref = await m.getAttribute('href');
    expect(mHref.startsWith('sms:5550100101?&body=')).toBe(true);
    expect(words(mHref)).toMatch(/^Hi Margaret, /);
    expect(words(mHref)).toContain(hers(PLAN.rsvpCode, 'm1'));
    expect(words(await row(send, 'b1').locator('.tq-text').getAttribute('href'))).toContain(hers(PLAN.rsvpCode, 'b1'));
    const nHref = await row(send, 'n1').locator('.tq-text').getAttribute('href');
    expect(words(nHref)).toContain('?rsvp=' + PLAN.rsvpCode);
    expect(words(nHref)).not.toContain('&g=');

    // The tap opens messages with her link; nothing is sent from here.
    await m.click();
    expect(await smsOpened(page)).toEqual([mHref]);

    // "Send to one guest at a time" carries the same link.
    await send.getByRole('button', { name: 'Send to one guest at a time' }).click();
    const one = send.locator('[data-one] [data-one-text]');
    await expect(one).toHaveCount(3);
    expect(words(await one.nth(0).getAttribute('href'))).toContain(hers(PLAN.rsvpCode, 'm1'));
    expect(words(await one.nth(2).getAttribute('href'))).not.toContain('&g=');
    expect(posts).toEqual([]);
  });

  test(`the nudge's texts carry her own link too · ${at}`, async ({ page }) => {
    const { asks, posts } = await boot(page, vp, NUDGE);
    await openSectionByName(page, PART_NAME.guests, { settle: 700 });
    const kit = page.locator('[data-guests-kit]');
    await expect(kit.locator('.action .primary')).toHaveText(/^Nudge/, { timeout: 10_000 });
    await kit.locator('.action .primary').click();
    const sheet = page.getByRole('dialog').last();
    await expect.poll(() => asks.length).toBe(1);
    expect(asks[0].body.guest_ids.sort()).toEqual(['b1', 'm1']);
    await sheet.locator('[data-nudge-texts]').click();
    const m = row(sheet, 'm1').locator('[data-text-one]');
    await expect(m).toHaveAttribute('href', /%26g%3D/);
    const href = await m.getAttribute('href');
    expect(words(href)).toContain(hers(NUDGE.rsvpCode, 'm1'));
    await m.click();
    expect(await smsOpened(page)).toEqual([href]);
    expect(posts).toEqual([]);
  });

  test(`when the ask fails, every text keeps the shared link and still opens · ${at}`, async ({ page }) => {
    const { asks } = await boot(page, vp, PLAN, { fail: true });
    const send = await openSend(page);
    await expect.poll(() => asks.length).toBe(1);
    await send.locator('[data-send-texts]').click();
    const m = row(send, 'm1').locator('[data-text-one]');
    const href = await m.getAttribute('href');
    expect(words(href)).toContain('?rsvp=' + PLAN.rsvpCode);
    expect(words(href)).not.toContain('&g=');
    await m.click();
    expect(await smsOpened(page)).toEqual([href]);
  });
}
