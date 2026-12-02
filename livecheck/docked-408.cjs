// #408 (behind ?parts=new): a docked part card has one action, and Escape goes inward.
// Signed out, the bundled made-up sample plan (test-day-before-vendors), every non-GET aborted,
// share/clipboard/open stubbed. Mirrors hostv2/e2e/aDockedPartHasOneActionAndEscapeGoesInward.spec.mjs on the live site.
//   [WIDTHS=390,1194,1440,1920] [QSS='&parts=new|&shell=new&parts=new|'] node livecheck/docked-408.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'docked408'; fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://twillis45.github.io/ngw-event-planner/hostv2/?noanalytics=1&elegant=1';
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number);
const QSS = (process.env.QSS ?? '&parts=new|&shell=new&parts=new|').split('|');
const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const DOCKED = [['vendors', 'People you’re hiring'], ['calls', 'Calls to make'], ['checklist', 'Your checklist']];
const seen = (p) => p.evaluate(() => { const v = (el) => { const b = el.getBoundingClientRect();
  if (!(b.width > 0 && b.height > 0) || getComputedStyle(el).visibility === 'hidden') return false;
  if (b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) return false;
  const h = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
  return !!h && (el === h || el.contains(h)); };
  return [...document.querySelectorAll('button, a')].filter(v).map((b) => b.textContent.trim()).filter(Boolean); });
async function open(p, name) { const re = new RegExp('^\\s*' + name, 'i'); const t = 6000;
  if (await p.locator('.sheet').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: t }); return sel; } }
  const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
  if (await tab.count()) { await tab.first().click({ timeout: t }); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click({ timeout: t }); return 'shell-tab'; } }
  const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
  if (await all.count()) { await all.first().click({ timeout: t }); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click({ timeout: t }); return 'all-sections'; } }
  const eb = p.locator('.ev-eyebrow'); if (await eb.count()) { await eb.first().click({ timeout: t }); await p.locator('.sheet').last().getByText('Jump to a section', { exact: false }).first().click({ timeout: t }); await p.waitForTimeout(400);
    await p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }).first().click({ timeout: t }); return 'eyebrow'; }
  return null; }
const st = (p, part) => p.evaluate((pt) => { const k = document.querySelector(`[data-parts-kit="${pt}"]`);
  const a = k && k.querySelector('[data-part-action]');
  return { kit: !!k, beside: !!(k && k.hasAttribute('data-beside')), dlg: document.querySelectorAll('.sheet[role="dialog"]').length, anyKit: document.querySelectorAll('[data-parts-kit]').length,
    act: a && a.offsetParent ? a.textContent.trim() : null, title: (document.querySelector('#sheet-title') || {}).textContent || null, hist: history.length }; }, part);
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of WIDTHS) { const flag = /parts=new/.test(QS); const posts = [], errs = [];
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1300, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript(() => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    await p.goto(BASE + QS, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3500);
    const tag = `${QS || 'default'} ${W}`;
    for (const [part, door] of DOCKED) { const r = { QS: QS || 'default', W, part };
      try { r.door = await open(p, door); await p.waitForTimeout(1400);
        r.open = await st(p, part); const labels = await seen(p);
        r.checkOnce = labels.filter((t) => t === 'Check it off').length;
        r.actSeen = r.open.act ? labels.filter((t) => t === r.open.act).length : null;
        await p.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
        await p.keyboard.press('Escape'); await p.waitForTimeout(700); r.esc1 = await st(p, part);
        if (part === 'vendors' && r.esc1.kit && r.open.beside) { const row = p.locator('[data-parts-kit="vendors"] [data-part-rows="vendors"] [data-row]');
          if (await row.count()) { await row.first().click({ timeout: 5000 }); await p.waitForTimeout(900); r.retap = await st(p, part); await p.keyboard.press('Escape'); await p.waitForTimeout(600); r.retapEsc = await st(p, part); } }
        await p.screenshot({ path: path.join(OUT, `${(QS || 'default').replace(/[&=]/g, '')}-${W}-${part}-esc1.png`) });
        if (r.esc1.kit) { await p.keyboard.press('Escape'); await p.waitForTimeout(700); }
        r.esc2 = await st(p, part);
        const docks = flag && W >= 1440;
        if (!flag) r.ok = !r.open.kit;
        else if (docks) r.ok = r.open.beside && r.open.dlg >= 1 && (r.actSeen === null || r.actSeen <= 1) && (part !== 'checklist' || r.checkOnce === 1)
          && r.esc1.dlg === 0 && r.esc1.kit && !r.esc1.beside && r.esc1.hist === r.open.hist && r.esc2.anyKit === 0
          && (!r.retap || (r.retap.beside && r.retap.dlg >= 1 && r.retapEsc.dlg === 0 && r.retapEsc.kit));
        else r.ok = r.open.kit && (W > 390 || r.open.dlg === 0) && (r.open.dlg > 0 ? (r.esc1.kit || r.esc1.anyKit === 0) : r.esc1.anyKit === 0) && r.esc2.anyKit === 0;
      } catch (e) { r.err = String(e).split('\n')[0]; r.ok = false; }
      r.posts = posts.slice(); r.errs = errs.slice(); res.push(r);
      console.log(`${r.ok ? 'OK ' : 'BAD'} ${tag} ${part} ${JSON.stringify({ door: r.door, open: r.open, checkOnce: r.checkOnce, actSeen: r.actSeen, esc1: r.esc1, retap: r.retap, retapEsc: r.retapEsc, esc2: r.esc2 && r.esc2.anyKit, err: r.err, errs: errs.length, posts: posts.filter((x) => !/sentry|cloudflare/i.test(x)) })}`); }
    await c.close(); }
  fs.writeFileSync(path.join(OUT, 'docked408.json'), JSON.stringify(res, null, 1));
  console.log(`PASS ${res.filter((r) => r.ok).length}/${res.length}`); await b.close(); })();
