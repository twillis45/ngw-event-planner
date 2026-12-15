// ─── THE EDGES OF A DARK PANEL ARE AS CRISP AS THE LIGHT ONE (?neu=1; owner, 12/15/2026: "some edges of dark theme panels dont feel crispy like the
// light theme. particularly the light edge, top right") ───────────────────────────────────────────────────────────────────────────────────────────
// Measured from PAINTED pixels (edgeKit.mjs), at device scale 1, 2 and 4, 1440x900 and 390x844, for the plates, tiles and keys that carry the shared raise
// recipe. For each edge (top, right, top-right corner, left, bottom) the profile of luminance perpendicular to the edge gives
//   contrast: the hairline's step against the surface (0..255)     rise: device px from 10% to 90% of that step     fwhm: device px at half height
// ASSERTED (per size and scale, per target, dark against light, both in this one test):
//   1. the dark LEFT and TOP hairlines rise no slower than the light ones + RISE_TOL device px, and are no wider than light + FWHM_TOL device px;
//   2. the dark TOP and LEFT hairline contrast is at least DARK_FLOOR (the light theme's white rim steps 22 to 25; the board's dark rim steps 66);
//   3. the dark TOP-RIGHT corner of a raised tile carries a hairline of at least TR_FLOOR where the light theme does (a lit edge there at all).
//   4. the dark RIGHT and TOP-RIGHT hairline reads within SIDE (1.5x) of the light one (owner 12/15 15:26, independent scorer: dark right 1.11:1 vs light 3.36:1):
//      dark contrast >= light contrast / SIDE for plates, rails and tiles. (Measured before the fix: dark right 14 to 16 against light 82 to 107.)
// Numbers: "EDGE {json}" (the whole table) ; shots (the top-right corner, 40x40 css) go to review-artifacts/dark-edges/<EDGE_PHASE>/ (before|after).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn } from './fixtures.mjs';
import { PNG, profile, edgeStats } from './edgeKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
const PHASE = process.env.EDGE_PHASE || 'after';
const OUT = new URL(`../review-artifacts/dark-edges/${PHASE}/`, import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const RISE_TOL = 0.5, FWHM_TOL = 1, DARK_FLOOR = 20, TR_FLOOR = 6, SIDE = 1.5;
const EV = { id: 'de-1', name: 'Dana’s send-off', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(5), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(2), budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes' }],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true };
const YP = '.yp-row[data-yp-part]:not([data-yp-open]):not([data-yp-sel]), .yp-row[data-yp-section]:not([data-yp-open]):not([data-yp-sel])';
const TARGETS = [
  ['plate', '.escreen', 'next'], ['railPlate', '.srail', 'next'], ['railTile', '.srail-row:has-text("Venue")', 'next'], ['key', '.neu-key.neu-rail-zoom', 'next'],
  ['optionRow', '.optrow:not(.on)', 'next'], ['planTile', YP, 'plan'], ['detailPlate', '.neu-dp-plate', 'open'],
];

const measureTheme = async (browser, theme, w, h, dpr) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: w < 500 });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  const res = {};
  const measureView = async (view) => {
    for (const [name, sel, v] of TARGETS) {
      if (v !== view) continue;
      const loc = page.locator(sel).filter({ visible: true }).first();
      if (!(await loc.count())) continue;
      await loc.scrollIntoViewIfNeeded(); await page.mouse.move(0, 0); await page.waitForTimeout(300);
      const b = await loc.boundingBox(); if (!b) continue;
      const R = await loc.evaluate((e) => parseFloat(getComputedStyle(e).borderTopRightRadius) || 0);
      const pad = 14, x0 = Math.max(0, b.x - pad), y0 = Math.max(0, b.y - pad);
      const x1 = Math.min(w, b.x + b.width + pad), y1 = Math.min(h, b.y + b.height + pad);
      const buf = await page.screenshot({ clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } });
      const png = PNG.sync.read(buf); const D = (cssX, cssY) => [(cssX - x0) * dpr, (cssY - y0) * dpr];
      const cx = b.x + b.width / 2, cy = b.y + b.height / 2, right = b.x + b.width, bottom = b.y + b.height;
      const inView = (x, y) => x >= x0 + 9 && x <= x1 - 9 && y >= y0 + 9 && y <= y1 - 9;
      const rays = { top: [cx, b.y, 0, -1], bottom: [cx, bottom, 0, 1], left: [b.x, cy, -1, 0], right: [right, cy, 1, 0],
        topRight: [right - R + R * Math.SQRT1_2, b.y + R - R * Math.SQRT1_2, Math.SQRT1_2, -Math.SQRT1_2] };
      const e = {};
      for (const [k, [ex, ey, dx, dy]] of Object.entries(rays)) { if (!inView(ex, ey) || (k === 'topRight' && R < 8)) continue; const [ox, oy] = D(ex, ey); e[k] = edgeStats(profile(png, ox, oy, dx, dy, dpr), dpr); }
      res[name] = { R, ...e };
      if (R >= 8 && inView(right - R, b.y + R)) { const [sx, sy] = [Math.max(0, right - 28), Math.max(0, b.y - 12)];
        fs.writeFileSync(OUT + `${theme}-${w}-x${dpr}-${name}-topright.png`, await page.screenshot({ clip: { x: sx, y: sy, width: Math.min(40, w - sx), height: 40 } })); }
    }
  };
  await measureView('next');
  if (w >= 1280) await page.locator('.srail-place', { hasText: 'Your plan' }).first().click(); else await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  await settled(page); await page.waitForTimeout(500);
  await measureView('plan');
  if (w >= 1280) { await page.locator(YP).filter({ visible: true }).first().click().catch(() => {}); await settled(page); await page.waitForTimeout(600); await measureView('open'); }
  await ctx.close();
  return res;
};

