// #483 (invite-send-swipe, v2026.12.04.18) live check, read-only on hostv2. Mocked account: a made-up session in the test
// browser; every backend request is answered here and every write is aborted (message sends counted separately). NO text is
// ever sent: every sms: link tap is caught before it can leave the page (preventDefault in a capture listener, as the
// spec's standInForMessages) and only its href is recorded. Made-up guests with 555-01XX phones, in an E2E_TEST_ plan.
// At 390 and 1194, on Your invite → Send the invite:
//  1 the lit button reads "Text 3 guests, one at a time"; it opens the text list "Text · 3, one at a time" with 3 rows and
//    one lit "Text"; a row's Text href is sms:<her number> with the plan's reply link in the body
//  2 tapping Text (caught, not followed) records nothing: still "Not invited yet", no invitedAt, nothing counted
//  3 marking sent (swipe right at 390, the name's "Sent" tap at 1194) gives "Sent ✓", saves invitedVia text, and says
//    "<name> marked sent by you."; Undo takes it back (no invitedAt)
//  4 a swipe left (390) skips and saves nothing
//  E 0 console / page errors; 0 message sends; sms: hrefs caught, none followed
// Usage: node livecheck/b483.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b483';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const API = 'ngw-events-api.onrender.com';
const REF = 'ewoggzxarpcwesqxsdoz'; const PROJECT_HOST = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-');
const STUDIO = '11111111-2222-3333-4444-555555555555';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' };
const sess = () => ({ ['access' + '_token']: 'held.token', refresh_token: 'refresh-held', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER });
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const PLAN = { id: 'e2e-test-text-marks', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'e2etesttextmarks0001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Test', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Casey Test', phone: '(555) 010-0141' }, { id: 'g2', name: 'Robin Test', phone: '(555) 010-0142' }, { id: 'g3', name: 'Avery Test', phone: '(555) 010-0143' }] };
const rows = []; let bad = 0; const allErrs = []; let msgSends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const T = async (l) => ((await l.first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;

async function boot(b, [w, h]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); const m = q.method(); const write = !['GET', 'HEAD', 'OPTIONS'].includes(m);
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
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
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const guest = async (p, id) => (await saved(p)).guests.find((g) => g.id === id) || {};
const swipe = async (ctx, p, el, from, to) => { const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const bx = await el.locator('.tq-row').boundingBox({ timeout: 5000 }).catch(() => null); if (!bx) return false; const y = bx.y + bx.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bx.x + bx.width * from, y }] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bx.x + bx.width * (from + ((to - from) * i) / 8), y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(800); };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const at = '@' + vp[0];
    { const { ctx, p, send } = await boot(b, vp);
      const lit0 = (await send.locator('.primary:visible').allInnerTexts().catch(() => [])).map((x) => x.trim());
      await send.locator('[data-send-texts]').click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(700);
      const list = send.locator('[data-text-list]'); const head = await T(list); const n = await list.locator('[data-text-guest]').count();
      const lit1 = (await send.locator('.primary:visible').allInnerTexts().catch(() => [])).map((x) => x.trim());
      const casey = send.locator('[data-text-guest="g1"]'); const text = casey.locator('[data-text-one]'); const href = await text.getAttribute('href').catch(() => null);
      await p.screenshot({ path: `${OUT}/text-list-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`1 text list ${at}`, JSON.stringify(lit0) === '["Text 3 guests, one at a time"]' && /Text · 3, one at a time/.test(head || '') && n === 3 && JSON.stringify(lit1) === '["Text"]' && (href || '').startsWith('sms:5550100141') && decodeURIComponent(href || '').includes('rsvp=' + PLAN.rsvpCode),
        { litBefore: lit0, listHead: (head || '').slice(0, 60), rows: n, litAfter: lit1, href: href && href.slice(0, 40) + '…', hrefHasReplyLink: decodeURIComponent(href || '').includes('rsvp=' + PLAN.rsvpCode) });
      console.log('info writes after open', at, JSON.stringify(writes));
      // 2 Text tap (caught) records nothing
      await text.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(600);
      const caught = await p.evaluate(() => window.__smsCaught.slice()); const g1 = await guest(p, 'g1'); const ct = await T(casey);
      rec(`2 Text tap records nothing ${at}`, caught.length === 1 && caught[0] === href && !g1.invitedAt && /Not invited yet/.test(ct || ''), { caughtNotFollowed: caught.length, invitedAt: g1.invitedAt || null, row: (ct || '').slice(0, 60) });
      console.log('info writes after Text tap', at, JSON.stringify(writes));
      // 3 mark sent (swipe right at 390, name tap at 1194), then Undo
      if (vp[0] < 600) await swipe(ctx, p, casey, 0.2, 0.8); else { await casey.locator('.tq-name').click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(400); await casey.locator('[data-mark-sent]').click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(800); }
      const mark = await casey.getAttribute('data-mark').catch(() => null); const sentT = await T(casey.locator('[data-sent]')); const g1b = await guest(p, 'g1'); const done = await T(send.locator('[data-text-marked]'));
      await p.screenshot({ path: `${OUT}/marked-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      await send.locator('[data-text-marked] [data-undo-sent]').click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(800);
      const g1c = await guest(p, 'g1'); const mark2 = await casey.getAttribute('data-mark').catch(() => null);
      rec(`3 mark sent + Undo ${at}`, mark === 'sent' && sentT === 'Sent ✓' && g1b.invitedVia === 'text' && /Casey Test marked sent by you\./.test(done || '') && !g1c.invitedAt && !mark2,
        { how: vp[0] < 600 ? 'swipe right' : 'name → Sent', mark, sent: sentT, savedVia: g1b.invitedVia || null, said: done, afterUndo: { invitedAt: g1c.invitedAt || null, mark: mark2 } });
      // 4 swipe left skips (390)
      if (vp[0] < 600) { const before = JSON.stringify(await saved(p)); const robin = send.locator('[data-text-guest="g2"]'); await swipe(ctx, p, robin, 0.8, 0.2);
        const m = await robin.getAttribute('data-mark').catch(() => null); const after = JSON.stringify(await saved(p));
        rec(`4 swipe left skips ${at}`, m === 'skipped' && /Skipped/.test((await T(robin)) || '') && after === before, { mark: m, savedUnchanged: after === before }); }
      const wsum = Object.values(writes).reduce((a, x) => a + x, 0); rows.push({ k: `info aborted writes so far ${at}`, ok: true, total: wsum, byKind: { ...writes } }); console.log('info writes so far', at, wsum, JSON.stringify(writes));
      const side = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      if (side) rec(`no sideways scroll ${at}`, false, { side });
      await ctx.close(); }
  }
  rec('E errors + sends', allErrs.length === 0 && msgSends === 0, { errs: allErrs.slice(0, 8), messageSends: msgSends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
