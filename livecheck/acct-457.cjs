// #457 (6eb0018a) live check, hostv2 ?elegant=1 at 390 and 1194, read-only.
// A MOCKED account: a made-up session is seeded in this browser only, and every request to the
// account backend is answered here (GETs mocked, writes aborted after the body is read). Nothing
// reaches the real backend, nothing is written. Made-up accounts (@example.com), E2E_TEST_ plans.
// share / clipboard / window.open stubbed. Checks: (1) synced plan shows no Retry while another
// plan's write waits; (2) Retry, when shown, tries only its own plan; (3) a plan stamped by account A
// opened as B says "This plan is saved to another account" with Switch account / Save a copy /
// Remove…, no Keep this / Use that, no Retry; (4) Save a copy body: "<name> (copy)", no pass, no
// replies (write aborted); (5) Remove… asks first.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-acct457';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const REF = 'ewoggzxarpcwesqxsdoz';
const PROJECT_HOST = REF + '.supabase.co';
const KEY = ['sb', REF, 'auth', 'token'].join('-');
const MAIN = '11111111-1111-4111-8111-111111111111';
const TEST3 = '33333333-3333-4333-8333-333333333333';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const session = (email) => ({ ['access' + '_token']: 'mock.not.real', refresh_token: 'mock-not-real', token_type: 'bearer', expires_in: 999999,
  expires_at: Math.floor(Date.now() / 1000) + 999999, user: { id: '99999999-8888-7777-6666-555555555555', email, aud: 'authenticated', role: 'authenticated' } });
const plan = (id, name, extra = {}) => ({ id, name, type: 'Watch Party', createdAt: '2026-11-28', rsvpCode: id + '-code-01',
  date: dateIn(10), startTime: '16:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '8 Oak Ct', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 2, guestCountSource: 'host', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ryan Test', email: 'ryan.test@example.com', rsvp: 'yes', rsvpAt: '2026-12-01' }], ...extra });

const openSettings = async (p) => {
  await p.locator('.srail-row, [data-tt-bar], .ev-eyebrow').first().waitFor({ state: 'attached', timeout: 20000 });
  if (await p.locator('.sheet').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  if (await p.locator('.srail-row').count()) await p.locator('.srail-row', { hasText: 'You & settings' }).first().click({ timeout: 8000 });
  else if (await p.locator('[data-tt-bar]').count()) {
    await p.evaluate(() => { const a = document.querySelector('.app'); if (a) a.scrollTop = Math.max(0, a.scrollTop - 80); }); await p.waitForTimeout(400);
    await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click({ timeout: 8000 });
    await p.locator('.sheet').last().locator('[data-door]', { hasText: 'You & settings' }).first().click({ timeout: 8000 }); }
  else { await p.locator('.ev-eyebrow').first().click({ timeout: 8000 }); await p.locator('.sheet').last().getByText('Jump to a section').first().click({ timeout: 8000 });
    await p.locator('.sheet').last().getByText('You & settings').first().click({ timeout: 8000 }); }
  await p.waitForTimeout(900);
};

async function boot(browser, [w, h], { email, studio, seed, answerWrites }) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark' });
  const p = await ctx.newPage();
  const net = { writes: [], aborted: [], leaked: [], apiMocked: [] };
  await p.route('**/*', (route) => {
    const req = route.request(); const url = req.url(); const host = new URL(url).host; const m = req.method();
    if (host === PROJECT_HOST) {
      if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') { let body = null; try { body = req.postDataJSON(); } catch { body = null; }
        net.writes.push({ m, path: new URL(url).pathname, body });
        // Retry case only: the write is answered here as if saved (it never leaves this browser), so the app's own result line shows.
        if (answerWrites && /\/rest\/v1\/events/.test(url)) { const row = Array.isArray(body) ? body[0] : body; return route.fulfill({ status: 201, json: [{ id: (row && row.id) || 'x', updated_at: '2026-12-03T15:00:00.000000+00:00' }] }); }
        return route.abort(); }
      if (url.includes('/rest/v1/studio_members')) return route.fulfill({ status: 200, json: [{ studio_id: studio, role: 'owner' }] });
      return route.fulfill({ status: 200, json: url.includes('/auth/v1/') ? {} : [] });
    }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') { net.aborted.push(m + ' ' + host + new URL(url).pathname); return route.abort(); }
    const auth = req.headers()['authorization'] || '';
    // A request carrying the mocked session is answered here, never sent: the backend API's GETs get an empty list.
    if (/mock\.not\.real/.test(auth)) { net.apiMocked.push(host + new URL(url).pathname); return route.fulfill({ status: 200, json: [] }); }
    return route.continue();
  });
  await p.addInitScript(([k, sess, s]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
    localStorage.setItem(k, JSON.stringify(sess));
    for (const [a, v] of Object.entries(s)) localStorage.setItem(a, typeof v === 'string' ? v : JSON.stringify(v));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'E2E Test' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
  }, [KEY, session(email), seed]);
  const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForTimeout(2500);
  await openSettings(p);
  return { ctx, p, net, errs };
}
const sheetText = async (p) => (await p.locator('.sheet').last().innerText().catch(() => '')).replace(/\s+/g, ' ');
const shot = async (p, dir, name) => { fs.mkdirSync(dir, { recursive: true });
  const at = p.locator('.sheet').last().getByText('This event', { exact: true }); await at.evaluate((el) => el.scrollIntoView({ block: 'start' })).catch(() => {});
  await p.waitForTimeout(300); await p.screenshot({ path: `${dir}/${name}.jpg`, type: 'jpeg', quality: 70 }); };
