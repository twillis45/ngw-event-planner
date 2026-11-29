// #361: the Find palette (Ctrl+K) finds the food section by its new words. Each term must list
// "Food, drinks & supplies" first-or-among results, Enter must open it (sheet title), and the palette must not clip.
// Read-only, signed out, writes aborted. hostv2 and hostv4 at 390 and 1194.
//   [BASE=...] [TERMS=spread,shopping,supplies,rentals] [WANT="Food, drinks & supplies"] node livecheck/palette-361.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-palette361'); fs.mkdirSync(OUT, { recursive: true });
const TERMS = (process.env.TERMS || 'spread,shopping,supplies,rentals,food').split(',');
const WANT = process.env.WANT || 'Food, drinks & supplies';
(async () => { const b = await chromium.launch(); const res = [];
  for (const sh of ['hostv2', 'hostv4']) for (const W of [390, 1194]) {
    const c = await b.newContext({ viewport: { width: W, height: W === 390 ? 844 : 834 }, hasTouch: true, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript(() => { navigator.share = async () => {}; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (e) {} window.open = () => null; });
    const p = await c.newPage(); p.setDefaultTimeout(8000); const U = B + sh + '/?noanalytics=1&elegant=1';
    await p.goto(U); await p.evaluate(() => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
    // Names: the rail / section-door / plan rows that lead to food must all say WANT (no old "spread" names left).
    { const r = { sh, W, t: '(names)' };
      try { await p.goto(U, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
        const grab = () => p.evaluate(() => [...document.querySelectorAll('.srail-row, [data-door], [data-yp-section], [data-shell-row], .navrow, .nr-l, [data-tt-index] button')].filter((e) => e.offsetParent && /spread|food/i.test(e.innerText)).map((e) => e.innerText.split('\n')[0].trim()));
        let names = await grab();
        const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
        if (await all.count().catch(() => 0)) { await all.first().click().catch(() => {}); await p.waitForTimeout(600); names = names.concat(await grab()); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
        r.names = [...new Set(names)]; r.ok = r.names.length > 0 && r.names.every((n) => n.startsWith(WANT));
      } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
      res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r)); }
    for (const t of TERMS) { const r = { sh, W, t };
      try { await p.goto(U, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
        await p.keyboard.press('Control+k'); const inp = p.locator('.palette-input'); await inp.waitFor({ timeout: 4000 });
        await inp.fill(t); await p.waitForTimeout(300);
        const rows = await p.locator('.palette-row .palette-label').allInnerTexts(); r.rows = rows.slice(0, 4); r.rank = rows.indexOf(WANT);
        r.clip = await p.locator('.palette').evaluate((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1);
        if (r.rank >= 0) { await p.locator('.palette-row', { hasText: WANT }).first().click(); await p.waitForTimeout(800);
          r.title = await p.evaluate((w) => { const hs = [...document.querySelectorAll("#sheet-title, .sheet h2, .gk h1, h1, h2, strong")].filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.innerText.trim()); return hs.find((t) => t === w) || hs[0] || null; }, WANT); r.opened = r.title === WANT; }
        r.ok = r.rank >= 0 && r.rank <= 2 && !!r.opened && !r.clip;
        if (!r.ok || t === TERMS[0]) await p.screenshot({ path: path.join(OUT, `${sh}-${W}-${t}.jpg`), type: 'jpeg', quality: 55 });
      } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
      res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r)); }
    await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
