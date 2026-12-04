// #464 (send fix, v2026.12.04.6) live check, read-only, NO real sends. A MOCKED account (a made-up session in this browser
// only); the account backend and the API are answered here; every send request (POST .../messages) is ABORTED and counted;
// all other writes aborted too. @example.com guests, E2E_TEST_ plans. Nothing reaches a real server's write path.
// 2 offline (context.setOffline + routes failing like a lost signal) → Send names "you're offline"; nothing sent
// 3a signed out: Messages (Updates and questions) shows the sign-in ask
// 3b signed in with an expired access token, refresh routed to 200: it renews and loads, no "Sign in to…"
// 4 refresh routed to 503: reads as a server problem, not signed-out
// Usage: node livecheck/b464.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b464';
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

(async () => {
  const browser = await chromium.launch();
  const run = async (k, fn) => { if (process.env.ONLY && !new RegExp(process.env.ONLY).test(k)) return; let r; try { r = await fn(); } catch (e) { r = { ok: false, err: String(e.message).split('\n')[0].slice(0, 220) }; }
    r = { k, ...r }; if (!r.ok) bad++; rows.push(r); console.log((r.ok ? 'ok   ' : 'BAD  ') + JSON.stringify(r)); };
  for (const vp of [[390, 844], [1194, 834]]) { const d = dir(vp[0]);
    await run(`2-offline-send-${vp[0]}`, async () => { const { ctx, p, seen, net, errs } = await boot(browser, vp); const sh = await openSend(p);
      net.offline = true; await ctx.setOffline(true);
      await p.evaluate(() => { const k = 'ngw-hostv2-custom-events'; const list = JSON.parse(localStorage.getItem(k) || '[]'); localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: list[0].id, data: { ...list[0], name: list[0].name + ' ' } }])); });
      await sh.locator('[data-send-email]').click(); const gate = await sh.locator('[data-send-gate]').innerText({ timeout: 15000 }).catch(() => null);
      const result = await sh.locator('[data-send-result]').count(); await p.screenshot({ path: `${d}/2-offline-send.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      return { gate, result, sends: seen.sends, errs, ok: /You’re offline/.test(gate || '') && !result && seen.sends === 0 && !errs.length }; });
    await run(`3a-signed-out-messages-${vp[0]}`, async () => { const { ctx, p, seen, errs } = await boot(browser, vp, { signedIn: false }); const k = await openUpdates(p); const t = await txt(k);
      await p.screenshot({ path: `${d}/3a-signed-out.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      const ask = (t.match(/[^.]*Sign in[^.]*\./) || [null])[0]; return { ask, sends: seen.sends, errs, ok: !!ask && !errs.length }; });
    await run(`3b-expired-token-renews-${vp[0]}`, async () => { const { ctx, p, seen, errs } = await boot(browser, vp, { expired: true, refresh: 200, refuseHeld: true }); const k = await openUpdates(p); const t = await txt(k);
      const failed = await k.locator('[data-updates-failed], [data-questions-failed]').count(); const post = await k.locator('h3.sh', { hasText: 'Post an update' }).count();
      await p.screenshot({ path: `${d}/3b-renewed.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      return { renewed: seen.renewed, refused: seen.refused, signInAsk: /Sign in to/.test(t), failed, postAnUpdate: post, errs, ok: seen.renewed > 0 && !/Sign in to/.test(t) && !failed && post > 0 && !errs.length }; });
    await run(`4-refresh-503-${vp[0]}`, async () => { const { ctx, p, seen, errs } = await boot(browser, vp, { expired: true, refresh: 503, refuseHeld: true }); const k = await openUpdates(p); const t = await txt(k);
      await p.screenshot({ path: `${d}/4-refresh-503-updates.jpg`, type: 'jpeg', quality: 65 });
      const failedLine = await txt(k.locator('[data-updates-failed], [data-questions-failed]').first());
      await ctx.close(); let gate = null; const b2 = await boot(browser, vp, { expired: true, refresh: 503, refuseHeld: true }); try { const p = b2.p; const sh = await openSend(p); const btn = sh.locator('[data-send-email]'); if (await btn.waitFor({ timeout: 15000 }).then(() => true).catch(() => false)) { await btn.click(); gate = await sh.locator('[data-send-gate]').innerText({ timeout: 15000 }).catch(() => null); } else gate = 'NO SEND BUTTON · sheet: ' + (await txt(sh)).slice(0, 160); await p.screenshot({ path: `${d}/4-refresh-503-send.jpg`, type: 'jpeg', quality: 65 }); } catch (e) { gate = 'ERR ' + String(e.message).split('\n')[0].slice(0, 160); await b2.p.screenshot({ path: `${d}/4-refresh-503-send-ERR.jpg`, type: 'jpeg', quality: 65 }).catch(() => {}); }
      await b2.ctx.close(); seen.sends += b2.seen.sends; seen.renewed += 0;
      const signedOutWording = /Sign in to|sign-in ran out|Sign in again/i.test(t + ' ' + (gate || ''));
      return { renewTries: seen.renewed, updatesLine: failedLine || t.slice(0, 160), gate, sends: seen.sends, signedOutWording, errs, ok: !signedOutWording && seen.sends === 0 && !errs.length }; });
  }
  if (process.env.LONG) for (const vp of [[390, 844], [1194, 834]]) { const d = dir(vp[0]);
    await run(`4L-refresh-503-wait45-${vp[0]}`, async () => { const { ctx, p, seen, errs } = await boot(browser, vp, { expired: true, refresh: 503, refuseHeld: true }); const k = await openUpdates(p);
      const at = []; for (const s of [10, 25, 45]) { await p.waitForTimeout((s - (at.length ? [10, 25, 45][at.length - 1] : 0)) * 1000); at.push({ s, renew: seen.renewed, text: (await txt(k)).slice(0, 200) }); }
      await p.screenshot({ path: `${d}/4L-updates-45s.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      const b2 = await boot(browser, vp, { expired: true, refresh: 503, refuseHeld: true }); let sheet = null; try { const sh = await openSend(b2.p); await b2.p.waitForTimeout(45000); sheet = (await txt(sh)).slice(0, 220); await b2.p.screenshot({ path: `${d}/4L-send-45s.jpg`, type: 'jpeg', quality: 65 }); } catch (e) { sheet = 'ERR ' + String(e.message).slice(0, 100); }
      const renew2 = b2.seen.renewed; await b2.ctx.close();
      const server = /server|try again|couldn.t reach|having trouble|isn.t answering/i.test(at[2].text + ' ' + (sheet || ''));
      return { updates: at, sendSheet45s: sheet, sendRenewTries: renew2, sends: seen.sends + b2.seen.sends, readsAsServer: server, errs, ok: server && !errs.length }; });
  }
  await browser.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1));
  console.log(bad ? `BAD ${bad}/${rows.length}` : `PASS ${rows.length}/${rows.length}`);
})();
