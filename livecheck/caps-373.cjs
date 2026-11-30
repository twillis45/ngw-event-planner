// #373 "no eyebrows": inside the places #373 touched, list any visible text set in ALL CAPS (text-transform:uppercase)
// or with wide tracking (letter-spacing >= 0.05em), and any element with a thick one-side stripe (one border side >= 3px
// while the others are <= 1px). Places: the vendor sheet, Where everyone stays (trip seed), the People page
// (?people=1), the guest detail, and a toast. Read-only, signed out, writes aborted.
//   [BASE=...] [WIDTHS=390,1194,1440,1920] node livecheck/caps-373.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-caps373'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const TRIP = JSON.parse(fs.readFileSync(path.join(__dirname, 'seeds/trip-lodging.json'), 'utf8'));
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const PLAN = { id: 'E2E_TEST_caps', name: 'E2E_TEST_ Caps dinner', type: 'Dinner Party', createdAt: day(-3), date: day(30), startTime: '18:00', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', budget: [], timeline: [],
  vendors: [{ id: 'v1', name: 'E2E_TEST_ Caterer', category: 'Catering', status: 'considering', phone: '(202) 555-0110', email: 'caterer@example.com' }],
  guests: [{ id: 'g1', name: 'Ada Pine', email: 'ada.pine@example.com', rsvp: 'Yes' }, { id: 'g2', name: 'Bo Reed', email: 'bo.reed@example.com' }] };
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const PLACES_ALL = [
  ['vendor', PLAN, '', /People you|hiring/, null], // the sheet opens on the vendor's card
  ['lodging', TRIP, '', /Travel|where everyone stays/i, null],
  ['people', PLAN, '&people=1&guests=old', /Guests/, null],
  ['guest-detail', PLAN, '', /Guests/, async (p) => { const g = p.locator('[data-guest]').filter({ hasText: 'Ada Pine' }); if (await g.count()) { await g.first().click(); await p.waitForTimeout(900); } }],
];
const PLACES = PLACES_ALL.filter(([n]) => !ONLY || ONLY.test(n));
async function open(p, re) {
  if (await p.locator('.srail-row:visible').filter({ hasText: re }).count()) { await p.locator('.srail-row:visible').filter({ hasText: re }).first().click(); return 'rail'; }
  const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
  if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'doors'; } }
  return null;
}
const scan = () => { const out = { caps: [], tracked: [], stripes: [] }; const seen = new Set();
  for (const e of document.querySelectorAll('body *')) { const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || b.bottom < 0 || b.top > innerHeight * 2) continue;
    if (e.closest('.printsheet, [data-invite-paper], .splash')) continue; const s = getComputedStyle(e);
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (own && /[a-z]/i.test(own)) { const t = own.slice(0, 30); const ls = parseFloat(s.letterSpacing) / parseFloat(s.fontSize);
      if (s.textTransform === 'uppercase' && !seen.has('c' + t)) { seen.add('c' + t); out.caps.push(t); }
      if (ls >= 0.05 && !seen.has('t' + t)) { seen.add('t' + t); out.tracked.push(t + ' ' + s.letterSpacing); } }
    const w = ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(s['border' + k + 'Width']) || 0); const big = w.filter((x) => x >= 3).length;
    if (big === 1 && w.filter((x) => x <= 1).length === 3 && s['border' + ['Top', 'Right', 'Bottom', 'Left'][w.findIndex((x) => x >= 3)] + 'Style'] !== 'none') { const t = (e.innerText || e.className || e.tagName).toString().trim().slice(0, 30); if (!seen.has('s' + t)) { seen.add('s' + t); out.stripes.push(t + ' ' + w.join('/')); } } }
  for (const k of Object.keys(out)) out[k] = out[k].slice(0, 10); return out; };
(async () => { const b = await chromium.launch(); const res = [];
  for (const W of WIDTHS) for (const [name, ev, qs, re, then] of PLACES) { const r = { W, name };
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1000, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(ROOT + 'hostv2/?noanalytics=1&elegant=1' + qs, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      r.how = await open(p, re); await p.waitForTimeout(1200); if (then) await then(p);
      Object.assign(r, await p.evaluate(scan)); r.errs = errs; r.ok = !!r.how && !r.caps.length && !r.tracked.length && !r.stripes.length && !errs.length;
      await p.screenshot({ path: path.join(OUT, `${W}-${name}.jpg`), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', W, name.padEnd(13), JSON.stringify({ how: r.how, caps: r.caps, tracked: r.tracked, stripes: r.stripes, errs: r.errs, err: r.error }).slice(0, 500)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
