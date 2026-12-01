// #390 Your money names each vendor plainly: on the built-in sample no row reads an internal key ("Dj_entertainment",
// snake_case, lowercase_with_underscores). Lists the vendor rows' labels. Signed out, writes aborted.
//   [BASE=...] [WIDTHS=390,1194,1440,1920] [QSS='|&shell=new&parts=new'] node livecheck/moneylabels-390.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-moneylabels'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const QSS = (process.env.QSS ?? '|&shell=new&parts=new').split('|');
const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 }; const re = /Your money/i;
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of WIDTHS) { const r = { QS, W };
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1000, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript(() => { navigator.share = async () => {}; window.open = () => null; if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1600); let how = null;
      for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (!how && await l.count()) { await l.first().click(); how = sel; } }
      if (!how) { const t = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ }); if (await t.count()) { await t.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); how = 'shell-tab'; } } }
      if (!how) { const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); how = 'doors'; } } }
      r.how = how; await p.waitForTimeout(1400);
      // Open any fold so every row is read.
      for (const s of await p.locator('details:not([open]) > summary:visible').all()) await s.click().catch(() => {});
      await p.waitForTimeout(400);
      Object.assign(r, await p.evaluate(() => { const roots = [...document.querySelectorAll('[data-part], .sheet, main.view')].filter((e) => e.getBoundingClientRect().height > 0); const root = roots.pop() || document.body;
        const txt = root.innerText; const keys = [...new Set((txt.match(/\b[A-Za-z]+_[A-Za-z_]+\b/g) || []))];
        const dj = (txt.match(/[^\n]*\b(DJ|Dj|dj)\b[^\n]*/g) || []).map((s) => s.trim().slice(0, 70)).slice(0, 4);
        return { root: (root.className || root.tagName).toString().slice(0, 30), keys, dj, side: document.documentElement.scrollWidth > innerWidth + 1 }; }));
      await p.screenshot({ path: path.join(OUT, `${QS.replace(/\W+/g, '_') || 'plain'}-${W}.jpg`), type: 'jpeg', quality: 55, fullPage: false });
      r.errs = errs; r.ok = !!how && r.keys.length === 0 && !r.side && errs.length === 0;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; r.errs = errs; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify({ QS: r.QS, W, how: r.how, root: r.root, keys: r.keys, dj: r.dj, errs: r.errs, err: r.error }).slice(0, 500)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
