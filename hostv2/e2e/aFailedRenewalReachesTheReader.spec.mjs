// ─── A FAILED RENEWAL REACHES THE READER (live check of .6, 12/4/2026) ──────
// With an expired session, every renewal answering 503 and the API answering
// the held token 401, hostv2 never said the server was the problem: Updates
// and questions sat on "Loading updates… / Loading guests' questions… /
// Loading what the app sent…" at 10, 25 and 45 s, the Send sheet sat on
// "Checking your account…" with no Send button, and the renewal was asked
// again non-stop (15-17 times in 45 s on Updates, 30 on Send).
// The class: a renewal that fails without an answer never reached the reader
// (no terminal state, unbounded retries). The account client asked again for
// ~26 s on every session read and remembered nothing, and each reader reads
// the session several times in a row. Now the client remembers a renewal that
// got no answer (lib/supabaseClient), so every reader says it couldn't reach
// the server within seconds, and the renewal is asked at most once a minute.
// Same setup as the live check; every request is answered here and nothing is
// sent anywhere. Made-up watch party, guests at @example.com. Its own
// viewports, on its own 5277 bundle.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' };
const sess = (token, ttl = 999999) => ({ access_token: token, refresh_token: 'refresh-' + token, token_type: 'bearer', expires_in: ttl, expires_at: Math.floor(Date.now() / 1000) + ttl, user: USER });
const EV = {
  id: 'never-told', name: 'Game night at ours', type: 'Watch Party', createdAt: '2026-11-20', rsvpCode: 'never-told-code-0001',
  date: dateIn(2), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 13, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(1), hostName: 'Dana Lane', hostContact: '(555) 010-2299',
  vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Avery Stone', email: 'avery@example.com' }, { id: 'g2', name: 'Bo Reed', email: 'bo@example.com' }],
};
const SIGN_IN_TO = /Sign in/;
const STILL_WAITING = /Loading updates…|Loading guests’ questions…|Loading what the app sent…|Checking your account…/;

/** The live setup: the held session ran out, every renewal answers 503, the API answers the held token 401. */
const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  const seen = { refused: 0, renewed: 0, sent: [] };
  const now = new Date().toISOString();
  await page.route(`${PROJECT}/**`, async (route) => {
    const req = route.request();
    const url = req.url();
    const json = (b) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/auth/v1/token') && url.includes('refresh_token')) { seen.renewed += 1; return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Service Unavailable' }) }); }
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
    if (!u.pathname.startsWith('/api/public/') && auth !== 'Bearer renewed.token') {
      seen.refused += 1;
      return route.fulfill({ status: 401, json: { detail: 'Planner authentication required' } });
    }
    if (u.pathname.startsWith('/api/public/invite/')) return route.fulfill({ status: 200, json: { ok: true, event: { id: EV.id, name: EV.name, type: EV.type, date: EV.date, rsvpCode: EV.rsvpCode, goingCount: 0 } } });
    if (u.pathname.endsWith('/announcements')) return route.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 0, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
    if (u.pathname.endsWith('/invite-opens')) return route.fulfill({ status: 200, json: { guests: [], days: [] } });
    if (u.pathname.endsWith('/communication/sent')) return route.fulfill({ status: 200, json: { emails: [] } });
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
  }, [sess('held.token', -600), EV, EV.id]);
  await page.goto(BASE + '?elegant=1');
  await settled(page);
  return seen;
};


const toYourPlan = async (page) => {
  for (let i = 0; i < 3 && (await page.locator('.sheet, [data-parts-kit], [data-guests-kit]').count()); i += 1) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  const tabs = page.locator('[data-shell-tabs]');
  if (await tabs.count()) await tabs.getByRole('button', { name: 'Your plan', exact: true }).click();
};
const rowsSel = async (page) => ((await page.locator('[data-side-section]').count()) ? '[data-side-section]' : '[data-your-plan] [data-yp-section]');
const rowKey = (sel) => (sel.includes('side') ? 'data-side-section' : 'data-yp-section');
const openGuestsStep = async (page, step) => {
  await toYourPlan(page);
  const sel = await rowsSel(page);
  await page.locator(`[${rowKey(sel)}="guests"]`).first().click();
  await page.locator(`[data-guests-kit] [data-step="${step}"]`).click();
};

// Terminal within N s of opening; at most this many renewals asked in the window.
const N_SECONDS = 12;
const WINDOW_SECONDS = 30;
const MAX_RENEWALS = 3;
const CONNECTION = /check your connection/i;

for (const vp of [[390, 844], [1194, 834]]) {
  const at = `${vp[0]}`;

  test(`expired session, renewal 503, held token 401: Updates, questions and the sent log say they couldn't reach the server · ${at}`, async ({ page }) => {
    test.setTimeout(90_000);
    const t0 = Date.now();
    const seen = await boot(page, vp);
    await openGuestsStep(page, 'updates');
    const kit = page.locator('[data-guests-kit="updates"]');
    await expect(kit).toBeVisible();
    await expect(kit.locator('[data-updates-failed]')).toHaveText(CONNECTION, { timeout: N_SECONDS * 1000 });
    await expect(kit.locator('[data-questions-failed]')).toHaveText(CONNECTION, { timeout: N_SECONDS * 1000 });
    await expect(kit.locator('[data-went-note]')).toBeVisible({ timeout: N_SECONDS * 1000 });
    await expect(kit).not.toContainText(STILL_WAITING);
    await expect(kit).not.toContainText(SIGN_IN_TO);
    await page.waitForTimeout(Math.max(0, WINDOW_SECONDS * 1000 - (Date.now() - t0)));
    await expect(kit).not.toContainText(STILL_WAITING);
    expect(seen.refused).toBeGreaterThan(0);
    expect(seen.renewed).toBeGreaterThan(0);
    expect(seen.renewed).toBeLessThanOrEqual(MAX_RENEWALS);
  });

  test(`expired session, renewal 503, held token 401: the Send sheet says it couldn't reach the server, and sends nothing · ${at}`, async ({ page }) => {
    test.setTimeout(90_000);
    const t0 = Date.now();
    const seen = await boot(page, vp);
    await openGuestsStep(page, 'invite');
    const inv = page.locator('[data-guests-kit="invite"]');
    await expect(inv).toBeVisible();
    await inv.locator('[data-open-send]').click();
    const sheet = page.getByRole('dialog', { name: 'Send the invite' });
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('[data-acct-unreachable]')).toContainText(CONNECTION, { timeout: N_SECONDS * 1000 });
    await expect(sheet.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(sheet).not.toContainText(STILL_WAITING);
    await expect(sheet).not.toContainText(SIGN_IN_TO);
    await expect(sheet.locator('[data-send-email]')).toHaveCount(0);
    await page.waitForTimeout(Math.max(0, WINDOW_SECONDS * 1000 - (Date.now() - t0)));
    await expect(sheet).not.toContainText(STILL_WAITING);
    expect(seen.renewed).toBeGreaterThan(0);
    expect(seen.renewed).toBeLessThanOrEqual(MAX_RENEWALS);
    expect(seen.sent).toEqual([]);
  });
}
