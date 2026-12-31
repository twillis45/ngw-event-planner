// ─── AN EDIT FROM ANOTHER DEVICE ARRIVES WHEN SHE COMES BACK (12/5/2026) ────
// The sign-in work now runs once per account per page load (theSignInWorkRuns-
// Once). Before that, switching back to a tab re-pulled the account, but only
// as a side effect: Supabase says "signed in" again when a tab comes back into
// view. With that gone, a laptop tab left open kept showing the plan as it was
// before she edited it on her phone, until she reloaded.
// Now coming back to the tab pulls the plans (and sends anything queued), and
// nothing else: no co-host claim, no profile, no sign-in upload. At most once
// in 30 seconds, never while a pull is still out.
// Made-up account at @example.com; every request is answered here, nothing is
// sent anywhere. Its own viewports, 390 and 1194, on its own 5277 bundle.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const T_LOADED = '2026-12-05T12:00:00.000000+00:00';
const T_PHONE = '2026-12-05T12:05:00.000000+00:00';
const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' },
});
const EV = () => ({
  id: 'pull-on-return', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'pull-on-return-code-01',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 1, guestCountSource: 'host', hostName: 'Dana Lane', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Avery Stone', email: 'avery@example.com' }],
});

// The browser hides the tab, then shows it again.
const setVisibility = (page, v) => page.evaluate((state) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => state === 'hidden' });
  document.dispatchEvent(new Event('visibilitychange'));
}, v);
const hideAndShow = async (page) => { await setVisibility(page, 'hidden'); await setVisibility(page, 'visible'); };

async function land(page, w, h, { cohosted = false } = {}) {
  await page.setViewportSize({ width: w, height: h });
  const ev = EV();
  // The account's copy. `row` changes when "the phone" saves.
  const s = { row: { id: ev.id, data: ev, updated_at: T_LOADED }, pulls: 0, stampReads: 0, claims: 0, profile: 0 };
  await page.route(`${PROJECT}/**`, async (route) => {
    const req = route.request();
    const url = req.url();
    const json = (b) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (url.includes('/rest/v1/studio_settings')) s.profile++;
    if (url.includes('/rest/v1/events') && req.method() === 'GET') {
      // One pull is two reads: her own plans (studio_id=eq) and plans she co-hosts (neq).
      // The poll's light read asks for no `data`: counted apart from a pull.
      const light = !new URL(url).searchParams.get('select').split(',').includes('data');
      // A co-hosted plan is in another studio: only the neq read returns it.
      if (url.includes('studio_id=eq.') !== cohosted) {
        const row = { ...s.row, ...(cohosted ? { studio_id: 'aaaaaaaa-2222-3333-4444-555555555555' } : {}) };
        if (light) { s.stampReads++; return json([{ id: row.id, updated_at: row.updated_at }]); }
        s.pulls++; return json([row]);
      }
      return json([]);
    }
    // Every write is answered here and goes nowhere.
    return json(url.includes('/auth/v1/') ? {} : []);
  });
  await page.route(`${API}/**`, (route) => {
    if (new URL(route.request().url()).pathname === '/api/cohosts/claim') s.claims++;
    return route.fulfill({ status: 200, contentType: 'application/json', body: route.request().method() === 'POST' ? '{}' : '[]' });
  });
  await page.addInitScript(([sess, e, stamp]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ ...e, _cloudUpdatedAt: stamp }]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [session(), ev, T_LOADED]);
  await page.goto(BASE + '?parts=new');
  await settled(page);
  await expect(page.locator('body')).toContainText('Supper at ours');
  await expect.poll(() => s.pulls, { message: 'the sign-in pull' }).toBeGreaterThanOrEqual(1);
  // Let the sign-in run finish, then outlast the 30-second limit it started.
  await page.waitForTimeout(31_000);
  return s;
}

