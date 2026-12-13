// ─── EVERY DIAL DOT ANSWERS A TOUCH FOR 44px (?neu=1; reviewer 12/12/2026, fix 2, defect 6) ──────────────────────────────────────────
// The dots are 4 to 12px beads; a touch near one must land on it, for 44px along the dial's radius and, across the ring, for the room its
// neighbours leave it (half the distance to each, never over 44), with no dot's area overlapping another's. Measured by hit-testing a grid
// of pixels around every bead (elementFromPoint), at 390, 320 and 195 wide. Made-up plan only.
import { test, expect, goToStage } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';

const measure = (page) => page.evaluate(() => {
  const dial = document.querySelector('.neu-dial'), dr = dial.getBoundingClientRect();
  const cx = dr.left + dr.width / 2, cy = dr.top + dr.height / 2;
  const dots = [...document.querySelectorAll('.neu-dial-dot')];
  const cs = dots.map((d) => { const r = d.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  return dots.map((d, i) => {
    const c = cs[i]; let rx = c.x - cx, ry = c.y - cy; const rl = Math.hypot(rx, ry) || 1; rx /= rl; ry /= rl; const tx = -ry, ty = rx;
    let rMin = 0, rMax = 0, tMin = 0, tMax = 0, n = 0;
    for (let a = -70; a <= 70; a++) for (let b = -30; b <= 30; b++) {
      const x = c.x + rx * a + tx * b, y = c.y + ry * a + ty * b;
      // a touch cannot land past the screen's edge: a point beyond it counts as the nearest point on the screen
      if (document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, x)), Math.min(innerHeight - 1, Math.max(0, y))) !== d) continue;
      n++; rMin = Math.min(rMin, a); rMax = Math.max(rMax, a); tMin = Math.min(tMin, b); tMax = Math.max(tMax, b);
    }
    const gap = (j) => (j < 0 || j >= dots.length ? null : Math.hypot(cs[j].x - c.x, cs[j].y - c.y));
    return { i, radial: rMax - rMin + 1, tang: tMax - tMin + 1, n, prev: gap(i - 1), next: gap(i + 1) };
  });
});

for (const vp of [{ width: 390, height: 844 }, { width: 320, height: 568 }, { width: 195, height: 422 }]) {
  test('every dial dot answers a touch for 44px along its radius and the room it has across, at ' + vp.width, async ({ page }) => {
    await bootDay(page, vp, { theme: 'dark' });
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await goToStage(page, 'The Day');
    await expect(page.locator('[data-neu-dial]')).toBeVisible({ timeout: 15_000 });
    await page.locator('.neu-dial').evaluate((n) => n.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(600);
    console.log('DIAL box ' + JSON.stringify(await page.locator('.neu-dial').boundingBox()) + ' viewport ' + vp.width + 'x' + vp.height);
    const rs = await measure(page);
    const room = (r) => Math.min(44, ((r.prev == null ? 44 : r.prev) + (r.next == null ? 44 : r.next)) / 2);
    const lowR = rs.filter((r) => r.radial < 44), lowT = rs.filter((r) => r.tang < room(r) - 3);
    console.log('REACH ' + vp.width + ' ' + rs.map((r) => r.radial + 'x' + r.tang + '/' + Math.round(room(r))).join(' '));
    expect(lowR.map((r) => r.i + ':' + r.radial), 'dots under 44px along the radius').toEqual([]);
    expect(lowT.map((r) => r.i + ':' + r.tang + '<' + Math.round(room(r))), 'dots cut short across the ring').toEqual([]);
  });
}
