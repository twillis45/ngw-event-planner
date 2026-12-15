// ─── SIDE BY SIDE: THE EVENT DAY, BEFORE AND AFTER (owner 12/15/2026 13:17, "make sure we have the side by side in the process") ──────
// A capture tool, not a check: it skips unless CAL_SHOTS=1.   usage (from hostv2/):
//   CAL_SHOTS=1 PWSLOTS=3 PWWORKERS=1 scripts/pwslot.sh npx playwright test e2e/_calendarEventDaySideBySide.spec.mjs --project=desktop --retries=0
// For light and dark at 1440x900 and 390x844 it saves review-artifacts/calendar-legend/sidebyside-<theme>-<size>.png: the Calendar's event day
// with three marks and "+N", with none, and the key's "The day" swatch, each at 4x, BEFORE on the left and AFTER on the right.
// A second group ("board") puts the design canvas's own board render (Xs2NMYKQ9LpKQv4iwF2nUv, project/CL-D.dc.html at 1440 and project/CalMonth.dc.html
// at 390, copied to review-artifacts/calendar-legend/boards/ and rendered statically) next to the built screen: sidebyside-board-<id>-dark-<size>.png.
// The boards are dark only, so there is no light board composite.
// BEFORE is the previous rule set re-applied over the current build (the circle: `border-radius: pill` + an inset 2px ink ring on the cell in
// the wide plate; a 2px steel border on the phone's cell; a round swatch), so both halves are one page, one plan, one clock.
import fs from 'node:fs';
import { test, expect, openSectionByName } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';

test.skip(!process.env.CAL_SHOTS, 'a capture tool: set CAL_SHOTS=1');
test.use({ deviceScaleFactor: 4, bypassCSP: true });   // bypassCSP: the BEFORE half is a style tag the page's CSP would refuse
const OUT = new URL('../review-artifacts/calendar-legend/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });

const VPS = [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844 }];
const base = (extra) => ({
  id: 'e2e-event-sbs', name: 'Event day plan', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: '2026-12-16', startTime: '15:00', startTimeSource: 'host',
  venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'count', guestCount: 30, guestEstimate: 30, guestCountSource: 'host', guests: [], vendors: [], budget: [], ...extra,
});
const six = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'].map((id) => ({ id, week: 'This month', task: 'Step ' + id, done: false, leadDays: 0 }));
const CASES = { marks: { event: base({ timeline: six }), day: '2026-12-16' }, none: { event: base({ date: '2026-12-20', timeline: [] }), day: '2026-12-20' } };

const BEFORE = {
  wide: `[data-neu][data-neu] .neu-cal-plate .cal-cell.has-event{ border-radius:var(--neu-r-pill); box-shadow:inset 0 0 0 2px var(--neu-c-ink2); }
         .cal-cell.has-event::after{ display:none; } [data-neu] .cal-key-day{ border:0; border-radius:999px; width:16px; height:16px; box-shadow:inset 0 0 0 2px var(--neu-c-ink2); }`,
  phone: `.cal-cell.has-event{ border-width:2px; border-color:var(--steel, #4a6b7c); } .cal-cell.has-event::after{ display:none; }
         [data-neu] .cal-key-day{ border:0; border-radius:999px; width:16px; height:16px; box-shadow:inset 0 0 0 2px var(--neu-c-ink2); }`,
};

const grab = async (page, sel, pad = 8) => {
  const r = await page.locator(sel).first().boundingBox();
  return (await page.screenshot({ clip: { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.width + pad * 2, height: r.height + pad * 2 } })).toString('base64');
};
// each capture gets its own context: init scripts and stored events from an earlier boot would otherwise leak into the next one
const fresh = async (browser, testInfo, vp) => (await browser.newContext({ baseURL: testInfo.project.use.baseURL, deviceScaleFactor: 4, bypassCSP: true, viewport: { width: vp.width, height: vp.height } })).newPage();
const shoot = async (page0, vp, theme, c, browser, testInfo) => {
  const page = await fresh(browser, testInfo, vp);
  await bootDay(page, vp, { at: '2026-12-15T10:00:00', event: c.event, theme });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  if (vp.width >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click(); else await openSectionByName(page, 'Calendar');
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
  if (vp.width < 1024) await page.locator('[data-cal-grid]').click();
  await expect(page.locator('[data-cal-month]')).toBeVisible();
  await page.waitForTimeout(400);
  const cell = `.cal-cell[data-date="${c.day}"]:not(.is-out)`, key = '[data-key-kind="day"] [data-key-swatch]';
  await page.locator(key).scrollIntoViewIfNeeded(); await page.locator(cell).scrollIntoViewIfNeeded();
  const after = { cell: await grab(page, cell), key: await grab(page, key, 6) };
  const style = await page.addStyleTag({ content: vp.width >= 1024 ? BEFORE.wide : BEFORE.phone });
  await page.waitForTimeout(150);
  const before = { cell: await grab(page, cell), key: await grab(page, key, 6) };
  await page.context().close();
  return { before, after };
};

for (const theme of ['light', 'dark']) for (const vp of VPS) {
  test(`side by side ${theme} ${vp.name}`, async ({ page, browser }, testInfo) => {
    const marks = await shoot(page, vp, theme, CASES.marks, browser, testInfo);
    const none = await shoot(page, vp, theme, CASES.none, browser, testInfo);
    const bg = theme === 'dark' ? '#1E2024' : '#E6E9ED', ink = theme === 'dark' ? '#E8EAED' : '#16181C';
    const row = (label, a, b) => `<tr><th>${label}</th><td><img src="data:image/png;base64,${a}"></td><td><img src="data:image/png;base64,${b}"></td></tr>`;
    const html = `<body style="margin:0;background:${bg};color:${ink};font:600 22px system-ui"><table style="border-collapse:collapse;margin:24px">
      <tr><th></th><th style="padding:8px 24px">BEFORE</th><th style="padding:8px 24px">AFTER</th></tr>
      ${row('3 marks + N', marks.before.cell, marks.after.cell)}${row('no marks', none.before.cell, none.after.cell)}${row('key: The day', marks.before.key, marks.after.key)}</table>
      <style>td,th{padding:10px 24px;text-align:center} th{font-weight:700} img{display:block;margin:auto}</style></body>`;
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 1200 }, deviceScaleFactor: 1 });
    const p2 = await ctx.newPage(); await p2.setContent(html);
    await p2.locator('table').screenshot({ path: `${OUT}sidebyside-${theme}-${vp.name}.png` });
    await ctx.close();
  });
}

