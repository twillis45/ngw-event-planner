// #492 (per-item merge, decision 7 phase 1) live check, read-only on hostv2. Mocked account: a made-up session in the
// test browser and a small STATEFUL mock of the account answered IN THE BROWSER (nothing leaves; a conditional UPDATE lands
// only against the version the row is at), as the spec twoDevicesChecksCombine does. E2E_TEST_ plan, local + mocked row.
// This browser is device B; device A "checks off a line and saves" just before B's first write reaches the account, so
// B's save is refused as stale. At 390 and 1194:
//  1 PREMISE: A wrote first and B's save was refused (lte older than the row)
//  2 the account ends with A's line AND B's Drinks checks (≥6 checked), and this device's copy matches the account
//  3 nothing is asked: no "changed somewhere else / another device" toast, no [data-conflict-choice], no "Keep mine" /
//    "Use the newer version"; no conflict held
//  E 0 page errors; nothing outside the browser written (only Sentry/PostHog answered locally)
// Usage: node livecheck/b492.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b492';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const API = 'ngw-events-api.onrender.com';
const REF = 'ewoggzxarpcwesqxsdoz'; const PH = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-');
const STUDIO = '11111111-2222-3333-4444-555555555555';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' };
const SESS = () => ({ ['access' + '_token']: 'held.token', refresh_token: 'r', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER });
const EVENT_ID = 'e2e-test-two-shoppers';
const T1 = '2026-12-05T10:00:00.000Z'; const T2 = '2026-12-05T10:05:00.000Z'; const A_ITEM = 'device-a-line';
const EV = () => ({ id: EVENT_ID, name: 'E2E_TEST_ Mom’s 80th', type: 'Birthday', createdAt: '2026-11-20T10:00:00.000Z',
  date: '2027-06-17', endDate: '2027-06-21', isDestination: true, venueCity: 'Santa Fe', state: 'NM',
  guestMode: 'count', guestCount: 10, totalBudget: 4000, budget: [], vendors: [], guests: [], foodChoices: { alcohol: 'Beer + wine' }, foodGot: {} });
const rows = []; let bad = 0; const allErrs = []; const outside = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const tapText = (p, src) => p.evaluate((s) => { const rx = new RegExp(s, 'i');
  const el = [...document.querySelectorAll('button,[role="button"],a')].find((x) => rx.test((x.innerText || x.textContent || '').trim()));
  if (!el) return null; el.click(); return (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60); }, src);
const settle = (p) => p.waitForFunction(() => { const sh = document.querySelector('.sheet') || document.querySelector('[data-parts-kit]'); if (!sh) return false;
  const cs = getComputedStyle(sh); if (cs.display === 'none' || parseFloat(cs.opacity) < 0.99) return false;
  return !sh.getAnimations().some((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime)); }, null, { timeout: 15000 }).catch(() => {});

