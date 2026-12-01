// Recheck: does the "Start to finish" fold chevron turn when the fold opens? ?parts=new (and &shell=new) at 1440/390,
// Food and Your money part pages. Reads every element whose text is "Start to finish" toggle, its aria-expanded and the
// computed transform of each svg/[aria-hidden] glyph inside it, before and after a press. Signed out, writes aborted.
//   node livecheck/chevron-recheck.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = 'https://twillis45.github.io/ngw-event-planner/hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-chevron'); fs.mkdirSync(OUT, { recursive: true });
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_chev', name: 'E2E_TEST_ Chevron dinner', type: 'Dinner Party', createdAt: day(-3), date: day(30), startTime: '18:00', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
const read = () => { const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const btns = [...document.querySelectorAll('button,[role=button],summary')].filter(vis).filter((e) => /Start to finish/i.test(e.innerText || ''));
  return btns.map((e) => ({ sel: (e.closest('[data-path-fold]') ? '[data-path-fold] ' : '') + e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).split(' ').join('.') : ''), text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 50), exp: e.getAttribute('aria-expanded'),
    glyphs: [...e.querySelectorAll('svg,[aria-hidden=true],span')].filter(vis).filter((g) => g.children.length === 0 || g.tagName === 'svg').map((g) => { const cs = getComputedStyle(g); return { tag: g.tagName.toLowerCase(), cls: String(g.className.baseVal ?? g.className).slice(0, 30), t: (g.textContent || '').trim().slice(0, 3), tf: cs.transform, rot: cs.rotate, tr: cs.transitionDuration }; }) })); };
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of ['&parts=new', '&parts=new&shell=new']) for (const W of [1440, 390]) for (const re of [/Food, drinks|Food & drinks/i, /Your money/i]) {
    const c = await b.newContext({ viewport: { width: W, height: W === 390 ? 844 : 900 }, hasTouch: W < 1000, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(6000); const r = { QS, W, part: String(re) };
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      for (const t of [() => p.locator('[data-shell-row]:visible, [data-shell-place]:visible').filter({ hasText: re }).first(), () => p.locator('.srail-row:visible').filter({ hasText: re }).first()]) { const l = t(); if (await l.count()) { await l.click(); break; } }
      if (W === 390 && !(await p.locator('[data-part]').count())) { const t = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ }); if (await t.count()) { await t.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible').filter({ hasText: re }); if (await s.count()) await s.first().click(); } }
      if (!(await p.locator('[data-part]').count())) { const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) await d.first().click(); } }
      await p.waitForTimeout(1200); r.before = await p.evaluate(read);
      const fold = p.locator('button,[role=button],summary').filter({ hasText: /Start to finish/i });
      if (await fold.count()) { await fold.last().click(); await p.waitForTimeout(700); r.after = await p.evaluate(read); await p.screenshot({ path: path.join(OUT, `${QS.includes('shell') ? 'shell' : 'plain'}-${W}-${/money/.test(String(re)) ? 'money' : 'food'}.jpg`), type: 'jpeg', quality: 55 }); }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 120); }
    res.push(r); console.log(JSON.stringify(r).slice(0, 1400)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
