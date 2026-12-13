// ─── THE DEPTH LOOK IS ACCESSIBLE, MEASURED (?neu=1; independent reviewer, 12/12/2026) ──────────────────────────────────────
// Each block is a number from a real browser, not a look: the focus ring's contrast against the pixel just outside it (light AND
// dark), a visible ring on the count field and the Day dial's dots, the dial's labels, tab stops and hit areas, the live region,
// auto-repeat, the calm entry's reach at 320x568 and 188x333, the tab stops of a long guest list. Made-up plan only (@example.com).
// Shots are kept in review-shots/a11y-fix/.
import { test, expect, goToStage } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';
import { SHOTS, boot, ringContrast, ratio, rgbOf, PNG } from './a11yKit.mjs';

const SURFACES = [
  ['the lit key', (page) => page.locator('[data-turnout-record]')],
  ['a dock tab', (page) => page.locator('[data-shell-tab]').first()],
  ['Search', (page) => page.locator('[data-phone-search]').first()],
  ['the count field', (page) => page.locator('.neu-af-count')],
  ['a round key', (page) => page.getByRole('button', { name: 'One more' })],
];
const bad = (m) => m.min < 3 || m.painted > 40;
const said = (m) => m.name + ' ' + m.kind + ' ' + m.ring + ' min ' + m.min.toFixed(2) + ' (' + m.vals.map((v) => v.k + ' ' + v.c.toFixed(2)).join(', ') + ') painted-diff ' + m.painted;

for (const theme of ['light', 'dark']) {
  test('every focus ring clears 3:1 against what it sits on, and the count field has one, in ' + theme, async ({ page }) => {
    await boot(page, { theme });
    await expect(page.locator('[data-after-neu]')).toBeVisible();
    const all = [];
    for (const [name, get] of SURFACES) {
      all.push(await ringContrast(page, get(page), name));
      if (name === 'the count field') await page.screenshot({ path: SHOTS + 'focus-count-' + theme + '.png' });
    }
    await page.getByLabel('Number who came').fill('12');
    await page.locator('[data-turnout-record]').click();
    await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.shell-line')).toBeHidden({ timeout: 12_000 });
    for (const [name, loc] of [['a guest token', page.locator('.neu-af-token').first()], ['Mark all', page.locator('[data-thanks-all]')], ['Write the thank-yous', page.locator('[data-thanks-open]')]]) {
      all.push(await ringContrast(page, loc, name));
    }
    await page.screenshot({ path: SHOTS + 'focus-thanks-' + theme + '.png' });
    console.log('FOCUS ' + theme + ': ' + all.map(said).join(' | '));
    expect(all.filter(bad).map(said), 'rings under 3:1 or not painted').toEqual([]);
  });
}

