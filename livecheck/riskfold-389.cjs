// #389 What could go wrong: a folded group says it opens, right after its name ("Keep an eye on it · Show 2 ›"); open,
// it reads "Hide" and its count matches its rows. Built-in sample, signed out, writes aborted.
//   [BASE=...] [WIDTHS=390,1194,1440,1920] [QSS='|&shell=new&parts=new'] node livecheck/riskfold-389.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-riskfold'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const QSS = (process.env.QSS ?? '|&shell=new&parts=new').split('|');
const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 }; const re = /What could go wrong/i;
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of WIDTHS) { const r = { QS, W };
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1000, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript(() => { navigator.share = async () => {}; window.open = () => null; if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1600); let how = null;
      for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (!how && await l.count()) { await l.first().click(); how = sel; } }
      if (!how) { const t = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ }); if (await t.count()) { await t.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); how = 'shell-tab'; } } }
      if (!how) { const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); how = 'doors'; } } }
      r.how = how; await p.waitForTimeout(1200);
      const read = () => p.evaluate(() => [...document.querySelectorAll('details.risk-g')].filter((d) => d.getBoundingClientRect().height > 0).map((d) => { const s = d.querySelector('summary'); const vis = (e) => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
        const name = s.querySelector('[data-risk-name]'); const show = s.querySelector('[data-risk-show]'); const hide = s.querySelector('[data-risk-hide]'); const n = s.querySelector('[data-risk-count]');
        const nb = name && name.getBoundingClientRect(); const sb = show && vis(show) ? show.getBoundingClientRect() : null;
        return { name: name ? name.innerText.trim() : s.innerText.trim().slice(0, 30), open: d.open, label: s.innerText.replace(/\s+/g, ' ').trim(), showVis: vis(show), hideVis: vis(hide), count: n ? Number(n.innerText) : null,
          rows: [...d.children].filter((x) => x.tagName !== 'SUMMARY').reduce((a, x) => a + (x.matches('li,[data-risk-row],.risk-row') ? 1 : x.querySelectorAll('li,[data-risk-row],.risk-row').length), 0), gap: nb && sb ? Math.round(sb.left - nb.right) : null, sumH: Math.round(s.getBoundingClientRect().height) }; }));
      r.before = await read(); const folded = r.before.filter((g) => !g.open);
      if (folded.length) { await p.locator('details.risk-g:not([open]) > summary').first().click(); await p.waitForTimeout(500); r.after = await read(); }
      await p.screenshot({ path: path.join(OUT, `${QS.replace(/\W+/g, '_') || 'plain'}-${W}.jpg`), type: 'jpeg', quality: 55 });
      const f0 = folded[0]; const a0 = r.after && r.after.find((g) => f0 && g.name === f0.name);
      r.errs = errs; r.ok = !!how && folded.length > 0 && folded.every((g) => g.showVis && !g.hideVis && /Show \d+ ›/.test(g.label) && g.gap !== null && g.gap < 40 && g.sumH >= 44) && !!a0 && a0.open && a0.hideVis && !a0.showVis && (a0.rows === 0 || a0.rows === a0.count) && errs.length === 0;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; r.errs = errs; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify({ QS: r.QS, W, how: r.how, groups: (r.before || []).map((g) => (g.open ? 'open ' : 'fold ') + g.label + ' gap' + g.gap + ' h' + g.sumH), opened: (r.after || []).filter((g) => g.open).map((g) => g.label + ' rows' + g.rows), errs: r.errs, err: r.error }).slice(0, 600)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
