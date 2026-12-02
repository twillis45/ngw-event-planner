// #373 toast edge/corner: trigger a toast (tick a checklist step) and measure where it sits and how its edge is drawn:
// inside the viewport, distance from the corner, left-border width (the old 4px stripe), border/shadow, and whether it
// covers a control. Read-only, signed out, writes aborted, made-up plan.
//   [BASE=...] [WIDTHS=390,1194,1440,1920] [QSS='|&shell=new'] node livecheck/toast-373.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-toast373'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const QSS = (process.env.QSS ?? '|&shell=new').split('|');
const H = { 390: 844, 834: 1194, 1194: 834, 1440: 900, 1920: 1080 };
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_toast', name: 'E2E_TEST_ Toast dinner', type: 'Dinner Party', createdAt: day(-3), date: day(30), startTime: '18:00',
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of WIDTHS) { const r = { QS, W };
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1000, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      const re = /checklist/i;
      if (await p.locator('[data-shell-row]:visible').filter({ hasText: re }).count()) await p.locator('[data-shell-row]:visible').filter({ hasText: re }).first().click();
      else if (await p.locator('.srail-row:visible').filter({ hasText: re }).count()) await p.locator('.srail-row:visible').filter({ hasText: re }).first().click();
      else { const t = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
        if (await t.count()) { await t.first().click(); await p.waitForTimeout(500); await p.locator('[data-yp-section]:visible').filter({ hasText: re }).first().click(); }
        else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }).first().click(); } }
      await p.waitForTimeout(1200);
      const box = p.locator('button:visible').filter({ hasText: /Draft my checklist/ }).or(p.locator('[data-checklist] input[type=checkbox]:visible, [data-checklist] [role=checkbox]:visible')).first();
      r.trigger = (await box.count()) ? await box.evaluate((e) => (e.getAttribute('aria-label') || e.closest('label,li,div')?.innerText || '').trim().slice(0, 40)) : null;
      if (r.trigger !== null) await box.click({ force: true });
      await p.waitForTimeout(500);
      const t = await p.evaluate(() => { // #417 flip: on the checklist part page the confirmation is the page's own saved line ("15 steps drafted… Undo"), not a .toast.
        const e = [...document.querySelectorAll('.toast')].filter((x) => x.getBoundingClientRect().height > 0).pop()
          || [...document.querySelectorAll('[data-parts-kit] .done, [data-parts-kit] [role=status]')].filter((x) => x.getBoundingClientRect().height > 0 && /steps drafted/.test(x.innerText)).pop(); if (!e) return null;
        const b = e.getBoundingClientRect(); const s = getComputedStyle(e);
        const ctl = [...document.querySelectorAll('button,a[href],input')].filter((x) => !e.contains(x) && x.getBoundingClientRect().height > 0).filter((x) => { const q = x.getBoundingClientRect(); return q.left < b.right && q.right > b.left && q.top < b.bottom && q.bottom > b.top; })
          .map((x) => (x.innerText || x.getAttribute('aria-label') || '').trim().slice(0, 20));
        return { text: e.innerText.replace(/\s+/g, ' ').slice(0, 60), x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(innerWidth - b.right), bottom: Math.round(innerHeight - b.bottom),
          kind: e.classList.contains('toast') ? 'toast' : 'saved-line', inView: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, borderL: s.borderLeftWidth + ' ' + s.borderLeftColor, border: s.borderTopWidth + ' ' + s.borderTopColor, radius: s.borderTopLeftRadius, shadow: s.boxShadow.slice(0, 60), static: s.position === 'static', covers: ctl.slice(0, 4) }; });
      r.toast = t; r.errs = errs;
      r.ok = !!t && t.inView && parseFloat(t.borderL) === parseFloat(t.border) && errs.length === 0; // covers is recorded, not judged: a floating toast overlaps content by design
      await p.screenshot({ path: path.join(OUT, `${QS.replace(/\W+/g, '_') || 'default'}-${W}.jpg`), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify({ QS: r.QS, W, trigger: r.trigger, toast: r.toast, errs: r.errs, err: r.error }).slice(0, 520)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
