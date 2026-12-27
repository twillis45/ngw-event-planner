// ─── THE BUDGET LINE'S LABEL NEVER TOUCHES THE LEGEND (?neu=1; canvas MN-D, MN-IL, MN7; re-score 12/15/2026, M1) ──────
// The line's own label hangs in the gutter beside the well, turned to read down. The legend stands beside it. The re-score
// found their boxes meeting at 1440, 1180, 820 and 390. This MEASURES it: the label's box and the column beside it (the legend, or the
// way-back keys over budget) keep 8px of air at the four sizes, both themes, under budget and over budget.
import fs from 'node:fs';
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const base = { id: 'e2e-mlc', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', venueRoom: '', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };
const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const SCEN = { under: { ...base, totalBudget: 2000, vendors: V }, over: { ...base, totalBudget: 600, vendors: V }, near: { ...base, totalBudget: 1000, vendors: V } };
const SIZES = [[1440, 900], [1180, 820], [820, 1180], [390, 844]];

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const CLEAR_WIDE = TOK.space.gapTight;   // the one gutter token: 8px of air between the turned label and the column beside it
for (const [w, h] of SIZES) for (const theme of ['dark', 'light']) for (const [kind, plan] of Object.entries(SCEN)) {
  // On the phone the board's own gaps (moneyGraph: 18 beside the legend, 16 beside the way-back keys) leave a 16px label no room for 8px of air; there the label must at least not meet the column (clear >= 0). 8px at 390 is an OPEN conflict between MN7's gap and the label (recorded in docs/audits/2026-12-15_MONEY_R2.md).
  test(`label clears the legend at ${w} ${theme} ${kind}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await bootNeu(page, plan, { section: 'Your money', query: '&neu=1&theme=' + theme });
    await page.locator('[data-money-card]').last().scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    // a phone draws no turned label beside the well: the headline and the legend say the figure (owner 12/26/2026 under budget, 12/27/2026 MONEY4 review item C over it)
    if (w <= TOK.breakpoint.phoneMax) { await expect(page.locator('[data-money-linelbl]')).toBeHidden(); return; }
    const m = await page.evaluate(() => {
      const box = (r) => ({ l: r.left, r: r.right, t: r.top, b: r.bottom });
      const vis = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').pop();
      const lbl = vis('[data-money-linelbl]');
      const leg = vis('[data-money-leg]');
      const ways = vis('[data-money-wayscol]');
      const els = [['legend', leg], ['ways', ways]].filter(([, e]) => e);
      return { lbl: lbl && box(lbl.getBoundingClientRect()), boxes: els.map(([n, e]) => [n, box(e.getBoundingClientRect())]), vw: innerWidth };
    });
    expect(m.lbl, 'the budget label is on the page').toBeTruthy();
    const CLEAR = w > TOK.breakpoint.phoneMax ? CLEAR_WIDE : 0;
    // the label and what stands beside it share some height; the empty space between them must be at least the gutter token
    const tight = m.boxes.filter(([, b]) => b.t < m.lbl.b && m.lbl.t < b.b).map(([n, b]) => [n, Math.round((b.l >= m.lbl.r ? b.l - m.lbl.r : m.lbl.l >= b.r ? m.lbl.l - b.r : -1) * 10) / 10]).filter(([, g]) => g < CLEAR);
    expect(tight, `label ${JSON.stringify(m.lbl)}: [name, clear px] under ${CLEAR}px, or meeting`).toEqual([]);
  });
}
