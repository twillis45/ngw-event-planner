// ─── A REPLY CHANGED ON TWO DEVICES IS SAID (owner decision 7, #492, 12/5/2026) ─
// Device A set Avery's RSVP to No and saved; this browser is device B, still
// holding the version it loaded, and sets it to Maybe. B's save is refused as
// stale and merged per item (lib/mergePlan): a guest's reply both devices
// changed takes the account's value, which may be the guest's own answer. So
// it is said, with both values, and stays until she answers it: "Use mine"
// puts Maybe back (with an Undo), or she dismisses it, from the toast or a
// page's own status line.
// The harness is twoDevicesChecksCombine's: the synctest bundle on 5244, a
// fake Supabase project nothing can reach, a made-up session at @example.com,
// and a small stateful account (a conditional UPDATE lands only against the
// version the row is at). Its own viewports, 390 and 1194.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const BASE = previewUrl(Number(process.env.PW_SYNCTEST_PORT || 5244));
const PROJECT = 'https://synctest.supabase.co';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const EVENT_ID = 'ev-two-replies';
const T1 = '2026-12-05T10:00:00.000Z';   // the version this device loaded
const T2 = '2026-12-05T10:05:00.000Z';   // device A's write

const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' },
});
const EV = () => ({
  id: EVENT_ID, name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20T10:00:00.000Z',
  date: '2027-06-17', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 1, guestCountSource: 'host', totalBudget: 2000, budget: [], vendors: [], timeline: [],
  guests: [{ id: 'g1', name: 'Avery Stone', email: 'avery@example.com', rsvp: '' }],
});
const rsvpOf = (data) => ((data.guests || []).find((g) => g.id === 'g1') || {}).rsvp;

const install = async (page) => {
  const account = { stamp: T1, data: EV(), n: 0 };
  const seen = { aWrote: false, refused: 0 };
  await page.route(`${PROJECT}/**`, async (route) => {
    const req = route.request();
    const url = decodeURIComponent(req.url());
    const json = (b, st = 200) => route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (url.includes('/rest/v1/events')) {
      if (req.method() === 'GET') {
        if (url.includes('studio_id=neq.')) return json([]);
        if (/select=updated_at,data/.test(url)) return json({ updated_at: account.stamp, data: account.data });
        return json([{ id: EVENT_ID, data: account.data, updated_at: account.stamp }]);
      }
      if (req.method() === 'PATCH') {
        const body = JSON.parse(req.postData() || '{}');
        // Device A's reply lands just before B's first save of a reply.
        if (!seen.aWrote && rsvpOf(body.data || {})) {
          seen.aWrote = true;
          account.data = { ...account.data, guests: account.data.guests.map((g) => (g.id === 'g1' ? { ...g, rsvp: 'No' } : g)) };
          account.stamp = T2;
        }
        const lte = (url.match(/updated_at=lte\.([^&]+)/) || [])[1];
        if (!(lte && Date.parse(account.stamp) <= Date.parse(lte))) { seen.refused++; return json([]); }
        account.data = body.data;
        account.stamp = new Date(Date.parse(T2) + 60000 * (++account.n)).toISOString();
        return json([{ id: EVENT_ID, updated_at: account.stamp }]);
      }
      return json([]);
    }
    return json(url.includes('/auth/v1/') ? {} : []);
  });
  await page.addInitScript(([sess, ev]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sb-synctest-auth-token', JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [session(), EV()]);
  return { account, seen };
};
const localRsvp = (page) => page.evaluate((id) => {
  const ev = (JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')).find((e) => e && e.id === id) || {};
  return ((ev.guests || []).find((g) => g.id === 'g1') || {}).rsvp;
}, EVENT_ID);

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`a reply both devices changed is said with both values, stays, and "Use mine" puts hers back · ${w}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: h });
    const { account, seen } = await install(page);
    await page.goto(BASE + '?elegant=1&guests=old');   // the roster with the reply picker
    await settled(page);
    await page.waitForTimeout(2000);   // the sign-in pull records version T1
    await openSectionByName(page, PART_NAME.guests, { settle: 700 });
    await page.locator('.grow > button[aria-expanded]').first().click({ timeout: 5000 });
    await page.locator('[role="radiogroup"]').first().locator('[role="radio"]', { hasText: /^Maybe$/ }).click({ timeout: 5000 });

    const notice = page.locator('.toast', { hasText: 'Avery Stone’s RSVP is “No” from another device. You had “Maybe.”' });
    await expect(notice).toBeVisible({ timeout: 15_000 });
    expect(seen.aWrote, 'device A wrote first').toBe(true);
    expect(seen.refused, 'B’s save was refused, then merged').toBeGreaterThan(0);
    expect(rsvpOf(account.data), 'the account keeps the other device’s reply').toBe('No');
    expect(await localRsvp(page)).toBe('No');
    await expect(page.locator('[data-conflict-choice]')).toHaveCount(0);

    // It reports a value of hers that was replaced: it does not time out.
    await page.waitForTimeout(8000);
    await expect(notice).toBeVisible();
    await expect(notice.getByRole('button', { name: 'Got it' })).toBeVisible();

    // A page's own status line carries it the same way: both choices.
    await openSectionByName(page, nameRe(PART_NAME.food));
    const line = page.locator('[data-done]', { hasText: 'Avery Stone’s RSVP is “No” from another device.' });
    await expect(line).toBeVisible({ timeout: 8000 });
    await expect(line.getByRole('button', { name: 'Got it' })).toBeVisible();

    await line.getByRole('button', { name: 'Use mine' }).click();
    const back = page.locator('.toast, [data-done]', { hasText: 'Your answer is back.' });
    await expect(back).toBeVisible({ timeout: 5000 });
    expect(await localRsvp(page)).toBe('Maybe');
    await expect.poll(() => rsvpOf(account.data), { timeout: 10_000 }).toBe('Maybe');

    await back.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(() => localRsvp(page), { timeout: 5000 }).toBe('No');
  });
}
