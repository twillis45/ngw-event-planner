// #391 Next step under ?shell=new is the question and a panel: from 1280 a 320px panel (.then-fold) sits beside the
// question, top-aligned, reading hairline [data-panel-prog] · Then, in order · rows (≤3) · Calls to make; under 1280 it
// stacks under the question. No list pane, no "What comes next shows here, in order." The default shell is unchanged.
// Built-in sample plus a made-up plan with one next step. Signed out, writes aborted.
//   [BASE=...] [WIDTHS=390,1194,1440,1920] node livecheck/nextpanel-391.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-nextpanel'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const NEW_PLAN = { id: 'E2E_TEST_np', name: 'E2E_TEST_ Thanksgiving', type: 'Thanksgiving Hosting', date: day(18), startTime: '16:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home',
  venueAddress: '12 Example St, Springfield, VA 22150', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 900, guests: [], budget: [], vendors: [], timeline: [], createdAt: new Date(Date.now() - 30 * 864e5).toISOString() };
const PLANS = [['sample', null], ['new', NEW_PLAN]];
(async () => { const b = await chromium.launch(); const res = [];
  for (const shell of ['new', 'default']) for (const W of WIDTHS) for (const [plan, ev] of PLANS) { if (plan === 'new' && (shell === 'default' || W < 1440)) continue; const r = { shell, W, plan };
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1000, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      if (e) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e ? e.id : 'test-day-before-vendors');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B + (shell === 'new' ? '&shell=new' : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      Object.assign(r, await p.evaluate(() => { const vis = (e) => !!e && e.checkVisibility() && e.getBoundingClientRect().height > 0; const bx = (e) => { if (!vis(e)) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
        const q = document.querySelector('.hero > .escreen'); const f = document.querySelector('.then-fold');
        const order = f && vis(f) ? [...f.children].filter(vis).map((c) => (c.matches('[data-panel-prog]') ? 'prog' : c.matches('.ef-sect') ? 'then' : c.matches('[data-panel-calls]') ? 'calls' : c.matches('.ef-list') ? 'rows' : c.matches('[data-shell-run]') ? 'run' : '?:' + c.className.toString().slice(0, 15))) : null;
        const rows = f ? [...f.querySelectorAll('.ef-list > .ef-row')].filter(vis).map((x) => x.innerText.replace(/\s+/g, ' ').trim().slice(0, 50)) : [];
        const calls = document.querySelector('[data-panel-calls]');
        return { q: bx(q), panel: bx(f), order, rows, calls: vis(calls) ? calls.innerText.replace(/\s+/g, ' ').trim() : null, ask: (document.querySelector('.hzone h2.ask') || {}).innerText || null,
          eprogInQ: vis(document.querySelector('.hero > .escreen > .eprog')), panelProg: vis(document.querySelector('[data-panel-prog]')), callsLink: vis(document.querySelector('[data-calls-link]')),
          listPane: vis(document.querySelector('[data-shell-pane="list"]')), promise: document.body.innerText.includes('What comes next shows here, in order.'), nextView: document.querySelectorAll('[data-shell-view="next"]').length,
          side: document.documentElement.scrollWidth > innerWidth + 1 }; }));
      await p.screenshot({ path: path.join(OUT, `${shell}-${W}-${plan}.jpg`), type: 'jpeg', quality: 55 });
      if (r.calls) { await p.locator('[data-panel-calls]').first().click(); await p.waitForTimeout(800); r.callsOpens = await p.evaluate(() => ((document.querySelector('#sheet-title') || {}).innerText || '').trim()); await p.keyboard.press('Escape'); }
      const wide = W >= 1280; const phone = W < 700; r.errs = errs; const wantOrder = r.calls ? ['prog', 'then', 'rows', 'calls'] : ['prog', 'then', 'rows'];
      if (phone) r.ok = !r.listPane && !r.promise && !r.side && errs.length === 0; // the phone does not change (#391); recorded
      else if (shell === 'new') {
        const beside = r.q && r.panel && r.panel.x >= r.q.x + Math.min(r.q.w, 760) - 1 && r.panel.w <= 321 && Math.abs(r.panel.y - r.q.y) <= 40 && r.panel.x - (r.q.x + Math.min(r.q.w, 760)) < 120;
        const under = r.q && r.panel && r.panel.y >= r.q.y + r.q.h - 1 && Math.abs(r.panel.x - r.q.x) <= 1;
        r.ok = !!r.panel && (wide ? beside && JSON.stringify(r.order) === JSON.stringify(wantOrder) && !r.eprogInQ && !r.callsLink && (!r.calls || r.callsOpens === 'Calls to make') : under && r.eprogInQ && !r.panelProg)
          && r.rows.length <= 3 && (plan !== 'new' || r.rows.length === 1) && !r.listPane && !r.promise && !r.side && errs.length === 0;
      } else r.ok = !r.panelProg && !r.calls && r.nextView === 0 && !r.panel && r.eprogInQ !== false && !r.side && errs.length === 0;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; r.errs = errs; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify({ shell, W, plan, q: r.q, panel: r.panel, order: r.order, rows: r.rows, calls: r.calls, opens: r.callsOpens, eprogInQ: r.eprogInQ, listPane: r.listPane, promise: r.promise, side: r.side, errs: r.errs, err: r.error }).slice(0, 640)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
