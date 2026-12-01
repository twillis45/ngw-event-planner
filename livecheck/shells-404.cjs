// #404 The shell's lists wear the Wave 1 frame: Your plans (titles 28/800, "Yours"/"Samples" at 20/700, flat panels,
// "in N days"/"N days ago"/"No date yet", "Open now", two-step Delete that we cancel with Keep it), Search (Ctrl+K:
// "Places in this plan" before "Plans", first row highlighted, up wraps / down returns), the Menu (titled Menu, no stage
// row under ?shell=new, rows <= 820 wide) and All sections (title, flat tiles). Made-up plans, signed out, writes aborted.
//   [WIDTHS=390,1194,1440,1920] [SHELLS=default,flags] node livecheck/shells-404.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-shells404'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const SHELLS = (process.env.SHELLS || 'default,flags').split(',');
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const base = { guests: [], budget: [], vendors: [], timeline: [], createdAt: dateIn(-30) };
const PLANS = [
  { ...base, id: 'E2E_TEST_sl1', name: 'E2E_TEST_ Past dinner', type: 'Dinner Party', date: dateIn(-6), venueKind: 'home', venue: 'Home', guestEstimate: 10 },
  { ...base, id: 'E2E_TEST_sl2', name: 'E2E_TEST_ Birthday', type: 'Birthday Party', date: dateIn(11), venue: 'Example Hall', guestEstimate: 40 },
  { ...base, id: 'E2E_TEST_sl3', name: 'E2E_TEST_ Open house', type: 'Holiday Party', date: dateIn(23), venueKind: 'home', venue: 'Home', guestEstimate: 30 },
  { ...base, id: 'E2E_TEST_sl4', name: 'E2E_TEST_ Retreat', type: 'Team Retreat', date: null, guestEstimate: 18 }];
