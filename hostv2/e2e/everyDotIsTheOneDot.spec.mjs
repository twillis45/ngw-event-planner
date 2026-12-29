// ─── EVERY STATUS DOT, ON EVERY SURFACE, IS THE ONE DOT (?neu=1; owner 12/15/2026 19:37: "some amber dots don't match across app. make sure we are tokenizing and dots are consistent.") ───
// Loops over e2e/dotSurfaces.mjs SURFACES at 1440 and 390, light and dark. A status dot is any small round filled box (<= 16px) whose fill is within 14 delta E of a
// status token (done, needs-you amber, now blue). Each must (1) fill with that token, within delta E 1 (OKLab x100), and (2) wear the one recipe: its
// background-image + box-shadow, colors stripped, equal the --neu-dot-<state>-face (or the plain floor) / --neu-dot-<state>-shadow structure (same face, floor edge, inner shade and lip).
// The amber fill #F0A12E and ring #B06400 are owner-ruled: the reference IS the token, so nothing here can move them. Rows are logged as DOT lines.
import { test, expect } from './fixtures.mjs';
import { VPS, open, toPlan } from './dotDomeFixture.mjs';
import { visitDoors, DELTA_E, collectDots, PLAIN_LIGHTS } from './dotSurfaces.mjs';

for (const theme of ['light', 'dark']) for (const vp of VPS) {
  test(`${theme} ${vp.name}: every status dot is the one dot`, async ({ page }) => {
    test.setTimeout(540000);
    await open(page, vp, theme); await toPlan(page, vp);
    const bad = []; let seen = 0;
    const scan = async (sc) => {
      const dots = await page.evaluate(collectDots, PLAIN_LIGHTS);
      for (const d of dots) {
        seen++; const off = d.dE > DELTA_E, flat = !d.structural;
        if (d.state !== 'needs' && d.bare && !d.plainLight) bad.push(`${sc} ${d.state} ${d.sel} no glyph`);
        console.log('DOT', theme, vp.name, sc, d.state, d.sel, 'dE', d.dE.toFixed(2), d.structural ? 'recipe' : 'OFF-RECIPE', 'size', d.size);
        if (off || flat) bad.push(`${sc} ${d.state} ${d.sel} dE ${d.dE.toFixed(2)}${flat ? ' off-recipe' : ''}`);
      }
    };
    await scan('plan');
    const doorsSeen = await visitDoors(page, vp, toPlan, scan);
    console.log('DOTSURFACES', theme, vp.name, JSON.stringify(doorsSeen));
    expect(seen, 'dots were found: nothing below is vacuous').toBeGreaterThan(5);
    expect([...new Set(bad)], 'status dots off the one dot (fill delta E > 1, or not the recipe)').toEqual([]);
  });
}
