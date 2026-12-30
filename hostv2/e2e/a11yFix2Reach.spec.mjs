// ─── EVERY DIAL DOT ANSWERS A TOUCH FOR 44px (?neu=1; reviewer 12/12/2026, fix 2, defect 6) ──────────────────────────────────────────
// The dots are 4 to 12px beads; a touch near one must land on it, for 44px along the dial's radius and, across the ring, for the room its
// neighbours leave it (half the distance to each, never over 44), with no dot's area overlapping another's. Measured by hit-testing a grid
// of pixels around every bead (elementFromPoint), at 390, 320, 240 and 195 wide. Made-up plan only.
import { test, expect, goToStage } from './fixtures.mjs';
import { readFileSync } from 'node:fs';
import { bootDay, TODAY, ROS } from './theDayParityFixture.mjs';
const TOK = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));

// Every hour label's glyphs, and every bead's box, against the plate as drawn and the screen. The labels hang off the dial into the plate's own
// padding at every width (390 too, the approved dial); what may not happen is one running past the plate's edge or the screen's. Offenders only.
const outside = (page) => page.evaluate(() => {
  const dial = document.querySelector('.neu-dial');
  // beside the sidebar the first column's plate is its own box behind the column; else the plate is the scroller around the dial
  let plate = document.querySelector('[data-neu-day-preview] > .neu-day-plate');
  if (!plate || !plate.getClientRects().length) { plate = dial.parentElement; while (plate && !/(auto|scroll|hidden)/.test(getComputedStyle(plate).overflowX)) plate = plate.parentElement; }
  const pb = plate ? plate.getBoundingClientRect() : { left: 0, right: innerWidth };
  const lo = Math.max(0, pb.left), hi = Math.min(innerWidth, pb.right);
  const g2 = document.createElement('canvas').getContext('2d');
  const ink = (b) => { const r = document.createRange(); r.selectNodeContents(b); const g = r.getBoundingClientRect(), cs = getComputedStyle(b);
    g2.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; g2.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; const m = g2.measureText(b.textContent);
    const base = g.top + (g.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    return { left: g.left - m.actualBoundingBoxLeft, right: g.left + m.actualBoundingBoxRight, top: base - m.actualBoundingBoxAscent, bottom: base + m.actualBoundingBoxDescent }; };
  const labels = [...dial.querySelectorAll('.neu-dial-tick > b')].filter((b) => b.textContent).map((b) => { const g = ink(b); return { t: b.textContent, l: g.left, r: g.right, w: g.right - g.left }; });
  const dots = [...dial.querySelectorAll('.neu-dial-dot')].map((d, i) => { const g = d.getBoundingClientRect(); return { t: 'dot ' + i, l: g.left, r: g.right, w: 0 }; });
  const inset = plate ? [getComputedStyle(plate).paddingLeft, getComputedStyle(plate).paddingRight].map(parseFloat) : [];
  // and no hour number is printed over the words or keys under the dial
  const under = [...document.querySelectorAll('.neu-dial-turn > *')].filter((e) => e.getClientRects().length).map((e) => { if (e.tagName === 'BUTTON') return e.getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); });
  const over = [...dial.querySelectorAll('.neu-dial-tick > b')].filter((b) => { const r = document.createRange(); r.selectNodeContents(b); const g = r.getBoundingClientRect(); return b.textContent && under.some((u) => g.left < u.right - 0.5 && g.right > u.left + 0.5 && g.top < u.bottom - 0.5 && g.bottom > u.top + 0.5); }).map((b) => b.textContent);
  // and no number touches the rim: its ink clears the dial's circle
  const dr = dial.getBoundingClientRect(), cx = dr.left + dr.width / 2, cy = dr.top + dr.height / 2;
  const rim = [...dial.querySelectorAll('.neu-dial-tick > b')].filter((b) => b.textContent).map((b) => { const g = ink(b);
    return { t: b.textContent, gap: Math.hypot(Math.max(g.left - cx, 0, cx - g.right), Math.max(g.top - cy, 0, cy - g.bottom)) - dr.width / 2 }; }).filter((x) => x.gap < 0).map((x) => x.t + ' ' + x.gap.toFixed(1));
  return { rim, size: Math.round(dr.width), over, inset, n: labels.length, lo: Math.round(lo), hi: Math.round(hi), // past an edge is a fault only where there is room to stand clear of the rim: the gap from rim to edge on that side holds the number (a bead
    // needs the dial itself on the plate). Where there is none the number stays where it was (the dial hanging out of a narrow column).
    bad: [...labels, ...dots].filter((x) => { const dr = dial.getBoundingClientRect(); return (x.l < lo - 0.5 && dr.left - lo >= (x.w && x.w + 1)) || (x.r > hi + 0.5 && hi - dr.right >= (x.w && x.w + 1)); }).map((x) => x.t + ' ' + Math.round(x.l) + '..' + Math.round(x.r)) };
});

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

