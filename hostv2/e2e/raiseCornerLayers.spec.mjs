// Layer isolation for the raised-tile corner (owner 12/15): the plan tile's computed box-shadow layers, switched off one group at a time by
// element.style (the CSP blocks style tags), measured at DPR 4 on the same corner. Prints "LAYERS {json}".
//   rimExcess  = corner() from cornerKit (rim mass at the worst angle minus the straight edge)
//   haloExcess = outer-light mass over r in [R+.5, R+10] minus the ground at r in [R+16, R+19], worst angle minus the straight edge
import { test, expect } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';
import { PNG, bil, corner } from './cornerKit.mjs';
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
const EV = { id: 'rc-1', name: 'Dana’s send-off', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(5), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  budget: [], timeline: [], guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes' }], venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true };
const halo = (png, cx, cy, R, s) => {
  const at = (deg) => { const t = deg * Math.PI / 180; const f = (r) => bil(png, cx + r * s * Math.cos(t), cy + r * s * Math.sin(t));
    let g = 0, n = 0; for (let r = R + 16; r <= R + 19; r += .25) { g += f(r); n++; } g /= n; let m = 0; for (let r = R + .5; r < R + 10; r += .25) m += (f(r) - g) * .25; return m; };
  const straight = (at(180) + at(270)) / 2; let mx = -1e9; for (let d = 183; d <= 267; d += 3) mx = Math.max(mx, at(d));
  return +(mx - straight).toFixed(1);
};
const split = (s) => { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; };
for (const theme of ['light', 'dark']) test(`layers ${theme}`, async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 4 }); const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.locator('.srail-place', { hasText: 'Your plan' }).first().click(); await settled(page); await page.waitForTimeout(500);
  const tile = page.locator('.yp-row[data-yp-part]:not([data-yp-open]):not([data-yp-sel]), .yp-row[data-yp-section]:not([data-yp-open]):not([data-yp-sel])').filter({ visible: true }).first();
  const full = await tile.evaluate((e) => getComputedStyle(e).boxShadow); const layers = split(full);
  const R = await tile.evaluate((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius));
  const isInset = (l) => /inset/.test(l); const outer = layers.filter((l) => !isInset(l)); const inner = layers.filter(isInset);
  const variants = { all: layers, 'no inset rims': outer, 'outer dark only': outer.slice(0, 1), 'outer light only': outer.slice(1, 2), 'rims only': inner, none: [] };
  const res = {};
  for (const [name, list] of Object.entries(variants)) {
    await tile.evaluate((e, v) => { e.style.setProperty('box-shadow', v || 'none', 'important'); }, list.join(', ')); await page.mouse.move(0, 0); await page.waitForTimeout(250);
    const b = await tile.boundingBox(); const x0 = b.x - 24, y0 = b.y - 24;
    const png = PNG.sync.read(await page.screenshot({ clip: { x: x0, y: y0, width: R + 60, height: R + 60 } }));
    const cx = (24 + R) * 4, cy = (24 + R) * 4;
    res[name] = { rimExcess: corner(png, cx, cy, R, 4).excess, haloExcess: halo(png, cx, cy, R, 4) };
  }
  console.log('LAYERS ' + JSON.stringify({ theme, R, full, res }));
  expect(res['no inset rims'].rimExcess).toBeLessThan(res.all.rimExcess);
  await ctx.close();
});
