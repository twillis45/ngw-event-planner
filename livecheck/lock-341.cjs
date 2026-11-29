// #341: "Locked at N" only after a real lock. Two made-up plans per app/size: a headcount plan for 40 never locked
// (must not read "Locked", The count step not done) and the same plan with guestCountLocked:true (reads "Locked at 40").
//   [SHELL_APP=hostv4] [BASE=...] node livecheck/lock-341.cjs <outdir>   Signed out, writes aborted.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SHELL = process.env.SHELL_APP === 'hostv4' ? 'hostv4' : 'hostv2'; const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + SHELL + '/?noanalytics=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-lock'); fs.mkdirSync(OUT, { recursive: true });
const base = { id: 'E2E_TEST_lk', name: 'E2E_TEST_ Open house', type: 'Open House', date: '2026-12-19', startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150', guestMode: 'count', guestCount: 40, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-09', vendors: [], budget: [], timeline: [], guests: [] };
const CASES = { headcount: base, locked: { ...base, guestCountLocked: true } };
(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h] of [[390, 844], [1194, 834]]) for (const [k, ev] of Object.entries(CASES)) { const vp = w + 'x' + h; const r = { vp, shell: SHELL, case: k };
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 700 }); await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    try { await p.goto(U); await p.evaluate((e) => { localStorage.clear(); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
      await p.goto(U + (SHELL === 'hostv2' ? '&elegant=1&guests=kit' : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      if (SHELL === 'hostv4') { const tab = p.getByRole('tab', { name: 'Your plan' }); if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click(); else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); } await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); } await p.waitForTimeout(400); r.planRow = (await p.locator('[data-plan-row="guests"]').first().innerText()).replace(/\s+/g, ' '); await p.locator('[data-plan-row="guests"]').first().click(); }
      else if (await p.locator('.srail-row').count()) { r.planRow = (await p.locator('.srail-row', { hasText: /Guests/ }).first().innerText()).replace(/\s+/g, ' '); await p.locator('.srail-row', { hasText: /Guests/ }).first().click(); } else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); }
      await p.waitForTimeout(1300); const t = (await p.locator('.gk').innerText()).replace(/\s+/g, ' ');
      r.lockedText = (t.match(/Locked at \d+/) || [null])[0]; r.planningText = (t.match(/Planning for \d+/) || [null])[0];
      r.countStep = await p.locator('.gk [data-step="count"]').first().evaluate((e) => ({ state: e.getAttribute('data-state'), text: e.innerText.replace(/\s+/g, ' ') })).catch(() => null);
      r.ok = k === 'headcount' ? !r.lockedText && !(r.countStep && r.countStep.state === 'done') : !!r.lockedText;
      await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-' + k + '.jpg'), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', vp, SHELL, k.padEnd(9), JSON.stringify({ locked: r.lockedText, planning: r.planningText, count: r.countStep, row: r.planRow, err: r.error })); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