const fontOf = (sel) => { const e = document.querySelector(sel); if (!e) return null; const c = getComputedStyle(e); return `${parseFloat(c.fontSize)}/${c.fontWeight}`; };
(async () => { const b = await chromium.launch(); const res = [];
  for (const shell of SHELLS) for (const W of WIDTHS) { const r = { shell, W }; const posts = [];
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1300, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((plans) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(plans)); localStorage.setItem('ngw-hostv2-last-event', 'E2E_TEST_sl2');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, PLANS);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    const closeAll = async () => { for (let i = 0; i < 3 && await p.locator('.sheet:visible, .palette:visible').count(); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(500); } await p.waitForFunction(() => !(history.state && history.state.ngwOverlay)).catch(() => {}); };
    const side = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    try { await p.goto(B + (shell === 'flags' ? '&shell=new&parts=new' : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1600);
      // Your plans
      const sp = p.locator('[data-shell-plan]:visible'); if (await sp.count()) await sp.first().click(); else await p.locator('[data-tt-title]').first().click();
      await p.waitForTimeout(900);
      r.plans = await p.evaluate((f) => { const fo = eval(f); const s = [...document.querySelectorAll('.sheet')].pop(); if (!s) return null; const t = s.innerText;
        return { title: (document.querySelector('#sheet-title') || {}).innerText, tf: fo('#sheet-title'), heads: [...s.querySelectorAll('.sl-gt')].map((e) => e.textContent.trim()), hf: fo('.sheet .sl-gt'),
          flat: (() => { const e = s.querySelector('.sl-panel'); if (!e) return null; const c = getComputedStyle(e); return [c.borderTopWidth, c.boxShadow, c.borderTopLeftRadius].join(' '); })(),
          rows: s.querySelectorAll('.sl-panel')[0] ? s.querySelectorAll('.sl-panel')[0].querySelectorAll('.frow').length : 0, openNow: /Open now/.test(t), in23: /in 23 days/.test(t), ago6: /6 days ago/.test(t), nodate: /No date yet/.test(t), short: /\bin \d+d\b|\d+d ago/.test(t),
          small: [...s.querySelectorAll('.sl-acts button')].filter((x) => x.getBoundingClientRect().height && x.getBoundingClientRect().height < 44).length }; }, `(${fontOf})`);
      const del = p.locator('.sheet .sl-item', { hasText: 'E2E_TEST_ Retreat' }).locator('.delrow');
      if (await del.count()) { await del.first().click(); await p.waitForTimeout(400); r.plans.confirm = ((await p.locator('.sheet .frow-confirm').allInnerTexts())[0] || '').replace(/\s+/g, ' ').slice(0, 60);
        await p.locator('.sheet').last().getByRole('button', { name: 'Keep it' }).click(); await p.waitForTimeout(300); r.plans.kept = (await p.locator('.sheet .frow-confirm').count()) === 0 && JSON.parse(await p.evaluate(() => localStorage.getItem('ngw-hostv2-custom-events'))).length === 4; }
      r.plans.side = await side(); await p.screenshot({ path: path.join(OUT, `${shell}-${W}-plans.jpg`), type: 'jpeg', quality: 50 }); await closeAll();
      // Search
      await p.keyboard.press('Control+k'); await p.waitForTimeout(700);
      r.search = await p.evaluate((f) => { const fo = eval(f); const pal = document.querySelector('.palette'); if (!pal) return null; const rows = [...pal.querySelectorAll('.palette-row')];
        return { head: (pal.querySelector('.palette-head strong') || {}).textContent, hf: fo('.palette-head strong'), groups: [...pal.querySelectorAll('.palette-group')].map((e) => e.textContent.trim()), gf: fo('.palette-group'),
          chips: pal.querySelectorAll('.palette-kind').length, n: rows.length, firstSel: rows[0] && rows[0].getAttribute('aria-selected'), firstIsPlace: !!(rows[0] && rows[0].closest('[data-palette-group="places"]')),
          w: Math.round(pal.getBoundingClientRect().width), grab: !!(pal.querySelector('.palette-grab') && pal.querySelector('.palette-grab').offsetParent) }; }, `(${fontOf})`);
      if (r.search) { await p.keyboard.press('ArrowUp'); await p.waitForTimeout(150); r.search.upWraps = await p.evaluate(() => { const rows = [...document.querySelectorAll('.palette .palette-row')]; return rows[rows.length - 1].getAttribute('aria-selected') === 'true'; });
        await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150); r.search.downBack = await p.evaluate(() => document.querySelector('.palette .palette-row').getAttribute('aria-selected') === 'true');
        await p.keyboard.type('money'); await p.waitForTimeout(300); r.search.money = ((await p.locator('.palette .palette-row').first().innerText()) || '').split('\n')[0];
        r.search.side = await side(); await p.screenshot({ path: path.join(OUT, `${shell}-${W}-search.jpg`), type: 'jpeg', quality: 50 }); }
      await closeAll();
      // Menu
      const mb = p.locator('[aria-label="Menu"]:visible'); if (await mb.count()) { await mb.first().click(); await p.waitForTimeout(800);
        r.menu = await p.evaluate(() => { const s = [...document.querySelectorAll('.sheet')].pop(); if (!s) return null; const rows = [...s.querySelectorAll('.navrow')];
          return { title: (document.querySelector('#sheet-title') || {}).innerText, stages: s.querySelectorAll('.navseg-b').length, first: rows[0] && rows[0].innerText.split('\n')[0], maxW: Math.max(0, ...rows.map((x) => Math.round(x.getBoundingClientRect().width))) }; });
        r.menu.side = await side(); await p.screenshot({ path: path.join(OUT, `${shell}-${W}-menu.jpg`), type: 'jpeg', quality: 50 }); await closeAll(); } else r.menu = 'no button';
      // All sections
      const as = p.getByRole('button', { name: 'All sections' }).filter({ visible: true }); if (await as.count()) { await as.first().click(); await p.waitForTimeout(800);
        r.all = await p.evaluate((f) => { const fo = eval(f); const s = [...document.querySelectorAll('.sheet')].pop(); if (!s) return null; const t = s.querySelector('.tt-tile'); const c = t && getComputedStyle(t); const tt = document.querySelector('#sheet-title');
          return { title: tt && tt.innerText, oneLine: tt && tt.getBoundingClientRect().height < 40, flat: c ? [c.borderTopWidth, c.boxShadow, c.borderTopLeftRadius].join(' ') : null, lf: fo('.sheet .tt-index-g > .shelf-label'), doors: s.querySelectorAll('[data-door]').length }; }, `(${fontOf})`);
        const d = p.locator('.sheet').last().locator('[data-door]', { hasText: 'Your checklist' }); if (await d.count()) { await d.first().click(); await p.waitForTimeout(900); r.all.opens = ((await p.locator('#sheet-title').allInnerTexts())[0] || '').trim(); }
        r.all.side = await side(); await closeAll(); } else r.all = 'no button';
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); }
    r.errs = errs; r.posts = posts.filter((x) => !/sentry|cloudflare|challenges/i.test(x));
    const P = r.plans || {}, S = r.search || {}, M = typeof r.menu === 'object' && r.menu ? r.menu : null, A = typeof r.all === 'object' && r.all ? r.all : null;
    r.bad = [];
    if (P.title !== 'Your plans' || P.tf !== '28/800') r.bad.push('plans title'); if ((P.heads || []).join() !== 'Yours,Samples' || P.hf !== '20/700') r.bad.push('plans heads');
    if (P.flat !== '0px none 12px') r.bad.push('plans flat'); if (!P.openNow || !P.in23 || !P.ago6 || !P.nodate || P.short) r.bad.push('plans words'); if (P.small) r.bad.push('plans <44'); if (!P.kept) r.bad.push('delete/keep');
    if (S.head !== 'Search' || S.hf !== '28/800' || (S.groups || []).join('|') !== 'Places in this plan|Plans' || S.gf !== '20/700' || S.chips) r.bad.push('search frame');
    if (S.firstSel !== 'true' || !S.firstIsPlace || !S.upWraps || !S.downBack || !/Your money/.test(S.money || '')) r.bad.push('search keys');
    if (W < 700 ? !S.grab : (S.w !== 640 || S.grab)) r.bad.push('search shape');
    if (M) { if (M.title !== 'Menu' || M.stages !== (shell === 'flags' ? 0 : 4) || !/Your plans/.test(M.first || '') || (W >= 1300 && M.maxW > 820)) r.bad.push('menu'); }
    if (A) { if (A.title !== 'All sections' || A.flat !== '0px none 12px' || A.lf !== '20/700' || A.opens !== 'Your checklist' || (W === 390 && !A.oneLine)) r.bad.push('all sections'); }
    if (P.side || S.side || (M && M.side) || (A && A.side)) r.bad.push('sideways'); if (errs.length) r.bad.push('errors'); if (r.error) r.bad.push('threw');
    r.ok = r.bad.length === 0; res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r).slice(0, 900)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); console.log(`DONE ${res.filter((x) => x.ok).length}/${res.length} ok`); await b.close(); })();
