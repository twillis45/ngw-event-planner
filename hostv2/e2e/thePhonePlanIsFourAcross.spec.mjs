// ─── THE PHONE'S PLAN TILES ARE FOUR ACROSS, TAPPABLE, AND UNCLIPPED (re-score N2 "3+1 with empty cells; the board draws four across") ──────────────
// Measured on the built grid at 390 and 360 (Brunch, Couples Trip, Wedding): every group fills a row to four tiles before it starts another
// (a group of 11 is 4+4+3, a group of 3 or 4 is one row), every tile is at least 44x44, and no tile's key word is clipped. Four across was already
// what the shared grid rule draws (neu-a2.css `.yp-panel`, one width per size); this pins it so a three-column rule cannot return unseen.
// Red-proof: REDPROOF_R2_GRID=1 sets three columns on every .yp-panel and the four-across rows must fail.
import { test, expect } from './fixtures.mjs';
import { EVENTS, bootPlan } from './planR2Fixture.mjs';

for (const [name, ev] of Object.entries(EVENTS)) for (const vp of [{ w: 390, h: 844 }, { w: 360, h: 780 }]) {
  test(`phone tiles: four across, 44px or more, keys unclipped: ${name}, ${vp.w}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await bootPlan(browser, ev, vp, 'dark');
    if (process.env.REDPROOF_R2_GRID) await page.evaluate(() => { for (const g of document.querySelectorAll('.board[data-shell-view="plan"] .yp-panel')) g.style.setProperty('grid-template-columns', 'repeat(3, 1fr)', 'important'); });
    const groups = await page.evaluate(() => [...document.querySelectorAll('.board[data-shell-view="plan"] [data-yp-group]:not([aria-label="The One-Event Pass"])')].filter((g) => g.getClientRects().length).map((g) => {
      const tiles = [...g.querySelectorAll('.yp-row')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { y: Math.round(r.y), w: r.width, h: r.height, clip: [...e.querySelectorAll('.neu-yp-key')].some((k) => k.scrollWidth > k.clientWidth + 1) }; });
      const ys = [...new Set(tiles.map((t) => t.y))]; return { n: tiles.length, rows: ys.map((y) => tiles.filter((t) => t.y === y).length), minW: Math.min(...tiles.map((t) => t.w)), minH: Math.min(...tiles.map((t) => t.h)), clipped: tiles.some((t) => t.clip) };
    }));
    expect(groups.length, 'the plan has tile groups').toBeGreaterThan(0);
    for (const g of groups) {
      expect(g.rows.slice(0, -1).every((c) => c === 4), `a full row is four across: ${JSON.stringify(g.rows)}`).toBe(true);
      expect(g.rows[g.rows.length - 1], `the last row has what is left, up to four: ${JSON.stringify(g.rows)}`).toBe(g.n - 4 * (g.rows.length - 1));
      expect(g.minW, 'a tile is at least 44 wide').toBeGreaterThanOrEqual(44);
      expect(g.minH, 'a tile is at least 44 tall').toBeGreaterThanOrEqual(44);
      expect(g.clipped, 'no key word is clipped').toBe(false);
    }
    await ctx.close();
  });
}
