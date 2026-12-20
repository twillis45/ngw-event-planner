// ─── A PLAN FROM ANOTHER ACCOUNT SAYS WHERE IT LIVES (owner's iPad, 12/3/2026,
// about 9:30 AM EST) ─────────────────────────────────────────────────────────
// A plan made while signed in to one account was opened on an iPad signed in
// to another. You & settings → This event called it a conflict, then said "The
// other copy is no longer in your account…" with no way on. It is neither: the
// plan is saved to the first account. Now the block says so, names both
// accounts, and offers Sign in as that account, Save a copy to this account,
// and Remove from this device (behind a confirm). No Keep this / Use that, no
// Retry, and a write made for the first account is never sent into this one.
// (Retry in the main account: e2e/retryIsThisPlansOwn.spec.mjs.)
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

// Signed in as the test account; the plan was saved to the main account and
// has an edit made here waiting, tagged with its own account.
const WATCH = plan('watch-party', 'Ryan’s Watch Party', { passPurchased: true, passPurchasedAt: '2026-12-01T12:00:00Z' });
const crossAccount = (vp) => ({ email: 'sam.test@example.com', studio: TEST3, seed: {
  'ngw-hostv2-custom-events': [WATCH], 'ngw-hostv2-last-event': WATCH.id,
  'ngw-cache-owner': { [WATCH.id]: { studio: MAIN, email: 'dana.lane@example.com' } },
  'ngw-cache-pending': [{ type: 'upsert', id: WATCH.id, data: { ...WATCH, name: 'Ryan’s Watch Party (edited)' }, base: null, account: MAIN, ts: 1 }],
} });

for (const vp of [[390, 844], [1194, 834]]) {
  test(`a plan saved to another account says where it lives, with three ways on and nothing written here · ${vp[0]}`, async ({ page }) => {
    const writes = await boot(page, vp, crossAccount(vp));
    const sheet = page.locator('.sheet').last();
    await expect(sheet.getByText('This plan is saved to another account', { exact: true })).toBeVisible({ timeout: 15_000 });
    const box = sheet.locator('[data-not-in-account]');
    await expect(box).toContainText('It was made while you were signed in as dana.lane@example.com. You’re signed in as sam.test@example.com, so changes here stay on this device until you switch back.');
    await expect(box).toContainText('Sign in as dana.lane@example.com');
    await expect(box).toContainText('Its guests, replies and sends are there.');
    await expect(box.locator('[data-switch-account]')).toHaveText('Switch account');
    await expect(box).toContainText('Save a copy to this account');
    await expect(box).toContainText('Makes a new plan here. Replies and invite records stay with the original.');
    await expect(box.locator('[data-save-copy]')).toHaveText('Save a copy');
    await expect(box).toContainText('Remove from this device');
    await expect(box).toContainText('Deletes this copy here only. The original account keeps its plan.');
    await expect(box.locator('[data-remove-here]')).toHaveText('Remove…');
    // Not a conflict, not a failure.
    await expect(sheet.locator('[data-conflict-choice]')).toHaveCount(0);
    await expect(sheet.getByRole('button', { name: 'Retry now' })).toHaveCount(0);
    await expect(sheet).not.toContainText('no longer in your account');
    await expect(sheet).not.toContainText('couldn’t reach your account');
    await shot(page, `1-saved-to-another-account-${vp[0]}`);
    // The main account's write was never sent into the test account.
    expect(writes.filter(w => /\/rest\/v1\/events/.test(w.url))).toEqual([]);
    const q = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]'));
    expect(q.map(o => [o.id, o.account])).toEqual([[WATCH.id, MAIN]]);
  });

  test(`remove from this device asks first, then drops only this copy · ${vp[0]}`, async ({ page }) => {
    const writes = await boot(page, vp, crossAccount(vp));
    const sheet = page.locator('.sheet').last();
    const box = sheet.locator('[data-not-in-account]');
    await box.locator('[data-remove-here]').click();
    const confirm = box.locator('[data-remove-here-confirm]');
    await expect(confirm).toContainText('Remove “Ryan’s Watch Party” from this device? Its account keeps it.');
    await shot(page, `2-remove-confirm-${vp[0]}`);
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(confirm).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).length)).toBe(1);
    await box.locator('[data-remove-here]').click();
    await box.locator('[data-remove-here-yes]').click();
    // The toast and the screen-reader live region (#neu-ax-live, 1a6d40a81, 12/12/2026) both carry the sentence; the line the host sees is the one that is not the live region.
    await expect(page.getByText('Removed “Ryan’s Watch Party” from this device. Its account keeps it.').and(page.locator(':not(.neu-ax-live)'))).toBeVisible({ timeout: 8000 });
    const left = await page.evaluate(() => ({
      customs: JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').map(e => e.id),
      queue: JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]').map(o => o.id),
      tomb: JSON.parse(localStorage.getItem('ngw-hostv2-deleted-events') || '[]'),
    }));
    expect(left.customs).not.toContain(WATCH.id);
    expect(left.queue).not.toContain(WATCH.id);
    // No tombstone and no cloud delete: its own account keeps it and brings it back.
    expect(left.tomb).not.toContain(WATCH.id);
    expect(writes.filter(w => /\/rest\/v1\/events/.test(w.url))).toEqual([]);
  });

  test(`save a copy makes a new plan in this account, without the replies · ${vp[0]}`, async ({ page }) => {
    const writes = await boot(page, vp, crossAccount(vp));
    const box = page.locator('.sheet').last().locator('[data-not-in-account]');
    await box.locator('[data-save-copy]').click();
    // The toast and the screen-reader live region (#neu-ax-live, 1a6d40a81, 12/12/2026) both carry the sentence; the line the host sees is the one that is not the live region.
    await expect(page.getByText('Saved a copy to this account. The original stays with its account.').and(page.locator(':not(.neu-ax-live)'))).toBeVisible({ timeout: 8000 });
    // Owner, 12/3/2026: the copy is named as one; a pass bought there stays there.
    await expect.poll(() => writes.filter(w => /\/rest\/v1\/events/.test(w.url)).length, { timeout: 10_000 }).toBeGreaterThan(0);
    const sent = writes.filter(w => /\/rest\/v1\/events/.test(w.url));
    for (const w of sent) {
      const row = Array.isArray(w.body) ? w.body[0] : w.body;
      expect(row.id).not.toBe(WATCH.id);
      expect(row.studio_id).toBe(TEST3);
      const g = (row.data.guests || [])[0];
      expect(g.name).toBe('Ryan');
      expect(g.rsvp).toBeUndefined();
      expect(row.data.rsvpCode).not.toBe(WATCH.rsvpCode);
      expect(row.data.name).toBe('Ryan’s Watch Party (copy)');
      expect(row.data.passPurchased).not.toBe(true);
    }
    // The original stays here, untouched, with its account's write still waiting.
    const st = await page.evaluate(() => ({
      customs: JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').map(e => e.id),
      queue: JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]').map(o => [o.id, o.account]),
    }));
    expect(st.customs).toContain(WATCH.id);
    expect(st.queue).toContainEqual([WATCH.id, MAIN]);
  });
}