// ─── AND WHILE IT STAYS OPEN (item 44, 12/30/2026) ──────────────────────────
// No tab switch: the poll (useAccountPoll) asks for ids and stamps every 30s.
const phoneSaves = (s, name) => { s.row = { id: s.row.id, data: { ...s.row.data, name }, updated_at: T_PHONE }; };

for (const [w, h] of [[390, 844], [1210, 834]]) {
  test(`an edit made on the phone arrives while the plan stays open · ${w}`, async ({ page }) => {
    test.setTimeout(120_000);
    const s = await land(page, w, h);
    const at = s.pulls;
    phoneSaves(s, 'Supper on the porch');
    await page.waitForTimeout(31_000);   // one poll interval
    expect(s.stampReads, 'the poll asked').toBeGreaterThanOrEqual(1);
    await expect(page.locator('body')).toContainText('Supper on the porch', { timeout: 10_000 });
    await page.waitForTimeout(31_000);
    expect(s.pulls - at, 'one full pull for one edit').toBe(1);
  });

  test(`a co-host's edit to a shared plan arrives while it stays open · ${w}`, async ({ page }) => {
    test.setTimeout(120_000);
    const s = await land(page, w, h, { cohosted: true });
    phoneSaves(s, 'Supper on the porch');
    await page.waitForTimeout(31_000);
    await expect(page.locator('body')).toContainText('Supper on the porch', { timeout: 10_000 });
  });

  test(`typing is not interrupted; the edit arrives once she is done · ${w}`, async ({ page }) => {
    test.setTimeout(120_000);
    const s = await land(page, w, h);
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'typing-here'; document.body.appendChild(i); i.focus(); });
    const pulls = s.pulls;
    phoneSaves(s, 'Supper on the porch');
    await page.waitForTimeout(40_000);
    expect(s.pulls - pulls, 'full pulls while a field has focus').toBe(0);
    await expect(page.locator('body')).not.toContainText('Supper on the porch');
    await page.evaluate(() => document.getElementById('typing-here').remove());
    await expect(page.locator('body')).toContainText('Supper on the porch', { timeout: 10_000 });
  });

  test(`a hidden tab asks the account nothing · ${w}`, async ({ page }) => {
    test.setTimeout(120_000);
    const s = await land(page, w, h);
    await setVisibility(page, 'hidden');
    const at = { stamps: s.stampReads, pulls: s.pulls };
    await page.waitForTimeout(65_000);
    expect({ stamps: s.stampReads - at.stamps, pulls: s.pulls - at.pulls }).toEqual({ stamps: 0, pulls: 0 });
  });
}

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`an edit made on the phone shows when she comes back to the tab, with no reload · ${w}`, async ({ page }) => {
    test.setTimeout(120_000);
    const s = await land(page, w, h);
    const at = { pulls: s.pulls, claims: s.claims, profile: s.profile };
    let reloads = 0;
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) reloads++; });
    // The phone renames the plan; the account's copy moves on.
    s.row = { id: s.row.id, data: { ...s.row.data, name: 'Supper on the porch' }, updated_at: T_PHONE };
    await hideAndShow(page);
    await expect(page.locator('body')).toContainText('Supper on the porch', { timeout: 10_000 });
    await page.waitForTimeout(2_000);
    expect(reloads, 'page reloads').toBe(0);
    expect(s.pulls - at.pulls, 'pulls for one return').toBe(1);
    expect(s.claims - at.claims, 'co-host claims after landing').toBe(0);
    expect(s.profile - at.profile, 'profile syncs after landing').toBe(0);
  });

  test(`five quick returns in two seconds pull once · ${w}`, async ({ page }) => {
    test.setTimeout(120_000);
    const s = await land(page, w, h);
    const at = { pulls: s.pulls, claims: s.claims };
    for (let i = 0; i < 5; i++) { await hideAndShow(page); await page.waitForTimeout(400); }
    await page.waitForTimeout(3_000);
    expect(s.pulls - at.pulls, 'pulls for five returns').toBe(1);
    expect(s.claims - at.claims, 'co-host claims after landing').toBe(0);
  });
}
