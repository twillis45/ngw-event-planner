// ─── A TEXT COUNTS WHEN SHE MARKS IT SENT (owner-approved invite renders,
// frames r2-7 and r2-7b; coordinator rulings, 12/4/2026) ─────────────────────
// "Text" opens the phone's messages app with the invite written. That tap
// proves nothing went out (UX_07, UX_08), so it records nothing. The texts are a
// list she marks, one guest at a time:
//   - swipe right once it's sent: Sent (green), recorded, with an Undo line
//     that takes it back through the same edit (lib/inviteSend);
//   - swipe left to skip: Skip (neutral gray; amber stays for warnings, UX_02),
//     which only moves on and saves nothing;
//   - every swipe has a tap (UX_12): tap the name for Sent and Skip.
// One lit button: Text on the first row not yet marked. "Send to one guest at
// a time" keeps its taps: Text, then "Mark sent".
// The RSVP nudge's texts follow the same rule, through nudgedEdit and its
// undo (coordinator ruling, 12/4/2026).
// Signed in through the rsvpsync harness (a fake session; every request is
// answered here). Any message POST is aborted: nothing can go out. Made-up
// names, @example.com addresses and 555-01XX numbers.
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
const PLAN = {
  id: 'text-marks', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'text-marks-code-0001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Lane', vendors: [], budget: [], timeline: [],
  guests: [
    { id: 'g1', name: 'Casey Moore', phone: '(555) 010-0141' },
    { id: 'g2', name: 'Robin Diaz', phone: '(555) 010-0142' },
    { id: 'g3', name: 'Avery Kim', phone: '(555) 010-0143' },
  ],
};

// THE NUDGE (coordinator ruling, 12/4/2026: the same rule): invited by text
// nine days ago, no reply, never nudged.
const NINE = new Date(Date.now() - 9 * 864e5).toISOString();
const NUDGE = {
  ...PLAN, id: 'text-marks-nudge', rsvpCode: 'text-marks-nudge-0001', invitesSentAt: NINE, invitesSentVia: 'delivered',
  guests: PLAN.guests.slice(0, 2).map((g) => ({ ...g, invitedAt: NINE, invitedVia: 'text' })),
};

const boot = async (page, [w, h], plan = PLAN) => {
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
      return route.fulfill({ status: 200, json: { ok: true, event: { id: plan.id, name: plan.name, type: plan.type, date: plan.date, rsvpCode: plan.rsvpCode, goingCount: 0 } } });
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
  if (plan !== PLAN) {
    await page.goto(BASE + '?elegant=1');
    await settled(page);
    await standInForMessages(page);
    return { posts };
  }
  await page.goto(BASE + '?parts=new&open=invite');
  await settled(page);
  await standInForMessages(page);
  const inv = page.locator('[data-guests-kit="invite"]');
  await expect(inv).toBeVisible();
  await inv.locator('[data-open-send]').click();
  const send = page.getByRole('dialog', { name: 'Send the invite' });
  await expect(send).toBeVisible();
  return { send, posts };
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const guest = async (page, id) => (await saved(page)).guests.find((g) => g.id === id);
const row = (send, id) => send.locator(`[data-text-guest="${id}"]`);
const lit = (send) => send.locator('.primary:visible');
// A real finger drag through the browser's own input (CDP), as on a phone.
const swipe = async (page, el, from, to) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const b = await el.locator('.tq-row').boundingBox();
  const y = b.y + b.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width * from, y }] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: b.x + b.width * (from + ((to - from) * i) / 8), y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
// The dev tap (lib/analytics, local preview): the invite and nudge counters.
const counted = (page) => page.evaluate(() => (window.__NGW_TRACK__ || []).filter((t) => /^(invite_sent|nudge_text)/.test(t.event)));
const rgb = (s) => (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);

