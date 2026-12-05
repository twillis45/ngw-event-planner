// Probe: with a mocked signed-in session (writes aborted), how often does the app POST /api/cohosts/claim and to the
// account backend, over 30 s on Your invite? Also: the same with writes answered 200 instead of aborted.
const { chromium } = require('playwright');
const REF = 'ewoggzxarpcwesqxsdoz'; const PH = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-');
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' };
const S = { ['access' + '_token']: 'held.token', refresh_token: 'r', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER };
const d = new Date(); d.setDate(d.getDate() + 20);
const EV = { id: 'e2e-test-probe', name: 'E2E_TEST_ Probe', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'e2etestprobe00000001', date: d.toISOString().slice(0, 10), startTime: '18:00', startTimeSource: 'host', guestMode: 'list', guests: [{ id: 'g1', name: 'Casey Test', phone: '(555) 010-0141' }], hostName: 'Dana Test', vendors: [], budget: [], timeline: [] };
(async () => {
  const b = await chromium.launch();
  for (const mode of ['abort', 'answer', 'fail503']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const hits = []; const t0 = Date.now(); let body = null;
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); const m = q.method();
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' }); if (/sentry/.test(u.host)) { hits.push([Math.round((Date.now() - t0) / 1000), 'sentry']); return r.fulfill({ status: 200, body: '{}' }); }
      if (!['GET', 'HEAD', 'OPTIONS'].includes(m)) { hits.push([Math.round((Date.now() - t0) / 1000), m + ' ' + u.host + u.pathname]); if (u.pathname.includes('cohosts/claim') && !body) body = (q.postData() || '').slice(0, 200);
        return mode === 'abort' ? r.abort() : mode === 'fail503' ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"unavailable"}' }) : r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); }
      if (u.host === PH) { const j = (x) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
        if (u.pathname.includes('/auth/v1/user')) return j(USER); if (u.pathname.includes('studio_members')) return j([{ studio_id: '11111111-2222-3333-4444-555555555555', role: 'owner' }]); if (u.pathname.includes('/rest/v1/events')) return j(q.url().includes('neq.') ? [] : [{ id: EV.id, data: EV, updated_at: new Date(Date.now() - 60000).toISOString() }]); return j([]); }
      if (u.host === 'ngw-events-api.onrender.com') return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      return r.continue(); });
    await p.addInitScript(([k, s, e]) => { try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [KEY, S, EV]);
    await p.goto('https://events.noguessworksystems.com/hostv2/?noanalytics=1&open=invite', { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
    await p.waitForTimeout(30000);
    const by = {}; for (const [, k] of hits) by[k] = (by[k] || 0) + 1;
    const per10 = [0, 0, 0]; for (const [s] of hits) if (s < 30) per10[Math.floor(s / 10)]++;
    console.log(mode, JSON.stringify({ total: hits.length, per10s: per10, by, claimBody: body }));
    await ctx.close();
  }
  await b.close();
})();
