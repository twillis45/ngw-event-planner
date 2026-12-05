// #488 (claim-loop fix, v2026.12.04.20) live check, read-only on hostv2. Mocked signed-in session; every backend request
// is answered in the browser; writes are answered 200 locally (nothing leaves); Sentry envelopes captured locally.
// Setup that looped on .17-.19: the account pull (rest/v1/events) returns the plan as a row, and here its updated_at
// MOVES on every read (now, at each GET). On Your invite at 390 and 1194, over 30 s, count:
//  - POST /api/cohosts/claim          expect ≈ 1
//  - GET  rest/v1/events               expect ≈ 2
//  - invite preview frame loads        expect ≤ 3
//  - Sentry session envelopes          (info; one per page load)
// and confirm the preview frame shows the plan (its name in the frame's text).
// Thresholds for PASS: claims ≤ 2, events GETs ≤ 4, preview loads ≤ 3, plan shown, 0 page errors.
// Usage: node livecheck/b488.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b488';
const REF = 'ewoggzxarpcwesqxsdoz'; const PH = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-');
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' };
const S = { ['access' + '_token']: 'held.token', refresh_token: 'r', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER };
const d = new Date(); d.setDate(d.getDate() + 20);
const EV = { id: 'e2e-test-claim', name: 'E2E_TEST_ Claim Supper', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'e2etestclaim00000001', date: d.toISOString().slice(0, 10), startTime: '18:00', startTimeSource: 'host', guestMode: 'list', hostName: 'Dana Test', guests: [{ id: 'g1', name: 'Casey Test', phone: '(555) 010-0141' }], vendors: [], budget: [], timeline: [] };
const rows = []; let bad = 0;
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch();
  for (const [w, h] of [[390, 844], [1194, 834]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark' }); const p = await ctx.newPage();
    const n = { claims: 0, eventsGets: 0, previewLoads: 0, sentry: 0, writes: {} }; const errs = []; let tStart = null;
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
    p.on('framenavigated', (f) => { if (f !== p.mainFrame() && /invite-preview=/.test(f.url())) n.previewLoads++; });
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); const m = q.method();
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (/sentry/.test(u.host)) { n.sentry++; return r.fulfill({ status: 200, body: '{}' }); }
      if (!['GET', 'HEAD', 'OPTIONS'].includes(m)) { if (u.pathname.includes('cohosts/claim')) n.claims++; const k = m + ' ' + u.host + u.pathname.replace(/[0-9a-f-]{8,}/g, ':id'); n.writes[k] = (n.writes[k] || 0) + 1;
        return r.fulfill({ status: 200, contentType: 'application/json', body: u.pathname.includes('cohosts/claim') ? '{"ok":true,"events":[]}' : '{}' }); }
      if (u.host === PH) { const j = (x) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
        if (u.pathname.includes('/auth/v1/user')) return j(USER); if (u.pathname.includes('studio_members')) return j([{ studio_id: '11111111-2222-3333-4444-555555555555', role: 'owner' }]);
        if (u.pathname.includes('/rest/v1/events')) { n.eventsGets++; return j(q.url().includes('neq.') ? [] : [{ id: EV.id, data: EV, updated_at: new Date().toISOString() }]); } return j([]); }
      if (u.host === 'ngw-events-api.onrender.com') { if (u.pathname.startsWith('/api/public/invite/')) return r.fulfill({ status: 200, json: { ok: true, event: { id: EV.id, name: EV.name, type: EV.type, date: EV.date, rsvpCode: EV.rsvpCode, goingCount: 0 } } }); return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); }
      return r.continue(); });
    await p.addInitScript(([k, s, e]) => { try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [KEY, S, EV]);
    tStart = Date.now();
    await p.goto('https://events.noguessworksystems.com/hostv2/?noanalytics=1&open=invite', { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
    await p.waitForTimeout(30000);
    const build = await p.evaluate(() => (document.querySelector('meta[name="ngw-build"]') || {}).content).catch(() => null);
    const frame = p.frames().find((f) => /invite-preview=/.test(f.url()));
    const ftxt = frame ? ((await frame.evaluate(() => document.body.innerText).catch(() => '')) || '') : '';
    const shown = ftxt.includes('E2E_TEST_') && /Claim Supper/.test(ftxt);
    await p.screenshot({ path: `${OUT}/invite-${w}.jpg`, type: 'jpeg', quality: 70 });
    rec(`claim loop @${w}`, n.claims <= 2 && n.eventsGets <= 4 && n.previewLoads <= 3 && shown && errs.length === 0,
      { build: build && build.slice(0, 8), secs: Math.round((Date.now() - tStart) / 1000), claims: n.claims, eventsGets: n.eventsGets, previewLoads: n.previewLoads, sentryEnvelopes: n.sentry, previewShowsPlan: shown, previewText: ftxt.replace(/\s+/g, ' ').slice(0, 80), writes: n.writes, errs });
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
