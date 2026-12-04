// #474 (renewal-reaches-the-reader, v2026.12.04.10) live check, read-only on hostv2. Mocked account: a made-up expired
// session in the test browser; every backend request is answered here; every write (sends included) is aborted and counted.
// Setup, as in the live .6 finding: the held session ran out, every renewal fails (503, or the network fails), and the
// API answers the held token 401. At 390 and 1194, for each failure kind:
//  U Updates: updates and questions say "check your connection" within 12 s, the sent-log note shows, no "Loading…"
//    or "Sign in", and still none at 30 s; renewals asked at most 3 times in 30 s
//  S Send sheet: "check your connection" / "We couldn't reach your account" with Try again, no Send button, 0 sends
//  E 0 console / page errors
// Usage: node livecheck/b474.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b474';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const API = 'ngw-events-api.onrender.com';
const REF = 'ewoggzxarpcwesqxsdoz'; const PROJECT_HOST = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-'); const STUDIO = '11111111-2222-3333-4444-555555555555';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' };
const sess = (tok, expired) => ({ ['access' + '_token']: tok, refresh_token: 'refresh-' + tok, token_type: 'bearer', expires_in: expired ? 1 : 999999,
  expires_at: Math.floor(Date.now() / 1000) + (expired ? -3600 : 999999), user: USER });
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'e2e-test-send', name: 'E2E_TEST_ Game night', type: 'Watch Party', createdAt: '2026-11-20', rsvpCode: 'e2etestsendcode00001',
  date: dateIn(5), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 4, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(3), hostName: 'Dana Test', hostContact: '(555) 010-2299',
  vendors: [], budget: [], timeline: [], guests: [{ id: 'g1', name: 'Avery Test', email: 'avery.test@example.com' }, { id: 'g2', name: 'Bo Test', email: 'bo.test@example.com' }] };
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
      if (u.pathname.includes('/auth/v1/token')) { seen.renewed += 1; if (refresh === 'fail') return r.abort('failed'); return refresh === 200 ? json(sess('renewed.token')) : json({ message: 'Service unavailable' }, refresh); }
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
const openSend = async (p) => { await guests(p); await p.locator('[data-guests-kit] [data-step="invite"]').click({ timeout: 10000 }); const inv = p.locator('[data-guests-kit="invite"]'); await inv.waitFor({ timeout: 10000 });
  await inv.locator('[data-open-send]').click(); const sh = p.getByRole('dialog', { name: 'Send the invite' }); await sh.waitFor({ timeout: 10000 }); return sh; };
const openUpdates = async (p) => { await guests(p); await p.locator('[data-guests-kit] [data-step="updates"]').click({ timeout: 10000 }); const k = p.locator('[data-guests-kit="updates"]'); await k.waitFor({ timeout: 10000 }); await p.waitForTimeout(1500); return k; };
const txt = async (l) => ((await l.innerText().catch(() => '')) || '').replace(/\s+/g, ' ');

const CONNECTION = /check your connection|We couldn’t reach your account|We couldn't reach your account/i;
const STILL = /Loading updates…|Loading guests’ questions…|Loading what the app sent…|Checking your account…/;
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const waitText = async (loc, re, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const t = (await loc.innerText().catch(() => '')) || ''; if (re.test(t)) return Math.round((Date.now() - t0) / 100) / 10; await new Promise((r) => setTimeout(r, 250)); } return null; };
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true }); const allErrs = [];
  for (const vp of [[390, 844], [1194, 834]]) for (const kind of [503, 'fail']) {
    const at = `${vp[0]} renewal=${kind}`;
    { const { ctx, p, seen, errs } = await boot(b, vp, { expired: true, refresh: kind, refuseHeld: true }); const t0 = Date.now();
      let k; try { k = await openUpdates(p); } catch (e) { rec(`U Updates ${at}`, false, { err: String(e.message).split('\n')[0].slice(0, 140) }); await ctx.close(); continue; }
      const tu = await waitText(k.locator('[data-updates-failed]'), CONNECTION, 12000); const tq = await waitText(k.locator('[data-questions-failed]'), CONNECTION, 12000);
      const went = await k.locator('[data-went-note]').isVisible().catch(() => false); const t12 = await txt(k);
      await p.screenshot({ path: `${OUT}/updates-${vp[0]}-${kind}.jpg`, type: 'jpeg', quality: 65 });
      await p.waitForTimeout(Math.max(0, 30000 - (Date.now() - t0))); const t30 = await txt(k);
      rec(`U Updates ${at}`, tu !== null && tq !== null && went && !STILL.test(t12) && !/Sign in/.test(t12) && !STILL.test(t30) && seen.renewed > 0 && seen.renewed <= 3 && seen.sends === 0,
        { updatesAt_s: tu, questionsAt_s: tq, wentNote: went, still12: (t12.match(STILL) || [null])[0], still30: (t30.match(STILL) || [null])[0], signIn: /Sign in/.test(t12), renewed30s: seen.renewed, refused: seen.refused, sends: seen.sends,
          said: ((await k.locator('[data-updates-failed]').innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 140) });
      allErrs.push(...errs.map((e) => at + ' ' + e)); await ctx.close(); }
    { const { ctx, p, seen, errs } = await boot(b, vp, { expired: true, refresh: kind, refuseHeld: true });
      let sh; try { sh = await openSend(p); } catch (e) { rec(`S Send sheet ${at}`, false, { err: String(e.message).split('\n')[0].slice(0, 140) }); await ctx.close(); continue; }
      const tu = await waitText(sh.locator('[data-acct-unreachable]'), CONNECTION, 12000);
      const tryAgain = await sh.getByRole('button', { name: 'Try again' }).isVisible().catch(() => false); const sendBtn = await sh.locator('[data-send-email]').count();
      const t = await txt(sh); await p.screenshot({ path: `${OUT}/send-${vp[0]}-${kind}.jpg`, type: 'jpeg', quality: 65 });
      rec(`S Send sheet ${at}`, tu !== null && tryAgain && sendBtn === 0 && !STILL.test(t) && !/Sign in/.test(t) && seen.sends === 0,
        { shownAt_s: tu, said: ((await sh.locator('[data-acct-unreachable]').innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 160), tryAgain, sendButtons: sendBtn, still: (t.match(STILL) || [null])[0], sends: seen.sends, renewed: seen.renewed });
      allErrs.push(...errs.map((e) => at + ' ' + e)); await ctx.close(); }
  }
  rec('E console/page errors', allErrs.length === 0, { errs: allErrs.slice(0, 8) });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
