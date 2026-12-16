// Measurement only (no assertion yet): the UPPER-LEFT lit edge, dark vs light (owner 12/15 18:51: the lit edge on the top-LEFT of dark panels does not feel crisp
// like light). Per target, per theme, DPR 1/2/4: top, left and the top-left arc (45 degrees): signed step of the hairline above the face (luminance 0..255), 10-90
// rise and fwhm in device px; and the OUTER GLOW: the peak luminance 1 to 10 css px outside the top-left edge above the ground 26 css px out.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn } from './fixtures.mjs';
import { PNG, profile, edgeStats, halo } from './edgeKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
const PHASE = process.env.EDGE_PHASE || 'after';
const OUT = new URL(`../review-artifacts/dark-topleft/${PHASE}/`, import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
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
      const R = await loc.evaluate((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0);
      const pad = 30, x0 = Math.max(0, b.x - pad), y0 = Math.max(0, b.y - pad);
      const x1 = Math.min(w, b.x + b.width + pad), y1 = Math.min(h, b.y + b.height + pad);
      const buf = await page.screenshot({ clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } });
      const png = PNG.sync.read(buf); const D = (cssX, cssY) => [(cssX - x0) * dpr, (cssY - y0) * dpr];
      const cx = b.x + b.width / 2, cy = b.y + b.height / 2, right = b.x + b.width, bottom = b.y + b.height;
      const inView = (x, y) => x >= x0 + 28 && x <= x1 - 9 && y >= y0 + 28 && y <= y1 - 9;
      const rays = { top: [cx, b.y, 0, -1], left: [b.x, cy, -1, 0], topLeft: [b.x + R - R * Math.SQRT1_2, b.y + R - R * Math.SQRT1_2, -Math.SQRT1_2, -Math.SQRT1_2],
        bottom: [cx, bottom, 0, 1], bottomRight: [right - R + R * Math.SQRT1_2, bottom - R + R * Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2] };
      const e = {};
      for (const [k, [ex, ey, dx, dy]] of Object.entries(rays)) { if (!inView(ex, ey) || (/Left$|Right$/.test(k) && R < 8)) continue; const [ox, oy] = D(ex, ey);
        e[k] = { ...edgeStats(profile(png, ox, oy, dx, dy, dpr), dpr), halo: halo(profile(png, ox, oy, dx, dy, dpr, 26), dpr) }; }
      res[name] = { R, ...e };
      if (R >= 8 && dpr >= 2 && ['plate', 'planTile'].includes(name)) { const sx = Math.max(0, b.x - 12), sy = Math.max(0, b.y - 12);
        fs.writeFileSync(OUT + `${theme}-${w}-x${dpr}-${name}-topleft.png`, await page.screenshot({ clip: { x: sx, y: sy, width: 40, height: 40 } }));
        const by = Math.min(h - 40, bottom - 28); fs.writeFileSync(OUT + `${theme}-${w}-x${dpr}-${name}-bottom.png`, await page.screenshot({ clip: { x: sx, y: by, width: 40, height: 40 } })); }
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

for (const dpr of [1, 2, 4]) {
  test(`top-left lit edge, dark vs light, x${dpr}`, async ({ browser }) => {
    test.setTimeout(240_000);
    const light = await measureTheme(browser, 'light', 1440, 900, dpr), dark = await measureTheme(browser, 'dark', 1440, 900, dpr);
    console.log('TL ' + JSON.stringify({ dpr, light, dark }));
  });
}
