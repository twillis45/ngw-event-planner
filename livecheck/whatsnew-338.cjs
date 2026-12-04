// #338: You & settings > What's new — newest entry first, its date and headline; the entries render without clipping
// or sideways scroll. Read-only (writes aborted, signed out). 390 and 1194.
//   [BASE=...] [WANT_DATE=2026-11-29] [WANT_HEAD="A new Guests screen"] node livecheck/whatsnew-338.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const U = (process.env.BASE || 'https://events.noguessworksystems.com/') + 'hostv2/?noanalytics=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-338wn'); fs.mkdirSync(OUT, { recursive: true });
const WANT_HEAD = process.env.WANT_HEAD || 'A new Guests screen';
(async () => { const b = await chromium.launch(); const res = [];
  for (const W of (process.env.WIDTHS || '390,1194').split(',').map(Number)) { const r = { W };
    const c = await b.newContext({ viewport: { width: W, height: ({ 390: 844, 1194: 834, 1440: 900, 1920: 1080 })[W] || 900 }, hasTouch: W < 1300, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    try { await p.goto(U); await p.evaluate(() => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
      await p.goto(U, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(2000);
      // #417 (a2d478e0): the new shell is the default. Phone: the Your plan tab, then its settings row; tablet and up: the sidebar.
      if (await p.locator('[data-shell-tabs]').isVisible().catch(() => false)) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); await p.locator('[data-your-plan] [data-yp-section="settings"]').first().click(); }
      else if (await p.locator('[data-shell-side] [data-side-section="settings"]').isVisible().catch(() => false)) await p.locator('[data-shell-side] [data-side-section="settings"]').first().click();
      else if (await p.locator('.srail-row').count()) await p.locator('.srail-row', { hasText: 'You & settings' }).first().click();
      else if (await p.locator('[data-tt-bar]').count()) { await p.evaluate(() => { const a = document.querySelector('.app'); if (a) a.scrollTop = 0; }); await p.waitForTimeout(500);
        await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.locator('.sheet').last().locator('[data-door]', { hasText: 'You & settings' }).first().click(); }
      else { await p.locator('.ev-eyebrow').first().click(); await p.locator('.navrow', { hasText: 'You & settings' }).first().click(); } await p.waitForTimeout(1200);
      const t = p.locator('[data-whats-new]'); await t.scrollIntoViewIfNeeded(); r.line = (await t.innerText()).replace(/\s+/g, ' ').trim();
      await t.click(); await p.waitForTimeout(600);
      const ents = await p.evaluate(() => [...document.querySelectorAll('[data-whats-new] ~ * section, .sheet section')].filter((s) => s.querySelector('h3')).map((s) => ({ h: s.querySelector('h3').innerText.trim(), pre: (s.innerText.split('\n')[0] || '').trim(), n: s.querySelectorAll('li').length, clip: s.scrollWidth > s.clientWidth + 1 })));
      r.first = ents[0] || null; r.count = ents.length; r.heads = ents.slice(0, 5).map((e) => e.h); r.top = ents.slice(0, 5).map((e) => e.pre + ' | ' + e.h); r.clip = ents.some((e) => e.clip);
      r.sideways = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      r.ok = !!r.first && r.first.h === WANT_HEAD && !r.clip && !r.sideways;
      await p.locator('.sheet').last().locator('section').first().scrollIntoViewIfNeeded().catch(() => {});
      await p.screenshot({ path: path.join(OUT, W + '-whatsnew.jpg'), type: 'jpeg', quality: 60 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 160); r.ok = false; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', W, JSON.stringify({ line: r.line, first: r.first, count: r.count, top: r.top, err: r.error })); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