// ─── THE DAY DIAL (reviewer: labels 3.75 dark / 2.95-3.24 light, 17 tab stops, 37px hit areas with two at 5px, no ring) ──────────────
const openDial = async (page, theme, vp = { width: 390, height: 844 }) => {
  await bootDay(page, vp, { theme });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await goToStage(page, 'The Day');
  await expect(page.locator('[data-neu-dial]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);
};

// How far a dot answers a touch along its radial and its tangential line, by hit-testing every pixel (an overlapped neighbour shows as a short reach).
const reaches = (page) => page.evaluate(() => {
  const dial = document.querySelector('.neu-dial'), dr = dial.getBoundingClientRect();
  const cx = dr.left + dr.width / 2, cy = dr.top + dr.height / 2;
  const dots = [...document.querySelectorAll('.neu-dial-dot')];
  const cs = dots.map((d) => { const r = d.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const reach = (d, c, ux, uy) => { let n = 0; for (let s = 1; s <= 40; s++) { const el = document.elementFromPoint(c.x + ux * s, c.y + uy * s); if (el === d) n = s; else break; } return n; };
  return dots.map((d, i) => {
    const c = cs[i]; let rx = c.x - cx, ry = c.y - cy; const rl = Math.hypot(rx, ry) || 1; rx /= rl; ry /= rl;      // outward
    const tx = -ry, ty = rx;                                                                                       // along the ring
    const radial = reach(d, c, rx, ry) + reach(d, c, -rx, -ry) + 1, tang = reach(d, c, tx, ty) + reach(d, c, -tx, -ty) + 1;
    const gap = (j) => (j < 0 || j >= dots.length ? null : Math.hypot(cs[j].x - c.x, cs[j].y - c.y));
    return { i, radial, tang, prev: gap(i - 1), next: gap(i + 1) };
  });
});

for (const theme of ['dark', 'light']) {
  test('the dial’s hour labels clear 4.5:1 on what they sit on, ' + theme, async ({ page }) => {
    await openDial(page, theme);
    const labels = await page.locator('.neu-dial-tick > b').evaluateAll((els) => els.filter((b) => b.textContent.trim()).map((b) => {
      const r = b.getBoundingClientRect(); let op = 1; for (let e = b; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
      return { t: b.textContent, color: getComputedStyle(b).color, op, l: r.left, t0: r.top, w: r.width, h: r.height };
    }));
    expect(labels.length, 'the dial has hour labels').toBeGreaterThan(2);
    const png = PNG.sync.read(await page.screenshot()); const dpr = png.width / 390;
    const at = (x, y) => { const i = (Math.round(y * dpr) * png.width + Math.round(x * dpr)) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };
    const lows = labels.map((b) => {
      const bg = at(b.l + 1, b.t0 + b.h / 2), fg = rgbOf(b.color).map((c, k) => c * b.op + bg[k] * (1 - b.op));
      return { t: b.t, c: ratio(fg, bg) };
    });
    const min = Math.min(...lows.map((x) => x.c));
    console.log('DIAL LABELS ' + theme + ' min ' + min.toFixed(2) + ' of ' + labels.length);
    expect(min, 'lowest hour label contrast').toBeGreaterThanOrEqual(4.5);
  });

  test('the dial is one tab stop, its dots answer a touch for 44px, and the focused dot wears a ring, ' + theme, async ({ page }) => {
    await openDial(page, theme);
    const dots = page.locator('.neu-dial-dot');
    expect(await dots.count()).toBe(17);
    const stops = await dots.evaluateAll((els) => els.filter((e) => e.tabIndex >= 0).length);
    const rs = await reaches(page);
    const radialMin = Math.min(...rs.map((r) => r.radial));
    // across the ring a dot can only have the room its neighbours leave it (half the distance to each, capped at 44)
    const room = (r) => Math.min(44, ((r.prev == null ? 44 : r.prev) + (r.next == null ? 44 : r.next)) / 2);
    const short = rs.filter((r) => r.tang < room(r) - 3);
    console.log('DIAL ' + theme + ' tab stops ' + stops + ', radial reach min ' + radialMin + ', short ' + short.length + ' ' + rs.map((r) => r.radial + 'x' + r.tang + '/' + Math.round(room(r))).join(' '));
    expect(stops, 'tab stops on the dial’s dots').toBe(1);
    expect(radialMin, 'every dot answers a touch 44px along its radius').toBeGreaterThanOrEqual(44);
    expect(short.map((r) => r.i), 'dots whose touch area is cut short of the room they have').toEqual([]);
    const stop = page.locator('.neu-dial-dot[tabindex="0"]');
    const m = await ringContrast(page, stop, 'the dial stop');
    console.log('DIAL RING ' + theme + ' ' + m.ring + ' min ' + m.min.toFixed(2) + ' ' + m.vals.map((v) => v.k + ' ' + v.c.toFixed(2)).join(', '));
    await page.screenshot({ path: SHOTS + 'dial-focus-' + theme + '.png' });
    expect(m.kind, 'the focused dot draws a ring').not.toBe('none');
    expect(m.min, 'ring contrast').toBeGreaterThanOrEqual(3);
    await page.screenshot({ path: SHOTS + 'dial-focus-' + theme + '.png' });
  });
}

test('the dial moves by arrow keys and Enter marks the moment, as a click does', async ({ page }) => {
  await openDial(page, 'dark');
  const stop = page.locator('.neu-dial-dot[tabindex="0"]');
  await stop.focus();
  const idx = () => page.evaluate(() => [...document.querySelectorAll('.neu-dial-dot')].indexOf(document.activeElement));
  const start = await idx();
  await page.keyboard.press('ArrowRight'); expect(await idx()).toBe(start + 1);
  await page.keyboard.press('ArrowRight'); expect(await idx()).toBe(start + 2);
  await page.keyboard.press('ArrowLeft'); expect(await idx()).toBe(start + 1);
  expect(await page.locator('.neu-dial-dot[tabindex="0"]').count(), 'still one stop after moving').toBe(1);
  const before = await page.locator('.neu-dial-t').textContent();
  await page.keyboard.press('Enter');
  await expect(page.locator('.neu-dial-t')).not.toHaveText(before);
  await page.keyboard.press('Tab');   // out of the dial in one Tab, not through the other dots
  expect(await page.evaluate(() => document.activeElement.classList.contains('neu-dial-dot'))).toBe(false);
});
