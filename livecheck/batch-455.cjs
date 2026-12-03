// #455 (v2026.12.03.4) live check, hostv2: the conflict screen says what each choice does.
// Read-only. A FAKE session (made-up user, @example.com) is put in localStorage; every request to the
// account host is answered inside the browser (fulfilled or aborted, never continued), so nothing
// reaches the real account. Every other non-GET is aborted. share/clipboard/window.open stubbed.
// The guarded write is "refused" by the mock (200 []), and the mock account copy differs (date + a guest's name).
//  1 title     "This plan was changed on another device"; no "Retry now" while in conflict
//  2 choices   Keep this / Use that, each with its line before the tap
//  3 diff      "What's different: ..." names the parts that differ
//  4 reasons   Keep this refused: changed again / signed out / gone / network, each in its own words
// Run at 390 and 1194. What's New (item 5) is read by whatsnew-338.cjs.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(process.argv[2] || 'b455'); fs.mkdirSync(OUT, { recursive: true });
const HV2 = 'https://events.noguessworksystems.com/hostv2/';
const REF = 'ewoggzxarpcwesqxsdoz'; const ACCT = REF + '.supabase.co';
const KEY = ['sb', REF, 'auth', 'token'].join('-');
const dateIn = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const SIZES = [[390, 844], [1194, 834]];
const fakeSession = () => { const s = { refresh_token: 'fake-refresh', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' } }; s[['access', 'token'].join('_')] = 'fake.access.token'; return s; };
const EV = { id: 'E2E_TEST_conflict455', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: dateIn(-13), rsvpCode: 'e2e-test-conflict455-code',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 2, guestCountSource: 'host', vendors: [], budget: [], timeline: [{ id: 't1', task: 'Buy candles', done: false }],
  guests: [{ id: 'g1', name: 'Ryan', email: 'ryan@example.com' }], _cloudUpdatedAt: '2026-12-03T04:00:00.000000+00:00' };
const WANT = {
  conflict: 'It changed again on the other device, so nothing was replaced. Choose again.',
  signedout: 'Sign in to choose. Your plan comes with you. Nothing was changed.',
  gone: 'The other copy is no longer in your account, so there’s nothing to replace. Nothing was changed.',
  network: 'Couldn’t save your choice. Check your connection, then choose again. Nothing was changed.' };

async function boot(b, W, H, rec, mode) {
  const c = await b.newContext({ viewport: { width: W, height: H }, isMobile: W === 390, hasTouch: true, timezoneId: 'America/New_York' });
  await c.route('**/*', (rt) => {
    const q = rt.request(); const u = new URL(q.url()); const m = q.method();
    if (u.host === ACCT) {
      rec.acct.push(m + ' ' + u.pathname);
      if (m === 'OPTIONS') return rt.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      if (u.pathname.includes('/rest/v1/studio_members')) return rt.fulfill({ status: 200, json: mode.signedOut ? [] : [{ studio_id: '11111111-2222-3333-4444-555555555555', role: 'owner' }] });
      if (u.pathname.includes('/rest/v1/events') && m === 'PATCH') { rec.patches++; if (mode.net) return rt.abort('internetdisconnected'); return rt.fulfill({ status: 200, json: [] }); }
      if (u.pathname.includes('/rest/v1/events') && m === 'GET' && u.search.includes('id=eq.')) {
        const obj = /object/.test(q.headers()['accept'] || '');
        if (mode.gone) return obj ? rt.fulfill({ status: 406, json: { code: 'PGRST116', message: 'no rows', details: 'The result contains 0 rows' } }) : rt.fulfill({ status: 200, json: [] });
        const { _cloudUpdatedAt, ...plan } = EV;
        const row = { id: EV.id, updated_at: '2026-12-03T04:25:00.000000+00:00', data: { ...plan, date: dateIn(21), guests: [{ id: 'g1', name: 'Ryan Moore', email: 'ryan@example.com' }] } };
        return rt.fulfill({ status: 200, json: obj ? row : [row] });
      }
      if (m !== 'GET' && m !== 'HEAD') { rec.aborted.push(m + ' acct ' + u.pathname); return rt.abort(); }
      return rt.fulfill({ status: 200, json: u.pathname.includes('/auth/v1/') ? {} : [] });
    }
    if (q.headers()['authorization'] && /fake\.access/.test(q.headers()['authorization'])) { rec.aborted.push(m + ' ' + u.host + ' (fake token kept off)'); return m === 'GET' ? rt.fulfill({ status: 200, json: [] }) : rt.abort(); }
    if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue();
    rec.aborted.push(m + ' ' + u.host + u.pathname.slice(0, 30)); return rt.abort();
  });
  await c.addInitScript(([key, sess, e]) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem(key, JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: 'E2E_TEST_another455', event: { id: 'E2E_TEST_another455', name: 'x' }, base: null, ts: Date.now() }]));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' })); localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [KEY, fakeSession(), EV]);
  const p = await c.newPage(); p.on('pageerror', (e) => rec.errs.push(String(e.message).slice(0, 140)));
  const r = await p.goto(HV2 + '?open=settings', { waitUntil: 'networkidle', timeout: 45000 }); rec.status = r && r.status();
  await p.waitForTimeout(3500);
  rec.build = await p.evaluate(() => ((document.querySelector('meta[name="ngw-build"]') || {}).content || '').slice(0, 8));
  return { c, p };
}
const sheetText = (p) => p.evaluate(() => { const s = [...document.querySelectorAll('.sheet')].pop(); return s ? s.innerText.replace(/\s+/g, ' ').trim() : ''; });

