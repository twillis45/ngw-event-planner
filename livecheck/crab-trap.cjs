// Owner reports 12/6: "Crab feast sample is loaded. Don't see new order page" and "still trap in some sections".
// Read-only on hostv2, signed out (every non-GET aborted; Sentry / Turnstile listed, not counted). The app's own sample
// crab feast ("my-crab-feast"). At 1194x834 and 390x844 (dark, touch at 390):
//  C  find "The crab order": (a) section list (sidebar / Your plan), (b) Food page, (c) Search / Jump-to "crab",
//     (d) checklist crab row; once open: "Crabs for your pickers" (+ "Kids picking"), and the Male / Female / Either
//     chips under "Add to the order"
//  T  every section in the section list: open it; record visible close/back controls, the shell's own way out
//     (sidebar or tab bar still visible), whether Escape leaves it, and (390) whether a downward drag on the sheet
//     leaves it (a mouse-pointer drag, a proxy for a swipe)
// Usage: node livecheck/crab-trap.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-crab-trap';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const out = { errs: [], sends: 0, writes: {}, crab: {}, trap: {} };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const TITLE = '.sheet #sheet-title, [data-parts-kit]:not([data-under]) h1.lt, [data-guests-kit] h1.lt, [role="dialog"] h1, [role="dialog"] h2';

