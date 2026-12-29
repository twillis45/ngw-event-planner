// ─── THE PLAN PAGE'S KEY WEARS ONE DOT PER WORD (independent re-score 2, 12/15/2026: "the legend key has no swatches: color is named in words only") ───
// The key under "Your plan" is the STATUS words ("Next · Needs you · Open · Done", thePlanLegendIsOneLine.spec.mjs). Each word now wears the SAME mark a tile
// wears for that status (src/neu-dot.css, one recipe, colors from statusLegend STATUS), so a color is not carried by words alone. Measured in a real browser at
// 1440, 1180, 820, 390 and 360, dark and light:
//   1. one dot per STATUS word: the dots' data-yp-legend-dot values are exactly Object.keys(STATUS), each drawn (7px or more, a carved well wearing its state's face: owner 12/29/2026 replaces the dome);
//   2. each dot's computed color is the computed color of the tile's own dot for that status (needs, open, done read from a real tile's ::after; "next" has no
//      tile dot, it is the blue light, so it is read from the status token --neu-dot-now) and is the status token (--neu-dot-<state>) itself;
//   3. the dots do not cost the line budget: one line at 820 and up, two at most on a phone, and the 2-line clamp cuts nothing.
// Red-proof: REDPROOF_R3_DOT=1 removes one dot before measuring; the count row must fail. REDPROOF_R3_DOTCOLOR=1 paints the Done dot grey; the color row must fail.
import { test, expect } from './fixtures.mjs';
import { EVENTS, VPS as R2_VPS, TILE, bootPlan, linesOf } from './planR2Fixture.mjs';
import { STATUS } from '../src/statusLegend.js';

const VPS = [R2_VPS[0], { w: 1180, h: 820 }, ...R2_VPS.slice(1)];
const TOKEN = { needs: '--neu-dot-needs', next: '--neu-dot-now', open: '--neu-dot-open', done: '--neu-dot-done' };
const CELLS = [['Brunch', 'dark'], ['Brunch', 'light'], ['Couples Trip', 'dark']];

for (const [name, theme] of CELLS) for (const vp of VPS) {
  test(`the key has one mark per word, in the tile's color: ${name}, ${vp.w}, ${theme}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await bootPlan(browser, EVENTS[name], vp, theme);
    if (process.env.REDPROOF_R3_DOT) await page.evaluate(() => { document.querySelector('[data-yp-legend] [data-yp-legend-dot="next"]')?.remove(); });
    if (process.env.REDPROOF_R3_DOTCOLOR) await page.evaluate(() => { const d = document.querySelector('[data-yp-legend] [data-yp-legend-dot="done"]'); d.style.setProperty('background-color', 'rgb(128,128,128)', 'important'); });
    const f = await page.evaluate(({ tile, tokens }) => {
      const dots = [...document.querySelectorAll('[data-yp-legend] [data-yp-legend-dot]')].map((d) => { const cs = getComputedStyle(d), r = d.getBoundingClientRect(); return { key: d.getAttribute('data-yp-legend-dot'), bg: cs.backgroundColor, img: cs.backgroundImage, shadow: cs.boxShadow, w: r.width, h: r.height }; });
      const face = {}; for (const [k, v] of Object.entries(tokens)) { const i = document.createElement('i'); i.style.backgroundImage = 'var(' + v + '-face)'; document.body.appendChild(i); face[k] = getComputedStyle(i).backgroundImage; i.remove(); }
      const probe = document.createElement('i'); document.body.appendChild(probe);
      const tok = {}; for (const [k, v] of Object.entries(tokens)) { probe.style.backgroundColor = 'var(' + v + ')'; tok[k] = getComputedStyle(probe).backgroundColor; } probe.remove();
      const tileDot = {};
      for (const t of document.querySelectorAll(tile)) {
        const k = (t.hasAttribute('data-before-day') || t.querySelector('.yp-st.is-now')) ? 'needs' : t.querySelector('.yp-st.is-done') ? 'done' : t.querySelector('.yp-st.is-open') ? 'open' : null;
        if (k && !tileDot[k]) tileDot[k] = getComputedStyle(t, '::after').backgroundColor;
      }
      return { dots, tok, tileDot, face };
    }, { tile: TILE, tokens: TOKEN });
    expect(f.dots.map((d) => d.key).sort(), 'one dot per STATUS word').toEqual(Object.keys(STATUS).filter((k) => k !== 'said').sort());   // said (P0-2 S2) has no screen yet: stage 3 shows it, then this filter goes
    for (const d of f.dots) {
      expect(d.w, `${d.key} dot is drawn`).toBeGreaterThanOrEqual(7);
      expect(d.img, `${d.key} mark wears its state's face`).toBe(f.face[d.key]);
      expect(d.shadow, `${d.key} mark is a carved well`).toMatch(/inset/);
      expect(d.bg, `${d.key} dot is the status token ${TOKEN[d.key]}`).toBe(f.tok[d.key]);
      if (f.tileDot[d.key]) expect(d.bg, `${d.key} dot is the tile's dot color`).toBe(f.tileDot[d.key]);
    }
    expect(Object.keys(f.tileDot).length, 'at least two statuses are compared against a real tile (' + Object.keys(f.tileDot) + ')').toBeGreaterThanOrEqual(2);
    const lines = await linesOf(page, '[data-yp-legend]');
    expect(lines, 'the dots keep the key inside its line budget').toBeLessThanOrEqual(vp.w >= 820 ? 1 : 2);
    const m = await page.locator('[data-yp-legend]').evaluate((e) => ({ sh: e.scrollHeight, ch: e.clientHeight }));
    expect(m.sh, 'the clamp cuts nothing').toBeLessThanOrEqual(m.ch);
    await ctx.close();
  });
}
