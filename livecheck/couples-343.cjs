// #343: the couples she said reach the kit's add box. Made-up plans, signed out, writes aborted.
//   [SHELL_APP=hostv4] [BASE=...] node livecheck/couples-343.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SHELL = process.env.SHELL_APP === 'hostv4' ? 'hostv4' : 'hostv2'; const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + SHELL + '/?noanalytics=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-couples'); fs.mkdirSync(OUT, { recursive: true });
const EV = { id: 'E2E_TEST_cp', name: 'E2E_TEST_ Reunion weekend', type: 'Family Reunion', createdAt: '2026-11-20', date: '2027-01-08', guestMode: 'list', guestEstimate: 16, guestCount: 16, guestCountSource: 'host', guestPairs: 8, plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-20', vendors: [], budget: [], timeline: [], guests: [] };
const { guestPairs, ...NOP } = EV;
const CASES = { pairs: EV, paired: { ...EV, guests: [{ id: 'g1', name: 'Denise', coupleId: 'cp-1' }, { id: 'g2', name: 'Ray', coupleId: 'cp-1' }] }, nopairs: NOP };
(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h] of [[390, 844], [1194, 834]]) for (const [k, ev] of Object.entries(CASES)) { const vp = w + 'x' + h; const r = { vp, shell: SHELL, case: k };
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 700 }); await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    try { await p.goto(U); await p.evaluate((e) => { localStorage.clear(); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
      await p.goto(U + (SHELL === 'hostv2' ? '&elegant=1&guests=kit' : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      if (SHELL === 'hostv4') { const tab = p.getByRole('tab', { name: 'Your plan' }); if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click(); else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); } await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); } await p.waitForTimeout(400); await p.locator('[data-plan-row="guests"]').first().click(); }
      else if (await p.locator('.srail-row').count()) await p.locator('.srail-row', { hasText: /Guests/ }).first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); }
      await p.waitForTimeout(1300);
      if (k === 'paired') { await p.locator('.gk').getByRole('button', { name: 'Add names' }).first().click(); await p.waitForTimeout(800); }
      r.addBox = await p.locator('#addname').first().isVisible().catch(() => false);
      const hint = p.locator('[data-couples-hint]'); r.hintCount = await hint.count();
      if (r.hintCount) r.hint = await hint.first().evaluate((e) => { const cs = getComputedStyle(e); const rr = e.getBoundingClientRect(); return { text: e.innerText.replace(/\s+/g, ' ').trim(), px: parseFloat(cs.fontSize), color: cs.color, w: Math.round(rr.width), clipped: e.scrollWidth > e.clientWidth + 1 }; });
      r.ok = k === 'pairs' ? !!(r.hint && /^You said 8 couples\. Type each pair on one line/.test(r.hint.text) && /Denise & Ray/.test(r.hint.text) && r.hint.px >= 12 && !r.hint.clipped) : r.hintCount === 0;
      r.sideways = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-' + k + '.jpg'), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', vp, SHELL, k.padEnd(8), JSON.stringify({ add: r.addBox, hint: r.hint ? r.hint.text.slice(0, 110) + ' (' + r.hint.px + 'px)' : r.hintCount, side: r.sideways, err: r.error })); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
