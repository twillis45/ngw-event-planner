// #399 The Day and After open (stage tabs/rail), no page errors; built-in sample and a made-up plan, 390 and 1440, both shells.
// Signed out, writes aborted (analytics included), noanalytics=1.   node livecheck/stages-399.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-stages'); fs.mkdirSync(OUT, { recursive: true });
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_st', name: 'E2E_TEST_ Stages', type: 'Dinner Party', createdAt: day(-3), date: day(20), startTime: '18:00', guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of ['', '&shell=new']) for (const W of [390, 1440]) for (const ev of [null, EV]) { const r = { QS, W, plan: ev ? 'new' : 'sample', stages: {} };
    const c = await b.newContext({ viewport: { width: W, height: W === 390 ? 844 : 900 }, isMobile: W === 390, hasTouch: W < 1000, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1');
      if (e) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e ? e.id : 'test-day-before-vendors');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); p.setDefaultTimeout(6000); const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 100)));
    try { await p.goto('https://twillis45.github.io/ngw-event-planner/hostv2/?noanalytics=1&elegant=1' + QS, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
      for (const name of ['The Day', 'After']) {
        const l = p.getByRole('tab', { name: new RegExp('^' + name + '$') }).or(p.getByRole('button', { name: new RegExp('^' + name + '$') })).or(p.getByRole('link', { name: new RegExp('^' + name + '$') }));
        const n = await l.count(); let vis = null; for (let i = 0; i < n; i++) if (await l.nth(i).isVisible()) { vis = l.nth(i); break; }
        if (!vis) { r.stages[name] = 'no control'; continue; }
        const before = await p.evaluate(() => document.body.innerText.length); await vis.click(); await p.waitForTimeout(1000);
        const s = await p.evaluate(() => ({ sel: [...document.querySelectorAll('[aria-selected=true],[aria-current=page],[aria-current=true]')].map((e) => e.innerText.trim()).filter(Boolean).slice(0, 3), h: [...document.querySelectorAll('h1,h2')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText.trim().slice(0, 40)).slice(0, 3) }));
        r.stages[name] = s; await p.screenshot({ path: path.join(OUT, `${QS ? 'shell' : 'plain'}-${W}-${r.plan}-${name.replace(' ', '')}.jpg`), type: 'jpeg', quality: 45 }); }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 120); }
    r.errs = errs; r.ok = !r.error && errs.length === 0 && Object.values(r.stages).every((s) => s !== 'no control' && s.sel.some((x) => /The Day|After/.test(x)));
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r).slice(0, 600)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
