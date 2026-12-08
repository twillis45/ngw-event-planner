// ─── A SIGNED-IN HOST IS NEVER TOLD TO SIGN IN (owner's iPad, 12/4/2026) ─────
// Signed in on v2026.12.04.1 at 1194, the owner's Messages page read "Sign in
// to post updates", "Sign in to see guests' questions" and "Sign in to see
// when guests opened the invite", and Send the invite said "Your latest
// changes didn't save… Check your connection". The server had refused the
// token her iPad still held, and every host read turned that 401 into "Sign
// in to…" without asking the account. Now one reader (apiAuth.authedFetch)
// renews the session once and asks again; the send gate names each cause.
//
// The SWEEP: signed in, every section and every Guests step, at 390 and 1194,
// shows no "Sign in to…". Then the owner's case: the server refuses the held
// token once; the pages renew it and load. Then a 2-guest email send on the
// default path reaches the send call. Made-up watch party, guests at
// @example.com; every request is answered here and nothing is sent anywhere.
// Its own viewports, on its own 5277 bundle.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' };
const sess = (token) => ({ access_token: token, refresh_token: 'refresh-' + token, token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER });
const EV = {
  id: 'never-told', name: 'Game night at ours', type: 'Watch Party', createdAt: '2026-11-20', rsvpCode: 'never-told-code-0001',
  date: dateIn(2), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 13, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(1), hostName: 'Dana Lane', hostContact: '(555) 010-2299',
  vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Avery Stone', email: 'avery@example.com' }, { id: 'g2', name: 'Bo Reed', email: 'bo@example.com' }],
};
const SIGN_IN_TO = /Sign in to/;

/** refuseHeld: the server refuses the token the device holds until it is renewed. */
const boot = async (page, [w, h], { refuseHeld = false } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  const seen = { refused: 0, renewed: 0, sent: [] };
  const now = new Date().toISOString();
  await page.route(`${PROJECT}/**`, async (route) => {
    const req = route.request();
    const url = req.url();
    const json = (b) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/auth/v1/token') && url.includes('refresh_token')) { seen.renewed += 1; return json(sess('renewed.token')); }
    if (url.includes('/auth/v1/user')) return json(USER);
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (url.includes('/rest/v1/events') && req.method() === 'GET') return json(url.includes('neq.') ? [] : [{ id: EV.id, data: EV, updated_at: now }]);
    if (url.includes('/rest/v1/events')) return json([{ id: EV.id, updated_at: new Date().toISOString() }]);
    return json(url.includes('/auth/v1/') ? {} : []);
  });
  await page.route(`${API}/**`, async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const auth = req.headers()['authorization'] || '';
    if (!u.pathname.startsWith('/api/public/') && refuseHeld && auth !== 'Bearer renewed.token') {
      seen.refused += 1;
      return route.fulfill({ status: 401, json: { detail: 'Planner authentication required' } });
    }
    if (u.pathname.startsWith('/api/public/invite/')) return route.fulfill({ status: 200, json: { ok: true, event: { id: EV.id, name: EV.name, type: EV.type, date: EV.date, rsvpCode: EV.rsvpCode, goingCount: 0 } } });
    if (u.pathname.endsWith('/announcements')) return route.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 0, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
    if (u.pathname.endsWith('/invite-opens')) return route.fulfill({ status: 200, json: { guests: [], days: [] } });
    if (u.pathname.endsWith('/communication/sent')) return route.fulfill({ status: 200, json: { emails: [] } });
    // The host's invitation picture is uploaded before an email goes out; the server answers with the card's version (backend invite_cards).
    if (req.method() === 'POST' && u.pathname === `/api/events/${EV.id}/invite-card`) return route.fulfill({ status: 200, json: { ok: true, version: 'e2e-card-v1' } });
    if (req.method() === 'POST' && /\/communication\/channels\/CLIENT\/messages$/.test(u.pathname)) {
      seen.sent.push(String((req.postDataJSON() || {}).recipient_email || ''));
      return route.fulfill({ status: 200, json: { id: 'm' + seen.sent.length, metadata: { delivery: { status: 'accepted' } } } });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.addInitScript(([s, e, id]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(s));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [id]: new Date().toISOString() }));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [sess('held.token'), EV, EV.id]);
  await page.goto(BASE + '?elegant=1');
  await settled(page);
  return seen;
};