(async () => {
  const b = await chromium.launch(); const results = [];
  for (const [W, H] of SIZES) {
    // Items 1-3 and the "changed again" reason
    for (const reason of ['conflict', 'network', 'gone', 'signedout']) {
      const mode = {}; const rec = { case: reason === 'conflict' ? 'screen+conflict' : 'reason-' + reason, W, acct: [], aborted: [], errs: [], patches: 0 };
      try {
        const { c, p } = await boot(b, W, H, rec, mode);
        const title = p.locator('.sheet').last().getByText('This plan was changed on another device', { exact: true });
        await title.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
        rec.title = await title.count() > 0 && await title.first().isVisible();
        const choice = p.locator('[data-conflict-choice]');
        if (reason === 'conflict') {
          const st = await sheetText(p);
          rec.oldTitle = /Changed somewhere else/.test(st); rec.retryBtn = await p.locator('.sheet').last().getByRole('button', { name: 'Retry now' }).count();
          rec.couldntReach = /couldn’t reach your account/i.test(st);
          rec.choiceText = (await choice.count()) ? (await choice.innerText()).replace(/\s+/g, ' ').trim() : null;
          rec.lines = { pick: /Pick which version to keep\. You can undo it right after\./.test(rec.choiceText || ''), keepLine: /Keep this version Replaces the other device’s changes with what’s here\./.test(rec.choiceText || ''),
            useLine: /Use the other device’s version What you changed here is set aside\./.test(rec.choiceText || '') };
          rec.keepBtn = (await choice.locator('[data-keep-mine]').count()) ? await choice.locator('[data-keep-mine]').innerText() : null;
          rec.useBtn = (await choice.locator('[data-use-theirs]').count()) ? await choice.locator('[data-use-theirs]').innerText() : null;
          await p.locator('[data-conflict-diff]').waitFor({ timeout: 10000 }).catch(() => {});
          rec.diff = (await p.locator('[data-conflict-diff]').count()) ? (await p.locator('[data-conflict-diff]').innerText()).trim() : null;
          rec.local = await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').find((x) => /conflict455/.test(x.id)); return e ? { date: e.date, guests: (e.guests || []).map((g) => g.name), tasks: (e.timeline || []).length, stamp: e._cloudUpdatedAt } : null; });
          await p.screenshot({ path: path.join(OUT, `screen-${W}.jpg`), type: 'jpeg', quality: 55 });
        }
        if (await choice.locator('[data-keep-mine]').count()) {
          if (reason === 'network') mode.net = true; if (reason === 'gone') mode.gone = true; if (reason === 'signedout') { mode.signedOut = true; await p.evaluate((k) => localStorage.removeItem(k), KEY); }
          const before = rec.patches; await choice.locator('[data-keep-mine]').click();
          await p.locator('[data-conflict-err]').waitFor({ timeout: 15000 }).catch(() => {});
          rec.err = (await p.locator('[data-conflict-err]').count()) ? (await p.locator('[data-conflict-err]').innerText()).trim() : null;
          rec.patchesOnTap = rec.patches - before; rec.want = WANT[reason]; rec.match = rec.err === WANT[reason];
          await p.screenshot({ path: path.join(OUT, `err-${reason}-${W}.jpg`), type: 'jpeg', quality: 55 });
        }
        rec.overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        await c.close();
      } catch (e) { rec.fail = String(e.message).slice(0, 200); }
      rec.acct = [...new Set(rec.acct)];
      const good = reason === 'conflict' ? (rec.title && !rec.oldTitle && rec.retryBtn === 0 && !rec.couldntReach && rec.lines && rec.lines.pick && rec.lines.keepLine && rec.lines.useLine && rec.keepBtn === 'Keep this' && rec.useBtn === 'Use that' && /^What’s different: .+\.$/.test(rec.diff || '') && rec.match) : (rec.title && rec.match);
      console.log((good ? 'ok  ' : 'BAD ') + JSON.stringify(rec)); results.push(rec);
    }
  }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1)); await b.close();
})();
