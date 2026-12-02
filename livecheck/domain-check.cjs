// Custom-domain boot check (12/2): hostv2 and hostv4 at 390 / 1194 through the old github.io URL (redirect followed), http:// and https://
// events.noguessworksystems.com. Signed out, non-GET aborted. Reports final URL, render, page errors, failed requests, build meta, version line, SW scopes.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'domain'; fs.mkdirSync(OUT, { recursive: true });
const BASES = { old: 'https://twillis45.github.io/ngw-event-planner/', http: 'http://events.noguessworksystems.com/', https: 'https://events.noguessworksystems.com/' };
(async () => { const b = await chromium.launch();
  for (const app of ['hostv2', 'hostv4']) for (const [k, base] of Object.entries(BASES)) for (const [W, H] of [[390, 844], [1194, 834]]) {
    const c = await b.newContext({ viewport: { width: W, height: H } }); const fails = [], bad = [], errs = [], cons = [], chain = [];
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript(() => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 160))); p.on('console', (m) => { if (m.type() === 'error') cons.push(m.text().slice(0, 160)); });
    p.on('requestfailed', (q) => fails.push(q.failure()?.errorText + ' ' + q.url().slice(0, 110)));
    p.on('response', (rs) => { const s = rs.status(); if (s >= 400) bad.push(s + ' ' + rs.url().slice(0, 110)); if (rs.request().isNavigationRequest() && rs.request().frame() === p.mainFrame()) chain.push(s + ' ' + rs.url().slice(0, 90)); });
    const r = { app, via: k, W, start: base + app + '/' };
    try { const resp = await p.goto(r.start, { waitUntil: 'networkidle', timeout: 45000 }); r.status = resp && resp.status(); await p.waitForTimeout(3000);
      r.final = p.url(); r.chain = chain;
      Object.assign(r, await p.evaluate(async () => { const meta = document.querySelector('meta[name="ngw-build"]'); const t = (document.body.innerText || '').replace(/\s+/g, ' ');
        let sw = []; try { sw = (await navigator.serviceWorker.getRegistrations()).map((x) => x.scope + (x.active ? ' active' : x.installing ? ' installing' : ' waiting')); } catch (e) { sw = ['err ' + e.message]; }
        return { build: meta ? meta.content.slice(0, 8) : null, textLen: t.length, head: t.slice(0, 90), version: (t.match(/Version 20\d\d\.\d\d\.\d\d\.\d+[^·]*/) || [null])[0], board: !!document.querySelector('[data-tt-bar], .srail, [data-shell-tabs], .hero, .board, .app'), sw, controller: navigator.serviceWorker && navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : null, secure: window.isSecureContext }; }));
      await p.screenshot({ path: path.join(OUT, `${app}-${k}-${W}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.err = String(e).slice(0, 200); r.final = p.url(); r.chain = chain; }
    r.errs = errs; r.consoleErrs = [...new Set(cons)].slice(0, 5); r.failed = [...new Set(fails)].filter((x) => !/sentry|cloudflare|google|analytics/i.test(x)).slice(0, 6); r.http4xx = [...new Set(bad)].slice(0, 6);
    r.renders = !r.err && r.board && r.textLen > 200;
    console.log((r.renders ? 'RENDERS ' : 'BLANK   ') + JSON.stringify(r)); await c.close(); }
  await b.close(); })();