const visibleText = (page) => page.evaluate(() => document.body.innerText);
const toYourPlan = async (page) => {
  for (let i = 0; i < 3 && (await page.locator('.sheet, [data-parts-kit], [data-guests-kit]').count()); i += 1) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  const tabs = page.locator('[data-shell-tabs]');
  if (await tabs.count()) await tabs.getByRole('button', { name: 'Your plan', exact: true }).click();
};
const rowsSel = async (page) => ((await page.locator('[data-side-section]').count()) ? '[data-side-section]' : '[data-your-plan] [data-yp-section]');
const rowKey = (sel) => (sel.includes('side') ? 'data-side-section' : 'data-yp-section');

const openUpdates = async (page) => {
  await toYourPlan(page);
  const sel = await rowsSel(page);
  await page.locator(`[${rowKey(sel)}="guests"]`).first().click();
  await page.locator('[data-guests-kit] [data-step="updates"]').click();
  await page.locator('[data-guests-kit="updates"]').waitFor();
  await page.waitForTimeout(800);
};

for (const vp of [[390, 844], [1194, 834]]) {
  const at = `${vp[0]}`;

  test(`SWEEP · signed in, no section and no Guests step says "Sign in to…" · ${at}`, async ({ page }) => {
    test.setTimeout(120_000);
    await boot(page, vp);
    await toYourPlan(page);
    const sel = await rowsSel(page);
    const keys = await page.locator(sel).evaluateAll((els, a) => els.map((el) => el.getAttribute(a)), rowKey(sel));
    expect(keys.length).toBeGreaterThan(8);
    const told = [];
    for (const k of keys) {
      await toYourPlan(page);
      const row = page.locator(`[${rowKey(sel)}="${k}"]`).first();
      if (!(await row.isVisible())) continue;
      await row.click();
      await page.waitForTimeout(700);
      const steps = page.locator('[data-guests-kit] [data-step]');
      const stepKeys = k === 'guests' ? await steps.evaluateAll((els) => els.map((el) => el.getAttribute('data-step'))) : [];
      const m = (await visibleText(page)).match(SIGN_IN_TO);
      if (m) told.push(k);
      for (const st of stepKeys) {
        const step = page.locator(`[data-guests-kit] [data-step="${st}"]`).first();
        if (!(await step.count())) { await toYourPlan(page); await row.click(); await page.waitForTimeout(500); }
        if (!(await page.locator(`[data-guests-kit] [data-step="${st}"]`).first().isVisible())) continue;
        await page.locator(`[data-guests-kit] [data-step="${st}"]`).first().click();
        await page.waitForTimeout(700);
        if (SIGN_IN_TO.test(await visibleText(page))) told.push('guests/' + st);
        await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      }
    }
    expect(told).toEqual([]);
  });

  test(`the server refuses the held token once: Messages renews it and loads, with no "Sign in to…" · ${at}`, async ({ page }) => {
    const seen = await boot(page, vp, { refuseHeld: true });
    await openUpdates(page);
    const kit = page.locator('[data-guests-kit="updates"]');
    await expect(kit.locator('[data-updates-failed]')).toHaveCount(0);
    await expect(kit.locator('[data-questions-failed]')).toHaveCount(0);
    await expect(kit).not.toContainText(SIGN_IN_TO);
    await expect(kit.locator('h3.sh', { hasText: 'Post an update' })).toBeVisible();
    expect(seen.refused).toBeGreaterThan(0);
    expect(seen.renewed).toBeGreaterThan(0);
  });

  test(`signed in, a 2-guest email send on the default path reaches the send call · ${at}`, async ({ page }) => {
    const seen = await boot(page, vp);
    await toYourPlan(page);
    const sel = await rowsSel(page);
    await page.locator(`[${rowKey(sel)}="guests"]`).first().click();
    await page.locator('[data-guests-kit] [data-step="invite"]').click();
    const inv = page.locator('[data-guests-kit="invite"]');
    await expect(inv).toBeVisible();
    await inv.locator('[data-open-send]').click();
    const sheet = page.getByRole('dialog', { name: 'Send the invite' });
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('[data-who="email"]')).toContainText('Email · 2 guests');
    await sheet.locator('[data-send-email]').click();
    await expect(sheet.locator('[data-send-result]')).toHaveText('Emailed 2 guests.', { timeout: 15_000 });
    await expect(sheet.locator('[data-send-gate]')).toHaveCount(0);
    expect(seen.sent.sort()).toEqual(['avery@example.com', 'bo@example.com']);
  });
}
