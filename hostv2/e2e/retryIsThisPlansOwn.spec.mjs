// ─── RETRY IS THIS PLAN'S OWN (owner's report, 12/3/2026, about 9:45 AM EST) ──
// In her main account, You & settings → This event read "Synced · just now"
// with a "Retry now" button, and Retry said "Still couldn't reach your
// account…". The waiting write belonged to another account's plan. Retry now
// shows only for a plan with its own unsent write, tries only that plan, and
// says only its result. A write held for another account is never sent here.
// Made-up accounts and guests; every non-GET is mocked or aborted.
// Its own viewports, 390 and 1194, on its own 5277 bundle.
import fs from 'node:fs';
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const MAIN = '11111111-1111-4111-8111-111111111111';
const TEST3 = '33333333-3333-4333-8333-333333333333';
const shot = async (page, name) => {
  const dir = process.env.RENDER_DIR;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  const at = page.locator('.sheet').last().getByText('This event', { exact: true });
  await at.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${dir}/${name}.png` });
};
const session = (email) => ({ access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email, aud: 'authenticated', role: 'authenticated' } });
const plan = (id, name, extra = {}) => ({ id, name, type: 'Watch Party', createdAt: '2026-11-28', rsvpCode: id + '-code-01',
  date: dateIn(10), startTime: '16:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '8 Oak Ct', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 2, guestCountSource: 'host', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ryan', email: 'ryan@example.com', rsvp: 'yes', rsvpAt: '2026-12-01' }], ...extra });

const boot = async (page, [w, h], { email, studio, seed }) => {
  await page.setViewportSize({ width: w, height: h });
  const writes = [];
  await page.route(`${PROJECT}/**`, (route) => {
    const req = route.request();
    const url = req.url();
    if (url.includes('/rest/v1/studio_members')) return route.fulfill({ status: 200, json: [{ studio_id: studio, role: 'owner' }] });
    if (url.includes('/rest/v1/events') && req.method() !== 'GET') {
      let body = null; try { body = req.postDataJSON(); } catch { body = null; }
      writes.push({ method: req.method(), url, body });
      const row = Array.isArray(body) ? body[0] : body;
      return route.fulfill({ status: 201, json: [{ id: (row && row.id) || 'x', updated_at: '2026-12-03T15:00:00.000000+00:00' }] });
    }
    if (req.method() !== 'GET') { writes.push({ method: req.method(), url }); return route.abort(); }
    return route.fulfill({ status: 200, json: url.includes('/auth/v1/') ? {} : [] });
  });
  await page.route(`${API}/**`, (route) => (route.request().method() === 'GET' ? route.fulfill({ status: 200, json: [] }) : route.abort()));
  await page.addInitScript(([sess, s]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Sam Test' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [session(email), seed]);
  await page.goto(BASE + '?elegant=1');
  await settled(page);
  await page.waitForTimeout(2000);
  await openSectionByName(page, 'You & settings', { settle: 700 });
  await expect(page.locator('#sheet-title')).toHaveText('You & settings', { timeout: 8000 });
  return writes;
};

for (const vp of [[390, 844], [1194, 834]]) {
  // Back in the main account: this plan is synced; another plan's write waits.
  test(`a synced plan shows no Retry while another plan's write waits · ${vp[0]}`, async ({ page }) => {
    const mine = plan('main-plan', 'Supper at ours', { _cloudUpdatedAt: '2026-12-03T14:00:00.000000+00:00' });
    await boot(page, vp, { email: 'dana.lane@example.com', studio: MAIN, seed: {
      'ngw-hostv2-custom-events': [mine], 'ngw-hostv2-last-event': mine.id,
      'ngw-cache-owner': { [mine.id]: { studio: MAIN, email: 'dana.lane@example.com' }, other: { studio: TEST3, email: 'sam.test@example.com' } },
      'ngw-cache-pending': [{ type: 'upsert', id: 'other', data: { id: 'other', name: 'Mom’s 80th' }, base: null, account: TEST3, ts: 1 }],
    } });
    const sheet = page.locator('.sheet').last();
    await expect(sheet.getByText(/^Synced · /)).toBeVisible({ timeout: 15_000 });
    await expect(sheet.getByRole('button', { name: 'Retry now' })).toHaveCount(0);
    await expect(sheet).not.toContainText('couldn’t reach your account');
    await shot(page, `3-synced-no-retry-${vp[0]}`);
  });

  test(`Retry tries only this plan and says only its result · ${vp[0]}`, async ({ page }) => {
    const mine = plan('main-plan', 'Supper at ours');
    const writes = await boot(page, vp, { email: 'dana.lane@example.com', studio: MAIN, seed: {
      'ngw-hostv2-custom-events': [mine], 'ngw-hostv2-last-event': mine.id,
      'ngw-cache-owner': { other: { studio: TEST3, email: 'sam.test@example.com' } },
      'ngw-cache-pending': [
        { type: 'upsert', id: 'other', data: { id: 'other', name: 'Mom’s 80th' }, base: null, account: TEST3, ts: 1 },
      ],
      // This plan's own write is queued after boot (below), so the boot flush can't take it.
    } });
    await page.evaluate((m) => {
      const q = JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]');
      q.push({ type: 'upsert', id: m.id, data: m, base: null, ts: 2 });
      localStorage.setItem('ngw-cache-pending', JSON.stringify(q));
    }, mine);
    // Reopen the sheet so it reads the queue again.
    await page.keyboard.press('Escape');
    await openSectionByName(page, 'You & settings', { settle: 700 });
    const sheet = page.locator('.sheet').last();
    const retry = sheet.getByRole('button', { name: 'Retry now' });
    await expect(retry).toBeVisible({ timeout: 15_000 });
    await retry.click();
    // The toast and the screen-reader live region (#neu-ax-live, 1a6d40a81, 12/12/2026) both carry the sentence: the line the host sees is the one that is not the live region, as coreJourneyTruth reads it (owner 12/26/2026, ruling 10).
    await expect(page.getByText('This plan synced to your account.').and(page.locator(':not(.neu-ax-live)'))).toBeVisible({ timeout: 10_000 });
    await expect(sheet).not.toContainText('couldn’t reach your account');
    const sent = writes.filter(w => /\/rest\/v1\/events/.test(w.url));
    expect(sent.some(w => /other/.test(JSON.stringify(w.body || '')))).toBe(false);
    const q = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]').map(o => o.id));
    expect(q).toEqual(['other']);
  });
}
