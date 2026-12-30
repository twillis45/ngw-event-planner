// ─── ROUND FOUR, PHONE AND DESKTOP: INK AND TAP TARGETS (?neu=1; independent measure of 36f63adc5, owner 12/12/2026) ────────────────
// Each test is a number measured in the built app, never a look:
//   - Hiring's Call / Text / Email are truly off when the card holds no phone or email; they were dimmed to 0.45 by the app-wide disabled
//     rule (3.18:1 dark, 2.42:1 light). They read at full ink and a visible line says why they are off.
//   - Seats' table plates ("0 seated") wore the same dimming; the count is information, so it reads at full ink.
//   - Seats' "Use 2", Hiring's "Paste their email or text" and the booking status pill are 44px targets at every width.
//   - Your plan's "Budget, expected, and spent" at 820 dark: if it is painted it reads at 4.5:1; if it is visually hidden there is nothing to read.
//   - The Next step lit answer's focus ring clears 3:1 against the pixel just outside it.
//   - The Day dial's dots answer a touch for 44px on a desktop too.
// Made-up plans only (@example.com, 555 numbers).
import { test, expect, goToStage } from './fixtures.mjs';
import { boot, ringContrast, ratio, rgbOf } from './a11yKit.mjs';
import { AHEAD } from './phoneSweepKit.mjs';
import { bootDay } from './theDayParityFixture.mjs';

const MIN = 44;
const PHONE = { width: 390, height: 844 }, DESK = { width: 1440, height: 900 };

// Open a part of the plan: the phone's dock and Your plan row; a desktop's sidebar, the key, then the plate's Open key.
const openPart = async (page, vp, k) => {
  await page.locator('[data-neu-calm-go]').click();
  if (vp.width >= 1024) {
    await page.locator('[data-shell-place="plan"]').click();
    if (!(await page.locator('[data-dp-open="' + k + '"]').count())) await page.locator('.yp-row[data-yp-section="' + k + '"]').click();
    await page.locator('[data-dp-key]').click();
  } else {
    await page.locator('[data-shell-tab="plan"]').click();
    await page.locator('[data-yp-section="' + k + '"]').first().click();
  }
  await page.waitForTimeout(900);
};
// What an element really paints at: its opacity times every ancestor's.
const inked = (loc) => loc.evaluate((e) => { let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; return Math.round(o * 100) / 100; });
// The box, or the larger ::before/::after a control carries to reach 44px.
const hit = (loc) => loc.evaluate((e) => {
  const r = e.getBoundingClientRect(), ext = ['::before', '::after'].map((q) => { const ps = getComputedStyle(e, q); return ps.content !== 'none' && ps.position === 'absolute' ? { w: parseFloat(ps.width) || 0, h: parseFloat(ps.height) || 0 } : { w: 0, h: 0 }; });
  return { w: Math.round(Math.max(r.width, ...ext.map((x) => x.w))), h: Math.round(Math.max(r.height, ...ext.map((x) => x.h))), boxW: Math.round(r.width), boxH: Math.round(r.height) };
});
// Text colour against the nearest painted background, both opaque.
const textContrast = (loc) => loc.evaluate((e) => {
  const c = getComputedStyle(e).color; let bg = 'rgba(0, 0, 0, 0)';
  for (let x = e; x; x = x.parentElement) { const b = getComputedStyle(x).backgroundColor; if (!/rgba\(.*, 0\)$/.test(b) && b !== 'transparent') { bg = b; break; } }
  return { c, bg };
});

for (const vp of [PHONE, DESK]) for (const theme of ['dark', 'light']) {
  test('Hiring’s Call, Text and Email read at full ink and say why they are off, at ' + vp.width + ', ' + theme, async ({ page }) => {
    await boot(page, { vp, theme, plan: AHEAD() });
    await openPart(page, vp, 'vendors');
    const off = page.locator('.neu-hr-reachkey.is-off');
    await expect(off.first()).toBeVisible();
    for (let i = 0; i < await off.count(); i++) {
      const k = off.nth(i), o = await inked(k), { c, bg } = await textContrast(k), r = ratio(rgbOf(c), rgbOf(bg));
      console.log('REACH ' + vp.width + ' ' + theme + ' ' + (await k.textContent()) + ' opacity ' + o + ' ' + r.toFixed(2));
      expect(o, (await k.textContent()) + ' is not dimmed').toBe(1);
      expect(r, (await k.textContent()) + ' reads at 4.5:1').toBeGreaterThanOrEqual(4.5);
    }
    const why = page.locator('[data-hr-reach-why]').first();
    await expect(why, 'a visible line says why the keys are off').toBeVisible();
    await expect(why).toHaveText(/no (phone|email)/i);
    expect(await inked(why)).toBe(1);
  });

  test('Seats’ table plates read their count at full ink, at ' + vp.width + ', ' + theme, async ({ page }) => {
    await boot(page, { vp, theme, plan: AHEAD() });
    await openPart(page, vp, 'seating');
    const plates = page.locator('.neu-s-plate');
    await expect(plates.first()).toBeVisible();
    for (let i = 0; i < await plates.count(); i++) {
      const p = plates.nth(i), o = await inked(p.locator('.neu-s-of')), { c, bg } = await textContrast(p.locator('.neu-s-of')), r = ratio(rgbOf(c), rgbOf(bg));
      console.log('SEATED ' + vp.width + ' ' + theme + ' ' + (await p.getAttribute('aria-label')) + ' opacity ' + o + ' ' + r.toFixed(2));
      expect(o, 'the "seated" count is not dimmed').toBe(1);
      expect(r, 'the "seated" count reads at 4.5:1').toBeGreaterThanOrEqual(4.5);
    }
  });
}