for (const [w, h] of [[1440, 900], [390, 844]]) for (const dpr of [1, 2, 4]) {
  test(`dark edges are as crisp as light at ${w} x${dpr}`, async ({ browser }) => {
    test.setTimeout(240_000);
    const light = await measureTheme(browser, 'light', w, h, dpr), dark = await measureTheme(browser, 'dark', w, h, dpr);
    console.log('EDGE ' + JSON.stringify({ w, dpr, light, dark }));
    const bad = [];
    for (const [name, d] of Object.entries(dark)) {
      const l = light[name]; if (!l) continue;
      for (const k of ['top', 'left']) {
        if (!d[k] || !l[k] || l[k].contrast < 6) continue; // the light theme draws no hairline here either (not a raised edge in view)
        if (d[k].contrast < DARK_FLOOR) bad.push(`${name} ${k}: dark hairline contrast ${d[k].contrast} < ${DARK_FLOOR}`);
        if (l[k].rise != null && d[k].rise != null && d[k].rise > l[k].rise + RISE_TOL) bad.push(`${name} ${k}: dark rise ${d[k].rise} > light ${l[k].rise} + ${RISE_TOL}`);
        if (l[k].fwhm != null && d[k].fwhm != null && d[k].fwhm > l[k].fwhm + FWHM_TOL) bad.push(`${name} ${k}: dark fwhm ${d[k].fwhm} > light ${l[k].fwhm} + ${FWHM_TOL}`);
      }
      // right: within SIDE of light. top-right arc: within SIDE of light, but never asked to beat the dark plate's OWN top hairline (the plate's lit edge is the dim edgeHi by design: 30)
      for (const k of ['right', 'topRight']) { const floor = k === 'right' || !d.top ? l[k]?.contrast / SIDE : Math.min(l[k]?.contrast / SIDE, d.top.contrast);
        if (l[k] && d[k] && l[k].contrast >= 40 && d[k].contrast < floor) bad.push(`${name} ${k}: dark hairline contrast ${d[k].contrast} < ${+floor.toFixed(1)} (light ${l[k].contrast} / ${SIDE}${k === 'topRight' ? ', capped at the dark top hairline' : ''})`); }
      if (l.topRight && d.topRight && l.topRight.contrast >= TR_FLOOR && d.topRight.contrast < TR_FLOOR) bad.push(`${name} topRight: dark has no hairline (${d.topRight.contrast}) where light has ${l.topRight.contrast}`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });
}
