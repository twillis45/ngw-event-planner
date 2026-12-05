// #491 (text-invites-carry-her-link, v2026.12.05.7) live check, read-only on hostv2. Mocked account (made-up session in the
// test browser); every backend request is answered here. The new POST /communication/guest-links is answered IN THE BROWSER
// with made-up tokens (nothing leaves); every other write is aborted; message POSTs counted. NO text is ever sent: sms: taps
// are caught in a capture listener (preventDefault) and only the href is recorded. Made-up guests, 555-01XX phones.
// Guests g1/g2 get a token; g3 (no token from the server) keeps the shared link. At 390 and 1194, Your invite → Send:
//  1 one ask, Bearer, for [g1,g2,g3]; the text list's g1 href is sms:5550100141?&body=… with ?rsvp=<code>&g=<g1 token>
//    and "Hi Casey, "; g2 carries its own token; g3 carries ?rsvp=<code> and no &g=; the tap is caught with that exact href
//  2 "Send to one guest at a time": 3 rows; first carries g1's link, third has no &g=
//  3 the ask fails (500): g1's text keeps the shared link (no &g=) and still opens (caught)
//  E 0 page errors; 0 message sends; no write left the browser
// Usage: node livecheck/b491.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b491';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const API = 'ngw-events-api.onrender.com';
const REF = 'ewoggzxarpcwesqxsdoz'; const PROJECT_HOST = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-');
const STUDIO = '11111111-2222-3333-4444-555555555555';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' };
const sess = () => ({ ['access' + '_token']: 'held.token', refresh_token: 'refresh-held', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER });
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const PLAN = { id: 'e2e-test-her-link', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'e2etestherlink000001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Test', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Casey Test', phone: '(555) 010-0141' }, { id: 'g2', name: 'Robin Test', phone: '(555) 010-0142' }, { id: 'g3', name: 'Avery Test', phone: '(555) 010-0143' }] };
const rows = []; let bad = 0; const allErrs = []; let msgSends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const T = async (l) => ((await l.first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;

const S = { asks: [], fail: false };
async function boot(b, [w, h], fail = false) { S.asks = []; S.fail = fail;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); const m = q.method(); const write = !['GET', 'HEAD', 'OPTIONS'].includes(m);
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (u.host === API && m === 'POST' && u.pathname.endsWith('/communication/guest-links')) { const body = JSON.parse(q.postData() || '{}'); S.asks.push({ path: u.pathname, ids: (body.guest_ids || []).slice().sort(), bearer: /^Bearer /.test(q.headers()['authorization'] || '') });
      if (S.fail) return r.fulfill({ status: 500, contentType: 'application/json', body: '{"detail":"down"}' });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ links: Object.fromEntries((body.guest_ids || []).filter((i) => TOKENS[i]).map((i) => [i, TOKENS[i]])) }) }); }
    if (write) { const k = m + ' ' + u.host + (u.host === API ? u.pathname.replace(/[0-9a-f-]{8,}/g, ':id') : ''); writes[k] = (writes[k] || 0) + 1; if (u.host === API && /\/messages$/.test(u.pathname)) msgSends++; return r.abort(); }
    if (u.host === PROJECT_HOST) { const json = (x) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
      if (u.pathname.includes('/auth/v1/user')) return json(USER);
      if (u.pathname.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
      if (u.pathname.includes('/rest/v1/events')) return json(q.url().includes('neq.') ? [] : [{ id: PLAN.id, data: PLAN, updated_at: new Date().toISOString() }]);
      return json(u.pathname.includes('/auth/v1/') ? {} : []); }
    if (u.host === API) { if (u.pathname.startsWith('/api/public/invite/')) return r.fulfill({ status: 200, json: { ok: true, event: { id: PLAN.id, name: PLAN.name, type: PLAN.type, date: PLAN.date, rsvpCode: PLAN.rsvpCode, goingCount: 0 } } });
      return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); }
    return r.continue(); });
  await p.addInitScript(([k, s, e]) => {
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    window.__smsCaught = []; window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"], a[href^="mailto:"], a[href^="tel:"]'); if (a) { x.preventDefault(); window.__smsCaught.push(a.getAttribute('href')); } }, true);
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [e.id]: new Date().toISOString() }));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Test' })); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [KEY, sess(), PLAN]);
  await p.goto(BASE + '?noanalytics=1&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.locator('[data-guests-kit="invite"]').waitFor({ timeout: 15000 }).catch(() => {}); await p.waitForTimeout(800);
  await p.locator('[data-guests-kit="invite"] [data-open-send]').click({ timeout: 8000 }).catch(() => {});
  const send = p.getByRole('dialog', { name: 'Send the invite' }); await send.waitFor({ timeout: 10000 }).catch(() => {}); await p.waitForTimeout(600);
  return { ctx, p, send };
}

