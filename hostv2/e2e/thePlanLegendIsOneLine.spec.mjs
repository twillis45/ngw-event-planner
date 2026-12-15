// ─── THE PLAN PAGE'S KEY IS ONE TIGHT LINE, MADE OF THE STATUS WORDS (independent re-score 12/15/2026: "the legend runs 3 to 5 lines") ───────────────
// The key said every state with its note ("blue line under it = Next, what the plan does next · ... grey = open, still to do"): 3 lines at 1440, 4 at 390,
// 5 at 360. It is now each state's color and its word, nothing else ("blue bar = this one · blue line = Next · amber = needs you · grey = open · green = done"),
// built by planDoors planLegendLine from the same table as the tiles and the rail's key (statusLegend STATUS). The notes stay on the line's title.
// Asserts: one line at 1440 and 820, two at most at 390 and 360, in Brunch, Couples Trip and Wedding; and every status word in the line equals the one
// STATUS names and the one the rail's key (1440) shows beside the tiles.
// Red-proof: REDPROOF_R2_LEGEND=1 writes the old long key into the element before measuring; the line count and the word rows must fail.
import { test, expect } from './fixtures.mjs';
import { EVENTS, VPS, bootPlan, linesOf } from './planR2Fixture.mjs';
import { STATUS } from '../src/statusLegend.js';

for (const [name, ev] of Object.entries(EVENTS)) for (const vp of VPS) {
  test(`the key is one line (two on a phone) and says the tiles' words: ${name}, ${vp.w}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await bootPlan(browser, ev, vp, 'dark');
    if (process.env.REDPROOF_R2_LEGEND) await page.evaluate(() => { document.querySelector('[data-yp-legend]').textContent = 'blue bar = the one you’re looking at · blue line under it = Next, what the plan does next · amber = needs you · grey = open, still to do · green = done'; });
    const text = (await page.locator('[data-yp-legend]').textContent()).replace(/\s+/g, ' ').trim();
    const lines = await linesOf(page, '[data-yp-legend]');
    expect(lines, `the key runs ${lines} lines: ${text}`).toBeLessThanOrEqual(vp.w >= 820 ? 1 : 2);
    const words = Object.fromEntries(text.split(' · ').map((e) => { const [color, ...w] = e.split(' = '); return [color.trim(), w.join(' = ').trim()]; }));
    // each status word in the key is STATUS's own, exactly (the first letter follows the key's sentence case)
    expect(words[STATUS.needs.color], 'amber says STATUS needs').toBe(STATUS.needs.word.toLowerCase());
    expect(words[STATUS.open.color], 'grey says STATUS open').toBe(STATUS.open.word.toLowerCase());
    expect(words[STATUS.done.color], 'green says STATUS done').toBe(STATUS.done.word.toLowerCase());
    expect(Object.values(words), 'blue says STATUS next').toContain(STATUS.next.word);
    // and the same word the tiles' own key shows (the rail's, where it is up)
    if (vp.w >= 1180) for (const el of await page.locator('[data-plan-legend-state]').all()) {
      const st = await el.getAttribute('data-plan-legend-state'); const w = (await el.textContent()).split(',')[0].trim();
      const col = { now: 'amber', open: 'grey', done: 'green', next: 'blue line' }[st]; if (!col) continue;
      expect(words[col].toLowerCase(), `the key's ${col} word is the rail key's "${w}"`).toBe(w.toLowerCase());
    }
    await ctx.close();
  });
}
