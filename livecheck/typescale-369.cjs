// #369 type parity: on each main screen, every heading-like element (screen title, display question, section heading,
// label) sits on the type scale (--t-* tokens read from :root), and no heading is set in ALL CAPS ("no eyebrows").
// Reports the distinct (size/weight) pairs per role, any off-scale sizes, and any uppercase headings. Screenshots each.
// Read-only, signed out, writes aborted, made-up plan. hostv2 at 390 and 1194.  [BASE=...] node livecheck/typescale-369.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-type369'); fs.mkdirSync(OUT, { recursive: true });
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_type', name: 'E2E_TEST_ Type dinner', type: 'Dinner Party', createdAt: day(-3), date: day(30), startTime: '18:00',
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
const SCREENS = [['home', null], ['guests', /Guests/], ['food', /Food, drinks/], ['money', /Your money/], ['calendar', /Calendar/], ['checklist', /checklist/i], ['settings', /You & settings/]];
const ROLES = { title: '#sheet-title, h1, .lt', display: 'h2.ask, h1.mega, .gk-q', section: '.shelf-label, .bento-head, .ef-sect, .sect h2, h2, h3', label: '.t-label, .eyebrow, .tt-r1, .wc-bar-t' };
async function go(p, re) {
  if (!re) return 'home';
  if (await p.locator('.srail-row:visible').filter({ hasText: re }).count()) { await p.locator('.srail-row:visible').filter({ hasText: re }).first().click(); return 'rail'; }
  const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
  if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'doors'; } }
  return null;
}
(async () => { const b = await chromium.launch(); const res = [];
  for (const W of (process.env.WIDTHS || '390,1194').split(',').map(Number)) for (const [name, re] of SCREENS) { const r = { W, name };
    const c = await b.newContext({ viewport: { width: W, height: ({ 390: 844, 1194: 834, 1440: 900, 1920: 1080 })[W] || 900 }, hasTouch: true, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B + (process.env.EXTRA_QS || ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500); r.how = await go(p, re); await p.waitForTimeout(1200);
      Object.assign(r, await p.evaluate((ROLES) => {
        const cs = getComputedStyle(document.documentElement); const scale = new Set();
        for (const n of ['--t-body', '--t-body-s', '--t-btn', '--t-caption', '--t-caption-min', '--t-card-title', '--t-chip', '--t-cta', '--t-cta-big', '--t-display', '--t-display-l', '--t-display-xl', '--t-figure', '--t-hero-star', '--t-input', '--t-input-lg', '--t-label', '--t-meta', '--t-note', '--t-overline', '--t-pill', '--t-row', '--t-row-sub', '--t-section', '--t-sheet-title', '--t-stat', '--t-stat-sm', '--t-sub', '--t-tag', '--t-title', '--t-toast', '--t-verdict']) {
          const v = cs.getPropertyValue(n).trim(); if (!v) continue; const probe = document.createElement('span'); probe.style.fontSize = 'var(' + n + ')'; document.body.appendChild(probe); scale.add(Math.round(parseFloat(getComputedStyle(probe).fontSize))); probe.remove(); }
        const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight * 3; };
        const out = { scale: [...scale].sort((a, b) => a - b), roles: {}, off: [], caps: [] }; const seen = new Set();
        for (const [role, sel] of Object.entries(ROLES)) { const pairs = {};
          for (const e of document.querySelectorAll(sel)) { if (seen.has(e) || !vis(e) || !e.innerText.trim()) continue; seen.add(e); const s = getComputedStyle(e); const fs = Math.round(parseFloat(s.fontSize)); const k = fs + '/' + s.fontWeight;
            pairs[k] = (pairs[k] || 0) + 1; const t = e.innerText.trim().split('\n')[0].slice(0, 28);
            if (!scale.has(fs)) out.off.push(role + ' ' + k + ' "' + t + '"');
            if (s.textTransform === 'uppercase' && /[a-z]/i.test(t)) out.caps.push(role + ' "' + t + '"'); }
          out.roles[role] = pairs; }
        out.off = out.off.slice(0, 8); out.caps = out.caps.slice(0, 8); return out; }, ROLES));
      r.errs = errs; r.ok = !!r.how && r.caps.length === 0 && errs.length === 0;
      await p.screenshot({ path: path.join(OUT, `${W}-${name}.jpg`), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', W, name.padEnd(10), JSON.stringify({ how: r.how, roles: r.roles, off: r.off, caps: r.caps, errs: r.errs, err: r.error }).slice(0, 600)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
