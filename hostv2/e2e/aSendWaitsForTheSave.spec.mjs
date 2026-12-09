// ─── A SEND WAITS FOR THE SAVE (owner report, 12/2/2026, about 11:25 PM EST;
// renders approved 12/3/2026: "Ok all") ──────────────────────────────────────
// "No email went out. 2 didn't get it — Ryan and Todd: not saved to your
// account yet." The server emails only an address in its SAVED copy of the
// plan, and "Send the invite" went out before a guest's new email had saved.
// This mock server does the same: it refuses (403) any address its saved copy
// does not hold, and the save takes a moment to land. Now the sheet saves
// first, then sends; when the save cannot land it says why and sends nothing.
// A guest with no email or phone is named, with two ways forward.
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
const EV = (guests) => ({
  id: 'send-waits', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'send-waits-code-0001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 2, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10), hostName: 'Dana Lane', hostContact: '(555) 010-2299',
  vendors: [], budget: [], timeline: [], guests,
});
const EMAIL_RE = /[A-Za-z0-9._%+-]+@example\.com/g;

/**
 * The mock account: `saved` is the set of addresses in its saved copy of the
 * plan. A save lands after `saveMs`, or fails (503) with `saveFails`.
 */
const boot = async (page, [w, h], ev, { saveMs = 0, saveFails = false } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  const saved = new Set();
  const sent = [];
  const refused = [];
  // Playwright's routes answer even with the context offline, so "offline"
  // here also fails every request the way a lost signal does.
  const net = { offline: false };
  await page.route(`${PROJECT}/**`, async (route) => {
    if (net.offline) return route.abort('internetdisconnected');
    const req = route.request();
    const url = req.url();
    const json = (b) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (url.includes('/rest/v1/events') && req.method() !== 'GET') {
      if (saveFails) return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
      const body = req.postData() || '';
      if (saveMs) await new Promise((r) => setTimeout(r, saveMs));
      for (const m of body.match(EMAIL_RE) || []) saved.add(m.toLowerCase());
      return json([]);
    }
    return json(url.includes('/auth/v1/') ? {} : []);
  });
  await page.route(`${API}/**`, async (route) => {
    if (net.offline) return route.abort('internetdisconnected');
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.startsWith('/api/public/invite/')) {
      return route.fulfill({ status: 200, json: { ok: true, event: { id: ev.id, name: ev.name, type: ev.type, date: ev.date, rsvpCode: ev.rsvpCode, goingCount: 0 } } });
    }
    // The host's invitation picture is uploaded before an email goes out; the server answers with the card's version (backend invite_cards).
    if (req.method() === 'POST' && url.pathname === `/api/events/${ev.id}/invite-card`) return route.fulfill({ status: 200, json: { ok: true, version: 'e2e-card-v1' } });
    if (req.method() === 'POST' && /\/communication\/channels\/CLIENT\/messages$/.test(url.pathname)) {
      const to = String((req.postDataJSON() || {}).recipient_email || '').toLowerCase();
      if (!saved.has(to)) { refused.push(to); return route.fulfill({ status: 403, json: { detail: 'Only an address saved on this event can be emailed.' } }); }
      sent.push(to);
      return route.fulfill({ status: 200, json: { id: 'm' + sent.length, metadata: { delivery: { status: 'accepted' } } } });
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
  }, [session(), ev]);
  await page.goto(BASE + '?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  return { saved, sent, refused, net };
};

const openSend = async (page) => {
  await page.locator('[data-guests-kit] [data-step="invite"]').click();
  const inv = page.locator('[data-guests-kit="invite"]');
  await expect(inv).toBeVisible();
  await inv.locator('[data-open-send]').click();
  const sheet = page.getByRole('dialog', { name: 'Send the invite' });
  await expect(sheet).toBeVisible();
  return sheet;
};

for (const vp of [[390, 844], [1194, 834]]) {
  const at = `${vp[0]}`;

  test(`an email typed a moment before Send goes out: the send waits for the save · ${at}`, async ({ page }) => {
    const acct = await boot(page, vp, EV([{ id: 'g1', name: 'Avery Stone' }]), { saveMs: 1500 });
    // Her new guest's email, typed and left; Send right after.
    const kit = page.locator('[data-guests-kit="guests"]');
    const avery = kit.getByRole('button', { name: /Avery Stone/ }).first();
    // The phone lists guests by reply, under "No reply yet"; the iPad lists them open.
    if (!(await avery.isVisible())) await kit.getByRole('button', { name: /No reply yet/ }).first().click();
    await avery.click();
    const email = page.locator('input[aria-label="Email"]');
    await email.fill('avery.new@example.com');
    // She leaves the field: Escape from inside it (the first Escape leaves a
    // field she typed in). Tab no longer will: Email now sits right under the
    // name (contact comes with the name, 12/5/2026), and Tab lands on Call/Email,
    // where Escape closes the pane. On the phone the guest is a sheet, and a
    // second Escape closes it.
    await email.press('Escape');
    if (vp[0] < 1000) await page.keyboard.press('Escape');
    const sheet = await openSend(page);
    await sheet.locator('[data-send-email]').click();
    await expect(sheet.locator('[data-send-result]')).toHaveText('Emailed 1 guest.', { timeout: 15_000 });
    expect(acct.sent).toEqual(['avery.new@example.com']);
    expect(acct.refused).toEqual([]);
  });

  test(`a save that can't land sends nothing, and says why with one thing to do · ${at}`, async ({ page }) => {
    const acct = await boot(page, vp, EV([{ id: 'g1', name: 'Avery Stone', email: 'avery@example.com' }]), { saveFails: true });
    const sheet = await openSend(page);
    await sheet.locator('[data-send-email]').click();
    // The server answered 503: not her connection, so it doesn't blame it
    // (owner's iPad, 12/4/2026: each cause in its own words).
    await expect(sheet.locator('[data-send-gate]')).toHaveText('Your latest changes didn’t reach your account, so nothing was sent. Tap Send again in a moment.', { timeout: 15_000 });
    await expect(sheet.locator('[data-send-email]')).toHaveText('Send again');
    await expect(sheet.locator('[data-send-result]')).toHaveCount(0);
    expect(acct.sent).toEqual([]);
    expect(acct.refused).toEqual([]);
  });

  test(`the signal drops after the sheet opens: the send names the connection, and sends nothing · ${at}`, async ({ page }) => {
    const acct = await boot(page, vp, EV([{ id: 'g1', name: 'Avery Stone', email: 'avery@example.com' }]));
    const sheet = await openSend(page);
    // Every request now fails the way a lost signal does. An edit made just
    // before stays queued; the send waits for it and names the real cause.
    acct.net.offline = true;
    await page.evaluate(() => {
      const k = 'ngw-hostv2-custom-events';
      const list = JSON.parse(localStorage.getItem(k) || '[]');
      localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: list[0].id, data: { ...list[0], name: list[0].name + ' ' } }]));
    });
    await sheet.locator('[data-send-email]').click();
    await expect(sheet.locator('[data-send-gate]')).toHaveText('You’re offline, so your latest changes didn’t save and nothing was sent. Check your connection, then tap Send again.', { timeout: 15_000 });
    await expect(sheet.locator('[data-send-result]')).toHaveCount(0);
    expect(acct.sent).toEqual([]);
  });

  test(`a guest with no email or phone is named, with two ways forward · ${at}`, async ({ page }) => {
    await boot(page, vp, EV([{ id: 'g1', name: 'Todd Rivers', email: 'todd.guest@example.com' }, { id: 'g2', name: 'Ryan Moore' }]));
    const sheet = await openSend(page);
    await expect(sheet.locator('[data-who="email"]')).toContainText('Email · 1 guest');
    await expect(sheet.locator('[data-who="none"]')).toContainText('Can’t reach yet · 1');
    await expect(sheet.locator('[data-who="none"]')).toContainText('Ryan Moore');
    await expect(sheet.locator('[data-no-contact]')).toContainText('Ryan Moore has no email or phone yet. Add an email or phone here, or copy the invite and send it yourself.');
    await expect(sheet.getByRole('button', { name: 'Copy the invite for Ryan Moore' })).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Send to one guest at a time' })).toBeVisible();
    await expect(sheet.getByText(/Send to one guest instead/)).toHaveCount(0);
  });
}
