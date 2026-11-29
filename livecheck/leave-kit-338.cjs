// #338: with the Guests kit as the default, can a host open Guests and then get to another section the way the app offers?
// Read-only (writes aborted, signed out). hostv2 + hostv4 at 390, 834, 1024, 1194, 1440.
//   [BASE=...] node livecheck/leave-kit-338.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-leavekit'); fs.mkdirSync(OUT, { recursive: true });
const VPS = [[390, 844], [834, 1194], [1024, 1366], [1194, 834], [1440, 900]];
async function door(p, name) {
  if (await p.locator('.srail-row:visible').count()) { await p.locator('.srail-row:visible', { hasText: name }).first().click(); return 'rail'; }
  if (await p.locator('[data-tt-bar]:visible').count()) { await p.evaluate(() => { const a = document.querySelector('.app'); if (a) a.scrollTop = 0; }); await p.waitForTimeout(400);
    await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.locator('.sheet').last().locator('[data-door]', { hasText: name }).first().click(); return 'bar'; }
  if (await p.locator('.ev-eyebrow:visible').count()) { await p.locator('.ev-eyebrow').first().click(); await p.locator('.sheet').last().getByText('Jump to a section').first().click().catch(() => {}); await p.locator('.sheet').last().getByText(name).first().click(); return 'eyebrow'; }
  throw new Error('no way to sections visible');
}
(async () => { const b = await chromium.launch(); const res = [];
  for (const sh of (process.env.SHELLS || 'hostv2').split(',')) for (const [W, H] of VPS) { const r = { sh, vp: W + 'x' + H };
    const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 1100, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    const p = await c.newPage(); p.setDefaultTimeout(8000); const U = B + sh + '/?noanalytics=1&elegant=1';
    try { await p.goto(U); await p.evaluate(() => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
      await p.goto(U, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(2000);
      r.via = await door(p, 'Guests'); await p.waitForTimeout(1200);
      r.kit = await p.locator('[data-guests-kit], [data-gk], .gk').count(); r.sheetAfterGuests = await p.locator('.sheet').count();
      // How a host leaves: a visible Back control first, else Escape.
      const back = p.locator('button:visible, a:visible', { hasText: /^\W*Your plan\s*$/ }).first();
      r.back = await back.count();
      if (r.back) { await back.click(); await p.waitForTimeout(900); } else { await p.keyboard.press('Escape'); await p.waitForTimeout(900); }
      r.leftWith = r.back ? 'Your plan' : 'escape'; r.kitAfter = await p.locator('[data-guests-kit], [data-gk], .gk').count();
      r.via2 = await door(p, 'Your money'); await p.waitForTimeout(1200);
      r.moneyOpen = await p.evaluate(() => /money|budget/i.test(([...document.querySelectorAll('#sheet-title, h1, h2')].map((e) => e.innerText).join(' '))));
      r.ok = r.moneyOpen;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 150); r.ok = false; }
    await p.screenshot({ path: path.join(OUT, sh + '-' + W + '.jpg'), type: 'jpeg', quality: 55 }).catch(() => {});
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', sh, r.vp, JSON.stringify(r)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