for (const vp of [{ width: 390, height: 844 }, { width: 320, height: 568 }, { width: 240, height: 520 }, { width: 195, height: 422 }]) {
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

// THE HOUR LABELS STAY ON THE PLATE, at every turn of the ring (owner 12/27/2026: "12p" was cut at the left at 195). The ring turns, so each
// moment's turn is read in turn (a tap on the face moves on one). The preview day and the live day, whose ring sits still on the moment that is on.
// Each size with the dial's own width on the preview and the live day: the numbers are never made room for by shrinking the dial (owner
// 12/27/2026). A CENSUS; it changes only when the dial's size is changed on purpose. Preview sizes: measured on c735bb971. Live sizes: the owner's
// middle dial (approved 12/30/2026; 1024 is the 12/26 stage's dialMid in its column). 0 = no dial is drawn (a small phone on its side).
const LABEL_SIZES = [[1440, 900, 300, 380], [1180, 820, 300, 330], [1024, 768, 300, 303], [932, 430, 300, 150], [844, 390, 300, 150], [820, 1180, 300, 360],
  [812, 375, 300, 150], [740, 360, 300, 0], [667, 375, 300, 0], [600, 960, 300, 224], [568, 320, 300, 0], [390, 844, 300, 224], [360, 780, 281, 180],
  [320, 568, 250, 148], [280, 653, 218, 218], [240, 520, 187, 187], [195, 422, 152, 152]];
for (const vp of LABEL_SIZES.map(([width, height, preview, live]) => ({ width, height, preview, live }))) {
  for (const [day, at] of [['preview', '2026-12-01T10:00:00'], ['live', TODAY + 'T15:41:00']]) {
    test('every dial hour label stays inside the plate at every turn, ' + day + ' day, at ' + vp.width, async ({ page }) => {
      test.setTimeout(120_000);
      await bootDay(page, vp, { theme: 'dark', at });
      const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
      await goToStage(page, 'The Day');
      await expect(page.locator('[data-neu-dial]')).toBeVisible({ timeout: 15_000 });
      if (!vp[day]) {   // no face, no bead, no hour number is drawn; the moment's name and its turn keys are
        await expect(page.locator('.neu-dial')).toBeHidden();
        expect(await page.locator('.neu-dial *').evaluateAll((els) => els.filter((e) => e.getClientRects().length).length), 'nothing of the dial is drawn').toBe(0);
        await expect(page.locator('[data-neu-dial-name]')).toBeVisible();
        for (const name of ['Earlier', 'Later']) await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
        return;
      }
      await page.locator('.neu-dial').evaluate((n) => n.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(600);
      const bad = [];
      // zoomed to 240px and under the plate runs to the screen's edges, and its words and keys keep the column margin inside it (owner 12/27/2026)
      if (vp.width <= 240) expect((await outside(page)).inset, 'the plate’s own side padding').toEqual([TOK.space.gapWays, TOK.space.gapWays]);
      for (let k = 0; k < ROS.length; k++) {
        const m = await outside(page);
        expect(m.n, 'premise: the dial draws hour labels').toBeGreaterThan(1);
        expect(m.size, 'the dial keeps its size').toBe(vp[day]);
        if (m.rim.length) bad.push('turn ' + k + ' on the rim: ' + m.rim.join(', '));
        if (m.over.length) bad.push('turn ' + k + ' printed over the row under the dial: ' + m.over.join(', '));
        if (m.bad.length) bad.push('turn ' + k + ' [' + m.lo + '..' + m.hi + '] ' + m.bad.join(', '));
        await page.locator('.neu-dial-well').click();
        await page.waitForTimeout(450);
      }
      expect(bad, 'hour labels or beads past the plate’s or the screen’s edge, on the rim, or over the row under the dial').toEqual([]);
    });
  }
}
