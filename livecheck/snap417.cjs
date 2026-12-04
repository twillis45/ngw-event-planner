// #417 structural snapshot of hostv2 for the default-flip check. Read-only: every non-GET aborted, analytics answered
// here, share / clipboard / window.open stubbed. Plan = the app's own "Explore a sample first" (fresh browser).
// For each URL variant and size it records the visible landmarks: tab bar, rail / sidebar rows, headings, the visible
// buttons and links in DOM order, pane count, and a screenshot. Run once on the old build and once on the new, then
// compare (snapcmp417.cjs).
// Usage: node livecheck/snap417.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-snap417';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const VARIANTS = { default: '', newnew: '&shell=new&parts=new', oldold: '&shell=old&parts=old', shellold: '&shell=old', partsold: '&parts=old', shellnew: '&shell=new', partsnew: '&parts=new' };
const SIZES = [[390, 844], [820, 1180], [1194, 834], [1440, 900]];
(async () => {
  const b = await chromium.launch(); const all = {};
  for (const [v, q] of Object.entries(VARIANTS)) for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'light' }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 140)));
    await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' }); return r.request().method() !== 'GET' ? r.abort() : r.continue(); });
    await p.addInitScript(() => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null; });
    let rec = { errs };
    try {
      await p.goto(BASE + '?noanalytics=1&theme=light' + q, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
      await p.getByRole('button', { name: /explore a sample/i }).first().click({ timeout: 15000 });
      await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
      await p.waitForTimeout(2500);
      rec = { ...rec, url: p.url().replace(/^.*\?/, '?'), ...(await p.evaluate(() => {
        const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < innerHeight * 3; };
        const t = (e) => (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
        const tabs = [...document.querySelectorAll('[data-shell-tabs] [role=tab], [data-shell-tabs] button, [data-tt-bar] button, nav[role=tablist] [role=tab]')].filter(vis).map(t);
        const rail = [...document.querySelectorAll('.srail-row, [data-shell-row]')].filter(vis).map(t);
        const heads = [...document.querySelectorAll('h1, h2, h3')].filter(vis).map(t).slice(0, 25);
        const ctrls = [...document.querySelectorAll('button, a[href], [role=tab], [role=button]')].filter(vis).map(t).filter(Boolean).slice(0, 80);
        const panes = [...document.querySelectorAll('[data-pane], .pane, [data-shell-pane]')].filter(vis).length;
        const marks = { shellNew: !!document.querySelector('[data-shell-tabs], [data-shell-row]'), srail: !!document.querySelector('.srail-row'), ttBar: !!document.querySelector('[data-tt-bar]'), eyebrow: !!document.querySelector('.ev-eyebrow'),
          kitParts: !!document.querySelector('[data-yp-part], [data-part-page], [data-guests-kit]') };
        return { tabs, rail, heads, ctrls, panes, marks, side: document.documentElement.scrollWidth > innerWidth };
      })) };
      fs.mkdirSync(`${OUT}/shots`, { recursive: true }); await p.screenshot({ path: `${OUT}/shots/${v}-${w}.jpg`, type: 'jpeg', quality: 60 });
    } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 160); }
    all[`${v}@${w}`] = rec; console.log(v, w, rec.err || `tabs ${rec.tabs.length} rail ${rec.rail.length} heads ${rec.heads.length} ctrls ${rec.ctrls.length} panes ${rec.panes} ${JSON.stringify(rec.marks)} errs ${errs.length}`);
    await ctx.close();
  }
  await b.close(); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/snap.json`, JSON.stringify(all, null, 1)); console.log('DONE');
})();