const eventWrites = (net) => net.writes.filter((w) => /\/rest\/v1\/events/.test(w.path));

const WATCH = plan('e2e-test-watch', 'E2E_TEST_ Watch Party', { passPurchased: true, passPurchasedAt: '2026-12-01T12:00:00Z' });
const crossAccount = { email: 'sam.test@example.com', studio: TEST3, seed: {
  'ngw-hostv2-custom-events': [WATCH], 'ngw-hostv2-last-event': WATCH.id,
  'ngw-cache-owner': { [WATCH.id]: { studio: MAIN, email: 'dana.test@example.com' } },
  'ngw-cache-pending': [{ type: 'upsert', id: WATCH.id, data: { ...WATCH, name: 'E2E_TEST_ Watch Party (edited)' }, base: null, account: MAIN, ts: 1 }] } };

(async () => {
  const browser = await chromium.launch(); let bad = 0; const rows = [];
  for (const vp of [[390, 844], [1194, 834]]) {
    const dir = `${OUT}/${vp[0]}`;
    const run = async (k, fn) => { let r; try { r = await fn(); } catch (e) { r = { ok: false, err: String(e.message).split('\n')[0].slice(0, 200) }; }
      r = { vp: vp[0], k, ...r }; if (!r.ok) bad++; rows.push(r); console.log((r.ok ? 'ok   ' : 'BAD  ') + JSON.stringify(r)); };

    await run('1-synced-no-retry', async () => {
      const mine = plan('e2e-test-main', 'E2E_TEST_ Supper', { _cloudUpdatedAt: '2026-12-03T14:00:00.000000+00:00' });
      const b = await boot(browser, vp, { email: 'dana.test@example.com', studio: MAIN, answerWrites: true, seed: {
        'ngw-hostv2-custom-events': [mine], 'ngw-hostv2-last-event': mine.id,
        'ngw-cache-owner': { [mine.id]: { studio: MAIN, email: 'dana.test@example.com' }, 'e2e-test-other': { studio: TEST3, email: 'sam.test@example.com' } },
        'ngw-cache-pending': [{ type: 'upsert', id: 'e2e-test-other', data: { id: 'e2e-test-other', name: 'E2E_TEST_ Other' }, base: null, account: TEST3, ts: 1 }] } });
      const s = b.p.locator('.sheet').last();
      const synced = await s.getByText(/^Synced · /).first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
      const retry = await s.getByRole('button', { name: 'Retry now' }).count(); const t = await sheetText(b.p);
      await shot(b.p, dir, '1-synced-no-retry');
      const otherSent = eventWrites(b.net).some((w) => /e2e-test-other/.test(JSON.stringify(w.body || '')));
      const r = { w: b.net.writes.map((x) => x.m + ' ' + x.path + ' ' + JSON.stringify(x.body).slice(0, 80)), synced, retry, cantReach: /couldn’t reach your account/.test(t), otherSent, writes: b.net.writes.length, aborted: b.net.aborted.filter((x) => !/sentry/.test(x)), leaked: b.net.leaked, errs: b.errs };
      await b.ctx.close(); return { ...r, ok: synced && !retry && !r.cantReach && !otherSent && !r.leaked.length && !r.errs.length };
    });

    await run('2-retry-own-only', async () => {
      const mine = plan('e2e-test-main', 'E2E_TEST_ Supper');
      const b = await boot(browser, vp, { email: 'dana.test@example.com', studio: MAIN, answerWrites: true, seed: {
        'ngw-hostv2-custom-events': [mine], 'ngw-hostv2-last-event': mine.id,
        'ngw-cache-owner': { 'e2e-test-other': { studio: TEST3, email: 'sam.test@example.com' } },
        'ngw-cache-pending': [{ type: 'upsert', id: 'e2e-test-other', data: { id: 'e2e-test-other', name: 'E2E_TEST_ Other' }, base: null, account: TEST3, ts: 1 }] } });
      await b.p.evaluate((m) => { const q = JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]'); q.push({ type: 'upsert', id: m.id, data: m, base: null, ts: 2 }); localStorage.setItem('ngw-cache-pending', JSON.stringify(q)); }, mine);
      await b.p.keyboard.press('Escape'); await b.p.waitForTimeout(300); await openSettings(b.p);
      const s = b.p.locator('.sheet').last(); const retry = s.getByRole('button', { name: 'Retry now' });
      const shown = await retry.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
      const before = eventWrites(b.net).length;
      let toast = null; if (shown) { await retry.click();
        toast = await b.p.getByText(/This plan synced to your account\.|Still couldn’t reach/).first().innerText({ timeout: 10000 }).catch(() => null); await b.p.waitForTimeout(800); }
      await shot(b.p, dir, '2-retry-after');
      const after = eventWrites(b.net).slice(before);
      const tried = after.map((w) => { const row = Array.isArray(w.body) ? w.body[0] : w.body; return row && (row.id || (row.data && row.data.id)); });
      const body = (await b.p.locator('body').innerText()).replace(/\s+/g, ' ');
      const said = toast || (body.match(/This plan synced[^.]*\.|Still couldn’t[^.]*\.|Couldn’t reach[^.]*\./) || [null])[0];
      const q = await b.p.evaluate(() => JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]').map((o) => o.id));
      const r = { w: b.net.writes.map((x) => x.m + ' ' + x.path + ' ' + JSON.stringify(x.body).slice(0, 80)), shown, tried, said, mentionsOther: /E2E_TEST_ Other|another plan/.test(said || ''), queue: q, leaked: b.net.leaked, errs: b.errs };
      await b.ctx.close(); return { ...r, ok: shown && tried.length > 0 && tried.every((id) => id === 'e2e-test-main') && /This plan synced/.test(said || '') && q.includes('e2e-test-other') && !r.mentionsOther && !r.leaked.length && !r.errs.length };
    });

    await run('3-another-account', async () => {
      const b = await boot(browser, vp, crossAccount); const s = b.p.locator('.sheet').last();
      const head = await s.getByText('This plan is saved to another account', { exact: true }).waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
      const box = s.locator('[data-not-in-account]'); const bt = (await box.innerText().catch(() => '')).replace(/\s+/g, ' ');
      const btns = { sw: await box.locator('[data-switch-account]').innerText().catch(() => null), copy: await box.locator('[data-save-copy]').innerText().catch(() => null), rm: await box.locator('[data-remove-here]').innerText().catch(() => null) };
      const t = await sheetText(b.p);
      const r = { head, btns, conflict: await s.locator('[data-conflict-choice]').count(), keepUse: /Keep this|Use that/.test(t), retry: await s.getByRole('button', { name: 'Retry now' }).count(),
        noLonger: /no longer in your account/.test(t), namesBoth: /dana\.test@example\.com/.test(bt) && /sam\.test@example\.com/.test(bt), events: eventWrites(b.net).length, leaked: b.net.leaked, errs: b.errs };
      await shot(b.p, dir, '3-another-account'); await b.ctx.close();
      return { ...r, ok: head && btns.sw === 'Switch account' && btns.copy === 'Save a copy' && btns.rm === 'Remove…' && !r.conflict && !r.keepUse && !r.retry && !r.noLonger && r.namesBoth && !r.events && !r.leaked.length && !r.errs.length };
    });

    await run('4-save-copy-body', async () => {
      const b = await boot(browser, vp, crossAccount); const box = b.p.locator('.sheet').last().locator('[data-not-in-account]');
      await box.locator('[data-save-copy]').click({ timeout: 15000 }); await b.p.waitForTimeout(4000);
      const sent = eventWrites(b.net).map((w) => { const row = Array.isArray(w.body) ? w.body[0] : w.body; const d = (row && row.data) || {};
        return { id: row && row.id, studio: row && row.studio_id, name: d.name, pass: d.passPurchased || false, rsvpCode: d.rsvpCode, g: (d.guests || []).map((g) => ({ n: g.name, rsvp: g.rsvp, rsvpAt: g.rsvpAt })) }; });
      const body = (await b.p.locator('body').innerText()).replace(/\s+/g, ' ');
      const said = (body.match(/(Saved a copy[^.]*\.|[^.]*couldn’t[^.]*\.)/) || [null])[0];
      const st = await b.p.evaluate(() => ({ customs: JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').map((e) => e.id + '|' + e.name),
        queue: JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]').map((o) => o.id + '|' + (o.account || '')) }));
      await shot(b.p, dir, '4-save-copy'); const r = { sent, said, st, leaked: b.net.leaked, errs: b.errs }; await b.ctx.close();
      const good = sent.length > 0 && sent.every((x) => x.id !== WATCH.id && x.studio === TEST3 && x.name === 'E2E_TEST_ Watch Party (copy)' && !x.pass && x.rsvpCode !== WATCH.rsvpCode && x.g.every((g) => g.rsvp === undefined && g.rsvpAt === undefined));
      return { ...r, ok: good && st.customs.some((c) => c.startsWith(WATCH.id + '|')) && st.queue.includes(WATCH.id + '|' + MAIN) && !r.leaked.length && !r.errs.length };
    });

    await run('5-remove-asks-first', async () => {
      const b = await boot(browser, vp, crossAccount); const box = b.p.locator('.sheet').last().locator('[data-not-in-account]');
      await box.locator('[data-remove-here]').click({ timeout: 15000 }); await b.p.waitForTimeout(500);
      const confirm = box.locator('[data-remove-here-confirm]'); const ct = (await confirm.innerText().catch(() => '')).replace(/\s+/g, ' ');
      const stillThere = await b.p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').length);
      await shot(b.p, dir, '5-remove-confirm');
      await confirm.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); await b.p.waitForTimeout(400);
      const gone = (await confirm.count()) === 0; const after = await b.p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').length);
      const r = { confirm: ct.slice(0, 160), beforeCount: stillThere, cancelClosed: gone, afterCancel: after, events: eventWrites(b.net).length, leaked: b.net.leaked, errs: b.errs };
      await b.ctx.close(); return { ...r, ok: /Remove “E2E_TEST_ Watch Party” from this device\? Its account keeps it\./.test(ct) && stillThere === 1 && gone && after === 1 && !r.events && !r.leaked.length && !r.errs.length };
    });
  }
  await browser.close(); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1));
  console.log(bad ? `BAD ${bad}/${rows.length}` : `PASS ${rows.length}/${rows.length}`);
})();
