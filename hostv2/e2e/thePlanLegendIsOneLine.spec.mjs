// ─── THE PLAN PAGE'S KEY IS ONE TIGHT LINE, MADE OF THE STATUS WORDS (independent re-score 12/15/2026: "the legend runs 3 to 5 lines") ───────────────
// The key said every state with its note ("blue line under it = Next, what the plan does next · ... grey = open, still to do"): 3 lines at 1440, 4 at 390,
// 5 at 360. It is now each state's color and its word, nothing else ("blue bar = this one · blue line = Next · amber = needs you · grey = open · green = done"),
// built by planDoors planLegendEntries from the same table as the tiles and the rail's key (statusLegend STATUS). The notes stay on the line's title.
// R3 (re-score 2, 12/15/2026: "computes 11px, builder said 12; two lines at 1180, the spec never tests 1180; the clamp would cut a longer key silently"):
// the line is at least the NOTE size (neuTokens type.note, 12px) computed, one line at 1440, 1180 and 820, two at most at 390 and 360, and the 2-line clamp
// never cuts it (scrollHeight <= clientHeight, scrollWidth <= clientWidth).
// Asserts: one line at 1440, 1180 and 820, two at most at 390 and 360, in Brunch, Couples Trip and Wedding; and the line is the STATUS words in order ("Next ·
// Needs you · Open · Done": the old "blue bar = this one · blue line = Next · amber = ..." was 486px at 12px and two lines in the 338px column at 1180, so the
// colors moved to each word's dot) and each equals the one the rail's key (1440) shows beside the tiles.
// Red-proof: REDPROOF_R2_LEGEND=1 writes the old long key into the element before measuring; the line count and the word rows must fail.
//            REDPROOF_R3_FONT=1 sets the line to 10px; the size row must fail. REDPROOF_R3_LONG=1 writes a key longer than two lines; the cut row must fail.
import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
import { EVENTS, VPS as R2_VPS, bootPlan, linesOf } from './planR2Fixture.mjs';
import { STATUS } from '../src/statusLegend.js';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
// 1180 is the sidebar layout's own width (the plan page sits beside the rail, a column of about 340px): the size the first spec never tested.
const VPS = [R2_VPS[0], { w: 1180, h: 820 }, ...R2_VPS.slice(1)];

for (const [name, ev] of Object.entries(EVENTS)) for (const vp of VPS) {
  test(`the key is one line (two on a phone) and says the tiles' words: ${name}, ${vp.w}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await bootPlan(browser, ev, vp, 'dark');
    if (process.env.REDPROOF_R2_LEGEND) await page.evaluate(() => { document.querySelector('[data-yp-legend]').textContent = 'blue bar = the one you’re looking at · blue line under it = Next, what the plan does next · amber = needs you · grey = open, still to do · green = done'; });
    if (process.env.REDPROOF_R3_FONT) await page.evaluate(() => { document.querySelector('[data-yp-legend]').style.fontSize = '10px'; });
    if (process.env.REDPROOF_R3_LONG) await page.evaluate(() => { const e = document.querySelector('[data-yp-legend]'); e.textContent = 'blue bar = the one you’re looking at · blue line under it = Next, what the plan does next · amber = needs you · grey = open, still to do · green = done · and a long note that the two-line clamp would cut off at a phone width, and the one after it, and the one after that too'; });
    const text = (await page.locator('[data-yp-legend]').textContent()).replace(/\s+/g, ' ').trim();
    const lines = await linesOf(page, '[data-yp-legend]');
    expect(lines, `the key runs ${lines} lines: ${text}`).toBeLessThanOrEqual(vp.w >= 820 ? 1 : 2);
    const m = await page.locator('[data-yp-legend]').evaluate((e) => ({ px: parseFloat(getComputedStyle(e).fontSize), sh: e.scrollHeight, ch: e.clientHeight, sw: e.scrollWidth, cw: e.clientWidth }));
    expect(m.px, `the key's computed size is ${m.px}px; the note size is ${TOK.type.note}px`).toBeGreaterThanOrEqual(TOK.type.note);
    expect(m.sh, `the 2-line clamp cuts the key (scrollHeight ${m.sh} > clientHeight ${m.ch})`).toBeLessThanOrEqual(m.ch);
    expect(m.sw, `the key runs wider than its box (${m.sw} > ${m.cw})`).toBeLessThanOrEqual(m.cw);
    // the key is the STATUS words, each exactly STATUS's own, in the order the tiles' marks are explained (the dots carry the colors: thePlanLegendHasDots.spec.mjs)
    expect(text.split(' · '), 'the key says STATUS words in order').toEqual([STATUS.next.word, STATUS.needs.word, STATUS.open.word, STATUS.done.word]);
    const words = { 'blue line': STATUS.next.word, amber: STATUS.needs.word, grey: STATUS.open.word, green: STATUS.done.word };
    // and the same word the tiles' own key shows (the rail's, where it is up)
    if (vp.w >= 1180) for (const el of await page.locator('[data-plan-legend-state]').all()) {
      const st = await el.getAttribute('data-plan-legend-state'); const w = (await el.textContent()).split(',')[0].trim();
      const col = { now: 'amber', open: 'grey', done: 'green', next: 'blue line' }[st]; if (!col) continue;
      expect(words[col].toLowerCase(), `the key's ${col} word is the rail key's "${w}"`).toBe(w.toLowerCase());
    }
    await ctx.close();
  });
}
