// ─── TWO DEVICES' CHECKS COMBINE (owner decision 7, 12/5/2026) ──────────────
// Two people shop from one plan. Device A checked a line off and saved; this
// browser is device B, still holding the version it loaded, and checks off the
// whole Drinks shelf. B's save is refused as stale (the account moved on).
// Until now that asked "Keep mine" / "Use the newer version" for the whole
// plan, and foodGot is one map, so either choice dropped one person's checks.
// Now the refused save is merged per item (lib/mergePlan, lib/api/events) and
// written: both sides' checks reach the account and this device, and nothing
// is asked.
// The harness is crossDeviceSync's: the synctest bundle on 5244, a fake
// Supabase project nothing can reach, a made-up session at @example.com, and
// every request answered here (the account is a small stateful mock: a
// conditional UPDATE lands only against the version the row is at).
// Its own viewports, 390 and 1194.
import { test, expect, settled, sheetSettled, openSectionByName, toFoodSheet } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const BASE = previewUrl(Number(process.env.PW_SYNCTEST_PORT || 5244));
const PROJECT = 'https://synctest.supabase.co';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const EVENT_ID = 'ev-two-shoppers';
const T1 = '2026-12-05T10:00:00.000Z';   // the version this device loaded
const T2 = '2026-12-05T10:05:00.000Z';   // device A's write
const A_ITEM = 'device-a-line';          // the line device A checked off

const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' },
});
const EV = () => ({
  id: EVENT_ID, name: 'Mom’s 80th', type: 'Birthday', createdAt: '2026-11-20T10:00:00.000Z',
  date: '2027-06-17', endDate: '2027-06-21', isDestination: true, venueCity: 'Santa Fe', state: 'NM',
  guestMode: 'count', guestCount: 10, totalBudget: 4000, budget: [], vendors: [], guests: [],
  foodChoices: { alcohol: 'Beer + wine' }, foodGot: {},
});

// Click by visible text (oneTapForAShelf: the labels are multi-line).
const tapText = (page, src) => page.evaluate((s) => {
  const rx = new RegExp(s, 'i');
  const el = [...document.querySelectorAll('button,[role="button"],a')]
    .find((x) => rx.test((x.innerText || x.textContent || '').trim()));
  if (!el) return null;
  el.click();
  return (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60);
}, src);

const install = async (page) => {
  const account = { stamp: T1, data: EV(), n: 0 };
  const seen = { patches: [], refusedWithB: 0, aWrote: false };
  await page.route(`${PROJECT}/**`, async (route) => {
    const req = route.request();
    const url = decodeURIComponent(req.url());
    const json = (b, st = 200) => route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (url.includes('/rest/v1/events')) {
      if (req.method() === 'GET') {
        if (url.includes('studio_id=neq.')) return json([]);                       // plans co-hosted: none
        if (/select=updated_at,data/.test(url)) return json({ updated_at: account.stamp, data: account.data });
        return json([{ id: EVENT_ID, data: account.data, updated_at: account.stamp }]);
      }
      if (req.method() === 'PATCH') {
        const body = JSON.parse(req.postData() || '{}');
        const got = (body.data && body.data.foodGot) || {};
        // Device A checked its line off and saved just before B's first check
        // reached the account.
        if (!seen.aWrote && Object.keys(got).some((k) => got[k] === true)) {
          seen.aWrote = true;
          account.data = { ...account.data, foodGot: { ...(account.data.foodGot || {}), [A_ITEM]: true } };
          account.stamp = T2;
        }
        const lte = (url.match(/updated_at=lte\.([^&]+)/) || [])[1];
        const lands = !!lte && Date.parse(account.stamp) <= Date.parse(lte);
        seen.patches.push({ lte, lands, foodGot: got });
        if (!lands) { if (Object.keys(got).length) seen.refusedWithB++; return json([]); }
        account.data = body.data;
        account.stamp = new Date(Date.parse(T2) + 60000 * (++account.n)).toISOString();
        return json([{ id: EVENT_ID, updated_at: account.stamp }]);
      }
      return json([]);   // a blind upsert: never expected here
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
    window.__toastsSeen = [];
    setInterval(() => {
      const n = document.querySelector('div.toast');
      const t = n ? (n.innerText || '').replace(/\s+/g, ' ').trim() : '';
      if (t && !window.__toastsSeen.includes(t)) window.__toastsSeen.push(t);
    }, 80);
  }, [session(), EV()]);
  return { account, seen };
};

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`device B's refused save is merged: both devices' checks survive, nothing is asked · ${w}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: h });
    const { account, seen } = await install(page);
    await page.goto(BASE + '?elegant=1');
    await settled(page);
    await page.waitForTimeout(2000);   // the sign-in pull records version T1
    await openSectionByName(page, nameRe(PART_NAME.food));
    await toFoodSheet(page);
    await tapText(page, '^Shop$');
    await sheetSettled(page);
    await tapText(page, 'The list[\\s\\S]*item');
    await sheetSettled(page);
    await tapText(page, 'Drinks[\\s\\S]*bought');
    await page.waitForTimeout(900);
    expect(await tapText(page, 'Check off all'), 'the shelf button').toBeTruthy();
    await page.waitForTimeout(4000);   // the refused write, the read, the merged write

    // PREMISE: B's save really was refused as stale, against the version it loaded.
    expect(seen.aWrote, 'device A wrote first').toBe(true);
    expect(seen.refusedWithB, `B's save was refused: ${JSON.stringify(seen.patches.map((p) => [p.lte, p.lands]))}`).toBeGreaterThan(0);

    // The account has both devices' checks.
    const accountGot = Object.keys(account.data.foodGot || {}).filter((k) => account.data.foodGot[k] === true);
    expect(accountGot, 'device A’s check in the account').toContain(A_ITEM);
    expect(accountGot.length, 'device B’s five drinks in the account too').toBeGreaterThanOrEqual(6);

    // …and so does this device.
    const local = await page.evaluate((id) => {
      const list = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]');
      const ev = list.find((e) => e && e.id === id) || {};
      return { got: Object.keys(ev.foodGot || {}).filter((k) => ev.foodGot[k] === true), hold: JSON.parse(localStorage.getItem('ngw-cache-conflict-hold') || '{}') };
    }, EVENT_ID);
    expect(local.got.sort()).toEqual(accountGot.sort());
    expect(local.hold, 'no conflict held').toEqual({});

    // Nothing was asked: no "changed somewhere else", no "Keep mine".
    const toasts = await page.evaluate(() => window.__toastsSeen || []);
    expect(toasts.join(' | ')).not.toMatch(/changed somewhere else|another device/i);
    await expect(page.locator('[data-conflict-choice]')).toHaveCount(0);
    await expect(page.getByText(/Keep mine|Use the newer version/)).toHaveCount(0);
  });
}
