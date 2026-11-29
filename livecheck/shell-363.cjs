// #363 Shell S2/S3 (?shell=new) on iPad sizes: sidebar at 1024+, menu button that slides it in at 768-1023; keys
// (arrows and Enter in the sidebar, / opens Find, Esc closes); every sidebar row opens and Back returns. Floors.
// Chromium only. Made-up plan, signed out, writes aborted.   [BASE=...] [QS=&shell=new] node livecheck/shell-363.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/'; const QS = process.env.QS ?? '&shell=new';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-shell363'); fs.mkdirSync(OUT, { recursive: true });
const EV = { id: 'cust-E2E_TEST_shell', name: 'E2E_TEST_ Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: '2026-12-17',
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: '2026-12-07', totalBudget: 900, vendors: [], budget: [], timeline: [], guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g1', name: 'Bo Reed' }] };
const floors = (p) => p.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && !e.closest('[inert]'); };
  const ctl = [...document.querySelectorAll('button, a[href], [role=button], [role=tab], input, select, textarea')].filter(vis);
  const name = (e) => (e.getAttribute('aria-label') || e.innerText || e.value || e.title || e.placeholder || '').trim();
  return { sideways: document.documentElement.scrollWidth > innerWidth + 1, controls: ctl.length, unnamed: ctl.filter((e) => !name(e)).map((e) => e.outerHTML.slice(0, 70)).slice(0, 3),
    small: ctl.filter((e) => { const r = e.getBoundingClientRect(); return (r.height < 44 && r.width < 44) || r.height < 24; }).map((e) => name(e).slice(0, 24) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).slice(0, 5) }; });
const focusIn = (p) => p.evaluate(() => { const a = document.activeElement; const s = document.querySelector('[data-shell-side]'); return { inSide: !!(s && a && s.contains(a)), label: a ? (a.getAttribute('aria-label') || a.innerText || '').trim().split('\n')[0].slice(0, 30) : null, menuBtn: !!(a && a.hasAttribute('data-shell-menu')) }; });
(async () => { const b = await chromium.launch(); const res = [];
  for (const [W, H] of (process.env.SIZES || '834x1194,1024x1366,1194x834,1440x900').split(',').map((v) => v.split('x').map(Number))) { const r = { vp: W + 'x' + H, keys: {}, rows: [] };
    const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 1100 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 120)));
    try { await p.goto(B + 'hostv2/?noanalytics=1&elegant=1' + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(2500);
      const side = p.locator('[data-shell-side]'); const menu = p.locator('[data-shell-menu]');
      r.side = await side.count() ? await side.evaluate((n) => ({ w: Math.round(n.getBoundingClientRect().width), inert: n.hasAttribute('inert'), x: Math.round(n.getBoundingClientRect().left) })) : null;
      r.menuBtn = await menu.isVisible().catch(() => false); r.tabs = await p.locator('[data-shell-tabs]').isVisible().catch(() => false); r.oldBar = await p.locator('[data-tt-bar]').isVisible().catch(() => false);
      r.floors = await floors(p); await p.screenshot({ path: path.join(OUT, `${W}-home.jpg`), type: 'jpeg', quality: 50 });
      if (r.menuBtn) { await menu.click(); await p.waitForTimeout(500); r.keys.menuOpen = { inert: await side.evaluate((n) => n.hasAttribute('inert')), ...(await focusIn(p)) };
        await p.screenshot({ path: path.join(OUT, `${W}-menu.jpg`), type: 'jpeg', quality: 50 });
        await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150); r.keys.down = await focusIn(p);
        await p.keyboard.press('Escape'); await p.waitForTimeout(400); r.keys.esc = { inert: await side.evaluate((n) => n.hasAttribute('inert')), ...(await focusIn(p)) }; }
      else if (r.side) { await p.locator('body').click({ position: { x: W - 20, y: H - 20 } }).catch(() => {}); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(200); r.keys.down1 = await focusIn(p);
        await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150); r.keys.down2 = await focusIn(p); }
      // / opens Find; Esc closes it.
      await p.locator('body').press('Escape').catch(() => {}); await p.keyboard.press('/'); await p.waitForTimeout(600);
      r.keys.slash = await p.evaluate(() => { const a = document.activeElement; return { input: !!a && a.tagName === 'INPUT', ph: a && a.placeholder, dialogs: document.querySelectorAll('[role=dialog]').length }; });
      await p.keyboard.press('Escape'); await p.waitForTimeout(500); r.keys.slashEsc = await p.evaluate(() => ({ input: document.activeElement && document.activeElement.tagName === 'INPUT', dialogs: document.querySelectorAll('[role=dialog]').length }));
      // Every sidebar row: open with Enter, then the phone/browser Back returns.
      const openSide = async () => { if (r.menuBtn && await side.evaluate((n) => n.hasAttribute('inert'))) { await menu.click(); await p.waitForTimeout(400); } };
      await openSide(); const rows = side.locator('[data-shell-row], [data-shell-place]'); const n = await rows.count(); r.rowCount = n;
      for (let i = 0; i < n; i++) { await openSide(); const row = rows.nth(i); const label = ((await row.getAttribute('aria-label')) || (await row.innerText())).trim().split('\n')[0].slice(0, 30); const s = { label };
        try { const before = await p.evaluate(() => location.href + '|' + document.querySelectorAll('.sheet, [role=dialog]').length);
          await row.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
          s.changed = (await p.evaluate(() => location.href + '|' + document.querySelectorAll('.sheet, [role=dialog]').length)) !== before || (await row.getAttribute('aria-current')) === 'page';
          s.sideways = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
          const sheets = await p.locator('.sheet, .gk-sheet').count(); const kit = await p.locator('.gk').count();
          if (!sheets && !kit && await p.locator('[role=dialog]').count()) { s.find = true; await p.keyboard.press('Escape'); await p.waitForTimeout(400); s.findClosed = (await p.locator('[role=dialog]').count()) === 0; }
          if (sheets || kit) { await p.goBack(); await p.waitForTimeout(800); s.backClosed = (await p.locator('.sheet, .gk-sheet').count()) < sheets || (await p.locator('.gk').count()) < kit; s.stillApp = (await p.locator('[data-shell-side]').count()) > 0; }
        } catch (e) { s.error = String(e.message).split('\n')[0].slice(0, 90); }
        r.rows.push(s); }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 150); }
    r.pageErrors = errs; res.push(r);
    const badRows = r.rows.filter((s) => s.error || s.sideways || s.backClosed === false || s.stillApp === false || s.changed === false).map((s) => s.label + ':' + (s.error ? 'ERR' : s.changed === false ? 'nothing opened' : s.backClosed === false ? 'Back did not close' : s.stillApp === false ? 'Back left app' : 'sideways'));
    console.log(r.vp, JSON.stringify({ side: r.side, menuBtn: r.menuBtn, tabs: r.tabs, oldBar: r.oldBar, floors: r.floors, keys: r.keys, rows: r.rowCount, badRows, errs: errs.length, err: r.error }));
    await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
