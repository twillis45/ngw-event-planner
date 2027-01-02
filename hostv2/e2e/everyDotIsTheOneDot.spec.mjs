// ─── EVERY STATUS DOT, ON EVERY SURFACE, IS THE ONE DOT (?neu=1; owner 12/15/2026 19:37: "some amber dots don't match across app. make sure we are tokenizing and dots are consistent.") ───
// Loops over e2e/dotSurfaces.mjs SURFACES at 1440 and 390, light and dark. A status dot is any small round filled box (<= 16px) whose fill is within 14 delta E of a
// status token (done, needs-you amber, now blue). Each must (1) fill with that token, within delta E 1 (OKLab x100), and (2) wear the one recipe: its
// background-image + box-shadow, colors stripped, equal the --neu-dot-<state>-face (or the plain floor) / --neu-dot-<state>-shadow structure (same face, floor edge, inner shade and lip).
// The amber fill #F0A12E and ring #B06400 are owner-ruled: the reference IS the token, so nothing here can move them. Rows are logged as DOT lines.
import { test, expect } from './fixtures.mjs';
import { VPS, EVENT, open, toPlan } from './dotDomeFixture.mjs';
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

// NEXT STEP (owner 1/1/2027: "approve the inlaid lighter-blue dots"): the runway's Today and The day marks, the "slid" line and the key's dot are
// the one dot too, and the key's dot is still. The plan is a few days further out than EVENT, so the runway draws its track.
const NEXT = { ...EVENT, id: 'e2e-dot-next', date: '2026-12-24', timeline: [
  { id: 'n1', week: 'This month', task: 'Lock the menu', done: false, leadDays: 14 }, { id: 'n2', week: 'This month', task: 'Order the wine', done: false, leadDays: 13 },
  { id: 'n3', week: 'This month', task: 'Chill the drinks', done: false, leadDays: 1 }] };
for (const theme of ['light', 'dark']) for (const vp of VPS) {
  test(`${theme} ${vp.name}: Next step's dots are the one dot, and still`, async ({ page }) => {
    await open(page, vp, theme, NEXT);
    // the runway is drawn on the phone only: beside the sidebar (1440) Next step shows the key, not the runway
    const runway = vp.name === 'P';
    if (runway) await expect(page.locator('[data-plan-runway]').first()).toBeVisible();
    else await expect(page.locator('[data-plan-runway]')).toHaveCount(0);
    const dots = await page.evaluate(collectDots, PLAIN_LIGHTS);
    for (const d of dots) console.log('DOT', theme, vp.name, 'next', d.state, d.sel, 'dE', d.dE.toFixed(2), d.structural ? 'recipe' : 'OFF-RECIPE', 'size', d.size);
    for (const [what, re] of [...(runway ? [['Today', /pulse-mk/], ['the slid line', /pulse-line.*::before/], ['The day', /pulse-day/]] : []), ['the key', /cta.*::before|primary.*::before/]]) {
      expect(dots.filter((d) => re.test(d.sel)).length, `${what} dot is on Next step`).toBeGreaterThan(0);
    }
    expect(dots.filter((d) => d.dE > DELTA_E || !d.structural).map((d) => `${d.state} ${d.sel} dE ${d.dE.toFixed(2)}`)).toEqual([]);
    if (runway) {
      // The mark is taller than the line's words: it must not make the line taller, or the Plan parts strip goes under the tab bar at 360x760.
      // Read in several typefaces: the words' own height is the machine's font, and the GitHub runner's was short enough for the dot to show (12.09 against 12).
      const lines = await page.evaluate(() => { const line = document.querySelector('.pulse-rw:has(.pulse-mk.is-late) > .pulse-line'), late = [...line.parentElement.querySelectorAll('.pulse-mk.is-late')];
        const h = () => line.getBoundingClientRect().height;
        return ['', 'Arial', 'serif', 'monospace'].map((font) => { line.style.fontFamily = font; const withDot = h(); late.forEach((m) => m.classList.remove('is-late')); const without = h(); late.forEach((m) => m.classList.add('is-late')); return { font, withDot, without }; }); });
      console.log('SLIDLINE', theme, JSON.stringify(lines));
      for (const l of lines) expect.soft(l.withDot, `the slid line is no taller for its dot (${l.font || 'the page font'})`).toBe(l.without);
    }
    const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.pseudoElement === '::before' && a.effect.target.matches('.cta, .primary')).length);
    expect(moving, 'the key dot does not pulse').toBe(0);
  });
}
