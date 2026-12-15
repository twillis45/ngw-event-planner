// ─── A RAISED TILE HAS A SMOOTH CORNER (?neu=1; owner, 12/15/2026: "raised tiles have a sharp corner highlight everywhere") ───
// The raise recipe draws its 1px rim as an INSET OFFSET shadow (inset 1px 1px 0 white). An offset band is 1px thick on a straight edge
// but 1px * sqrt(2) = 1.41px on the diagonal of a rounded corner, so the white hairline swells at the top-left corner and reads as a
// sharp bright spot. This spec photographs the REAL tiles at deviceScaleFactor 4 and measures that, from pixels (see cornerKit.mjs):
//   corner excess <= 6 (luminance*px: a rim thicker than the straight edge by more than 6/255 of a pixel-width of contrast)
//   kink          <= 6 (largest step of that excess between samples 3 degrees apart along the arc; a guard against an abrupt rim, NOT what
//                      separates before from after: the old swell is smooth, so its kink (<= 5.4) passes; the excess is what was red)
// Light and dark, 1440x900 and 390x844; Plan tiles, the rail's tiles, and every other raised key that carries the shared raise recipe.
// Shots (the corner, 80x80 css at DPR 4) go to review-artifacts/raise-corner/<RC_PHASE>/ (before|after, default after). Numbers: "CORNER {json}".
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn } from './fixtures.mjs';
import { PNG, corner } from './cornerKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
const PHASE = process.env.RC_PHASE || 'after';
const OUT = new URL(`../review-artifacts/raise-corner/${PHASE}/`, import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const TOL = { excess: 6, kink: 6 };
const EV = { id: 'rc-1', name: 'Dana’s send-off', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(5), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(2), budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes' }],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true };
// name, selector (first visible match), needed (a tile this run must find, so the spec cannot pass by measuring nothing)
const TILES = [
  ['planTile', '.yp-row[data-yp-part]:not([data-yp-open]):not([data-yp-sel]), .yp-row[data-yp-section]:not([data-yp-open]):not([data-yp-sel])', 'plan'],
  ['railTile', '.srail-row:has-text("Venue")', 'rail'],
  ['railPlate', '.srail', 'rail'],
  ['key', '.neu-key.neu-rail-zoom', false],
  ['optionRow', '.optrow:not(.on)', false],
  ['screen', '.escreen', false],
  ['cta', '.cta.big', false, 1280],
];

for (const theme of ['light', 'dark']) for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`${theme} ${w}: every raised tile's top-left corner is smooth`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 4, hasTouch: w < 500 });
    const page = await ctx.newPage();
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    const measured = {}; const bad = [];
    const measureAll = async (view) => {
      for (const [name, sel, needed, minW] of TILES) {
        if (minW && w < minW) continue;
        const key = `${view}:${name}`;
        const loc = page.locator(sel).filter({ visible: true }).first();
        if (!(await loc.count())) { if ((needed === 'plan' && view === 'plan') || (needed === 'rail' && w >= 1280 && view === 'next')) bad.push(`${key}: not found`); continue; }
        await loc.scrollIntoViewIfNeeded(); await page.mouse.move(0, 0); await page.waitForTimeout(350);
        const b = await loc.boundingBox(); const R = await loc.evaluate((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius));
        if (!b || !(R > 4)) continue;
        const x0 = Math.max(0, b.x - 24), y0 = Math.max(0, b.y - 24);
        const png = PNG.sync.read(await page.screenshot({ clip: { x: x0, y: y0, width: Math.min(R + 60, 100), height: Math.min(R + 60, 100) }, path: OUT + `${theme}-${w}-${view}-${name}.png` }));
        const m = corner(png, (b.x - x0 + R) * 4, (b.y - y0 + R) * 4, R, 4);
        measured[key] = { R, ...m };
        if (m.excess > TOL.excess || m.kink > TOL.kink) bad.push(`${key}: excess ${m.excess} kink ${m.kink} (at ${m.peakAt} deg)`);
      }
    };
    await measureAll('next');
    // the Plan page: the rail's "Your plan" place on a desktop, the shell's "Your plan" tab on a phone
    if (w >= 1280) await page.locator('.srail-place', { hasText: 'Your plan' }).first().click();
    else await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
    await settled(page); await page.waitForTimeout(500);
    await measureAll('plan');
    console.log('CORNER ' + JSON.stringify({ theme, w, measured }));
    expect(bad, bad.join('\n')).toEqual([]);
    await ctx.close();
  });
}
