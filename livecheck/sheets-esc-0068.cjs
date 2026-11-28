// Every Guests-kit sheet, in hostv2 ?guests=kit and hostv4: Escape and the phone/browser Back should close only that sheet and leave you on Guests.
//   node livecheck/sheets-esc-0068.cjs <outdir>
// Signed out; seeded E2E_TEST_ plan in this browser only; writes aborted; nothing typed or sent.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-sheets'); fs.mkdirSync(OUT, { recursive: true });
const T = '2026-11-20T15:00:00.000Z';
const ev = { id: 'E2E_TEST_sh', name: 'E2E_TEST_ Dinner', type: 'Dinner Party', date: '2026-12-19', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150', guestMode: 'list', guestCount: 3, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-09', invitesSentAt: T, vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ada Pine', email: 'ada.pine@example.com', rsvp: 'Yes', invitedAt: T }, { id: 'g2', name: 'Bo Reed', email: 'bo.reed@example.com', rsvp: 'pending', invitedAt: T }, { id: 'g3', name: 'Cy Lark', phone: '(202) 555-0102', rsvp: 'pending', invitedAt: T }] };
const SHEETS = {
  more: async (p) => { await p.locator('.gk button, button').filter({ hasText: /^⋯$/ }).first().click(); },
  add: async (p) => { await p.locator('.gk button, button').filter({ hasText: /^＋$/ }).first().click(); },
  import: async (p) => { await p.locator('.gk button, button').filter({ hasText: /^⋯$/ }).first().click(); await p.waitForTimeout(400); await p.locator('button').filter({ hasText: /^Import a list$/ }).first().click(); },
  nudge: async (p) => { await p.locator('button').filter({ hasText: /^Nudge the \d+|^Nudge the one/ }).first().click(); },
  guest: async (p) => { const r = p.locator('[data-guest="g2"]'); if (!(await r.isVisible().catch(() => false))) { const g = p.locator('button[data-group]', { hasText: /No reply/ }); if (await g.count()) { await g.first().click(); await p.waitForTimeout(400); } } await r.first().click(); },
};
(async () => { const b = await chromium.launch(); const res = [];
  for (const shell of ['hostv2', 'hostv4']) for (const [w, h] of [[390, 844], [1194, 834]]) for (const [name, openIt] of Object.entries(SHEETS)) for (const how of ['Escape', 'Back']) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, timezoneId: 'America/New_York' }); await c.route('**/*', (rt) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(rt.request().method()) ? rt.abort() : rt.continue());
    const p = await c.newPage(); p.setDefaultTimeout(7000); const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + shell + '/?noanalytics=1'; const out = { shell, vp: w + 'x' + h, sheet: name, how };
    try {
      await p.goto(U); await p.evaluate((e) => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }, ev);
      await p.goto(U + (shell === 'hostv2' ? '&elegant=1&guests=kit' : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      if (shell === 'hostv4') { const tab = p.getByRole('tab', { name: 'Your plan' }); if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click(); else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); } await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); } await p.waitForTimeout(300); await p.locator('[data-plan-row="guests"]').first().click(); }
      else if (await p.locator('.srail-row', { hasText: /Guests/ }).count()) await p.locator('.srail-row', { hasText: /Guests/ }).first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); }
      await p.waitForTimeout(1300);
      const state = () => p.evaluate(() => { const v = [...document.querySelectorAll('[data-view]')].map((e) => e.getAttribute('data-view')); const sheets = [...document.querySelectorAll('.gk-sheet, [role=dialog]')].filter((e) => e.getBoundingClientRect().width > 0 && !/Your plan|Places/.test(e.getAttribute('aria-label') || '')).map((e) => e.getAttribute('aria-label') || (e.innerText || '').split('\n')[0]); const detail = !!document.querySelector('[data-detail] input[aria-label="Name"]'); return { view: v[v.length - 1] || null, sheets, detail }; });
      const base = await state(); await openIt(p); await p.waitForTimeout(800); const opened = await state();
      if (how === 'Escape') await p.keyboard.press('Escape'); else await p.goBack({ waitUntil: 'commit' }).catch(() => {});
      await p.waitForTimeout(900); const after = await state();
      out.opened = JSON.stringify(opened.sheets) !== JSON.stringify(base.sheets) || opened.detail !== base.detail;
      out.closedSheet = JSON.stringify(after.sheets) === JSON.stringify(base.sheets) && (!opened.detail || !after.detail || w >= 1024);
      out.onGuests = after.view === 'guests'; out.after = after; out.ok = out.opened && out.closedSheet && out.onGuests;
    } catch (e) { out.error = String(e.message).split('\n')[0].slice(0, 120); out.ok = false; }
    res.push(out); console.log(out.ok ? 'ok  ' : 'BAD ', shell, out.vp, name.padEnd(6), how.padEnd(6), out.error || (out.opened ? '' : 'did not open ') + JSON.stringify(out.after)); await c.close(); }
  await b.close(); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); })();