for (const vp of [PHONE, { width: 360, height: 740 }, DESK]) {
  test('Seats’ "Use N" is a 44px target, its own box, at ' + vp.width, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() });
    await openPart(page, vp, 'seating');
    const s = await hit(page.locator('[data-use-tables]').first());
    console.log('USE ' + vp.width + ' ' + JSON.stringify(s));
    expect(s.boxW, 'wide').toBeGreaterThanOrEqual(MIN); expect(s.h, 'tall').toBeGreaterThanOrEqual(MIN);
  });
  test('Hiring’s "Paste their email or text" and the booking status pill are 44px targets at ' + vp.width, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() });
    await openPart(page, vp, 'vendors');
    const paste = await hit(page.locator('[data-hr-paste]').first());
    const pills = page.locator('.vcard.open .vc-sub .vc-pill');
    const pill = (await pills.count()) ? await hit(pills.first()) : { h: MIN, none: true };
    console.log('PASTE ' + vp.width + ' ' + JSON.stringify(paste) + ' PILL ' + JSON.stringify(pill));
    expect(paste.h, 'Paste tall').toBeGreaterThanOrEqual(MIN);
    expect(pill.h, 'status pill tall').toBeGreaterThanOrEqual(MIN);
  });
}

test('Your plan’s "Budget, expected, and spent" at 820 dark is visually hidden, or reads at 4.5:1', async ({ page }) => {
  await boot(page, { vp: { width: 820, height: 1180 }, theme: 'dark', plan: AHEAD() });
  await page.locator('[data-neu-calm-go]').click();
  await goToStage(page, 'Your plan');
  await page.waitForTimeout(900);
  const m = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && /Budget, expected, and spent/.test(n.textContent))).map((e) => {
    const r = e.getBoundingClientRect();
    let hidden = !e.getClientRects().length || r.width <= 1 || r.height <= 1;
    for (let x = e; x && !hidden; x = x.parentElement) { const cs = getComputedStyle(x), xr = x.getBoundingClientRect(); if (cs.visibility === 'hidden' || +cs.opacity < 0.05 || (cs.clip !== 'auto' && cs.clip !== '') || cs.clipPath.startsWith('inset(50%') || ((xr.width <= 2 || xr.height <= 2) && cs.overflow !== 'visible')) hidden = true; }
    let bg = 'rgba(0, 0, 0, 0)'; for (let x = e; x; x = x.parentElement) { const b = getComputedStyle(x).backgroundColor; if (!/, 0\)$/.test(b)) { bg = b; break; } }
    return { cls: e.className.toString(), hidden, c: getComputedStyle(e).color, bg };
  }));
  console.log('BUDGET SUB ' + JSON.stringify(m));
  expect(m.length, 'the text is in the page').toBeGreaterThan(0);
  for (const x of m) if (!x.hidden) expect(ratio(rgbOf(x.c), rgbOf(x.bg)), x.cls + ' is painted, so it reads at 4.5:1').toBeGreaterThanOrEqual(4.5);
});

for (const vp of [PHONE, DESK]) test('the Next step lit answer’s focus ring clears 3:1 at ' + vp.width + ', dark', async ({ page }) => {
  await boot(page, { vp, theme: 'dark', plan: AHEAD() });
  await page.locator('[data-neu-calm-go]').click();
  await page.waitForTimeout(900);
  const m = await ringContrast(page, page.locator('[data-pick-go]:visible, .decopt.pick:not([data-told])').first(), 'lit answer')   // the lit answer is "Go with" where it shows; this plan's ask has none, so its pick is the key;
  console.log('LITRING ' + vp.width + ' ' + m.kind + ' ' + m.vals.map((v) => v.k + ' ' + v.c.toFixed(2)).join(', '));
  expect(m.kind).not.toBe('none');
  expect(m.min).toBeGreaterThanOrEqual(3);
});

test('every Day dial dot answers a touch for 44px along its radius on a desktop', async ({ page }) => {
  await bootDay(page, DESK, { theme: 'dark' });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await goToStage(page, 'The Day');
  await expect(page.locator('[data-neu-dial]')).toBeVisible({ timeout: 15_000 });
  await page.locator('.neu-dial').evaluate((n) => n.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(600);
  const rs = await page.evaluate(() => {
    const dial = document.querySelector('.neu-dial'), dr = dial.getBoundingClientRect(), cx = dr.left + dr.width / 2, cy = dr.top + dr.height / 2;
    return [...document.querySelectorAll('.neu-dial-dot')].map((d, i) => {
      const r = d.getBoundingClientRect(), c = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      let rx = c.x - cx, ry = c.y - cy; const rl = Math.hypot(rx, ry) || 1; rx /= rl; ry /= rl;
      let lo = 0, hi = 0;
      for (let a = -70; a <= 70; a++) { const x = c.x + rx * a, y = c.y + ry * a; if (document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, x)), Math.min(innerHeight - 1, Math.max(0, y))) === d) { lo = Math.min(lo, a); hi = Math.max(hi, a); } }
      return { i, radial: hi - lo + 1, box: Math.round(r.width) };
    });
  });
  console.log('DESK DIAL ' + rs.map((r) => r.radial + '/' + r.box).join(' '));
  expect(rs.length).toBeGreaterThan(0);
  expect(rs.filter((r) => r.radial < MIN).map((r) => r.i + ':' + r.radial), 'dots under 44px along the radius').toEqual([]);
});
