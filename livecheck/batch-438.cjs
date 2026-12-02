// #438 batch 3 (#433 #410 #421 #435 + your-plan panel). Signed out, made-up E2E_TEST_ plans (+ bundled samples), non-GET aborted,
// share/clipboard/open stubbed. Ported from the PR's own specs, measured on the live site.
//  partbar : ?parts=new, risks/calls/money at 1194/1440/1920 (± shell=new): view scrolled to the end; nothing of the page is hit
//            in the bar strip (elementFromPoint), band (::before) opaque, page-coloured, ≥ strip; sticky column top vs bar bottom.
//  panebar : Guests & invite at 390x560 / 1024x600 / 1194x640 (± shell=new), scrolled 0/60/110/180: back link on top, no leaks,
//            headline "12 guests", no eyebrow label.
//  ask     : Dec 23 plan → [data-budget-premium] "Christmas week prices" (390, 1194); Jan 5 → none and "Covers your plan" once.
//  esc     : Esc then ⌘K keeps Search open; Esc closes Ask from its typed-in question field (390, 1194, both shells).
//  panel   : ?shell=new Your plan at 1440/1920 = column + 320 panel beside it; 1194 unchanged; default shell 1440 has no plan view.
//   [CASES=...] node livecheck/batch-438.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'batch438'; fs.mkdirSync(OUT, { recursive: true });
const ROOT = 'https://twillis45.github.io/ngw-event-planner/hostv2/?noanalytics=1&elegant=1';
const CASES = (process.env.CASES || 'partbar,panebar,ask,esc,panel').split(',');
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nextOn = (m, dd) => { const now = new Date(); now.setHours(12, 0, 0, 0); const d = new Date(now.getFullYear(), m, dd, 12); if (d - now < 2 * 864e5) d.setFullYear(d.getFullYear() + 1); return ymd(d); };
const BAR = { id: 'E2E_TEST_bar438', name: 'E2E_TEST_ Send-off at the hall', type: 'Retirement Party', createdAt: day(-12), date: day(40), guestMode: 'count', guestEstimate: 60, guestCount: 60, guestCountSource: 'host',
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true, vendors: [], budget: [], timeline: [], guests: [] };
const PANE = { id: 'E2E_TEST_pane438', name: 'E2E_TEST_ Dana’s send-off', type: 'Retirement Party', createdAt: day(-12), date: day(40), guestCount: 12, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: day(25), budget: [], timeline: [], vendors: [], guests: [], venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true };
const ASK = (date) => ({ id: 'E2E_TEST_ask438', name: 'E2E_TEST_ Rosa’s 40th', type: 'Birthday Party', createdAt: day(-12), date, guestMode: 'count', guestEstimate: 14, guestCount: 14, guestCountSource: 'host', vendors: [], budget: [], timeline: [], guests: [] });
const ESC = { id: 'E2E_TEST_esc438', name: 'E2E_TEST_ Book club dinner', type: 'Dinner Party', date: day(4), venueKind: 'home', venue: 'Home', guestEstimate: 8, guests: [], budget: [], vendors: [], timeline: [], createdAt: day(-30) };
let ok = 0, n = 0; const rows = [];
const log = (r) => { n++; if (r.ok) ok++; rows.push(r); console.log((r.ok ? 'ok ' : 'BAD') + ' ' + r.case + ' ' + JSON.stringify(r)); };
(async () => {
  const b = await chromium.launch();
  const page = async (W, H, ev, qs) => { const c = await b.newContext({ viewport: { width: W, height: H } }); const posts = [];
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      if (typeof e === 'string') localStorage.setItem('ngw-hostv2-last-event', e); else { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
    await p.goto(ROOT + qs, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1500); return { c, p, errs, posts }; };
  const door = async (p, re) => { for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: 6000 }); return sel; } }
    const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
    if (await tab.count()) { await tab.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); return 'tab'; } }
    const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
    if (await all.count()) { await all.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'all'; } }
    return null; };
  const tidy = (x) => ({ ...x, posts: x.posts.filter((y) => !/sentry|cloudflare/i.test(y)) });

  if (CASES.includes('partbar')) for (const [W, H] of [[1194, 834], [1440, 900], [1920, 1080]]) for (const qs of ['&parts=new', '&shell=new&parts=new']) for (const [re, part] of [[/^\s*What could go wrong/i, 'risks'], [/^\s*Calls to make/i, 'calls'], [/^\s*Your money/i, 'money']]) {
    const { c, p, errs, posts } = await page(W, H, part === 'money' ? 'test-day-before-vendors' : BAR, qs); const r = { case: 'partbar', W, qs, part };
    try { r.door = await door(p, re); await p.locator(`[data-parts-kit="${part}"]`).first().waitFor({ state: 'visible', timeout: 10000 }); await p.waitForTimeout(900);
      Object.assign(r, await p.evaluate((pt) => { const kit = [...document.querySelectorAll(`[data-parts-kit="${pt}"]`)].find((k) => k.offsetParent !== null) || document.querySelector(`[data-parts-kit="${pt}"]`);
        const app = kit.querySelector('.gk-app'); const view = app && app.querySelector('.view'); if (!view) return { noView: true };
        view.scrollTop = view.scrollHeight; const max = view.scrollHeight - view.clientHeight;
        const nav = view.querySelector(':scope > .navbar'); const act = kit.querySelector('.action');
        const a = app.getBoundingClientRect(); const vcs = getComputedStyle(view); const pad = parseFloat(vcs.borderTopWidth) + parseFloat(vcs.paddingTop);
        const band = getComputedStyle(app, '::before'); const bg = getComputedStyle(kit).backgroundColor;
        const own = (el) => !!el && ((nav && nav.contains(el)) || (act && act.contains(el)));
        const leaks = new Set(); const y0 = a.top + 2, y1 = a.top + pad - 3;
        for (let y = y0; y < y1; y += 6) for (let x = a.left + 4; x < a.right - 12; x += 10) { const h = document.elementFromPoint(x, y); if (h && view.contains(h) && h !== view && !own(h) && (h.innerText || '').trim()) leaks.add((h.className || h.tagName).toString().slice(0, 20) + ':' + h.innerText.trim().slice(0, 20)); }
        const sticky = [...kit.querySelectorAll('*')].filter((e) => getComputedStyle(e).position === 'sticky' && e.getBoundingClientRect().height > 0).slice(0, 2)
          .map((e) => ({ cls: String(e.className).slice(0, 24), top: getComputedStyle(e).top, txt: (e.innerText || '').trim().slice(0, 20), y: Math.round(e.getBoundingClientRect().top - a.top) }));
        return { scrolled: Math.round(view.scrollTop), max: Math.round(max), stripH: Math.round(pad), leaks: [...leaks].slice(0, 6), band: { content: band.content, bg: band.backgroundColor, h: parseFloat(band.height) || 0 }, bg, sticky,
          headGap: (() => { const h = view.querySelector('h1, .lt'); view.scrollTop = 0; return nav && h ? Math.round(h.getBoundingClientRect().top - nav.getBoundingClientRect().bottom) : null; })() }; }, part));
      const rgb = (s) => (String(s).match(/[\d.]+/g) || []).map(Number); const bb = rgb(r.band && r.band.bg), kb = rgb(r.bg);
      r.bandOk = !!r.band && r.band.content !== 'none' && (bb[3] === undefined || bb[3] === 1) && bb.slice(0, 3).join() === kb.slice(0, 3).join() && r.band.h >= r.stripH - 2;
      r.stickyOk = !(r.sticky || []).some((s) => s.y > 0 && s.y > r.stripH + 12);
    } catch (e) { r.err = String(e).slice(0, 140); }
    r.ok = !r.err && !r.noView && r.max > 40 && !(r.leaks || []).length && r.bandOk && r.stickyOk && (r.headGap === null || r.headGap >= 0) && !errs.length; r.errs = errs; log(tidy({ ...r, posts })); await c.close(); }

  if (CASES.includes('panebar')) for (const [W, H] of [[390, 560], [1024, 600], [1194, 640]]) for (const qs of ['&parts=new', '&parts=new&shell=new']) {
    const { c, p, errs, posts } = await page(W, H, PANE, qs); const r = { case: 'panebar', W, qs, at: {} };
    try { r.door = await door(p, /^\s*Guests/i); await p.waitForTimeout(1200);
      for (const y of [0, 60, 110, 180]) { await p.evaluate((y) => { const v = [...document.querySelectorAll('.gk .view')].find((e) => e.offsetParent !== null); if (v) v.scrollTop = y; }, y); await p.waitForTimeout(150);
        r.at[y] = await p.evaluate(() => { const vis = (s) => [...document.querySelectorAll(s)].find((e) => e.offsetParent !== null && e.getBoundingClientRect().width > 0);
          const view = vis('.gk .view'), back = vis('.gk .view > .navbar'), act = vis('.gk .action'); const out = { leaks: [], back: null, act: null };
          const own = (el) => !!el && ((back && back.contains(el)) || (act && act.contains(el)));
          if (back && back.getBoundingClientRect().bottom <= 0) out.back = true; else if (back) { const rr = back.getBoundingClientRect(); out.back = own(document.elementFromPoint(rr.left + rr.width / 2, rr.top + rr.height / 2));
            const v = view.getBoundingClientRect(); for (let x = v.left + 4; x < v.right - 4; x += 12) { const h = document.elementFromPoint(x, rr.top + rr.height / 2); if (h && h !== view && view.contains(h) && !own(h) && (h.innerText || '').trim()) out.leaks.push(String(h.className || h.tagName).slice(0, 16) + ': ' + h.innerText.trim().slice(0, 24)); } }
          if (act && act.getBoundingClientRect().top < 120) { const rr = act.getBoundingClientRect(); out.act = own(document.elementFromPoint(rr.left + rr.width / 2, rr.top + rr.height / 2)); }
          out.leaks = [...new Set(out.leaks)]; out.scrollTop = view ? Math.round(view.scrollTop) : null; return out; }); }
      r.fig = await p.locator('[data-section-headline] .gk-head-fig').first().innerText().catch(() => null); r.eyebrow = await p.locator('[data-section-headline] .gk-head-label').count();
    } catch (e) { r.err = String(e).slice(0, 140); }
    const at = Object.values(r.at); r.ok = !r.err && at.length === 4 && at.every((m) => m.back === true && m.act !== false && !m.leaks.length) && (r.at[180] || {}).scrollTop >= 60 && r.fig === '12 guests' && r.eyebrow === 0 && !errs.length;
    r.errs = errs; log(tidy({ ...r, posts })); await c.close(); }

  if (CASES.includes('ask')) for (const [W, H] of [[390, 844], [1194, 834]]) for (const [lbl, date] of [['xmas', nextOn(11, 23)], ['quiet', nextOn(0, 5)]]) {
    const { c, p, errs, posts } = await page(W, H, ASK(date), ''); const r = { case: 'ask', W, lbl, date };
    try { await p.locator('[data-budget-fig]').first().waitFor({ state: 'visible', timeout: 15000 }); r.fig = (await p.locator('[data-budget-fig]').first().innerText()).trim();
      r.premium = await p.locator('[data-budget-premium]').allInnerTexts();
      r.covers = await p.locator('[aria-label="Budget"]').first().locator('[role="radio"], [role="option"], button, label').filter({ hasText: 'Covers your plan' }).evaluateAll((els) => els.map((el) => (el.innerText.match(/Covers your plan/g) || []).length));
      if (W === 390) await p.screenshot({ path: path.join(OUT, `ask-${lbl}-${W}.jpg`), type: 'jpeg', quality: 60 });
    } catch (e) { r.err = String(e).slice(0, 140); }
    r.ok = !r.err && (lbl === 'xmas' ? r.premium.length === 1 && r.premium[0].trim() === 'Christmas week prices' : r.premium.length === 0 && r.covers.length > 0 && Math.max(...r.covers) === 1) && !errs.length;
    r.errs = errs; log(tidy({ ...r, posts })); await c.close(); }

  if (CASES.includes('esc')) for (const qs of ['', '&shell=new']) for (const [W, H] of [[390, 844], [1194, 834]]) {
    { const { c, p, errs, posts } = await page(W, H, ESC, qs); const r = { case: 'esc-search', W, qs };
      try { const side = p.locator('[data-shell-plan]'); if (await side.count() && await side.first().isVisible()) await side.first().click(); else await p.locator('[data-tt-title]').first().click();
        await p.locator('#sheet-title').filter({ hasText: 'Your plans' }).waitFor({ timeout: 8000 });
        await p.evaluate(async () => { const key = (k, ctrl) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, ctrlKey: !!ctrl, bubbles: true, cancelable: true }));
          key('Escape'); await new Promise((res) => requestAnimationFrame(() => res())); key('k', true); });
        await p.waitForTimeout(700); r.sheets = await p.locator('.sheet').count(); r.palette = await p.locator('.palette').isVisible().catch(() => false);
        r.focused = await p.evaluate(() => !!document.activeElement && document.activeElement.matches('.palette-input'));
        await p.keyboard.press('Escape'); await p.waitForTimeout(400); r.paletteAfterEsc = await p.locator('.palette').count();
      } catch (e) { r.err = String(e).slice(0, 140); }
      r.ok = !r.err && r.sheets === 0 && r.palette && r.focused && r.paletteAfterEsc === 0 && !errs.length; r.errs = errs; log(tidy({ ...r, posts })); await c.close(); }
    { const { c, p, errs, posts } = await page(W, H, ESC, qs); const r = { case: 'esc-ask', W, qs };
      try { const ask = async () => { await p.keyboard.press('Control+k'); await p.locator('.palette .palette-input').waitFor({ timeout: 6000 }); await p.keyboard.type('ask'); await p.keyboard.press('Enter');
          await p.locator('#sheet-title').filter({ hasText: 'Ask No Guesswork' }).waitFor({ timeout: 8000 }); await p.waitForTimeout(300); };
        await ask(); r.focus1 = await p.evaluate(() => document.activeElement && document.activeElement.matches('.sheet input.field')); await p.keyboard.press('Escape'); await p.waitForTimeout(500); r.sheets1 = await p.locator('.sheet').count();
        await ask(); await p.keyboard.type('will $500 cover it'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); r.sheets2 = await p.locator('.sheet').count();
      } catch (e) { r.err = String(e).slice(0, 140); }
      r.ok = !r.err && r.focus1 && r.sheets1 === 0 && r.sheets2 === 0 && !errs.length; r.errs = errs; log(tidy({ ...r, posts })); await c.close(); } }

  if (CASES.includes('panel')) for (const [W, H, shell] of [[1440, 900, 1], [1920, 1080, 1], [1194, 834, 1], [1440, 900, 0]]) {
    const { c, p, errs, posts } = await page(W, H, 'test-day-before-vendors', shell ? '&shell=new' : ''); const r = { case: 'panel', W, shell: !!shell };
    try { const BOARD = '.board[data-shell-view="plan"]';
      if (shell) { await p.getByRole('button', { name: 'Your plan', exact: true }).first().click(); await p.waitForTimeout(1200); }
      r.m = await p.evaluate((BD) => { const q = (s) => document.querySelector(s); const bx = (s) => { const e = q(s); if (!e) return null; const rr = e.getBoundingClientRect(); return { x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.width), h: Math.round(rr.height) }; };
        const shown = (s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility()).length;
        const cnt = q(`${BD} [data-ws-count]`); let bar = null; if (cnt) { const t = cnt.closest('.tile-a'); const bb = t.querySelector('.bar'); const i = bb && bb.querySelector('i');
          bar = { done: +cnt.dataset.done, total: +cnt.dataset.total, track: bb ? bb.getBoundingClientRect().width : 0, fill: i ? i.getBoundingClientRect().width : 0, panel: t.getBoundingClientRect().width }; }
        return { board: !!q(BD), head: bx(`${BD} .yp-head`), panel: bx(`${BD} .bento`), chips: shown(`${BD} .bento .part-chips`), defaultChips: shown('.bento .part-chips'), count: cnt ? cnt.innerText : null, late: (q(`${BD} [data-ws-late]`) || {}).innerText || null, bar }; }, BOARD);
      if (W >= 1440 && shell) await p.screenshot({ path: path.join(OUT, `panel-${W}.jpg`), type: 'jpeg', quality: 60 });
    } catch (e) { r.err = String(e).slice(0, 140); }
    const m = r.m || {}; const h = m.head, pn = m.panel;
    r.ok = !r.err && !errs.length && (!shell ? !m.board && m.defaultChips === 1
      : W >= 1280 ? h && pn && h.w <= 760 && pn.w === 320 && pn.x >= h.x + h.w && pn.x - (h.x + h.w) < 80 && Math.abs(pn.y - h.y) <= 24 && m.chips === 0 && /^\d+ of \d+ handled( · \d+ open)?$/.test(m.count || '') && m.bar && m.bar.track > m.bar.panel - 2 && Math.abs(m.bar.fill / m.bar.track - m.bar.done / m.bar.total) < 0.01
      : h && pn && pn.y >= h.y + h.h - 1 && Math.abs(pn.x - h.x) <= 1 && m.chips === 1);
    r.errs = errs; log(tidy({ ...r, posts })); await c.close(); }

  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(rows, null, 1)); console.log(`TOTAL ${ok}/${n}`); await b.close(); })();
