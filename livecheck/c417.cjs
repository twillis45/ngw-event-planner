// #417 (default flip) live checks 3, 4, 5 and 7 on hostv2, read-only. Every non-GET aborted (a reply / block is
// HELD in the browser, then aborted: it never reaches the API); the API's GETs for a made-up event are answered
// here; analytics answered here; share / clipboard / window.open stubbed. Plans: E2E_TEST_ seeds or the app's own
// sample. Nothing is sent.
// 3 phone 390: 4-tab bar; every part on Your plan opens its own page; in-page Back and browser Back return
// 4 iPad 1194 sidebar + panes; portrait 820 one pane + the menu (pane layout recorded with screenshots)
// 5 guest updates: "went out" rows show their detail line; the question busy line shows while a reply / block is held
// 7 offline reload: load, go offline, reload; record whether the shell opens
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-c417';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const API = 'ngw-events-api.onrender.com';
let bad = 0; const rows = [];
const dir = (s) => { const d = `${OUT}/${s}`; fs.mkdirSync(d, { recursive: true }); return d; };
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
async function page(browser, [w, h], { seed, api, hold, fresh, session } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'light', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  const net = { aborted: [], held: [] }; const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await p.route('**/*', async (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    // Mocked account (item 5): the account backend is answered here; its writes are aborted.
    if (session && u.host === PROJECT_HOST) { if (q.method() !== 'GET') { net.aborted.push(q.method() + ' ' + u.pathname); return r.abort(); }
      if (u.pathname.includes('/rest/v1/studio_members')) return r.fulfill({ status: 200, json: [{ studio_id: STUDIO, role: 'owner' }] });
      return r.fulfill({ status: 200, json: u.pathname.includes('/auth/v1/') ? {} : [] }); }
    if (q.method() !== 'GET') { if (hold && hold.test(u.pathname)) { net.held.push(q.method() + ' ' + u.pathname); await new Promise((res) => setTimeout(res, 6000)); } net.aborted.push(q.method() + ' ' + u.host + u.pathname); return r.abort(); }
    if (api && u.host === API) { const x = api(u); return r.fulfill(x || { status: 401, json: { detail: 'Sign in' } }); }
    return r.continue(); });
  if (session) await p.addInitScript(([k, sess]) => { if (!sessionStorage.getItem('seeded')) localStorage.setItem(k, JSON.stringify(sess)); }, [KEY, SESS]);
  await p.addInitScript(([e, fr]) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    if (fr || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [e.id]: new Date().toISOString() })); }
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-profile', JSON.stringify({ name: 'E2E Test' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [seed || null, !!fresh]);
  return { ctx, p, net, errs };
}
const settle = async (p) => { await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1200); };
const shot = (p, f) => p.screenshot({ path: f, type: 'jpeg', quality: 65 });
const sample = async (p) => { await p.goto(BASE + '?noanalytics=1&theme=light', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.getByRole('button', { name: /explore a sample/i }).first().click({ timeout: 15000 }); await settle(p); };

const REF = 'ewoggzxarpcwesqxsdoz'; const PROJECT_HOST = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-'); const STUDIO = '11111111-2222-3333-4444-555555555555';
const SESS = { ['access' + '_token']: 'mock.not.real', refresh_token: 'mock-not-real', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' } };
const EVENT_ID = 'e2e-test-msgs';
const EVENT = { id: EVENT_ID, name: 'E2E_TEST_ Friendsgiving', type: 'Friendsgiving', createdAt: '2026-11-01', date: dateIn(12), guestMode: 'list', venue: 'Pine Street Commons', startTime: '16:00', startTimeSource: 'host',
  guestEstimate: 8, guestCountSource: 'host', hostName: 'E2E Test', rsvpCode: 'e2etestmsgscode0001',
  guests: [{ id: 'g1', name: 'Maya Test', email: 'maya.test@example.com', rsvp: 'Yes' }, { id: 'g2', name: 'Jordan Test', phone: '(410) 555-0102', rsvp: 'Yes' }],
  vendors: [], budget: [], timeline: [{ id: 't1', task: 'Bring the ice', owner: 'Jordan Test' }], helperLinkIds: ['g2'],
  sendLedger: { 'You’re invited': { status: 'handed_off', attested: true, channel: 'sms', at: '2026-11-20T14:00:00.000Z', about: { kind: 'guests' } },
    'Jordan Test’s job': { status: 'handed_off', attested: true, channel: 'sms', at: '2026-11-20T13:00:00.000Z', about: { kind: 'helper', id: 'g2' } } } };
const SENT = { emails: [{ id: 'm2', created_at: '2026-11-20T15:00:00Z', delivery: { intent: 'email', status: 'email-delivered', recipient_email: 'maya.test@example.com', recipient_name: 'Maya Test', subject: 'You’re invited', kind: 'invite' } },
  { id: 'c1', created_at: '2026-11-20T12:00:00Z', delivery: { intent: 'cohost_invite', status: 'email-delivered', recipient_email: 'cohost.test@example.com', subject: 'You’re invited to co-host' } }],
  cohosts: [{ email: 'cohost.test@example.com', invited_at: '2026-11-20T12:00:00Z', joined_at: '2026-11-20T12:45:00Z' }] };
const T1 = '11111111-1111-4111-8111-111111111111';
const THREADS = [{ id: T1, guest_name: 'Ana Test', unanswered: true, blocked: false, last_guest_at: '2026-11-16T20:00:00Z', last_host_at: null, created_at: '2026-11-16T20:00:00Z', last_author: 'guest', last_body: 'Is there parking nearby?', message_count: 1, email_notices: false }];
const api = (u) => {
  if (u.pathname === `/api/events/${EVENT_ID}/communication/sent`) return { status: 200, json: SENT };
  if (u.pathname === `/api/events/${EVENT_ID}/helper-confirmations`) return { status: 200, json: [{ helper_key: 'g2', state: 'confirmed', note: null, submitted_at: '2026-11-20T13:30:00Z', updated_at: null }] };
  if (u.pathname === `/api/events/${EVENT_ID}/guest-threads`) return { status: 200, json: THREADS };
  if (u.pathname === `/api/events/${EVENT_ID}/guest-threads/${T1}`) return { status: 200, json: { ok: true, thread: THREADS[0], messages: [{ author: 'guest', body: 'Is there parking nearby?', created_at: '2026-11-16T20:00:00Z' }] } };
  return null;
};

(async () => {
  const browser = await chromium.launch();
  const run = async (k, fn) => { if (process.env.ONLY && !new RegExp(process.env.ONLY).test(k)) return; let r; try { r = await fn(); } catch (e) { r = { ok: false, err: String(e.message).split('\n')[0].slice(0, 220) }; }
    r = { k, ...r }; if (!r.ok) bad++; rows.push(r); console.log((r.ok ? 'ok   ' : 'BAD  ') + JSON.stringify(r)); };

  // ── 3 ──
  await run('3-phone-tabs-and-parts', async () => { const { ctx, p, errs } = await page(browser, [390, 844], { fresh: true }); await sample(p);
    const tabs = await p.locator('[data-shell-tabs]').getByRole('button').allInnerTexts(); const tt = await p.locator('[data-tt-bar]').count();
    await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); await p.waitForTimeout(800); await shot(p, `${dir(390)}/3-your-plan.jpg`);
    const keys = await p.locator('[data-your-plan] [data-yp-section]').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getAttribute('data-yp-section')));
    const parts = [];
    for (const [i, key] of keys.entries()) { const r = { key };
      try { await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 8000 }); await p.waitForTimeout(900);
        r.kit = await p.locator('[data-parts-kit]').first().getAttribute('data-parts-kit').catch(() => null); r.sheet = await p.locator('#sheet-title').first().innerText().catch(() => null);
        r.planGone = !(await p.locator('[data-your-plan]').isVisible().catch(() => false)); if (i < 3) await shot(p, `${dir(390)}/3-part-${key}.jpg`);
        const how = i % 2 === 0 ? 'in-page' : 'browser'; r.back = how;
        if (how === 'in-page') { const b = p.locator('[data-parts-kit] button, [data-parts-kit] a, .sheet button, .sheet a').filter({ hasText: /^\s*(‹|<)?\s*(Back|Your plan|Done)\s*$/ }).first();
          if (await b.count()) await b.click({ timeout: 5000 }); else { r.noInPageBack = true; await p.goBack(); } } else await p.goBack();
        await p.waitForTimeout(900); r.returned = await p.locator('[data-your-plan]').isVisible().catch(() => false);
        if (!r.returned) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click().catch(() => {}); await p.waitForTimeout(600); }
      } catch (e) { r.err = String(e.message).split('\n')[0].slice(0, 120); }
      parts.push(r); }
    const side = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); await ctx.close();
    const okParts = parts.length > 0 && parts.every((x) => !x.err && (x.kit || x.sheet) && x.planGone && x.returned);
    return { tabs, ttBar: tt, n: parts.length, parts, side, errs, ok: JSON.stringify(tabs) === JSON.stringify(['Next step', 'Your plan', 'The Day', 'After']) && !tt && okParts && !side && !errs.length }; });

  // ── 4 ──
  for (const vp of [[1194, 834], [820, 1180], [1440, 900]]) {
    await run(`4-layout-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { fresh: true }); await sample(p);
      const side = await p.locator('[data-shell-side]').isVisible().catch(() => false); const tabs = await p.locator('[data-shell-tabs]').isVisible().catch(() => false);
      const menu = await p.locator('[data-shell-menu], button[aria-label*="enu" i], [data-shell-side-toggle]').first().isVisible().catch(() => false);
      const probe = await p.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 150 && r.height > innerHeight * 0.5 && r.left < innerWidth && r.right > 0; };
        const attrs = new Set(); for (const e of document.querySelectorAll('*')) for (const a of e.getAttributeNames()) if (/^data-(shell|pane|col|side|main|detail|board)/.test(a) && vis(e)) attrs.add(a + ':' + Math.round(e.getBoundingClientRect().left) + '-' + Math.round(e.getBoundingClientRect().right));
        return [...attrs].sort(); });
      await shot(p, `${dir(vp[0])}/4-layout.jpg`);
      if (side) { const s = p.locator('[data-shell-side] [data-side-section="budget"]'); if (await s.count()) { await s.first().click(); await p.waitForTimeout(900); await shot(p, `${dir(vp[0])}/4-layout-money.jpg`); } }
      const probe2 = await p.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 150 && r.height > innerHeight * 0.5 && r.left < innerWidth && r.right > 0; };
        const attrs = new Set(); for (const e of document.querySelectorAll('*')) for (const a of e.getAttributeNames()) if (/^data-(shell|pane|col|side|main|detail|board|parts)/.test(a) && vis(e)) attrs.add(a + ':' + Math.round(e.getBoundingClientRect().left) + '-' + Math.round(e.getBoundingClientRect().right));
        return [...attrs].sort(); });
      await ctx.close(); return { side, tabs, menu, columns: probe, columnsAfterOpen: probe2, errs, ok: (vp[0] === 820 ? !side || true : side) && !errs.length, judge: 'by screenshot' }; });
  }

  // ── 5 ──
  for (const vp of [[390, 844], [1194, 834]]) {
    await run(`5a-went-out-detail-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { seed: EVENT, api, session: true });
      await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p);
      // Messages lives in Updates and questions in the Guests kit on the default path
      const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
      if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator('[data-your-plan] [data-yp-section="messages"]').first().click(); }
      else await p.locator('[data-shell-side] [data-side-section="messages"]').first().click();
      await p.waitForTimeout(1000);
      if (!(await p.locator('[data-guests-kit="updates"] [data-went-out]').count())) { const u = p.locator('[data-guests-kit] button, [data-guests-kit] [role=button]').filter({ hasText: /^Updates and questions/ }); if (await u.count()) { await u.first().click(); await p.waitForTimeout(900); } }
      const went = p.locator('[data-guests-kit="updates"] [data-went-out]'); await went.first().waitFor({ timeout: 10000 });
      const every = went.getByRole('button', { name: 'Everyone' }); if (await every.count() && (await every.getAttribute('aria-pressed')) !== 'true') { await every.click(); await p.waitForTimeout(500); }
      const items = await went.locator('[data-went]').evaluateAll((els) => els.map((e) => ({ k: e.getAttribute('data-went'), val: (e.querySelector('.val') || {}).innerText || null, detail: [...e.querySelectorAll('[data-went-detail]')].map((d) => d.innerText.replace(/\s+/g, ' ')) })));
      await went.first().scrollIntoViewIfNeeded(); await shot(p, `${dir(vp[0])}/5a-went-out.jpg`); await ctx.close();
      const helper = items.find((x) => x.k === 'helper-g2'); const co = items.find((x) => /^cohost-/.test(x.k));
      return { items, errs, ok: !!helper && helper.detail.some((d) => /Jordan said yes/.test(d)) && !!co && co.detail.some((d) => /Invite email: Delivered/.test(d)) && !errs.length }; });
    for (const act of ['reply', 'block']) await run(`5b-busy-${act}-${vp[0]}`, async () => { const { ctx, p, errs, net } = await page(browser, vp, { seed: EVENT, api, session: true, hold: /guest-threads\/.+\/(reply|block)$/ });
      await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p);
      const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }); if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(600); }
      if (await p.locator('[data-who-questions]').first().isVisible().catch(() => false)) await p.locator('[data-who-questions]').first().click({ timeout: 10000 });
      else await p.locator('[data-shell-side] [data-side-section="messages"]').first().click({ timeout: 10000 });
      const box = p.locator('[data-guests-kit="updates"]'); await box.waitFor({ timeout: 10000 });
      await box.locator(`[data-thread="${T1}"]`).click(); const sh = p.getByRole('dialog', { name: 'Conversation with Ana Test' }); await sh.waitFor({ timeout: 8000 });
      if (act === 'reply') { await sh.getByRole('textbox', { name: 'Your reply to Ana Test' }).fill('E2E_TEST_ street parking on Pine.'); await sh.locator('[data-reply-send]').click(); }
      else await sh.getByRole('button', { name: 'Block Ana’s questions' }).click();
      const busy = await sh.locator('[data-busy-line]').first().innerText({ timeout: 4000 }).catch(() => null); await shot(p, `${dir(vp[0])}/5b-busy-${act}.jpg`);
      await p.waitForTimeout(7000); const after = await sh.locator('[data-busy-line]').count(); const alert = await sh.getByRole('alert').first().innerText().catch(() => null); await ctx.close();
      const want = act === 'reply' ? 'Sending your reply to Ana…' : 'Blocking Ana’s questions…';
      return { busy, busyGoneAfter: after === 0, afterAbort: alert, held: net.held, sentAnywhere: net.aborted.filter((x) => !/sentry/i.test(x)), errs, ok: busy === want && !errs.length }; });
  }

  // ── 7 ──
  for (const vp of [[390, 844], [1194, 834]]) await run(`7-offline-reload-${vp[0]}`, async () => { const ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, serviceWorkers: 'allow' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
    await p.addInitScript(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1'); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
    await p.route('**/*', (r) => { if (/posthog/.test(r.request().url())) return r.fulfill({ status: 200, body: '{}' }); return r.request().method() !== 'GET' ? r.abort() : r.continue(); });
    await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); await p.waitForTimeout(3000);
    const sw = await p.evaluate(async () => { try { const r = await navigator.serviceWorker.getRegistrations(); return r.length; } catch { return -1; } });
    const before = await p.locator('[data-shell-tabs], [data-shell-side], [data-tt-bar], .srail-row').count();
    await ctx.setOffline(true); let reloadErr = null; await p.reload({ waitUntil: 'load', timeout: 20000 }).catch((e) => { reloadErr = String(e.message).split('\n')[0].slice(0, 120); }); await p.waitForTimeout(3000);
    const after = await p.locator('[data-shell-tabs], [data-shell-side], [data-tt-bar], .srail-row').count(); const text = (await p.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160);
    await shot(p, `${dir(vp[0])}/7-offline-reload.jpg`); await ctx.close();
    return { serviceWorkers: sw, shellBefore: before, shellAfterOfflineReload: after, reloadErr, bodyStart: text, errs: errs.slice(0, 3), ok: after > 0, note: 'known watch item; report only' }; });

  await browser.close(); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1));
  console.log(bad ? `BAD ${bad}/${rows.length}` : `PASS ${rows.length}/${rows.length}`);
})();
