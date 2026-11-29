// Calendar sheets and the phone's Back: does Back close only the sheet (staying in Calendar), as kit sheets do?
// Read-only, signed out, writes aborted. hostv2 at 390 and 1194.  [BASE=...] node livecheck/calback-358.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-calback'); fs.mkdirSync(OUT, { recursive: true });
async function door(p, name) {
  if (await p.locator('.srail-row:visible').count()) return p.locator('.srail-row:visible', { hasText: name }).first().click();
  await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); return p.locator('.sheet').last().locator('[data-door]', { hasText: name }).first().click();
}
const where = (p) => p.evaluate(() => ({ cal: !!document.querySelector('[data-calendar], .cal, .cal-page, [class*="cal-"]'), title: [...document.querySelectorAll('h1, h2, #sheet-title')].map((e) => e.innerText.trim()).filter(Boolean).slice(0, 3), sheets: document.querySelectorAll('.sheet, .gk-sheet, [role=dialog]').length }));
(async () => { const b = await chromium.launch(); const res = [];
  for (const [W, H] of [[390, 844], [1194, 834]]) for (const which of ['add', 'step']) { const r = { vp: W + 'x' + H, which };
    const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    const p = await c.newPage(); p.setDefaultTimeout(8000); const U = B + 'hostv2/?noanalytics=1&elegant=1';
    try { await p.goto(U); await p.evaluate(() => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
      await p.goto(U, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(2000);
      await door(p, 'Calendar'); await p.waitForTimeout(1200); r.inCal = await where(p);
      if (which === 'add') { const a = p.getByRole('button', { name: /Add a date/ }); if (!(await a.count())) { r.skip = 'no + Add a date'; throw new Error('skip'); } await a.first().click(); }
      else { const row = p.locator('main button, .app button').filter({ hasText: /\w{4,}/ }).filter({ hasNot: p.locator('svg[data-x]') });
        const cand = p.locator('[data-cal-step], .cal-row button, [data-step-row]'); await ((await cand.count()) ? cand : row).first().click(); }
      await p.waitForTimeout(900); r.open = await where(p);
      await p.goBack(); await p.waitForTimeout(1000); r.afterBack = await where(p);
      r.sheetGone = r.afterBack.sheets < r.open.sheets; r.stillCal = JSON.stringify(r.afterBack.title) === JSON.stringify(r.inCal.title);
    } catch (e) { if (!r.skip) r.error = String(e.message).split('\n')[0].slice(0, 140); }
    await p.screenshot({ path: path.join(OUT, `${W}-${which}-afterBack.jpg`), type: 'jpeg', quality: 50 }).catch(() => {});
    res.push(r); console.log(JSON.stringify(r)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
