// ─── THE PLAN PAGE'S SUBTITLE SAYS ONE FACT, IN ONE LINE (independent re-score 12/15/2026: "3 lines at 1440, 4 at 390, 5 at 360; the board draws one") ───
// The line under "Your plan" ran the handled count AND the five-part key (blue bar, blue line, amber, grey, green with their notes) as one button:
// 3 lines at 1440, 4 at 390, 5 at 360. The board (YP1, YP1-D) draws "5 of 12 handled" and nothing else. The key now lives in its own element
// (`data-yp-legend`, the same source as the rail's key: planDoors PLAN_STATES, read from statusLegend STATUS); the subtitle button keeps the one fact
// and its "What's counted" door. One clamp rule (neu-sections.css, `--neu-yp-clamp` lines) is the only place the subtitle is ever cut.
// Measures the rendered line count at 1440, 820, 390 and 360 in Brunch, Couples Trip and Wedding, and that the key's words are still on the page.
// Red-proof: REDPROOF_R2_SUB=1 puts the key back inside the subtitle button (in the page, before measuring) and every row below must fail.
import { test, expect } from './fixtures.mjs';
import { EVENTS, VPS, bootPlan, linesOf } from './planR2Fixture.mjs';

for (const [name, ev] of Object.entries(EVENTS)) for (const vp of VPS) {
  test(`the subtitle is one fact on one line (two at most on a phone): ${name}, ${vp.w}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await bootPlan(browser, ev, vp, 'dark');
    if (process.env.REDPROOF_R2_SUB) await page.evaluate(() => { const p = document.querySelector('[data-yp-prog]'), l = document.querySelector('[data-yp-legend]'); if (p && l) p.insertBefore(document.createTextNode(' · ' + l.textContent), p.querySelector('.pp-dot')); });
    const prog = (await page.locator('[data-yp-prog]').textContent()).replace(/\s+/g, ' ');
    const lines = await linesOf(page, '[data-yp-prog]');
    expect(prog, 'the subtitle states the handled count').toMatch(/(All \d+ set|\d+ of \d+ basics set)/);   // changed 1/1/2027: CHECKS-batch9.md decision 4, one count per screen (the plan's parts)
    expect(prog, 'the subtitle is one fact: the key is not in it').not.toMatch(/ = |blue bar|green|amber|grey/);
    expect(lines, `the subtitle runs ${lines} lines: ${prog}`).toBeLessThanOrEqual(vp.w >= 820 ? 1 : 2);
    // nothing is lost: the key is still on the page, in its own element, with every word the tiles use
    const legend = (await page.locator('[data-yp-legend]').textContent()).replace(/\s+/g, ' ');
    for (const w of ['needs you', 'open', 'done']) expect(legend.toLowerCase(), 'the key still says ' + w).toContain(w);
    await ctx.close();
  });
}
