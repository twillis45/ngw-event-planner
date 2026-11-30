// #378 the bundle hero answers its own question: on the built-in sample "Test — Dinner (tomorrow, vendors)" the home
// hero asks one call, shows its options with one "Our pick" and a reason, and the lit button is "Go with <pick>" (no
// "Resolve N decisions" beside it); pressing it moves the hero on. Built-in sample, signed out, writes aborted.
//   [BASE=...] [WIDTHS=390,1194,1440,1920] [QSS='|&shell=new&parts=new'] node livecheck/bundlehero-378.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-bundlehero'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const QSS = (process.env.QSS ?? '|&shell=new&parts=new').split('|');
const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const goWith = (label) => { const t = String(label).replace(/\s*\/.*$/, '').trim(); return 'Go with ' + (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t); };
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of WIDTHS) { const r = { QS, W };
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1000, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript(() => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      const s = await p.evaluate(() => { const vis = (e) => e && e.getBoundingClientRect().height > 0; const ask = [...document.querySelectorAll('.hzone h2.ask, h2.ask')].find(vis); const card = [...document.querySelectorAll('.hero-card')].find(vis);
        if (!card) return { ask: ask ? ask.innerText.trim() : null, card: false };
        const picks = [...card.querySelectorAll('.decopt.pick')]; const pick = picks[0];
        const go = [...card.querySelectorAll('[data-pick-go]'), ...document.querySelectorAll('[data-pick-go]')].find(vis); const btns = [...card.querySelectorAll('button')].filter(vis).map((x) => x.innerText.trim().slice(0, 40));
        const ab = ask && ask.getBoundingClientRect(); const gb = go && go.getBoundingClientRect();
        return { ask: ask ? ask.innerText.trim() : null, askPx: ask ? Math.round(parseFloat(getComputedStyle(ask).fontSize)) : null, card: true, decision: card.classList.contains('decision-hero'),
          opts: [...card.querySelectorAll('.decopt .decopt-name')].map((x) => x.innerText.trim()), picks: picks.length, badge: pick ? (pick.querySelector('.decopt-badge') || {}).innerText : null,
          why: pick ? ((pick.querySelector('.decopt-why') || {}).innerText || '').trim() : null, pickName: pick ? ((pick.querySelector('.decopt-name') || {}).innerText || '').trim() : null,
          go: go ? go.innerText.trim() : null, goInCard: go ? card.contains(go) : null, goInView: gb ? gb.top >= 0 && gb.bottom <= innerHeight : null, resolve: btns.filter((t) => /^Resolve \d+ decisions/.test(t)), btns: btns.slice(0, 8),
          side: document.documentElement.scrollWidth > innerWidth + 1 }; });
      Object.assign(r, s); await p.screenshot({ path: path.join(OUT, `${QS.replace(/\W+/g, '_') || 'plain'}-${W}.jpg`), type: 'jpeg', quality: 55 });
      r.goMatches = !!r.pickName && r.go === goWith(r.pickName);
      if (r.go) { await p.locator('[data-pick-go]:visible').first().click(); await p.waitForTimeout(1200);
        r.after = await p.evaluate(() => { const a = [...document.querySelectorAll('.hzone h2.ask, h2.ask')].find((e) => e.getBoundingClientRect().height > 0); const g = [...document.querySelectorAll('[data-pick-go]')].find((e) => e.getBoundingClientRect().height > 0); return { ask: a ? a.innerText.trim() : null, go: g ? g.innerText.trim() : null }; });
        r.moved = r.after.ask !== r.ask; await p.screenshot({ path: path.join(OUT, `${QS.replace(/\W+/g, '_') || 'plain'}-${W}-after.jpg`), type: 'jpeg', quality: 55 }); }
      r.errs = errs; r.ok = /\?$/.test(r.ask || '') && r.decision && r.picks === 1 && /our pick/i.test(r.badge || '') && (r.why || '').length > 10 && r.goMatches && r.resolve.length === 0 && r.moved && !r.side && errs.length === 0;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; r.errs = errs; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify({ QS: r.QS, W, ask: r.ask, px: r.askPx, opts: r.opts, pick: r.pickName, why: (r.why || '').slice(0, 50), go: r.go, inCard: r.goInCard, goInView: r.goInView, resolve: r.resolve, after: r.after, errs: r.errs, err: r.error }).slice(0, 600)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
