// #470 (reply-keeps-the-invited-guest, v2026.12.04.8) live check, read-only on hostv2. Mocked account: a made-up session
// in the test browser; every backend request is answered here, and every write (sends included) is aborted and counted.
// Made-up guests at @example.com with 555-01XX phones, in an E2E_TEST_ plan. Checks at 390 and 1194:
//  A the host sees ONE row for the guest who replied through her own link with another name and phone
//  B that row asks "Replied as ..." with "Use these details" / "Keep yours"
//  C with no tap, and after "Keep yours", the host's saved phone is kept; "Use these details" takes hers (local only)
//  D guest side, signed out: her own link (?rsvp=CODE&g=TOKEN) carries guest_token in the reply (the POST is captured, then aborted)
//  E 0 console / page errors
// Usage: node livecheck/b470.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b470';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const API = 'ngw-events-api.onrender.com';
const REF = 'ewoggzxarpcwesqxsdoz'; const PROJECT_HOST = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-'); const STUDIO = '11111111-2222-3333-4444-555555555555';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' };
const sess = (tok, expired) => ({ ['access' + '_token']: tok, refresh_token: 'refresh-' + tok, token_type: 'bearer', expires_in: expired ? 1 : 999999,
  expires_at: Math.floor(Date.now() / 1000) + (expired ? -3600 : 999999), user: USER });
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const HOST_PHONE = '(555) 010-0111'; const SHE = { name: 'Maggie A.', phone: '(555) 010-0142' }; const TOKEN = 'E2ETestGuestToken_0001';
const EV = { id: 'e2e-test-kept', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'e2etestkeptcode00001',
  date: dateIn(5), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 4, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(3), hostName: 'Dana Test', hostContact: '(555) 010-2299',
  vendors: [], budget: [], timeline: [], guests: [{ id: 'm1', name: 'Margaret Test', email: 'margaret.test@example.com', phone: HOST_PHONE }, { id: 'b1', name: 'Blake Test', email: 'blake.test@example.com' }] };
const HER_REPLY = () => ({ guest_name: SHE.name, phone: SHE.phone, rsvp: 'Yes', idempotency_key: 'reply-m1', guest_id: 'm1', submitted_at: new Date().toISOString() });
let bad = 0; const rows = [];
const dir = (s) => { const d = `${OUT}/${s}`; fs.mkdirSync(d, { recursive: true }); return d; };

async function boot(browser, [w, h], { signedIn = true, expired = false, refresh = 200, refuseHeld = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'light' }); const p = await ctx.newPage();
  const seen = { sends: 0, renewed: 0, refused: 0, aborted: [] }; const net = { offline: false }; const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  const now = new Date().toISOString(); const held = expired ? 'held.expired' : 'held.token';
  await p.route('**/*', async (r) => { const q = r.request(); const u = new URL(q.url()); const m = q.method(); const write = !['GET', 'HEAD', 'OPTIONS'].includes(m);
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (net.offline && (u.host === PROJECT_HOST || u.host === API)) return r.abort('internetdisconnected');
    if (u.host === PROJECT_HOST) { const json = (b, st = 200) => r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
      if (u.pathname.includes('/auth/v1/token')) { seen.renewed += 1; return refresh === 200 ? json(sess('renewed.token')) : json({ message: 'Service unavailable' }, refresh); }
      if (u.pathname.includes('/auth/v1/user')) return json(USER);
      if (u.pathname.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
      if (u.pathname.includes('/rest/v1/events') && m === 'GET') return json(q.url().includes('neq.') ? [] : [{ id: EV.id, data: EV, updated_at: now }]);
      if (u.pathname.includes('/rest/v1/events')) return json([{ id: EV.id, updated_at: new Date().toISOString() }]); // answered here, never sent
      if (write) { seen.aborted.push(m + ' ' + u.pathname); return r.abort(); }
      return json(u.pathname.includes('/auth/v1/') ? {} : []); }
    if (u.host === API) {
      if (m === 'POST' && /\/messages$/.test(u.pathname)) { seen.sends += 1; return r.abort(); } // a send: aborted and counted
      if (write) { seen.aborted.push(m + ' ' + u.pathname); return r.abort(); }
      const auth = q.headers()['authorization'] || '';
      if (refuseHeld && !u.pathname.startsWith('/api/public/') && auth !== 'Bearer renewed.token') { seen.refused += 1; return r.fulfill({ status: 401, json: { detail: 'Planner authentication required' } }); }
      if (u.pathname.startsWith('/api/public/invite/')) return r.fulfill({ status: 200, json: { ok: true, event: { id: EV.id, name: EV.name, type: EV.type, date: EV.date, rsvpCode: EV.rsvpCode, goingCount: 0 } } });
      if (u.pathname.endsWith('/announcements')) return r.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 0, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
      if (u.pathname.endsWith('/invite-opens')) return r.fulfill({ status: 200, json: { guests: [], days: [] } });
      if (u.pathname === `/api/events/${EV.id}/rsvps`) return r.fulfill({ status: 200, json: [HER_REPLY()] });
      if (u.pathname.endsWith('/communication/sent')) return r.fulfill({ status: 200, json: { emails: [] } });
      return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); }
    if (write) { seen.aborted.push(m + ' ' + u.host + u.pathname); return r.abort(); }
    return r.continue(); });
  await p.addInitScript(([k, s, e, si]) => {
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (si) localStorage.setItem(k, JSON.stringify(s));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [e.id]: new Date().toISOString() }));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Test' })); localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [KEY, sess(held, expired), EV, signedIn]);
  await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  return { ctx, p, seen, net, errs };
}
const guests = async (p) => { const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator('[data-your-plan] [data-yp-section="guests"]').first().click({ timeout: 10000 }); }
  else await p.locator('[data-shell-side] [data-side-section="guests"]').first().click({ timeout: 10000 });
  await p.waitForTimeout(1000); };

