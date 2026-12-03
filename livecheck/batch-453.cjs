// #453 live checks: CSP meta + violations (board, invite, RSVP, sign-in sheet), invite preview iframe, Turnstile load,
// and the one contact rule on a guest's phone/email. Signed out, fake data, every non-GET aborted. Never types into sign-in, never presses send, never ticks Turnstile.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(process.argv[2] || 'b453'); fs.mkdirSync(OUT, { recursive: true });
const HV2 = 'https://events.noguessworksystems.com/hostv2/';
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_453', rsvpCode: 'e2etest453code', name: 'E2E_TEST_ Dinner (453)', type: 'Dinner Party', createdAt: day(-3), date: day(30), startTime: '18:00', startTimeSource: 'host', venue: 'Home', guestMode: 'list', guestEstimate: 8, rsvpDeadline: day(10), hostName: 'Dana Lane', hostContact: '(555) 010-2299', plusOnePolicy: 'plus_one_ok', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', budget: [], timeline: [], vendors: [],
  guests: [{ id: 'g1', name: 'Ana Cole', rsvp: 'Yes', email: 'ana@example.com' }, { id: 'g2', name: 'Dee Park', rsvp: 'Maybe' }] };
const door = async (p, re) => { for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: 6000 }); return sel; } }
    const menu = p.locator('[data-shell-menu]'); if (await menu.count() && await menu.first().isVisible()) { await menu.first().click(); await p.waitForTimeout(500); const l = p.locator('[data-shell-row]:visible').filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: 6000 }); return 'menu'; } }
    const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
    if (await tab.count()) { await tab.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); return 'tab'; } }
    const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
    if (await all.count()) { await all.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'all'; } }
    const any = p.getByRole('button', { name: re }).filter({ visible: true }); if (await any.count()) { await any.first().click(); return 'button'; }
    return null; };