// ── BOARD | BUILT (owner 12/15/2026 13:21: the canvas board next to the built screen) ─────────────────────────────────────────────────
const BOARDS = new URL('../review-artifacts/calendar-legend/boards/', import.meta.url).pathname;
const grabEl = async (loc, pad = 8, maxW = 9999) => {
  const r = await loc.boundingBox(); r.width = Math.min(r.width, maxW); const page = loc.page();
  return (await page.screenshot({ clip: { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.width + pad * 2, height: r.height + pad * 2 } })).toString('base64');
};
const compose = async (browser, out, cols, rows) => {
  const html = `<body style="margin:0;background:#0C0C0C;color:#E8EAED;font:600 22px system-ui"><table style="border-collapse:collapse;margin:24px">
    <tr><th></th>${cols.map((c) => `<th style="padding:8px 24px">${c}</th>`).join('')}</tr>
    ${rows.map(([label, ...imgs]) => `<tr><th>${label}</th>${imgs.map((i) => i ? `<td><img src="data:image/png;base64,${i}"></td>` : '<td style="font-weight:400;color:#9AA0A8">(the board draws none)</td>').join('')}</tr>`).join('')}</table>
    <style>td,th{padding:10px 24px;text-align:center;vertical-align:middle} th{font-weight:700} img{display:block;margin:auto}</style></body>`;
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 });
  const p2 = await ctx.newPage(); await p2.setContent(html); await p2.locator('table').screenshot({ path: out }); await ctx.close();
};
test('side by side BOARD | BUILT, dark 1440 (CL-D)', async ({ page, browser }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('file://' + BOARDS + 'CL-D.dc.html'); await page.waitForTimeout(500);
  const day = page.locator('span').filter({ hasText: /^12the day$/ }).last();
  const board = { day: await grabEl(day), legend: await grabEl(page.locator('span', { hasText: 'A dot is a step due that day' }).last(), 6, 620) };
  const marks = await shoot(page, VPS[0], 'dark', CASES.marks, browser, testInfo);
  const none = await shoot(page, VPS[0], 'dark', CASES.none, browser, testInfo);
  await compose(browser, `${OUT}sidebyside-board-CL-D-dark-1440.png`, ['BOARD (CL-D)', 'BUILT'], [
    ['event day, 3 marks + N', board.day, marks.after.cell], ['event day, no marks', board.day, none.after.cell], ['legend', board.legend, marks.after.key]]);
});
test('side by side BOARD | BUILT, dark 390 (CalMonth)', async ({ page, browser }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('file://' + BOARDS + 'CalMonth.dc.html'); await page.waitForTimeout(500);
  const dotted = page.locator('button[aria-label^="August"]').filter({ has: page.locator('span[style*="background"]') }).first();
  const plain = page.locator('button[aria-label="August 11"]');
  const board = { dotted: await grabEl(dotted), plain: await grabEl(plain) };
  const marks = await shoot(page, VPS[1], 'dark', CASES.marks, browser, testInfo);
  const none = await shoot(page, VPS[1], 'dark', CASES.none, browser, testInfo);
  await compose(browser, `${OUT}sidebyside-board-CalMonth-dark-390.png`, ['BOARD (CalMonth, August)', 'BUILT'], [
    ['event day, 3 marks + N', board.dotted, marks.after.cell], ['event day, no marks', board.plain, none.after.cell]]);
});
