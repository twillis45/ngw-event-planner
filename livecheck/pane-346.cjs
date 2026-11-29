// #346 (owner's screenshot): with Ada open in the guest pane, importing her email shows in the pane's Email field.
//   [SHELL_APP=hostv4] [BASE=...] node livecheck/pane-346.cjs <outdir>     signed out, made-up data, writes aborted
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SHELL = process.env.SHELL_APP === 'hostv4' ? 'hostv4' : 'hostv2'; const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + SHELL + '/?noanalytics=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-346'); fs.mkdirSync(OUT, { recursive: true }); const CSV = path.resolve(__dirname, 'fixtures/import-4rows.csv');
const ev = { id: 'E2E_TEST_pane', name: 'E2E_TEST_ Dinner', type: 'Dinner Party', date: '2026-12-19', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', guestMode: 'list', guestCount: 2, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-09', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g2', name: 'Bo Reed', email: 'bo.reed@example.com', rsvp: 'pending' }] };
(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h] of [[1194, 834], [1440, 900]]) { const vp = w + 'x' + h; const r = { vp, shell: SHELL };
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1300 }); await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    const email = () => p.locator('[data-detail] input[type=email], [data-detail] input[aria-label="Email"], .gk-sheet input[type=email]').first().inputValue().catch(() => null);
    const who = () => p.locator('[data-detail] input[aria-label="Name"], .gk-sheet input[aria-label="Name"]').first().inputValue().catch(() => null);
    try { await p.goto(U); await p.evaluate((e) => { localStorage.clear(); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
      await p.goto(U + (SHELL === 'hostv2' ? '&elegant=1&guests=kit' : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      if (SHELL === 'hostv4') { await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); await p.waitForTimeout(400); await p.locator('[data-plan-row="guests"]').first().click(); }
      else await p.locator('.srail-row', { hasText: /Guests & invite/ }).first().click();
      await p.waitForTimeout(1300);
      if (!(await p.locator('[data-guest="g1"]').first().isVisible().catch(() => false))) { const g = p.locator('.gk button[data-group]', { hasText: /Coming/ }); if (await g.count()) { await g.first().click(); await p.waitForTimeout(400); } }
      await p.locator('[data-guest="g1"]').first().click(); await p.waitForTimeout(900); r.paneFor = await who(); r.emailBefore = await email();
      await p.locator('.gk').getByRole('button', { name: 'More', exact: true }).first().click(); await p.waitForTimeout(500); await p.locator('button').filter({ hasText: /^Import a list$/ }).first().click(); await p.waitForTimeout(900);
      await p.locator('[data-import-sheet] input[type=file]').setInputFiles(CSV); await p.waitForTimeout(1200); await p.locator('[data-import-sheet] button').filter({ hasText: /^Bring them in$/ }).click(); await p.waitForTimeout(1200);
      const d = p.locator('.gk-sheet').last(); if (await d.count()) { await d.getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(700); }
      r.paneForAfter = await who(); r.emailAfter = await email();
      r.stored = await p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.filter((g) => /^Ada Pine/.test(g.name)).map((g) => g.email || ''));
      r.ok = r.paneForAfter === 'Ada Pine' && r.emailAfter === 'ada.pine@example.com' && r.stored.length === 1 && r.stored[0] === 'ada.pine@example.com';
      await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '.jpg'), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', vp, SHELL, JSON.stringify({ pane: r.paneFor, before: r.emailBefore, paneAfter: r.paneForAfter, after: r.emailAfter, stored: r.stored, err: r.error })); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