async function section(p, key) { const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 10000 }); }
  else await p.locator(`[data-shell-side] [data-side-section="${key}"]`).first().click({ timeout: 10000 });
  await p.waitForTimeout(1000); }

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [w, h] of [[390, 844], [1194, 834]]) {
    const at = '@' + w;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
    p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
    const account = { stamp: T1, data: EV(), n: 0 }; const seen = { patches: [], refusedWithB: 0, aWrote: false };
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); const m = q.method(); const url = decodeURIComponent(q.url());
      const json = (x, st = 200) => r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(x) });
      if (/posthog|sentry/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (u.host === PH) {
        if (url.includes('/auth/v1/user')) return json(USER);
        if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
        if (url.includes('/rest/v1/events')) {
          if (m === 'GET') { if (url.includes('studio_id=neq.')) return json([]);
            if (/select=updated_at,data/.test(url)) return json({ updated_at: account.stamp, data: account.data });
            return json([{ id: EVENT_ID, data: account.data, updated_at: account.stamp }]); }
          if (m === 'PATCH') { const body = JSON.parse(q.postData() || '{}'); const got = (body.data && body.data.foodGot) || {};
            if (!seen.aWrote && Object.keys(got).some((k) => got[k] === true)) { seen.aWrote = true;
              account.data = { ...account.data, foodGot: { ...(account.data.foodGot || {}), [A_ITEM]: true } }; account.stamp = T2; }
            const lte = (url.match(/updated_at=lte\.([^&]+)/) || [])[1]; const lands = !!lte && Date.parse(account.stamp) <= Date.parse(lte);
            seen.patches.push({ lte, lands, n: Object.keys(got).length });
            if (!lands) { if (Object.keys(got).length) seen.refusedWithB++; return json([]); }
            account.data = body.data; account.stamp = new Date(Date.parse(T2) + 60000 * (++account.n)).toISOString();
            return json([{ id: EVENT_ID, updated_at: account.stamp }]); }
          return json([]); }
        return json(url.includes('/auth/v1/') ? {} : []); }
      if (u.host === API) return json([]);
      if (!['GET', 'HEAD', 'OPTIONS'].includes(m)) { const k = m + ' ' + u.host; outside[k] = (outside[k] || 0) + 1; return r.abort(); }
      return r.continue(); });
    await p.addInitScript(([k, sess, ev]) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
      window.__toastsSeen = []; setInterval(() => { const n = document.querySelector('div.toast'); const t = n ? (n.innerText || '').replace(/\s+/g, ' ').trim() : ''; if (t && !window.__toastsSeen.includes(t)) window.__toastsSeen.push(t); }, 80);
      try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem(k, JSON.stringify(sess)); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [KEY, SESS(), EV()]);
    await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(2500);
    const steps = {}; let err = null;
    try { await section(p, 'food');
      const kit = p.locator('[data-parts-kit="food"]:not([data-under])');
      if (await kit.count()) { await kit.getByRole('button', { name: 'More', exact: true }).first().click({ timeout: 8000 }); await p.locator('[data-more="food"] [data-row="everything"]').click({ timeout: 8000 }); await p.waitForTimeout(900); }
      steps.shop = await tapText(p, '^Shop$'); await settle(p);
      steps.list = await tapText(p, 'The list[\\s\\S]*item'); await settle(p);
      steps.drinks = await tapText(p, 'Drinks[\\s\\S]*bought'); await p.waitForTimeout(900);
      steps.all = await tapText(p, 'Check off all'); await p.waitForTimeout(5000);
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
    await p.screenshot({ path: `${OUT}/after-${w}.jpg`, type: 'jpeg', quality: 70 });
    rec(`1 premise: A wrote first, B refused as stale ${at}`, !err && !!steps.all && seen.aWrote && seen.refusedWithB > 0, { err, steps, aWrote: seen.aWrote, refusedWithB: seen.refusedWithB, patches: seen.patches });
    const accountGot = Object.keys(account.data.foodGot || {}).filter((k) => account.data.foodGot[k] === true);
    const local = await p.evaluate((id) => { const list = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]'); const ev = list.find((e) => e && e.id === id) || {};
      return { got: Object.keys(ev.foodGot || {}).filter((k) => ev.foodGot[k] === true), hold: JSON.parse(localStorage.getItem('ngw-cache-conflict-hold') || '{}') }; }, EVENT_ID);
    rec(`2 both devices' checks kept ${at}`, accountGot.includes(A_ITEM) && accountGot.length >= 6 && JSON.stringify(local.got.slice().sort()) === JSON.stringify(accountGot.slice().sort()),
      { accountChecked: accountGot.length, hasA: accountGot.includes(A_ITEM), localMatches: JSON.stringify(local.got.slice().sort()) === JSON.stringify(accountGot.slice().sort()) });
    const toasts = await p.evaluate(() => window.__toastsSeen || []);
    const choice = await p.locator('[data-conflict-choice]').count(); const keep = await p.getByText(/Keep mine|Use the newer version/).count();
    rec(`3 nothing asked ${at}`, !/changed somewhere else|another device/i.test(toasts.join(' | ')) && choice === 0 && keep === 0 && Object.keys(local.hold).length === 0, { toasts, conflictChoice: choice, keepMine: keep, hold: local.hold });
    await ctx.close();
  }
  rec('E errors + nothing written outside', allErrs.length === 0 && Object.keys(outside).length === 0, { errs: allErrs.slice(0, 8), outside });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