const TOKENS = { g1: 'CaseyTestToken_0001', g2: 'RobinTestToken_0002' };
const words = (href) => decodeURIComponent(String(href || '').split('?&body=')[1] || '');
const hers = (id) => `?rsvp=${PLAN.rsvpCode}&g=${TOKENS[id]}`;
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const at = '@' + vp[0];
    { const { ctx, p, send } = await boot(b, vp);
      await p.waitForTimeout(800); const asks = S.asks.slice();
      await send.locator('[data-send-texts]').click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(700);
      const href = (id) => send.locator(`[data-text-guest="${id}"]`).locator('[data-text-one], .tq-text').first().getAttribute('href').catch(() => null);
      const h1 = await href('g1'), h2 = await href('g2'), h3 = await href('g3');
      await send.locator('[data-text-guest="g1"] [data-text-one]').first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(400);
      const caught = await p.evaluate(() => window.__smsCaught.slice());
      await p.screenshot({ path: `${OUT}/text-list-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`1 each text carries her own link ${at}`, asks.length === 1 && asks[0].bearer && JSON.stringify(asks[0].ids) === '["g1","g2","g3"]'
        && String(h1).startsWith('sms:5550100141?&body=') && /^Hi Casey, /.test(words(h1)) && words(h1).includes(hers('g1')) && words(h2).includes(hers('g2'))
        && words(h3).includes('?rsvp=' + PLAN.rsvpCode) && !words(h3).includes('&g=') && caught.length === 1 && caught[0] === h1,
        { asks, g1: words(h1).slice(0, 160), g1Number: String(h1).split('?')[0], g2HasOwn: words(h2).includes(hers('g2')), g3: words(h3).match(/\?rsvp=[^\s]*/)?.[0] || null, caught });
      await send.getByRole('button', { name: 'Send to one guest at a time' }).click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(600);
      const one = send.locator('[data-one] [data-one-text]'); const n = await one.count();
      const o1 = n ? await one.nth(0).getAttribute('href') : null; const o3 = n > 2 ? await one.nth(2).getAttribute('href') : null;
      await p.screenshot({ path: `${OUT}/one-at-a-time-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`2 one at a time carries her link ${at}`, n === 3 && words(o1).includes(hers('g1')) && !!o3 && !words(o3).includes('&g='), { rows: n, first: (words(o1).match(/\?rsvp=\S*/) || [null])[0], third: (words(o3).match(/\?rsvp=\S*/) || [null])[0] });
      await ctx.close(); }
    { const { ctx, p, send } = await boot(b, vp, true);
      await p.waitForTimeout(800); const asks = S.asks.length;
      await send.locator('[data-send-texts]').click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(700);
      const t = send.locator('[data-text-guest="g1"] [data-text-one]').first(); const h = await t.getAttribute('href').catch(() => null);
      await t.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(400); const caught = await p.evaluate(() => window.__smsCaught.slice());
      rec(`3 ask fails: shared link, still opens ${at}`, asks === 1 && words(h).includes('?rsvp=' + PLAN.rsvpCode) && !words(h).includes('&g=') && caught.length === 1 && caught[0] === h,
        { asks, link: (words(h).match(/\?rsvp=\S*/) || [null])[0], caught: caught.length });
      await ctx.close(); }
  }
  rec('E errors + sends', allErrs.length === 0 && msgSends === 0, { errs: allErrs.slice(0, 8), msgSends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
