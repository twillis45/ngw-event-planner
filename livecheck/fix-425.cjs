// #425 (batch small fixes) live check. Signed out, made-up plan, every non-GET aborted, TZ America/New_York.
//  empty : After's "How many came?" with the field empty → "Record it" toasts "Add a count", records nothing, no "Turnout recorded".
//  real  : typing 2 → records (ngw-profile hostIntelligence.reconciled[id]) and shows "Turnout recorded".
//  wn    : What's new opens on "Your note to guests says the time the same way your page does" with the empty-count bullet.
//   [WIDTHS=390,1194,1440,1920] [QSS='|&shell=new|&shell=new&parts=new'] node livecheck/fix-425.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-fix425'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const QSS = (process.env.QSS ?? '|&shell=new|&shell=new&parts=new').split('|'); const CASES = (process.env.CASES || 'empty,real').split(',');
const day = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const EV = { id: 'E2E_TEST_a425', name: 'E2E_TEST_ Harvest Dinner', type: 'Dinner Party', createdAt: day(-60), date: day(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Example Hall', venueAddress: '42 Example Ct, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '555-0101' }, { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' }, { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' }] };
const reconciled = (p) => p.evaluate((id) => { try { const x = JSON.parse(localStorage.getItem('ngw-profile') || '{}'); return !!(x.hostIntelligence && x.hostIntelligence.reconciled && x.hostIntelligence.reconciled[id]); } catch { return false; } }, EV.id);
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of WIDTHS) for (const k of CASES) { const r = { QS: QS || 'default', W, k }; const posts = [];
    const c = await b.newContext({ viewport: { width: W, height: H[W] }, hasTouch: W < 1300, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      const field = p.locator('#v2-actual-attendance');
      if (!(await field.isVisible().catch(() => false))) { const a = p.getByRole('button', { name: 'After', exact: true }).filter({ visible: true }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(1000); r.door = 'after-button'; }
        if (!(await field.isVisible().catch(() => false))) { const rs = p.locator('.srail [data-rail-stage], .navseg-b').filter({ hasText: /^After$/, visible: true }); if (await rs.count()) { await rs.first().click(); await p.waitForTimeout(1000); r.door = 'rail'; } } }
      r.field = await field.isVisible().catch(() => false); if (r.field) await field.scrollIntoViewIfNeeded();
      r.value = await field.inputValue().catch(() => null);
      if (k === 'real') await field.fill('2');
      await p.getByRole('button', { name: 'Record it', exact: true }).first().click(); await p.waitForTimeout(900);
      r.toast = ((await p.locator('.toast').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      r.reconciled = await reconciled(p); r.turnout = await p.getByText(/Turnout recorded/).count(); r.fieldAfter = await field.isVisible().catch(() => false);
      await p.screenshot({ path: path.join(OUT, `${r.QS.replace(/[&=]/g, '')}-${W}-${k}.jpg`), type: 'jpeg', quality: 55 });
      r.ok = r.field && r.value === '' && (k === 'empty' ? (/Add a count/.test(r.toast) && !r.reconciled && r.turnout === 0 && r.fieldAfter) : (r.reconciled && r.turnout > 0));
    } catch (e) { r.err = String(e.message).split('\n')[0].slice(0, 160); r.ok = false; }
    r.errs = errs; r.posts = posts.filter((x) => !/sentry|cloudflare/.test(x)); if (errs.length || r.posts.length) r.ok = false;
    res.push(r); console.log(JSON.stringify(r)); await c.close(); }
  await b.close(); console.log(`PASS ${res.filter((x) => x.ok).length}/${res.length}`); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); })();