const EVK = { createdAt: day(-15), date: day(20), startTime: '18:00', startTimeSource: 'host', guestCountSource: 'host', vendors: [], budget: [], timeline: [], id: 'E2E_TEST_iv453', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 8, rsvpCode: 'e2e-test-iv453-code', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: day(10), hostName: 'Dana Lane', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy', guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }] };
const SIZES = [[390, 844], [1194, 834]];
async function ctx(b, W, H, rec, ev = EV) {
  const c = await b.newContext({ viewport: { width: W, height: H }, isMobile: W === 390, hasTouch: W === 390, timezoneId: 'America/New_York' });
  await c.route('**/*', (rt) => { const q = rt.request(); if (['GET', 'HEAD', 'OPTIONS'].includes(q.method())) return rt.continue(); rec.posts.push(q.method() + ' ' + new URL(q.url()).host + new URL(q.url()).pathname.slice(0, 30)); return rt.abort(); });
  await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
    window.__csp = []; document.addEventListener('securitypolicyviolation', (v) => window.__csp.push(v.violatedDirective + ' ' + String(v.blockedURI).slice(0, 60) + ' @' + String(v.sourceFile || '').split('/').pop() + ':' + v.lineNumber));
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  return c; }
const watch = (p, rec) => { p.on('console', (m) => { const t = m.text(); if (/Content.Security.Policy|CSP|Refused to/i.test(t)) rec.cspConsole.push(t.slice(0, 200)); });
  p.on('pageerror', (e) => rec.errs.push(String(e.message).slice(0, 140))); p.on('response', (r) => { if (/challenges\.cloudflare\.com/.test(r.url())) rec.ts.push(r.status()); }); };
const cspMeta = (p) => p.evaluate(() => { const m = document.querySelector('meta[http-equiv="Content-Security-Policy" i]'); if (!m) return null; const c = m.getAttribute('content'); return { len: c.length, unsafeInline: /unsafe-inline/.test(c), unsafeEval: /unsafe-eval/.test(c), directives: c.split(';').map((s) => s.trim().split(/\s+/)[0]).filter(Boolean) }; });
(async () => { const b = await chromium.launch(); const which = (process.env.CASES || 'csp,contact').split(',');
  if (which.includes('csp')) for (const [W, H] of SIZES) for (const sc of ['board', 'invite', 'kitframe', 'rsvp', 'signin']) {
    const rec = { case: 'csp', sc, W, posts: [], cspConsole: [], errs: [], ts: [] }; const c = await ctx(b, W, H, rec, sc === 'kitframe' ? EVK : EV); const p = await c.newPage(); watch(p, rec);
    try {
      const url = sc === 'invite' ? HV2 + '?noanalytics=1&open=invite' : sc === 'rsvp' ? HV2 + '?noanalytics=1&rsvp=' + EV.rsvpCode : HV2 + '?noanalytics=1&elegant=1';
      const resp = await p.goto(url, { waitUntil: 'networkidle', timeout: 45000 }); rec.status = resp && resp.status(); await p.waitForTimeout(2500);
      rec.build = await p.evaluate(() => (document.querySelector('meta[name="ngw-build"]') || {}).content || null); rec.meta = await cspMeta(p);
      const hdr = resp && resp.headers()['content-security-policy']; rec.cspHeader = hdr ? { unsafeInline: /unsafe-inline/.test(hdr) } : null;
      if (sc === 'kitframe') { rec.door = await door(p, /^\s*Guests/i);
        await p.waitForTimeout(900); rec.kit = await p.evaluate(() => { const k = document.querySelector('[data-guests-kit]'); return k ? k.innerText.replace(/\s+/g, ' ').slice(0, 200) : 'NO KIT: ' + document.body.innerText.replace(/\s+/g, ' ').slice(0, 200); }); await p.locator('[data-guests-kit]').getByText('Your invite', { exact: true }).first().click({ timeout: 8000 }); await p.waitForTimeout(500);
        const fr = p.locator('iframe[data-invite-preview]').filter({ visible: true }).first(); await fr.scrollIntoViewIfNeeded({ timeout: 10000 }); await p.waitForTimeout(4000);
        const f = await (await fr.elementHandle()).contentFrame(); rec.frameUrl = f ? f.url().slice(0, 90) : null; rec.frameText = f ? await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 70)).catch(() => null) : null;
        rec.frameLen = f ? await f.evaluate(() => (document.body.innerText || '').length).catch(() => 0) : 0; rec.frameCsp = f ? await f.evaluate(() => window.__csp || []).catch(() => null) : null; rec.iframes = [{ vis: rec.frameLen > 40 && !/^chrome-error|about:blank/.test(rec.frameUrl || '') }]; }
      if (sc === 'invite') { await p.waitForTimeout(1500); rec.iframes = await p.evaluate(() => [...document.querySelectorAll('iframe')].map((f) => { const r = f.getBoundingClientRect(); let txt = null; try { txt = (f.contentDocument && f.contentDocument.body && f.contentDocument.body.innerText || '').trim().slice(0, 60); } catch (x) { txt = 'cross-origin'; } return { src: (f.getAttribute('src') || f.hasAttribute('srcdoc') && 'srcdoc' || '').slice(0, 50), sandbox: f.getAttribute('sandbox'), w: Math.round(r.width), h: Math.round(r.height), txt, vis: r.width > 0 && r.height > 0 }; })); }
      if (sc === 'rsvp') rec.rsvpText = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 90);
      if (sc === 'signin') { const btn = p.getByRole('button', { name: /^Sign in/ }).first(); rec.btn = await btn.count() ? (await btn.innerText()).trim().slice(0, 30) : null;
        if (rec.btn) { await btn.click(); await p.waitForTimeout(8000); rec.sheet = { email: await p.locator('input[type=email]').count() > 0, tsFrame: p.frames().some((f) => /challenges\.cloudflare\.com/.test(f.url())), tsScript: await p.evaluate(() => !!document.querySelector('script[src*="challenges.cloudflare.com"]')) }; } }
      rec.violations = await p.evaluate(() => window.__csp); await p.screenshot({ path: path.join(OUT, `csp-${sc}-${W}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 160); }
    rec.ts = [...new Set(rec.ts)]; rec.posts = [...new Set(rec.posts)]; const bad = !rec.meta || rec.meta.unsafeInline || (rec.violations || []).length || rec.cspConsole.length || rec.err || (sc === 'signin' && !(rec.sheet && rec.sheet.tsFrame)) || (sc === 'kitframe' && !(rec.iframes || []).some((f) => f.vis)) || (rec.frameCsp || []).length;
    console.log((bad ? 'BAD ' : 'ok  ') + JSON.stringify(rec)); await c.close(); }
  if (which.includes('contact')) for (const [W, H] of SIZES) {
    const rec = { case: 'contact', W, posts: [], cspConsole: [], errs: [], ts: [] }; const c = await ctx(b, W, H, rec); const p = await c.newPage(); watch(p, rec); p.setDefaultTimeout(8000);
    try {
      await p.goto(HV2 + '?noanalytics=1&elegant=1&guests=old', { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(2000);
      const opened = await (async () => { for (const loc of [p.locator('.srail-row:visible', { hasText: /^Guests|Guest list/ }), p.locator('[data-plan-row]:visible, [data-shell-row]:visible').filter({ hasText: /Guest/ })]) if (await loc.count()) { await loc.first().click(); return 'row'; }
        const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: /Guest/ }); if (await d.count()) { await d.first().click(); return 'doors'; } }
        const r = p.getByRole('button', { name: /Guest list|^Guests/ }); if (await r.count()) { await r.first().click(); return 'role'; } return null; })(); rec.opened = opened; await p.waitForTimeout(1500);
      await p.locator('.rrow', { hasText: 'Ana Cole' }).locator('.grow button').first().click(); await p.waitForTimeout(600);
      const ed = p.locator('[data-guest-editor]'); rec.editor = await ed.count();
      const leave = async (f, t) => { await f.click(); await f.fill(t); await f.blur(); await p.waitForTimeout(300); };
      const prob = (f) => f.locator('xpath=following-sibling::*[@data-contact-problem][1]');
      const phone = ed.getByRole('textbox', { name: 'Phone', exact: true }); const email = ed.getByRole('textbox', { name: 'Email', exact: true });
      await leave(phone, ' 240.555-0142 '); rec.phone = await phone.inputValue(); rec.phoneProblem = await prob(phone).count() ? await prob(phone).innerText() : null;
      await leave(email, 'not-an-email'); rec.email = await email.inputValue(); rec.emailProblem = await prob(email).count() ? await prob(email).innerText() : null;
      await p.screenshot({ path: path.join(OUT, `contact-${W}.jpg`), type: 'jpeg', quality: 50 });
      rec.stored = await p.evaluate(() => { const g = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0].guests[0]; return [g.phone, g.email]; });
    } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 160); }
    const bad = rec.err || rec.phone !== '(240) 555-0142' || rec.phoneProblem || rec.emailProblem !== 'That email is missing the @.';
    console.log((bad ? 'BAD ' : 'ok  ') + JSON.stringify(rec)); await c.close(); }
  await b.close(); })();