for (const vp of [[390, 844], [1194, 834]]) {
  const at = vp[0];

  test(`Text opens messages and records nothing; a swipe right is Sent, and Undo takes it back · ${at}`, async ({ page }) => {
    const { send, posts } = await boot(page, vp);
    await expect(lit(send)).toHaveText(['Text 3 guests, one at a time']);
    await send.locator('[data-send-texts]').click();
    const list = send.locator('[data-text-list]');
    await expect(list).toContainText('Text · 3, one at a time');
    await expect(list.locator('[data-text-guest]')).toHaveCount(3);
    // One lit button: Text on the first row.
    await expect(lit(send)).toHaveText(['Text']);
    const casey = row(send, 'g1');
    const text = casey.locator('[data-text-one]');
    const href = await text.getAttribute('href');
    expect(href.startsWith('sms:5550100141')).toBe(true);
    expect(decodeURIComponent(href)).toContain('rsvp=' + PLAN.rsvpCode);
    // Every tap target on a row is 44px or more.
    for (const b of await casey.locator('.tq-name, .tq-text').all()) {
      const r = await b.boundingBox();
      expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44);
    }

    // The tap opens messages; it is not a send.
    await text.click();
    expect(await smsOpened(page)).toEqual([href]);
    expect(await counted(page)).toEqual([]);
    await expect(casey).toContainText('Not invited yet');
    expect((await guest(page, 'g1')).invitedAt).toBeUndefined();
    expect((await saved(page)).invitesSentAt).toBeFalsy();

    // Sent is green under the row, Skip a neutral gray (not amber).
    const ok = rgb(await casey.locator('.acts.right .a.ok').evaluate((e) => getComputedStyle(e).backgroundColor));
    expect(ok[1]).toBeGreaterThan(ok[0]);
    expect(ok[1]).toBeGreaterThan(ok[2]);
    const no = rgb(await casey.locator('.acts.left .a.no').evaluate((e) => getComputedStyle(e).backgroundColor));
    expect(Math.max(...no) - Math.min(...no)).toBeLessThanOrEqual(12);

    // Swipe right: Sent, recorded, and the lit Text moves to the next row.
    await swipe(page, casey, 0.2, 0.8);
    await expect(casey).toHaveAttribute('data-mark', 'sent');
    await expect(casey.locator('[data-sent]')).toHaveText('Sent ✓');
    await expect(casey.locator('[data-text-one]')).toHaveCount(0);
    await expect.poll(async () => (await guest(page, 'g1')).invitedVia).toBe('text');
    expect(typeof (await saved(page)).invitesSentAt).toBe('string');
    await expect(row(send, 'g2').locator('[data-text-one]')).toHaveText('Text');
    await expect(lit(send)).toHaveCount(1);
    const done = send.locator('[data-text-marked]');
    await expect(done).toContainText('Casey Moore marked sent by you.');
    expect(await counted(page)).toEqual([{ event: 'invite_sent', via: 'text', count: 1 }]);

    // Undo takes it back through the same edit, and counts it back once.
    await done.locator('[data-undo-sent]').click();
    await expect(done).toHaveCount(0);
    expect(await counted(page)).toEqual([
      { event: 'invite_sent', via: 'text', count: 1 },
      { event: 'invite_sent_undone', via: 'text', count: 1 },
    ]);
    await expect.poll(async () => (await guest(page, 'g1')).invitedAt).toBeUndefined();
    expect((await guest(page, 'g1')).invitedVia).toBeUndefined();
    expect((await saved(page)).invitesSentAt).toBeFalsy();
    await expect(casey).not.toHaveAttribute('data-mark', /./);
    await expect(casey.locator('[data-text-one]')).toHaveText('Text');
    await expect(lit(send)).toHaveText(['Text']);
    expect(posts).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways page scroll').toBe(true);
  });

  test(`a swipe left skips and saves nothing; a short drag springs back · ${at}`, async ({ page }) => {
    const { send, posts } = await boot(page, vp);
    await send.locator('[data-send-texts]').click();
    const casey = row(send, 'g1');
    const before = JSON.stringify(await saved(page));
    await swipe(page, casey, 0.5, 0.45);
    await expect(casey).not.toHaveAttribute('data-mark', /./);
    await expect(casey.locator('.tq-row')).not.toHaveAttribute('style', /translateX/);
    await swipe(page, casey, 0.8, 0.2);
    await expect(casey).toHaveAttribute('data-mark', 'skipped');
    await expect(casey).toContainText('Skipped');
    await expect(casey.locator('[data-sent]')).toHaveCount(0);
    expect(await counted(page)).toEqual([]);   // Skip counts nothing
    await expect(row(send, 'g2').locator('[data-text-one]')).toHaveText('Text');
    await expect(lit(send)).toHaveCount(1);
    expect(JSON.stringify(await saved(page))).toBe(before);
    expect(posts).toEqual([]);
  });

  test(`every swipe has a tap: the name offers Sent and Skip; all marked, nothing is lit · ${at}`, async ({ page }) => {
    const { send, posts } = await boot(page, vp);
    await send.locator('[data-send-texts]').click();
    const tap = async (id, which) => {
      const r = row(send, id);
      await r.locator('.tq-name').click();
      await expect(r.locator('.tq-name')).toHaveAttribute('aria-expanded', 'true');
      for (const b of await r.locator('[data-mark-sent], [data-mark-skip]').all()) {
        const box = await b.boundingBox();
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
      }
      await r.locator(which).click();
    };
    await tap('g1', '[data-mark-skip]');
    await expect(row(send, 'g1')).toHaveAttribute('data-mark', 'skipped');
    expect((await guest(page, 'g1')).invitedAt).toBeUndefined();
    await tap('g2', '[data-mark-sent]');
    await expect(row(send, 'g2')).toHaveAttribute('data-mark', 'sent');
    await expect.poll(async () => (await guest(page, 'g2')).invitedVia).toBe('text');
    await tap('g3', '[data-mark-sent]');
    await expect.poll(async () => (await guest(page, 'g3')).invitedVia).toBe('text');
    await expect(send.locator('[data-text-list]')).toContainText('That’s everyone with only a phone number.');
    await expect(lit(send)).toHaveCount(0);
    expect((await guest(page, 'g1')).invitedAt).toBeUndefined();
    expect(posts).toEqual([]);
  });

  test(`one guest at a time keeps its taps: Text opens, then "Mark sent" records it · ${at}`, async ({ page }) => {
    const { send, posts } = await boot(page, vp);
    await send.getByRole('button', { name: 'Send to one guest at a time' }).click();
    const one = send.locator('[data-one] .row').filter({ hasText: 'Robin Diaz' });
    await expect(one).toContainText('Not invited yet');
    await expect(one.locator('[data-one-mark-sent]')).toHaveCount(0);
    await one.locator('[data-one-text]').click();
    expect((await smsOpened(page)).length).toBe(1);
    await expect(one).toContainText('Not invited yet');
    expect((await guest(page, 'g2')).invitedAt).toBeUndefined();
    await one.locator('[data-one-mark-sent]').click();
    await expect(one).toContainText('Invited · texted by you');
    await expect(one.locator('[data-one-mark-sent]')).toHaveCount(0);
    expect((await guest(page, 'g2')).invitedVia).toBe('text');
    expect(posts).toEqual([]);
  });
  test(`the nudge, by the same rule: Text records nothing, a swipe right is Sent with Undo, Skip saves nothing · ${at}`, async ({ page }) => {
    const { posts } = await boot(page, vp, NUDGE);
    await openSectionByName(page, PART_NAME.guests, { settle: 700 });
    const kit = page.locator('[data-guests-kit]');
    await expect(kit.locator('.action .primary')).toHaveText(/^Nudge/, { timeout: 10_000 });
    await kit.locator('.action .primary').click();
    const sheet = page.getByRole('dialog').last();
    await sheet.locator('[data-nudge-texts]').click();
    await expect(sheet.locator('[data-text-list]')).toContainText('Text opens your messages with the nudge written.');
    await expect(lit(sheet)).toHaveText(['Text']);
    const casey = row(sheet, 'g1');
    await expect(casey).toContainText('Not nudged yet');
    const href = await casey.locator('[data-text-one]').getAttribute('href');
    await casey.locator('[data-text-one]').click();
    expect(await smsOpened(page)).toEqual([href]);
    expect((await guest(page, 'g1')).nudgedAt).toBeUndefined();

    await swipe(page, casey, 0.2, 0.8);
    await expect(casey).toHaveAttribute('data-mark', 'sent');
    await expect.poll(async () => (await guest(page, 'g1')).nudgedVia).toBe('text');
    const done = sheet.locator('[data-text-marked]');
    await expect(done).toContainText('Casey Moore marked sent by you.');
    expect(await counted(page)).toEqual([{ event: 'nudge_text_sent' }]);
    await done.locator('[data-undo-sent]').click();
    await expect.poll(async () => (await guest(page, 'g1')).nudgedAt).toBeUndefined();
    expect(await counted(page)).toEqual([{ event: 'nudge_text_sent' }, { event: 'nudge_text_undone' }]);
    expect((await guest(page, 'g1')).nudgedVia).toBeUndefined();
    await expect(casey).not.toHaveAttribute('data-mark', /./);
    await expect(lit(sheet)).toHaveText(['Text']);

    const before = JSON.stringify(await saved(page));
    await swipe(page, row(sheet, 'g2'), 0.8, 0.2);
    await expect(row(sheet, 'g2')).toHaveAttribute('data-mark', 'skipped');
    expect(JSON.stringify(await saved(page))).toBe(before);
    expect(await counted(page)).toHaveLength(2);   // Skip counts nothing
    expect(posts).toEqual([]);
  });
}
