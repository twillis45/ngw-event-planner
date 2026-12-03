// #458 (91e22a38, v2026.12.03.7) live check, hostv2 ?elegant=1 at 390 and 1194, read-only.
// A MOCKED account where needed: a made-up session lives in this browser only. Every request to the account
// backend is answered here; every other write is aborted; sms: links are stopped; share / clipboard /
// window.open are stubbed. Made-up names (@example.com, 555 phones), E2E_TEST_ plans. Nothing is sent.
// 1 nudge for shared-link guests is by text (kit + old sheet); 2 RSVP contact line wording A + the reply
// note; 5 two plans whose writes are refused (42501, answered here) are sent at most once each, across a reload.
// (3 HSTS and 4 What's New are separate: curl -I and whatsnew-338.cjs.)
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b458';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const REF = 'ewoggzxarpcwesqxsdoz';
const PROJECT_HOST = REF + '.supabase.co';
const API_HOST = 'ngw-events-api.onrender.com';
const KEY = ['sb', REF, 'auth', 'token'].join('-');
const STUDIO = '11111111-2222-3333-4444-555555555555';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const session = () => ({ ['access' + '_token']: 'mock.not.real', refresh_token: 'mock-not-real', token_type: 'bearer', expires_in: 999999,
  expires_at: Math.floor(Date.now() / 1000) + 999999, user: { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' } });
const T_LOADED = '2026-11-21T12:00:00.000000+00:00';
const CODE = 'e2etestlinknudge0001';
const LINK = { id: 'e2e-test-link-nudge', name: 'E2E_TEST_ Supper', type: 'Dinner Party', date: dateIn(12), createdAt: '2026-11-01T10:00:00.000Z',
  startTime: '19:00', startTimeSource: 'host', venue: 'The Willow Room', venueCity: 'Annapolis, MD', rsvpCode: CODE, rsvpDeadline: dateIn(2),
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only',
  invitesSentAt: new Date(Date.now() - 5 * 864e5).toISOString(), invitesSentVia: 'link', budget: [], vendors: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ada Test', rsvp: 'Yes', email: 'ada.test@example.com' }, { id: 'g2', name: 'Bo Test', email: 'bo.test@example.com' }, { id: 'g3', name: 'Cy Test', phone: '(410) 555-0100' }] };
const SIZES = [[390, 844], [1194, 834]];
// The invite page lookup for the test plan's code, answered here (it does not exist on the real API).
const LINK_INVITE = { id: LINK.id, name: LINK.name, type: LINK.type, date: LINK.date, rsvpCode: CODE, goingCount: 1 };

async function ctxFor(browser, [w, h]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark' });
  await ctx.addInitScript(() => {
    window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"], a[href^="mailto:"], a[href^="tel:"]'); if (a) x.preventDefault(); }, true);
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
  });
  return ctx;
}
// events: (req, url) => response spec for /rest/v1/events, or null to abort.
async function routeAll(p, net, { events, invite }) {
  await p.route('**/*', async (route) => {
    const req = route.request(); const url = req.url(); const u = new URL(url); const m = req.method(); const write = !['GET', 'HEAD', 'OPTIONS'].includes(m);
    if (u.host === PROJECT_HOST) {
      if (url.includes('/rest/v1/events')) { const r = events ? events(req, url) : null; if (write) net.writes.push({ m, path: u.pathname + u.search, id: idOf(req), status: r ? r.status : 'aborted' });
        return r ? route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(r.json) }) : route.abort(); }
      if (write) { net.writes.push({ m, path: u.pathname, status: 'aborted' }); return route.abort(); }
      if (url.includes('/rest/v1/studio_members')) return route.fulfill({ status: 200, json: [{ studio_id: STUDIO, role: 'owner' }] });
      return route.fulfill({ status: 200, json: url.includes('/auth/v1/') ? {} : [] });
    }
    if (u.host === API_HOST && invite && u.pathname.startsWith('/api/public/invite/')) return route.fulfill({ status: 200, json: { ok: true, event: invite } });
    if (write) { net.aborted.push(m + ' ' + u.host + u.pathname); return route.abort(); }
    if (/mock\.not\.real/.test(req.headers()['authorization'] || '')) { net.apiMocked.push(u.host + u.pathname); return route.fulfill({ status: 200, json: [] }); }
    if (u.host === API_HOST && invite) return route.fulfill({ status: 404, json: { detail: 'not found' } });
    return route.continue();
  });
}
function idOf(req) { try { const b = req.postDataJSON(); const r = Array.isArray(b) ? b[0] : b; if (r && r.id) return r.id; if (r && r.data && r.data.id) return r.data.id; } catch {}
  const mm = /id=eq\.([^&]+)/.exec(req.url()); return mm ? decodeURIComponent(mm[1]) : null; }
async function seedSignedIn(p, plans, extra = {}) {
  await p.addInitScript(([k, sess, ps, ex]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear();
    localStorage.setItem(k, JSON.stringify(sess)); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(ps)); localStorage.setItem('ngw-hostv2-last-event', ps[0].id);
    for (const [a, v] of Object.entries(ex)) localStorage.setItem(a, JSON.stringify(v));
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-profile', JSON.stringify({ name: 'E2E Test' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [KEY, session(), plans, extra]);
}
const openSection = async (p, name) => {
  await p.locator('.srail-row, [data-tt-bar], .ev-eyebrow').first().waitFor({ state: 'attached', timeout: 20000 });
  if (await p.locator('.sheet').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  if (await p.locator('.srail-row').count()) await p.locator('.srail-row', { hasText: name }).first().click({ timeout: 8000 });
  else if (await p.locator('[data-tt-bar]').count()) { await p.evaluate(() => { const a = document.querySelector('.app'); if (a) a.scrollTop = Math.max(0, a.scrollTop - 80); }); await p.waitForTimeout(400);
    await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click({ timeout: 8000 });
    await p.locator('.sheet').last().locator('[data-door]', { hasText: name }).first().click({ timeout: 8000 }); }
  else { await p.locator('.ev-eyebrow').first().click({ timeout: 8000 }); await p.locator('.sheet').last().getByText('Jump to a section').first().click({ timeout: 8000 });
    await p.locator('.sheet').last().getByText(name).first().click({ timeout: 8000 }); }
  await p.waitForTimeout(900);
};
const txt = async (l) => (await l.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();

(async () => {
  const browser = await chromium.launch(); let bad = 0; const rows = [];
  for (const vp of SIZES) {
    const dir = `${OUT}/${vp[0]}`; fs.mkdirSync(dir, { recursive: true });
    const run = async (k, fn) => { let r; try { r = await fn(); } catch (e) { r = { ok: false, err: String(e.message).split('\n')[0].slice(0, 200) }; }
      r = { vp: vp[0], k, ...r }; if (!r.ok) bad++; rows.push(r); console.log((r.ok ? 'ok   ' : 'BAD  ') + JSON.stringify(r)); };
    const linkEvents = (req) => req.method() === 'GET' ? { status: 200, json: [{ id: LINK.id, data: LINK, updated_at: T_LOADED }] } : null;

    await run('1a-nudge-kit', async () => {
      const ctx = await ctxFor(browser, vp); const p = await ctx.newPage(); const net = { writes: [], aborted: [], apiMocked: [] }; const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
      await routeAll(p, net, { events: linkEvents, invite: LINK_INVITE }); await seedSignedIn(p, [{ ...LINK, _cloudUpdatedAt: T_LOADED }]);
      await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(2500);
      await openSection(p, 'Guests'); const kit = p.locator('[data-guests-kit]');
      const primary = await kit.locator('.action .primary').first().innerText({ timeout: 10000 }).catch(() => null);
      await p.screenshot({ path: `${dir}/1a-kit-primary.jpg`, type: 'jpeg', quality: 70 });
      await kit.locator('.action .primary').first().click({ timeout: 8000 }); await p.waitForTimeout(900);
      const sh = p.getByRole('dialog').last();
      const r = { primary, text: await txt(sh.locator('[data-who="text"]')), emailRows: await sh.locator('[data-who="email"]').count(), emailBtn: await sh.locator('[data-nudge-email]').count(),
        emailOnly: await txt(sh.locator('[data-link-email-only]')) };
      await p.screenshot({ path: `${dir}/1a-kit-nudge-sheet.jpg`, type: 'jpeg', quality: 70 });
      await sh.locator('[data-nudge-texts]').click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(600);
      r.textOne = await txt(sh.locator('[data-nudge-text-one]').first());
      await p.screenshot({ path: `${dir}/1a-kit-texts.jpg`, type: 'jpeg', quality: 70 });
      r.sent = net.aborted.filter((x) => /message|email|nudge|send/i.test(x)); r.errs = errs; await ctx.close();
      return { ...r, ok: r.primary === 'Nudge the one you can reach' && /Cy Test/.test(r.text) && !r.emailRows && !r.emailBtn && /Bo Test/.test(r.emailOnly) && r.textOne === 'Text Cy Test' && !r.sent.length && !errs.length };
    });

    await run('1b-nudge-old-sheet', async () => {
      const ctx = await ctxFor(browser, vp); const p = await ctx.newPage(); const net = { writes: [], aborted: [], apiMocked: [] }; const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
      await routeAll(p, net, { events: linkEvents, invite: LINK_INVITE }); await seedSignedIn(p, [{ ...LINK, _cloudUpdatedAt: T_LOADED }]);
      await p.goto(BASE + '?noanalytics=1&elegant=1&guests=old', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(2500);
      await openSection(p, 'Guests'); await p.waitForTimeout(800);
      const btn = p.getByRole('button', { name: 'Nudge the 1 who hasn’t replied', exact: true }).first(); const has = await btn.isVisible().catch(() => false);
      if (has) { await btn.click(); await p.waitForTimeout(1000); }
      const sh = p.locator('.sheet').last();
      const r = { button: has, list: await sh.locator('[data-nudge-list]').count(), emailBtn: await sh.locator('[data-nudge-email]').count(), emailOnly: await txt(sh.locator('[data-link-email-only]')) };
      await p.screenshot({ path: `${dir}/1b-old-nudge-sheet.jpg`, type: 'jpeg', quality: 70 });
      await sh.locator('[data-nudge-texts]').click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(600);
      r.textOne = await txt(sh.locator('[data-nudge-text-one]').first()); r.sent = net.aborted.filter((x) => /message|email|nudge|send/i.test(x)); r.errs = errs; await ctx.close();
      return { ...r, ok: has && r.list > 0 && !r.emailBtn && /Bo Test/.test(r.emailOnly) && /Cy Test/.test(r.textOne) && !r.sent.length && !errs.length };
    });

    for (const [k, host] of [['2a-contact-host', 'Vida Test'], ['2b-contact-nohost', null]]) {
      await run(k, async () => {
        const ev = { id: 'e2e-test-contact', name: 'E2E_TEST_ Supper', type: 'Dinner Party', date: '2027-03-06', startTime: '19:00', venue: 'The Willow Room', rsvpCode: 'e2etestcontact0001', goingCount: 2, ...(host ? { hostNames: host } : {}) };
        const first = host ? host.split(' ')[0] : null;
        const wantLine = first ? `Optional. ${first} will use this to send you updates and day-of details. Only ${first} and anyone hosting with them can see it.` : 'Optional. Your host will use this to send you updates and day-of details. Only your hosts can see it.';
        const wantNote = `Your reply goes straight to your host’s plan — nothing to install, no account. ${first ? `Only ${first} and anyone hosting with them see it` : 'Only your hosts see it'}; the guest list stays private.`;
        const ctx = await ctxFor(browser, vp); const p = await ctx.newPage(); const net = { writes: [], aborted: [], apiMocked: [] }; const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
        await routeAll(p, net, { invite: ev });
        await p.goto(BASE + '?noanalytics=1&rsvp=' + ev.rsvpCode, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
        const note = await p.locator('.inv2-delivery').first().innerText({ timeout: 15000 }).catch(() => null);
        const yes = p.getByRole('radio', { name: /Yes, I.m in/i }).first(); await yes.waitFor({ timeout: 15000 }); await p.waitForTimeout(2600); await yes.click();
        const label = p.getByText('How to reach you — optional', { exact: true }); await label.scrollIntoViewIfNeeded();
        const line = await label.locator('xpath=following-sibling::p[1]').innerText({ timeout: 8000 }).catch(() => null);
        await p.screenshot({ path: `${dir}/${k}-line.jpg`, type: 'jpeg', quality: 70 });
        await p.locator('.inv2-delivery').first().scrollIntoViewIfNeeded().catch(() => {}); await p.screenshot({ path: `${dir}/${k}-note.jpg`, type: 'jpeg', quality: 70 });
        const r = { line, note: note && note.replace(/\s+/g, ' ').trim(), posts: net.aborted.filter((x) => !/sentry/i.test(x)), errs }; await ctx.close();
        return { ...r, ok: line === wantLine && r.note === wantNote && !errs.length };
      });
    }

    await run('5-refused-once-per-plan', async () => {
      const mk = (id, name) => ({ id, name, type: 'Birthday', date: '2027-03-06', createdAt: '2026-11-07T10:00:00.000Z', guestMode: 'count', guestEstimate: 20, guestCountSource: 'host',
        startTime: '15:00', startTimeSource: 'host', budget: [], vendors: [], guests: [] });
      const A = mk('e2e-test-foreign-a', 'E2E_TEST_ Plan A'), B = mk('e2e-test-foreign-b', 'E2E_TEST_ Plan B');
      const refuse = (req, url) => req.method() === 'GET' ? (/select=updated_at/.test(url) ? { status: 200, json: null } : { status: 200, json: [] })
        : req.method() === 'PATCH' ? { status: 200, json: [] } : { status: 403, json: { code: '42501', message: 'new row violates row-level security policy (USING expression) for table "events"' } };
      const ctx = await ctxFor(browser, vp); const p = await ctx.newPage(); const net = { writes: [], aborted: [], apiMocked: [] }; const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
      await routeAll(p, net, { events: refuse });
      await seedSignedIn(p, [A, B], { 'ngw-cache-pending': [{ type: 'upsert', id: A.id, data: A, base: null, ts: 1 }, { type: 'upsert', id: B.id, data: B, base: null, ts: 2 }] });
      await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'load', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(12000);
      await p.screenshot({ path: `${dir}/5-after-12s.jpg`, type: 'jpeg', quality: 70 });
      await p.reload({ waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(6000);
      const per = {}; for (const w of net.writes) { if (w.status === 403) per[w.id] = (per[w.id] || 0) + 1; }
      const q = await p.evaluate(() => JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]').map((o) => o.id + '|' + (o.account || '')));
      await openSection(p, 'You & settings').catch(() => {}); await p.screenshot({ path: `${dir}/5-settings.jpg`, type: 'jpeg', quality: 70 });
      const r = { refused42501: per, allWrites: net.writes.map((w) => w.m + ' ' + w.id + ' ' + w.status), queue: q, errs }; await ctx.close();
      return { ...r, ok: Object.values(per).every((n) => n <= 1) && q.some((x) => x.startsWith(A.id)) && q.some((x) => x.startsWith(B.id)) && !q.some((x) => x.endsWith('|' + STUDIO)) && !errs.length };
    });
  }
  await browser.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1));
  console.log(bad ? `BAD ${bad}/${rows.length}` : `PASS ${rows.length}/${rows.length}`);
})();
