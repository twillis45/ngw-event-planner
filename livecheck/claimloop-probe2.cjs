// Claim-loop diagnosis (read-only): the probe's looping setup (mocked signed-in session, the account pull returns the
// plan), 20 s on Your invite at 390. Records: (1) Sentry envelopes, captured in the browser and NOT sent: exception type,
// message, top frames; (2) remount signals: page loads / main-frame navigations, .splash and [data-app-failed]
// appearances, #root's first child replaced; claim POST count and timing; console errors.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'claimloop2';
const REF = 'ewoggzxarpcwesqxsdoz'; const PH = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-');
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' };
const S = { ['access' + '_token']: 'held.token', refresh_token: 'r', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER };
const d = new Date(); d.setDate(d.getDate() + 20);
const EV = { id: 'e2e-test-probe', name: 'E2E_TEST_ Probe', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'e2etestprobe00000001', date: d.toISOString().slice(0, 10), startTime: '18:00', startTimeSource: 'host', guestMode: 'list', hostName: 'Dana Test', guests: [{ id: 'g1', name: 'Casey Test', phone: '(555) 010-0141' }], vendors: [], budget: [], timeline: [] };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const t0 = Date.now(); const ts = () => Math.round((Date.now() - t0) / 100) / 10;
  const claims = []; const envs = []; const navs = []; const cons = []; const authCalls = {};
  const child = {}; p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs.push([ts(), f.url().slice(0, 90)]); else { const k = (f.url() || '').replace(/[?#].*$/, '') + (/[?&]rsvp=/.test(f.url()) ? ' ?rsvp' : '') + (/preview/.test(f.url()) ? ' (preview)' : ''); child[k] = (child[k] || 0) + 1; if (!child.__first) child.__first = f.url().slice(0, 160); } });
  let claimFrames = {};
  p.on('load', () => navs.push([ts(), 'load']));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') cons.push([ts(), m.type(), m.text().slice(0, 240)]); });
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); const m = q.method();
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (/sentry/.test(u.host)) { envs.push([ts(), q.postData() || '']); return r.fulfill({ status: 200, body: '{}' }); }
    if (u.host === PH && u.pathname.includes('/auth/v1/')) { const k = m + ' ' + u.pathname; authCalls[k] = (authCalls[k] || 0) + 1; }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(m)) { if (u.pathname.includes('cohosts/claim')) { claims.push(ts()); const fr = q.frame(); const k = fr === p.mainFrame() ? 'main' : 'child:' + (fr.url() || '').slice(0, 90); claimFrames[k] = (claimFrames[k] || 0) + 1; } return r.fulfill({ status: 200, contentType: 'application/json', body: u.pathname.includes('cohosts/claim') ? '{"ok":true,"events":[]}' : '{}' }); }
    if (u.host === PH) { const j = (x) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
      if (u.pathname.includes('/auth/v1/user')) return j(USER); if (u.pathname.includes('studio_members')) return j([{ studio_id: '11111111-2222-3333-4444-555555555555', role: 'owner' }]);
      if (u.pathname.includes('/rest/v1/events')) return j(q.url().includes('neq.') ? [] : [{ id: EV.id, data: EV, updated_at: new Date(Date.now() - 60000).toISOString() }]); return j([]); }
    if (u.host === 'ngw-events-api.onrender.com') return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    return r.continue(); });
  await p.addInitScript(([k, s, e]) => {
    window.__marks = { splash: 0, failed: 0, rootSwaps: 0 }; window.__hist = [];
    for (const fn of ['pushState', 'replaceState']) { const o = history[fn].bind(history); history[fn] = function (st, t, url) { const e = new Error(); window.__hist.push({ fn, url: String(url || '').slice(0, 80), at: Math.round(performance.now()), stack: (e.stack || '').split('\n').slice(2, 7).map((x) => x.trim().slice(0, 140)) }); return o(st, t, url); }; }
    window.addEventListener('popstate', () => window.__hist.push({ fn: 'popstate', at: Math.round(performance.now()) }));
    const watch = () => { const root = document.getElementById('root'); if (!root) return setTimeout(watch, 50); let first = root.firstElementChild;
      new MutationObserver((ms) => { for (const mu of ms) for (const n of mu.addedNodes) { if (n.nodeType !== 1) continue; if (n.matches && (n.matches('.splash') || n.querySelector('.splash'))) window.__marks.splash++; if (n.matches && (n.matches('[data-app-failed]') || n.querySelector('[data-app-failed]'))) window.__marks.failed++; }
        if (root.firstElementChild !== first) { window.__marks.rootSwaps++; first = root.firstElementChild; } }).observe(root, { childList: true, subtree: true }); };
    document.addEventListener('DOMContentLoaded', watch);
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [KEY, S, EV]);
  await p.goto('https://events.noguessworksystems.com/hostv2/?noanalytics=1&open=invite', { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
  await p.waitForTimeout(20000);
  const marks = await p.evaluate(() => window.__marks).catch(() => null);
  const hist = await p.evaluate(() => window.__hist).catch(() => []);
  const sids = new Set(envs.map(([, x]) => (x.match(/"sid":"([0-9a-f]+)"/) || [])[1]).filter(Boolean));
  const build = await p.evaluate(() => (document.querySelector('meta[name="ngw-build"]') || {}).content).catch(() => null);
  // parse envelopes: each is newline-separated JSON; the event item carries exception.values[]
  const parsed = envs.map(([t, body]) => { const lines = body.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
    const ev = lines.find((x) => x && (x.exception || x.message || x.type === 'event' && false)) || lines[2] || null;
    const ex = ev && ev.exception && ev.exception.values && ev.exception.values[0];
    const frames = ex && ex.stacktrace && ex.stacktrace.frames ? ex.stacktrace.frames.slice(-6).reverse().map((f) => `${f.function || '?'} @ ${(f.filename || '').split('/').pop()}:${f.lineno}:${f.colno}`) : [];
    const types = lines.filter((x) => x && x.type).map((x) => x.type);
    return { t, items: types, type: ex && ex.type, value: ex && ex.value && ex.value.slice(0, 300), mechanism: ex && ex.mechanism, frames, message: ev && (ev.message && (ev.message.formatted || ev.message)) || null, tags: ev && ev.tags, transaction: ev && ev.transaction, breadcrumbsTail: ev && ev.breadcrumbs ? (ev.breadcrumbs.values || ev.breadcrumbs).slice(-5).map((bc) => `${bc.category}: ${(bc.message || JSON.stringify(bc.data || '')).slice(0, 140)}`) : [] }; });
  const kinds = {}; for (const e of parsed) { const k = (e.type || e.items.join('+')) + ' | ' + (e.value || e.message || ''); kinds[k] = (kinds[k] || 0) + 1; }
  const per2 = Array(10).fill(0); for (const c of claims) if (c < 20) per2[Math.floor(c / 2)]++;
  const histKinds = {}; for (const h of hist) { const k = h.fn + ' ' + (h.url || ''); histKinds[k] = (histKinds[k] || 0) + 1; }
  const out = { childFrameNavs: child, claimsByFrame: claimFrames, historyCalls: hist.length, historyKinds: histKinds, historyStackSample: hist.slice(3, 5), distinctSentrySessions: sids.size, build: build && build.slice(0, 8), claims: claims.length, claimsPer2s: per2, firstClaims: claims.slice(0, 6), envelopes: envs.length, envelopeKinds: kinds, sample: parsed.find((e) => e.type) || parsed[0] || null, marks, navs: navs.slice(0, 10), navCount: navs.length, authCalls, consoleErrors: cons.slice(0, 8), consoleCount: cons.length };
  fs.writeFileSync(`${OUT}/result.json`, JSON.stringify(out, null, 1)); fs.writeFileSync(`${OUT}/envelope-sample.txt`, (envs.find(([, x]) => /exception/.test(x)) || envs[0] || [0, ''])[1].slice(0, 6000));
  console.log(JSON.stringify(out, null, 1).slice(0, 6000));
  await b.close();
})();
