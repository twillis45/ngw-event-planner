// #360: a kit sheet closes with a swipe down from its grabber or head. Driven with real TOUCH events (CDP), not the
// mouse, at phone and tablet sizes; also the mouse for parity. A short swipe and a drag on the body must not close it.
// Made-up plan, signed out, writes aborted.   [BASE=...] [SHELLS=hostv2,hostv4] node livecheck/swipe-360.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-swipe'); fs.mkdirSync(OUT, { recursive: true });
const EV = { id: 'E2E_TEST_swipe', name: 'E2E_TEST_ Pie night', type: 'Dinner Party', createdAt: '2026-11-20', date: '2026-12-17',
  guestMode: 'list', guestEstimate: 10, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-09', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane' }, { id: 'g1', name: 'Sam Ortiz' }] };
const CASES = [ // [label, how, where, dy, expectClosed]
  ['touch grabber long', 'touch', '.grabber', 220, true], ['touch head long', 'touch', '.sheethead h2', 220, true],
  ['touch grabber short', 'touch', '.grabber', 30, false], ['touch body long', 'touch', 'body', 220, false],
  ['mouse grabber long', 'mouse', '.grabber', 220, true], ['mouse grabber short', 'mouse', '.grabber', 30, false]];
async function door(p, name) {
  if (p.url().includes('/hostv4/')) { const tab = p.getByRole('tab', { name: 'Your plan' });
    if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click();
    else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); }
      await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); }
    await p.waitForTimeout(500); return p.locator('[data-plan-row]', { hasText: new RegExp(name, 'i') }).first().click(); }
  if (await p.locator('.srail-row:visible').count()) return p.locator('.srail-row:visible', { hasText: name }).first().click();
  if (await p.locator('[data-tt-bar]:visible').count()) { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); return p.locator('.sheet').last().locator('[data-door]', { hasText: name }).first().click(); }
  throw new Error('no section door');
}
(async () => { const b = await chromium.launch(); const res = [];
  for (const sh of (process.env.SHELLS || 'hostv2').split(',')) for (const [W, H] of [[390, 844], [1194, 834]]) for (const [label, how, where, dy, want] of CASES) {
    const r = { sh, vp: W + 'x' + H, label };
    const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    try { await p.goto(B + sh + '/?noanalytics=1&elegant=1', { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(2000);
      await door(p, 'Guests'); await p.waitForTimeout(1000);
      const kitMore = p.locator('[data-guests-kit]').getByRole('button', { name: 'More', exact: true });
      await ((await kitMore.count()) ? kitMore : p.getByRole('button', { name: 'More', exact: true }).filter({ visible: true })).first().click();
      const s = p.locator('.gk-sheet').last(); await s.waitFor(); await s.evaluate((n) => Promise.all(n.getAnimations().map((a) => a.finished)));
      const tgt = where === 'body' ? s.locator('button, .row, p').nth(2) : s.locator(where).first();
      const bx = await tgt.boundingBox(); const x = bx.x + bx.width / 2, y = bx.y + Math.min(bx.height / 2, 10);
      await p.evaluate(() => { window.__pc = 0; document.addEventListener('pointercancel', () => { window.__pc += 1; }, true); });
      if (how === 'touch') { const cdp = await c.newCDPSession(p); const T = (type, yy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy, id: 1 }] });
        await T('touchStart', y); for (let i = 1; i <= 8; i += 1) { await T('touchMove', y + (dy * i) / 8); await p.waitForTimeout(16); } await T('touchEnd', y + dy); }
      else { await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i += 1) await p.mouse.move(x, y + (dy * i) / 8); await p.mouse.up(); }
      await p.waitForTimeout(700);
      r.closed = (await p.locator('.gk-sheet').count()) === 0; r.cancels = await p.evaluate(() => window.__pc);
      r.transform = r.closed ? '' : await s.evaluate((n) => n.style.transform || '');
      r.ok = r.closed === want && !r.transform;
      if (!r.ok) await p.screenshot({ path: path.join(OUT, `${sh}-${W}-${label.replace(/\W+/g, '-')}.jpg`), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 150); r.ok = false; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
