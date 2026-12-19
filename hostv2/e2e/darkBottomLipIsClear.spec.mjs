// ─── THE BOTTOM LIP OF A DARK TILE IS A VISIBLE SHADE LINE (?neu=1) ───────────────────────────────────────────────────────────────────────────────
// REWRITTEN 12/19/2026: owner 12/19 chose the shade-line lip (candidate six: rim.dark.bottom = shDeep), which REVERSES 12/15 18:53's lit lip
// ("bottom lip of tiles is faded out" -> a lit `edgeHi` line). The 12/15 gate demanded a lit-style hairline (|step| >= 25, rise within 1.0 device px
// of light's 0.8). The shade-line lip cannot meet that and was not meant to, so this gate says what the 12/19 look must satisfy instead; it is
// NOT a loosening to make a red go green. Painted pixels (edgeKit.mjs), 1440x900, DPR 1/2/4, per target (plate, railTile, planTile, key, optionRow):
//   1. the lip is a SHADE line, and visible: the dark bottom hairline is DARKER than the face by at least LIP_FLOOR (12) luminance steps
//      (step <= -12). 12/19 build measured -14.9 to -16.9; the pre-change lit lip measured +27.9 to +30.3, so the sign is what tells the looks apart.
//   2. it stays a line, not a smear: its 10 to 90 rise is at most RISE_CSS_CEIL (3.0) CSS px (x DPR device px), and the hairline must be found
//      (rise not null). 12/19 build measured 2.1 to 2.85 CSS px (a shade line on the outer shadow is softer than a lit hairline: pre-change 0.6).
//      The ceiling is a guard against a wide gradient, not a claim that the lip is as sharp as light's (0.8 device px).
// Numbers: "TL {json}" (whole table); bottom crops go to review-artifacts/dark-topleft/<EDGE_PHASE>/.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn } from './fixtures.mjs';
import { PNG, profile, edgeStats, halo } from './edgeKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
const PHASE = process.env.EDGE_PHASE || 'after';
const OUT = new URL(`../review-artifacts/dark-topleft/${PHASE}/`, import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const RISE_CSS_CEIL = 3.0; // CSS px, so the cap scales with DPR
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

const LIP_FLOOR = 12; // luminance steps below the face (12/15 asked +25 of a lit line; the 12/19 shade line measures about -15.5)
for (const dpr of [1, 2, 4]) {
  test(`the dark bottom lip is a visible shade line, x${dpr} (owner 12/19)`, async ({ browser }) => {
    test.setTimeout(240_000);
    const light = await measureTheme(browser, 'light', 1440, 900, dpr), dark = await measureTheme(browser, 'dark', 1440, 900, dpr);
    console.log('TL ' + JSON.stringify({ dpr, light, dark }));
    const bad = [];
    for (const name of ['plate', 'railTile', 'planTile', 'key', 'optionRow']) { const d = dark[name]?.bottom, l = light[name]?.bottom; if (!d || !l) continue;
      if (!(d.step <= -LIP_FLOOR)) bad.push(`${name}: dark bottom lip step ${d.step} (want a shade line, <= -${LIP_FLOOR} off the face; owner 12/19 chose it, reverses 12/15's lit lip)`);
      if (d.rise == null || d.rise > RISE_CSS_CEIL * dpr) bad.push(`${name}: dark bottom rise ${d.rise} device px > ${RISE_CSS_CEIL} CSS px x${dpr}`); }
    expect(bad, bad.join('\n')).toEqual([]);
  });
}
