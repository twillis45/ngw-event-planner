// #344 owner rulings 1–4 in the Guests kit: typed count; a headcount host isn't chased for replies (Remove only on swipe);
// replies tracked once the invite is out; one selected look (hostv2). Made-up plans, signed out, writes aborted.
//   [SHELL_APP=hostv4] [BASE=...] node livecheck/rulings-344.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SHELL = process.env.SHELL_APP === 'hostv4' ? 'hostv4' : 'hostv2'; const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + SHELL + '/?noanalytics=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-344'); fs.mkdirSync(OUT, { recursive: true });
const base = { name: 'E2E_TEST_ Thanksgiving', type: 'Thanksgiving', createdAt: '2026-11-20', date: '2026-12-19', guestEstimate: 10, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-09', vendors: [], budget: [], timeline: [] };
const NAMES = ['Rosa Lane', 'Bo Reed', 'Ava Lane', 'Cy Lark', 'Di Moss'].map((name, i) => ({ id: 'g' + i, name }));
const CASES = {
  typed: { ...base, id: 'E2E_TEST_t', guestEstimate: 0, guestCountSource: null, guests: [] },
  headcount: { ...base, id: 'E2E_TEST_hc', guestMode: 'count', guestCount: 40, guests: NAMES },
  sent: { ...base, id: 'E2E_TEST_hc2', guestMode: 'count', guestCount: 40, invitesSentAt: '2026-11-24T15:00:00.000Z', guests: NAMES },
  selected: { ...base, id: 'E2E_TEST_sel', guestMode: 'list', guests: [{ id: 'g0', name: 'Rosa Lane', rsvp: 'Yes' }] } };
(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h] of [[390, 844], [1194, 834]]) for (const [k, ev] of Object.entries(CASES)) { if (k === 'selected' && SHELL === 'hostv4') continue; const vp = w + 'x' + h; const r = { vp, shell: SHELL, case: k };
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 700 }); await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    const p = await c.newPage(); p.setDefaultTimeout(7000);
    try { await p.goto(U); await p.evaluate((e) => { localStorage.clear(); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
      await p.goto(U + (SHELL === 'hostv2' ? '&elegant=1&guests=kit' : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      if (SHELL === 'hostv4') { const tab = p.getByRole('tab', { name: 'Your plan' }); if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click(); else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); } await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); } await p.waitForTimeout(400); await p.locator('[data-plan-row="guests"]').first().click(); }
      else if (await p.locator('.srail-row').count()) await p.locator('.srail-row', { hasText: /Guests/ }).first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); }
      await p.waitForTimeout(1300); const kit = p.locator('.gk').first();
      if (k === 'typed') { const f = kit.getByRole('textbox', { name: 'Number of guests' }); r.field = await f.count(); if (r.field) { const before = await f.inputValue(); await f.fill('150'); await kit.getByRole('button', { name: 'More guests' }).click(); r.afterPlus = await f.inputValue();
          await f.fill(''); r.blankHeld = (await f.inputValue()) === ''; await f.fill('0'); await f.blur(); await p.waitForTimeout(300); r.afterBlur = await f.inputValue(); r.ok = r.afterPlus === '151' && r.blankHeld && Number(r.afterBlur) > 0; } else r.ok = false; }
      if (k === 'headcount') { r.onList = await kit.locator('[data-on-list]').first().innerText().catch(() => null); r.replyBar = await kit.locator('[data-headcount]').count(); r.groups = await kit.locator('[data-groups]').count(); r.rows = await kit.locator('[data-names] [data-guest]').count(); r.noReplyText = /no reply/i.test(await kit.locator('[data-names]').innerText().catch(() => ''));
        r.swipeLeft = await kit.locator('.swipe .acts.left button').evaluateAll((bs) => bs.map((x) => x.getAttribute('aria-label') || x.innerText)).catch(() => []);
        r.ok = r.onList === 'Planning around 40 · 5 on the list' && !r.replyBar && !r.groups && r.rows === 5 && !r.noReplyText && r.swipeLeft.every((x) => /^Remove/.test(x)); }
      if (k === 'sent') { r.replyBar = await kit.locator('[data-headcount]').count(); r.onList = await kit.locator('[data-on-list]').count(); r.ok = r.replyBar > 0 && r.onList === 0; }
      if (k === 'selected') { if (!(await kit.locator('[data-guest="g0"]').first().isVisible().catch(() => false))) await kit.locator('[data-group="yes"]').click().catch(() => {}); await p.waitForTimeout(300); await kit.locator('[data-guest="g0"]').first().click(); await p.waitForTimeout(700);
        const on = p.locator('.gk-sheet .seg[aria-label="Reply"] button[aria-pressed="true"], [data-detail] .seg[aria-label="Reply"] button[aria-pressed="true"]').first(); r.pressed = await on.count();
        if (r.pressed) { const m = await on.evaluate((x) => { const d = document.createElement('div'); d.style.background = 'var(--sel-bg)'; x.closest('.gk').appendChild(d); const want = getComputedStyle(d).backgroundColor; d.remove(); return { bg: getComputedStyle(x).backgroundColor, want }; }); Object.assign(r, m); r.ok = m.bg === m.want; } else r.ok = false; }
      await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-' + k + '.jpg'), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    res.push(r); const { vp: _v, shell: _s, case: _c, ok, ...rest } = r; console.log(ok ? 'ok  ' : 'BAD ', vp, SHELL, k.padEnd(9), JSON.stringify(rest).slice(0, 240)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
