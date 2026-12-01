// #367 step-by-step part pages (?parts=new; also with &shell=new): Food, Venue and Money open as a part page with a path
// (one step "now" or all done), the bottom action matches the lit step and pressing it does something without a page
// error; Back returns. Floors: sideways scroll, unnamed controls, targets under 44px. Made-up plan, signed out, writes
// aborted. hostv2 at 390 and 1194.   [BASE=...] [QSS='&parts=new|&parts=new&shell=new'] node livecheck/parts-367.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-parts367'); fs.mkdirSync(OUT, { recursive: true });
const QSS = (process.env.QSS || '&parts=new|&parts=new&shell=new').split('|');
const PARTS = (process.env.GROUPA === '0' ? [] : [['vendors', /People you.re hiring|Vendors/i], ['calls', /Calls to make/i]]).concat([['food', /Food, drinks & supplies|Food & drinks|spread/i], ['venue', /^Venue|Where/i], ['money', /Your money|Money|Budget/i], ['checklist', /Your checklist|Checklist/i], ['date', /^Date & time/i], ['space', /Space, seats & helpers/i], ['seating', /Who sits where/i]]).filter(([k]) => !process.env.ONLY || process.env.ONLY.split(',').includes(k));
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_parts', name: 'E2E_TEST_ Parts dinner', type: 'Dinner Party', createdAt: day(-3), date: day(30), startTime: '18:00',
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
async function openPart(p, re) {
  const tries = [
    async () => { const r = p.locator('[data-shell-row]:visible, [data-shell-place]:visible').filter({ hasText: re }); if (await r.count()) { await r.first().click(); return 'shell-side'; } },
    async () => { const t = p.locator('[data-shell-tabs]').getByRole('button', { name: /Your plan/ }).or(p.locator('[data-shell-tabs] [role=tab]', { hasText: /Your plan/ }));
      if (await t.count()) { await t.first().click(); await p.waitForTimeout(600); const r = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await r.count()) { await r.first().click(); return 'shell-tab'; } } },
    async () => { const r = p.locator('.srail-row:visible').filter({ hasText: re }); if (await r.count()) { await r.first().click(); return 'rail'; } },
    async () => { const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500);
      const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'doors'; } } },
    // Date & time's door on the default shell is the header's date button (#396), not a section row.
    async () => { if (await p.locator('.sheet:visible').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); } const b = p.locator('button[aria-label]:visible'); const n = await b.count(); for (let i = 0; i < n; i++) { const l = await b.nth(i).getAttribute('aria-label'); if (re.test(l || '')) { await b.nth(i).click(); return 'aria'; } } },
  ];
  for (const t of tries) { const how = await t().catch(() => null); if (how) return how; } return null;
}
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of (process.env.WIDTHS || '390,1194').split(',').map(Number)) for (const [key, re] of PARTS) { const r = { QS, W, key };
    const c = await b.newContext({ viewport: { width: W, height: ({ 390: 844, 1194: 834, 1440: 900, 1920: 1080 })[W] || 900 }, hasTouch: true, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { navigator.share = async () => {}; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {} window.open = () => null;
      let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1'); if (e) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e ? e.id : 'test-day-before-vendors');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, process.env.SAMPLE ? null : EV);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 120)));
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      r.how = await openPart(p, re); await p.waitForTimeout(1200);
      const pg = p.locator('[data-part]').last(); r.page = (await pg.count()) ? await pg.getAttribute('data-part') : null;
      if (r.page) {
        // #379 hybrid: headline, one guide sentence, content, then the path folded to one row. Read the shape, then open the fold.
        r.hybrid = await p.evaluate(() => { const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }; const root = [...document.querySelectorAll('[data-part]')].filter(vis).pop();
          const fold = root.querySelector('[data-path-fold] button'); const guide = root.querySelector('[data-part-guide]'); const rb = root.getBoundingClientRect();
          const pane = root.closest('.view') || root.parentElement; const pb = pane.getBoundingClientRect(); const side = document.querySelector('.srail, [data-shell-side], aside');
          const sideR = side && vis(side) ? Math.round(side.getBoundingClientRect().right) : null;
          const back = [...document.querySelectorAll('button,a')].filter(vis).find((e) => /^(‹\s*)?Back|^‹/.test((e.innerText || e.getAttribute('aria-label') || '').trim()));
          const act = document.querySelector('[data-part-action]');
          const order = fold ? { guideBeforeFold: guide ? !!(guide.compareDocumentPosition(fold) & 4) : null } : {};
          return { fold: fold ? fold.innerText.replace(/\s+/g, ' ').trim() : null, expanded: fold ? fold.getAttribute('aria-expanded') : null, guide: guide ? guide.innerText.replace(/\s+/g, ' ').trim().slice(0, 70) : null, ...order,
            left: Math.round(rb.left), width: Math.round(rb.width), paneLeft: Math.round(pb.left), sideR, fromSide: sideR !== null ? Math.round(rb.left - sideR) : null,
            backL: back ? Math.round(back.getBoundingClientRect().left) : null, actL: act && vis(act) ? Math.round(act.getBoundingClientRect().left) : null, actW: act && vis(act) ? Math.round(act.getBoundingClientRect().width) : null }; });
        if (r.hybrid.fold && r.hybrid.expanded !== 'true') { await p.locator('[data-path-fold] button').last().click().catch(() => {}); await p.waitForTimeout(500); }
        const s = await p.evaluate(() => { const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }; const root = [...document.querySelectorAll('[data-part]')].filter(vis).pop();
          const steps = [...root.querySelectorAll('[data-step]')].filter(vis).map((e) => ({ k: e.getAttribute('data-step'), s: e.getAttribute('data-state') }));
          const ctl = [...root.querySelectorAll('button,a[href],input,select,textarea')].filter(vis);
          const nm = (e) => (e.getAttribute('aria-label') || (e.labels && e.labels[0] && e.labels[0].innerText) || (e.getAttribute('aria-labelledby') && (document.getElementById(e.getAttribute('aria-labelledby')) || {}).innerText) || e.innerText || e.value || e.title || '').trim();
          const unnamedList = ctl.filter((e) => !nm(e)).map((e) => e.tagName + (e.placeholder ? '[ph:' + e.placeholder.slice(0, 20) + ']' : '')); const unnamed = unnamedList.length;
          const small = ctl.filter((e) => { const b = e.getBoundingClientRect(); return b.height < 44 && !e.closest('p, li'); }).map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height));
          const act = root.querySelector('[data-part-action]') || document.querySelector('[data-part-action]');
          const q = root.querySelector('[data-question]'); return { question: q ? ((q.querySelector('h1,h2,h3,legend,.gk-q') || q).innerText.split('\n')[0].trim().slice(0, 50)) : null, unnamedList, steps, now: steps.filter((x) => x.s === 'now').map((x) => x.k), action: act ? act.innerText.trim() : null, ctl: ctl.length, unnamed, small: small.slice(0, 6), side: document.documentElement.scrollWidth > innerWidth + 1, title: ((root.querySelector('h1,h2,.nm') || {}).innerText || '').trim().slice(0, 40), heroes: root.querySelectorAll('[data-part-hero]').length, bigHeads: [...root.querySelectorAll('h1,h2,h3,.gk-q,[data-part-hero]')].filter(vis).filter((e) => parseFloat(getComputedStyle(e).fontSize) >= 26).map((e) => e.innerText.trim().split('\n')[0].slice(0, 30) + ' ' + Math.round(parseFloat(getComputedStyle(e).fontSize))), rows: root.querySelectorAll('[data-row]').length }; });
        Object.assign(r, s); await p.screenshot({ path: path.join(OUT, `${QS.replace(/\W+/g, '_')}-${W}-${key}.jpg`), type: 'jpeg', quality: 50 });
        if (r.action) { const before = errs.length; await p.locator('[data-part-action]').first().click().catch((e) => { r.actErr = String(e.message).slice(0, 80); });
          await p.waitForTimeout(900); r.afterAction = await p.evaluate(() => ({ sheets: document.querySelectorAll('[data-parts-kit] .scrim, .sheet, [role=dialog]').length, focus: document.activeElement ? (document.activeElement.getAttribute('aria-label') || document.activeElement.tagName) : null }));
          r.actionErrs = errs.length - before; await p.screenshot({ path: path.join(OUT, `${QS.replace(/\W+/g, '_')}-${W}-${key}-action.jpg`), type: 'jpeg', quality: 50 });
          if (await p.locator('.sheet:visible, [role=dialog]:visible').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); } }
        await p.goBack().catch(() => {}); await p.waitForTimeout(800); r.backLeft = !(await p.locator('[data-part]:visible').count());
      }
      // The lit step must not sit after a step that is still 'later' (the path lights the first open step).
      if (r.steps) { const ni = r.steps.findIndex((x) => x.s === 'now'); r.litPastOpen = ni > 0 && r.steps.slice(0, ni).some((x) => x.s === 'later'); }
      r.errs = errs; const groupA = ['vendors', 'calls'].includes(key); const ordered = ['space', 'seating'].includes(key); /* group B lights by its own order (partPathsB .order), on purpose */ r.ok = (ordered || !r.litPastOpen) && !!r.page && (groupA ? true : r.question ? true : (r.now.length <= 1 && (r.now.length === 1 || r.steps.every((x) => x.s === 'done')) && (!!r.action || r.steps.every((x) => x.s === 'done')) && !r.actErr && !r.actionErrs)) && r.unnamed === 0 && !r.side && errs.length === 0;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; r.errs = errs; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify({ QS: r.QS, W, key, how: r.how, page: r.page, q: r.question, steps: (r.steps || []).map((x) => x.k + ':' + x.s).join(' '), heroes: r.heroes, hybrid: r.hybrid, big: r.bigHeads, rows: r.rows, action: r.action, litPastOpen: r.litPastOpen, after: r.afterAction, actErrs: r.actionErrs, unnamed: r.unnamedList, small: r.small, side: r.side, backLeft: r.backLeft, errs: r.errs, err: r.error }).slice(0, 520));
    await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
