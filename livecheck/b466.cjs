// #466 (ipad-shell-nits, v2026.12.04.5) live check, read-only (every non-GET aborted, analytics answered here).
// Plan: the app's own "Explore a sample first". At 1194x834 and 834x1194, on Next step:
//  - the pane's top bar title (.shell-pane-t) is not "Vendors"
//  - menu buttons: none in the pane where the sidebar shows (1194); exactly one where it doesn't (834)
//  - "Then, in order" sits inside its card (its top below the card's top edge by the card's padding), not on the border
// Plus crops of The Day and After at 1194 for the by-design list. Usage: node livecheck/b466.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b466';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
let bad = 0; const rows = [];
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [w, h] of [[1194, 834], [834, 1194]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'light' }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
    await p.route('**/*', (r) => { if (/posthog/.test(r.request().url())) return r.fulfill({ status: 200, body: '{}' }); return r.request().method() !== 'GET' ? r.abort() : r.continue(); });
    await p.goto(BASE + '?noanalytics=1&theme=light', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.getByRole('button', { name: /explore a sample/i }).first().click({ timeout: 15000 }); await p.waitForTimeout(3000);
    const r = await p.evaluate(() => {
      const vis = (e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'; };
      const title = [...document.querySelectorAll('.shell-pane-t')].filter(vis).map((e) => e.innerText.trim());
      const side = !!document.querySelector('[data-shell-side]') && vis(document.querySelector('[data-shell-side]'));
      const menus = [...document.querySelectorAll('button')].filter(vis).filter((e) => /^(Menu|Show places|Open menu|Sections)$/i.test(e.getAttribute('aria-label') || '') || e.hasAttribute('data-shell-menu'))
        .map((e) => ({ al: e.getAttribute('aria-label'), x: Math.round(e.getBoundingClientRect().left), y: Math.round(e.getBoundingClientRect().top), inPane: !!e.closest('[data-shell-pane]') }));
      const hd = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && /^Then, in order$/.test((e.innerText || '').trim()) && vis(e));
      let then = null; if (hd) { let c = hd.parentElement; while (c && !(parseFloat(getComputedStyle(c).borderTopWidth) > 0 || getComputedStyle(c).boxShadow !== 'none')) c = c.parentElement;
        const hb = hd.getBoundingClientRect(), cb = c && c.getBoundingClientRect(); then = { hTop: Math.round(hb.top), cardTop: cb ? Math.round(cb.top) : null, inset: cb ? Math.round(hb.top - cb.top) : null, padTop: c ? getComputedStyle(c).paddingTop : null }; }
      return { title, side, menus, then };
    });
    await p.screenshot({ path: `${OUT}/next-step-${w}.jpg`, type: 'jpeg', quality: 70 });
    const head = await p.locator('text=Then, in order').first().boundingBox().catch(() => null);
    if (head) await p.screenshot({ path: `${OUT}/then-in-order-${w}.png`, clip: { x: Math.max(0, head.x - 40), y: Math.max(0, head.y - 40), width: Math.min(700, w - Math.max(0, head.x - 40)), height: 200 } });
    const paneMenus = r.menus.filter((m) => m.inPane).length;
    const ok = !r.title.includes('Vendors') && (r.side ? r.menus.length === 0 : r.menus.length === 1) && (!r.then || r.then.inset >= 8) && !errs.length;
    const rec = { k: `nits-${w}x${h}`, ...r, paneMenus, errs, ok }; if (!ok) bad++; rows.push(rec); console.log((ok ? 'ok   ' : 'BAD  ') + JSON.stringify(rec));
    if (w === 1194) for (const name of ['The Day', 'After']) {
      await p.locator('[data-shell-side]').getByRole('button', { name, exact: true }).first().click({ timeout: 10000 }).catch(() => {}); await p.waitForTimeout(1500);
      await p.screenshot({ path: `${OUT}/${name.replace(' ', '-').toLowerCase()}-${w}.jpg`, type: 'jpeg', quality: 70 });
      const t = await p.locator('.shell-pane-t').first().innerText().catch(() => null); const m = await p.evaluate(() => [...document.querySelectorAll('[data-shell-pane] button')].filter((e) => e.getBoundingClientRect().width > 0 && /^(Menu)$/i.test(e.getAttribute('aria-label') || '')).length);
      const rr = { k: `${name}-${w}`, title: t, paneMenus: m, errs: errs.slice(), ok: !errs.length }; rows.push(rr); console.log('info ' + JSON.stringify(rr));
    }
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