const txt = async (l) => ((await l.innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests);
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true }); const allErrs = [];
  for (const vp of [[390, 844], [1194, 834]]) {
    for (const act of ['none', 'keep', 'use']) {
      const { ctx, p, seen, errs } = await boot(b, vp); await guests(p);
      const ask = p.locator('[data-replied-as-ask="m1"]'); await ask.waitFor({ timeout: 15000 }).catch(() => {});
      const askText = await txt(ask); const names = await p.locator('[data-guests-kit] [data-guest] .nm').allInnerTexts().catch(() => []);
      const maggieRows = names.filter((n) => /^Maggie/.test(n.trim())).length; const s0 = await saved(p);
      const btns = await ask.locator('button').allInnerTexts().catch(() => []);
      if (act === 'none') { await p.screenshot({ path: `${OUT}/ask-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
        const m = s0.find((g) => g.id === 'm1') || {};
        rec(`A+B one row, Replied as @${vp[0]}`, /Margaret Test/.test(askText) && askText.includes(`Replied as \u201c${SHE.name}\u201d \u00b7 ${SHE.phone}`) && maggieRows === 0 && JSON.stringify(s0.map((g) => g.name)) === '["Margaret Test","Blake Test"]',
          { ask: askText.slice(0, 200), buttons: btns.map((t) => t.trim()), maggieRows, saved: s0.map((g) => g.name) });
        rec(`C phone kept with no tap @${vp[0]}`, m.phone === HOST_PHONE, { phone: m.phone, rsvp: m.rsvp, name: m.name });
      } else {
        await ask.locator(act === 'keep' ? '[data-replied-as-keep]' : '[data-replied-as-use]').click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(1200);
        const s1 = await saved(p); const m = s1.find((g) => g.id === 'm1') || {}; const askLeft = await ask.count();
        const want = act === 'keep' ? (m.phone === HOST_PHONE && m.name === 'Margaret Test') : (m.phone === SHE.phone && m.name === SHE.name);
        rec(`C ${act === 'keep' ? 'Keep yours' : 'Use these details'} @${vp[0]}`, want && askLeft === 0 && s1.length === 2, { name: m.name, phone: m.phone, askLeft, rows: s1.length });
      }
      rec(`no sends @${vp[0]} ${act}`, seen.sends === 0, { sends: seen.sends, aborted: seen.aborted.length });
      allErrs.push(...errs); await ctx.close();
    }
    // D: the guest's own link, signed out; the reply POST is captured and aborted (nothing leaves the browser)
    { const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, colorScheme: 'light' }); const p = await ctx.newPage(); const errs = []; const sent = [];
      p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
      await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); const m = q.method();
        if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
        if (u.host === API && u.pathname.startsWith('/api/public/invite/')) { const ev = { id: EV.id, name: EV.name, type: EV.type, date: EV.date, startTime: EV.startTime, startTimeSource: 'host', venue: 'Our place', rsvpCode: EV.rsvpCode, plusOnePolicy: EV.plusOnePolicy, guestMode: 'list', goingCount: 0 };
          return r.fulfill({ status: 200, json: { ok: true, event: u.searchParams.get('g') === TOKEN ? { ...ev, guest: { name: 'Margaret Test' } } : ev } }); }
        if (!['GET', 'HEAD', 'OPTIONS'].includes(m)) { if (u.pathname.startsWith('/api/public/rsvp/')) sent.push(q.postDataJSON()); return r.abort(); }
        if (u.host === API || u.host === PROJECT_HOST) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
        return r.continue(); });
      await p.addInitScript(() => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
        try { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); } catch {} });
      await p.goto(`${BASE}?rsvp=${EV.rsvpCode}&g=${TOKEN}`, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(1500);
      await p.getByRole('radio', { name: /Yes, I.m in/i }).first().click({ timeout: 10000 }).catch(() => {});
      const name = p.getByLabel(/Your name/i).first(); const pre = await name.inputValue().catch(() => null);
      await name.fill(SHE.name).catch(() => {}); await p.getByLabel(/Your phone/i).first().fill(SHE.phone).catch(() => {});
      await p.screenshot({ path: `${OUT}/guest-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      await p.getByRole('button', { name: /Send my reply/i }).click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(1500);
      const s = sent[0] || {};
      rec(`D guest link carries her token @${vp[0]}`, pre === 'Margaret Test' && sent.length === 1 && s.guest_token === TOKEN && s.name === SHE.name,
        { prefilled: pre, posts: sent.length, body: sent[0] ? { name: s.name, rsvp: s.rsvp, phone: s.phone, hasToken: s.guest_token === TOKEN } : null });
      allErrs.push(...errs); await ctx.close(); }
  }
  rec('E console/page errors', allErrs.length === 0, { errs: allErrs.slice(0, 8) });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