async function boot(b, [w, h]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => out.errs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; out.writes[k] = (out.writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) out.sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript(() => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark'); localStorage.setItem('ngw-hostv2-last-event', 'my-crab-feast'); });
  await home(p);
  return { ctx, p };
}
async function home(p) {
  await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
}
const phone = async (p) => p.locator('[data-shell-tabs]').isVisible().catch(() => false);
async function sectionRows(p) {
  if (await phone(p)) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); await p.waitForTimeout(600);
    return p.evaluate(() => [...document.querySelectorAll('[data-your-plan] [data-yp-section]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute('data-yp-section'), text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60) }))); }
  return p.evaluate(() => [...document.querySelectorAll('[data-shell-side] [data-side-section]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute('data-side-section'), text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60) })));
}
async function openRow(p, key) {
  if (await phone(p)) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); await p.waitForTimeout(500);
    await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 8000 }); }
  else await p.locator(`[data-shell-side] [data-side-section="${key}"]`).first().click({ timeout: 8000 });
  await p.waitForTimeout(1200);
}
const crabRead = (p) => p.evaluate(() => { const t = document.body.innerText;
  const sheet = [...document.querySelectorAll('[role="dialog"]')].find((d) => /crab order/i.test(d.getAttribute('aria-label') || d.innerText.slice(0, 80)));
  const s = sheet ? sheet.innerText : '';
  const rg = sheet && [...sheet.querySelectorAll('[role="radiogroup"]')].find((g) => /male or female/i.test(g.getAttribute('aria-label') || ''));
  return { sheetOpen: !!sheet, pickers: /Crabs for your pickers/i.test(s), kidsPicking: /Kids picking/i.test(s), addToOrder: /Add to the order/i.test(s),
    sexChips: rg ? [...rg.querySelectorAll('[role="radio"]')].map((r) => r.innerText.trim()) : [], pageHasCrabWord: /crab order/i.test(t) }; });
const ways = (p) => p.evaluate(() => {
  const vis = (e) => { if (!e || !e.offsetParent) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const btns = [...document.querySelectorAll('button, a[href], [role="button"]')].filter(vis).map((e) => ({ name: ((e.getAttribute('aria-label') || '') + ' ' + e.innerText).replace(/\s+/g, ' ').trim().slice(0, 40), top: Math.round(e.getBoundingClientRect().top) }));
  const closers = btns.filter((x) => /^(close|back|done|✕|×|‹|<)|\bclose\b|\bback\b|‹ |^‹/i.test(x.name)).slice(0, 6);
  const side = [...document.querySelectorAll('[data-shell-side] [data-side-section]')].some(vis);
  const tabs = [...document.querySelectorAll('[data-shell-tabs] button')].some(vis);
  const dialog = [...document.querySelectorAll('[role="dialog"]')].some(vis);
  return { closers, sidebar: side, tabs, dialog }; });
const titleNow = async (p) => flat(await p.locator(TITLE).last().innerText({ timeout: 1500 }).catch(() => ''));

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[1194, 834], [390, 844]]) {
    const at = '@' + vp[0]; const c = {}; out.crab[at] = c;
    // (a) section list
    { const { ctx, p } = await boot(b, vp); const rows = await sectionRows(p); const row = rows.find((r) => /crab/i.test(r.text));
      c.sectionList = { found: !!row, row, allRows: rows.map((r) => r.key) };
      if (row) { await openRow(p, row.key); c.sectionList.open = await crabRead(p); await p.screenshot({ path: `${OUT}/crab-a-sectionlist-${vp[0]}.png` });
        // the add form, scrolled into view
        const add = p.getByText('Add to the order').first(); if (await add.count()) { await add.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/crab-a-addform-${vp[0]}.png` }); }
        const pk = p.getByText('Crabs for your pickers').first(); if (await pk.count()) { await pk.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/crab-a-pickers-${vp[0]}.png` }); } }
      await ctx.close(); }
    // (b) Food page
    { const { ctx, p } = await boot(b, vp); let err = null; try { await openRow(p, 'food'); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 120); }
      const food = await p.evaluate(() => { const k = document.querySelector('[data-parts-kit="food"]'); const els = k ? [...k.querySelectorAll('button, a, [data-row]')].filter((e) => /crab/i.test(e.innerText)) : [];
        return { kit: !!k, crabMentions: k ? (k.innerText.match(/[^.\n]*crab[^.\n]*/gi) || []).slice(0, 6) : [], crabControls: els.map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)) }; });
      await p.screenshot({ path: `${OUT}/crab-b-food-${vp[0]}.png` });
      let opened = null; if (food.crabControls.length) { await p.locator('[data-parts-kit="food"]').locator('button, a, [data-row]', { hasText: /crab/i }).first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(1000); opened = await crabRead(p); await p.screenshot({ path: `${OUT}/crab-b-food-tap-${vp[0]}.png` }); }
      c.foodPage = { err, ...food, opened }; await ctx.close(); }
    // (c) Search / Jump-to
    { const { ctx, p } = await boot(b, vp); let err = null, results = [], opened = null;
      try { const s = p.getByRole('button', { name: /^Search/ }).first(); await s.click({ timeout: 6000 }); await p.waitForTimeout(500);
        await p.keyboard.type('crab'); await p.waitForTimeout(900);
        results = await p.evaluate(() => [...document.querySelectorAll('[role="option"], [role="listbox"] li, .search-result, [data-search-result]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)).slice(0, 10));
        await p.screenshot({ path: `${OUT}/crab-c-search-${vp[0]}.png` });
        const hit = p.locator('[role="option"], [role="listbox"] li, .search-result, [data-search-result]', { hasText: /crab order/i }).first();
        if (await hit.count()) { await hit.click({ timeout: 5000 }); await p.waitForTimeout(1000); opened = await crabRead(p); await p.screenshot({ path: `${OUT}/crab-c-search-open-${vp[0]}.png` }); }
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 120); }
      c.search = { err, results, opened }; await ctx.close(); }
    // (d) checklist crab row
    { const { ctx, p } = await boot(b, vp); let err = null, rows = [], opened = null;
      try { await openRow(p, 'tasks');
        rows = await p.evaluate(() => [...document.querySelectorAll('button, [data-row], li')].filter((e) => e.offsetParent && /crab/i.test(e.innerText) && e.innerText.length < 160).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 80)));
        await p.screenshot({ path: `${OUT}/crab-d-checklist-${vp[0]}.png` });
        if (rows.length) { await p.locator('button, [data-row]', { hasText: /crab/i }).first().click({ timeout: 5000 }); await p.waitForTimeout(1000); opened = await crabRead(p); await p.screenshot({ path: `${OUT}/crab-d-checklist-tap-${vp[0]}.png` }); }
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 120); }
      c.checklist = { err, crabRows: [...new Set(rows)].slice(0, 6), opened }; await ctx.close(); }
    console.log('CRAB' + at, JSON.stringify(c).slice(0, 1500));

    // T trap sweep
    const { ctx, p } = await boot(b, vp); const rows = await sectionRows(p); const t = []; out.trap[at] = t;
    for (const r of rows) {
      let err = null, title = '', w = null, esc = null, drag = null;
      try { await home(p); await openRow(p, r.key); title = await titleNow(p); w = await ways(p);
        await p.screenshot({ path: `${OUT}/trap-${vp[0]}-${r.key}.png` });
        await p.keyboard.press('Escape'); await p.waitForTimeout(700); const t2 = await titleNow(p); const d2 = (await ways(p)).dialog;
        esc = title ? (t2 !== title || (w.dialog && !d2)) : null;
        if (vp[0] < 600 && esc === false) { const box = await p.locator('[role="dialog"], .sheet').last().boundingBox().catch(() => null);
          if (box) { await p.mouse.move(box.x + box.width / 2, box.y + 12); await p.mouse.down(); await p.mouse.move(box.x + box.width / 2, box.y + 420, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(700);
            drag = (await titleNow(p)) !== title; } }
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 100); }
      const shellWay = w ? (w.sidebar || w.tabs) : null;
      const row = { key: r.key, label: r.text.slice(0, 32), title, closers: w ? w.closers.map((x) => x.name) : null, sidebar: w && w.sidebar, tabs: w && w.tabs, dialog: w && w.dialog, escape: esc, drag, err,
        trapped: !!w && !shellWay && !(w.closers || []).length && esc !== true && drag !== true };
      t.push(row); console.log((row.trapped ? 'TRAP ' : 'ok   ') + at + ' ' + JSON.stringify(row).slice(0, 300));
    }
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/record.json`, JSON.stringify(out, null, 1));
  console.log('errs', out.errs.length, JSON.stringify(out.errs.slice(0, 4)), 'sends', out.sends, JSON.stringify(out.writes));
})();
