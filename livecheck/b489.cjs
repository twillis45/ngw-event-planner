// #489 (pull-on-visible, v2026.12.05.N) live check, read-only on hostv2. Mocked signed-in session; every backend request
// is answered in the browser (writes answered 200 locally, nothing leaves); Sentry answered locally. A return to the tab
// is simulated as the spec does (visibilityState hidden → visible + visibilitychange). Plan: E2E_TEST_, local + mocked row.
// At 390 and 1194:
//  1 one return after the sign-in settles (+31 s): the server row's name changed ("…on the porch") shows with no reload;
//    exactly 1 pull (rest/v1/events GET for the studio), 0 co-host claims, 0 profile syncs after landing
//  2 five quick returns in two seconds: exactly 1 pull, 0 claims
//  E 0 page errors
// Usage: node livecheck/b489.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b489';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const REF = 'ewoggzxarpcwesqxsdoz'; const PH = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-');
const STUDIO = '11111111-2222-3333-4444-555555555555';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' };
const SESS = () => ({ ['access' + '_token']: 'held.token', refresh_token: 'r', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER });
const T_LOADED = '2026-12-05T12:00:00.000000+00:00'; const T_PHONE = '2026-12-05T12:05:00.000000+00:00';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = () => ({ id: 'e2e-test-pull-return', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'e2etestpullreturn001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 1, guestCountSource: 'host', hostName: 'Dana Test', vendors: [], budget: [], timeline: [], guests: [{ id: 'g1', name: 'Avery Test', email: 'avery.test@example.com' }] });
const rows = []; let bad = 0; const allErrs = [];
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const setVis = (p, v) => p.evaluate((state) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => state === 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); }, v);
const hideShow = async (p) => { await setVis(p, 'hidden'); await setVis(p, 'visible'); };

async function land(b, [w, h]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  const ev = EV(); const s = { row: { id: ev.id, data: ev, updated_at: T_LOADED }, pulls: 0, eventsGets: 0, claims: 0, profile: 0, writes: {} };
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); const m = q.method(); const url = q.url();
    if (/posthog|sentry/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (u.host === PH) { const json = (x) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
      if (url.includes('/rest/v1/studio_settings')) s.profile++;
      if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') { const k = m + ' ' + u.pathname; s.writes[k] = (s.writes[k] || 0) + 1; return json([]); }
      if (url.includes('/auth/v1/user')) return json(USER);
      if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
      if (url.includes('/rest/v1/events')) { s.eventsGets++; if (url.includes('studio_id=eq.')) { s.pulls++; return json([s.row]); } return json(url.includes('neq.') ? [] : [s.row]); }
      return json(url.includes('/auth/v1/') ? {} : []); }
    if (u.host === 'ngw-events-api.onrender.com') { if (u.pathname === '/api/cohosts/claim') s.claims++;
      if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') { const k = m + ' ' + u.pathname; s.writes[k] = (s.writes[k] || 0) + 1; }
      return r.fulfill({ status: 200, contentType: 'application/json', body: m === 'POST' ? '{}' : '[]' }); }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return r.abort();
    return r.continue(); });
  await p.addInitScript(([k, sess, e, stamp]) => { try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem(k, JSON.stringify(sess)); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ ...e, _cloudUpdatedAt: stamp }])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [KEY, SESS(), ev, T_LOADED]);
  await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s2 = document.querySelector('.splash'); if (!s2) return true; const c = getComputedStyle(s2); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  const shown = await p.waitForFunction(() => document.body.innerText.includes('E2E_TEST_ Supper at ours'), null, { timeout: 15000 }).then(() => true).catch(() => false);
  await p.waitForTimeout(31000);
  return { ctx, p, s, shown };
}

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const at = '@' + vp[0];
    { const { ctx, p, s, shown } = await land(b, vp); const base = { pulls: s.pulls, claims: s.claims, profile: s.profile, eventsGets: s.eventsGets };
      let reloads = 0; p.on('framenavigated', (f) => { if (f === p.mainFrame()) reloads++; });
      s.row = { id: s.row.id, data: { ...s.row.data, name: 'E2E_TEST_ Supper on the porch' }, updated_at: T_PHONE };
      await hideShow(p);
      const arrived = await p.waitForFunction(() => document.body.innerText.includes('E2E_TEST_ Supper on the porch'), null, { timeout: 10000 }).then(() => true).catch(() => false);
      await p.waitForTimeout(2000); await p.screenshot({ path: `${OUT}/return-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      const d = { landed: shown, signInPulls: base.pulls, newNameShown: arrived, reloads, pulls: s.pulls - base.pulls, claims: s.claims - base.claims, profile: s.profile - base.profile, eventsGets: s.eventsGets - base.eventsGets, writes: s.writes };
      rec(`1 one return pulls once ${at}`, shown && base.pulls >= 1 && arrived && reloads === 0 && d.pulls === 1 && d.claims === 0 && d.profile === 0, d);
      await ctx.close(); }
    { const { ctx, p, s, shown } = await land(b, vp); const base = { pulls: s.pulls, claims: s.claims };
      for (let i = 0; i < 5; i++) { await hideShow(p); await p.waitForTimeout(400); }
      await p.waitForTimeout(3000);
      const d = { landed: shown, pulls: s.pulls - base.pulls, claims: s.claims - base.claims };
      rec(`2 five quick returns pull once ${at}`, shown && d.pulls === 1 && d.claims === 0, d);
      await ctx.close(); }
  }
  rec('E page errors', allErrs.length === 0, { errs: allErrs.slice(0, 8) });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
