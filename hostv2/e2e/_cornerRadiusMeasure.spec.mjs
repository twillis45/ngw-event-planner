// ─── DID THE PANEL CORNERS GET MORE ROUND? (owner 12/15/2026) A measurement tool, not a gate: it skips unless CR_PHASE or CR_REPORT is set. ───
// For raised panels and tiles it records, per element x theme x viewport x DPR, on ONE build per run:
//   (a) the COMPUTED border-radius of the four corners (and of ::after for the event day's outline),
//   (b) at DPR 4 the PAINTED silhouette of the top-right and bottom-right corners, from a 48x48 css px crop: the rim ridge (the 1px hairline) is
//       found along rays from the nominal arc center, then three radii are read from the ridge alone (the computed radius only places the rays):
//         rFit  = circle fit (free center) to the ridge points between 10 and 80 degrees
//         r45   = the ridge's inset on the 45 degree diagonal from the corner point, as a radius: inset / (sqrt(2) - 1)
//         rDep  = from the distance along each straight edge, measured from the corner point, at which the ridge departs the straight edge by
//                 more than 0.25 css px (one device px at DPR 4): d = R - sqrt(0.5 R - 0.0625), solved for R
//   (c) the rim contrast along the top-right arc at 0 (straight right edge), 22, 45, 67 and 90 (straight top edge) degrees: the ridge's gray
//       delta from the tile's own fill (0..255 luminance) and the WCAG ratio of the ridge color against that fill.
// The ridge is the sample with the largest |luminance - fill| between R-3.5 and R+0.2 from the center; under 3 levels it counts as "no ridge".
// usage (from hostv2/, one build per run, dist is whatever hostv2/dist serves):
//   CR_PHASE=before CR_OUT=<abs dir> PWSLOTS=1 PWWORKERS=1 scripts/pwslot.sh npx playwright test e2e/_cornerRadiusMeasure.spec.mjs --project=desktop --retries=0
//   CR_REPORT=1     CR_OUT=<abs dir> ...  (reads <dir>/data/*.json from both phases, writes table.md and the BEFORE | AFTER composites)
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { test, expect } from '@playwright/test';
import { settled, dateIn, openSectionByName } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';

const PHASE = process.env.CR_PHASE, REPORT = process.env.CR_REPORT;
test.skip(!PHASE && !REPORT, 'a measurement tool: set CR_PHASE=before|after or CR_REPORT=1');
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
const OUT = process.env.CR_OUT || new URL('../review-artifacts/corner-radius/', import.meta.url).pathname;
const DATA = path.join(OUT, 'data'), CROPS = path.join(OUT, 'crops');
for (const d of [DATA, CROPS]) fs.mkdirSync(d, { recursive: true });

// ── pixel math ──────────────────────────────────────────────────────────────────────────────────────────────────
const rgbAt = (png, x, y) => { const X = Math.min(png.width - 1, Math.max(0, x)), Y = Math.min(png.height - 1, Math.max(0, y)), i = (Y * png.width + X) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };
const bilRgb = (png, x, y) => {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const a = rgbAt(png, x0, y0), b = rgbAt(png, x0 + 1, y0), c = rgbAt(png, x0, y0 + 1), d = rgbAt(png, x0 + 1, y0 + 1);
  return a.map((_, k) => a[k] * (1 - fx) * (1 - fy) + b[k] * fx * (1 - fy) + c[k] * (1 - fx) * fy + d[k] * fx * fy);
};
const Y = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const relL = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const wcag = (a, b) => { const [p, q] = [relL(a), relL(b)].sort((m, n) => n - m); return (p + 0.05) / (q + 0.05); };
const r2 = (v) => (v == null || Number.isNaN(v) ? null : +v.toFixed(2));

// Crop geometry: a 48x48 css crop. TR: the corner point sits at (36, 12) css; BR: at (36, 36). S = device scale.
const S = 4, CROP = 48;
const CORNER_PT = { TR: [36, 12], BR: [36, 36] };

// ridge along one ray. corner = TR (rays go right then up) or BR (right then down). phi in degrees from the right-pointing edge.
const ridgeOnRay = (png, corner, R, phi) => {
  const [cpx, cpy] = CORNER_PT[corner]; const cx = cpx - R, cy = corner === 'TR' ? cpy + R : cpy - R;   // center, css
  const t = (phi * Math.PI) / 180, ux = Math.cos(t), uy = corner === 'TR' ? -Math.sin(t) : Math.sin(t);
  const at = (r) => bilRgb(png, (cx + r * ux) * S, (cy + r * uy) * S);
  let base = [0, 0, 0], n = 0; for (let r = Math.max(1, R - 9); r <= Math.max(2, R - 5); r += 0.25) { const c = at(r); base = base.map((v, k) => v + c[k]); n++; } base = base.map((v) => v / n);
  const Lb = Y(base); let best = -1, bi = 0; const prof = [];
  for (let r = R - 3.5; r <= R + 0.2; r += 0.05) { const d = Math.abs(Y(at(r)) - Lb); prof.push([r, d]); if (d > best) { best = d; bi = prof.length - 1; } }
  const rb = prof[bi][0]; let rr = rb;   // parabolic refinement on the three neighbors
  if (bi > 0 && bi < prof.length - 1) { const a = prof[bi - 1][1], b = prof[bi][1], c = prof[bi + 1][1], den = a - 2 * b + c; if (den < 0) rr = rb + (0.05 * 0.5 * (a - c)) / den; }
  const rc = at(rr), signed = Y(rc) - Lb, edge = bi === 0 || bi === prof.length - 1;
  return { phi, r: rr, x: cx + rr * ux, y: cy + rr * uy, signed, ratio: wcag(rc, base), ridge: best >= 3 && !edge, edge };
};
const fitCircle = (pts) => {   // Kasa algebraic fit
  const n = pts.length; if (n < 5) return null;
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sz = 0, sxz = 0, syz = 0;
  for (const [x, y] of pts) { const z = x * x + y * y; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sz += z; sxz += x * z; syz += y * z; }
  const M = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]], v = [sxz, syz, sz];
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(M); if (!D) return null;
  const col = (k) => M.map((row, i) => row.map((val, j) => (j === k ? v[i] : val)));
  const A = det(col(0)) / D, B = det(col(1)) / D, C = det(col(2)) / D;
  const cx = A / 2, cy = B / 2; return { cx, cy, r: Math.sqrt(C + cx * cx + cy * cy) };
};
// straight-edge departure: scan from the far straight part toward the corner; the first sample whose ridge is > 0.25 css px off the straight value.
const departure = (png, corner, R, edge) => {
  const [cpx, cpy] = CORNER_PT[corner]; const sgn = corner === 'TR' ? 1 : -1;   // inward direction along y
  const ridgeAt = (k) => {   // k = css distance from the corner point along the edge
    if (edge === 'top') {   // the horizontal edge: columns, ridge row; the edge is y = cpy (TR top) or y = cpy (BR bottom)
      const x = cpx - k; const col = (y) => bilRgb(png, x * S, y * S);
      let base = [0, 0, 0], n = 0; for (let d = 5; d <= 9; d += 0.25) { const c = col(cpy + sgn * d); base = base.map((v, j) => v + c[j]); n++; } const Lb = Y(base.map((v) => v / n));
      let best = -1, by = cpy; for (let d = -0.5; d <= 4; d += 0.05) { const e = Math.abs(Y(col(cpy + sgn * d)) - Lb); if (e > best) { best = e; by = cpy + sgn * d; } }
      return { pos: sgn * (by - cpy), strong: best >= 3 };
    }
    const y = cpy + sgn * k; const row = (x) => bilRgb(png, x * S, y * S);   // the vertical edge: rows, ridge column; the edge is x = cpx
    let base = [0, 0, 0], n = 0; for (let d = 5; d <= 9; d += 0.25) { const c = row(cpx - d); base = base.map((v, j) => v + c[j]); n++; } const Lb = Y(base.map((v) => v / n));
    let best = -1, bx = cpx; for (let d = -0.5; d <= 4; d += 0.05) { const e = Math.abs(Y(row(cpx - d)) - Lb); if (e > best) { best = e; bx = cpx - d; } }
    return { pos: cpx - bx, strong: best >= 3 };
  };
  const far = Math.min(R + 12, 34); const ref = []; for (let k = far - 3; k <= far; k += 0.5) { const q = ridgeAt(k); if (q.strong) ref.push(q.pos); }
  if (ref.length < 3) return null; ref.sort((a, b) => a - b); const y0 = ref[Math.floor(ref.length / 2)];
  for (let k = far - 3; k >= 0.5; k -= 0.25) { const q = ridgeAt(k); if (!q.strong) return { dist: null, note: 'ridge lost at ' + k }; if (q.pos - y0 > 0.25) return { dist: k, ridgePx: y0 }; }
  return { dist: 0, ridgePx: y0 };
};
const radiusFromDeparture = (d) => { if (d == null) return null; let lo = 1, hi = 80; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; (m - Math.sqrt(0.5 * m - 0.0625) > d) ? (hi = m) : (lo = m); } return (lo + hi) / 2; };

const paint = (png, corner, R) => {
  const rays = []; for (let phi = 0; phi <= 90; phi += 1) rays.push(ridgeOnRay(png, corner, R, phi));
  const good = rays.filter((r) => r.ridge && r.phi >= 10 && r.phi <= 80);
  const fit = fitCircle(good.map((r) => [r.x, r.y])); const [cpx, cpy] = CORNER_PT[corner];
  const r45 = rays[45]; const inset = r45.ridge ? Math.hypot(r45.x - cpx, r45.y - cpy) : null;
  const dTop = departure(png, corner, R, 'top'), dRight = departure(png, corner, R, 'right');
  const arc = {}; for (const a of [0, 22, 45, 67, 90]) { const r = rays[a]; arc[a] = { gray: r2(r.signed), ratio: r2(r.ratio), ridge: r.ridge }; }
  return { ridgePoints: good.length, rFit: r2(fit && fit.r), r45: r2(inset == null ? null : inset / (Math.SQRT2 - 1)), insetPx: r2(inset),
    depTop: r2(dTop && dTop.dist), depRight: r2(dRight && dRight.dist), rDepTop: r2(radiusFromDeparture(dTop && dTop.dist)), rDepRight: r2(radiusFromDeparture(dRight && dRight.dist)), arc };
};

// ── the page ─────────────────────────────────────────────────────────────────────────────────────────────────────
const EV = { id: 'cr-1', name: 'Dana’s send-off', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(5), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(2), budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes' }],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true };
const PLAN_ROW = '.yp-row[data-yp-part]:not([data-yp-open]):not([data-yp-sel]), .yp-row[data-yp-section]:not([data-yp-open]):not([data-yp-sel])';
const RADII = (e, pseudo) => { const c = getComputedStyle(e, pseudo || null); return [c.borderTopLeftRadius, c.borderTopRightRadius, c.borderBottomLeftRadius, c.borderBottomRightRadius].map(parseFloat); };

const measureEl = async (page, name, loc, dpr, theme, w, results, opts = {}) => {
  if (!(await loc.count())) { results.push({ name, found: false }); return; }
  await loc.scrollIntoViewIfNeeded(); await page.mouse.move(0, 0); await page.waitForTimeout(350);
  const b = await loc.boundingBox(); const radii = await loc.evaluate(RADII); const after = opts.pseudo ? await loc.evaluate(RADII, opts.pseudo) : null;
  const rec = { name, found: true, w: Math.round(b.width), h: Math.round(b.height), radii, ...(after ? { afterRadii: after } : {}) };
  const R = Math.max(...radii);
  if (dpr === 4 && R > 4) {
    rec.R = R;
    for (const corner of ['TR', 'BR']) {
      const x0 = b.x + b.width - CORNER_PT[corner][0], y0 = corner === 'TR' ? b.y - CORNER_PT[corner][1] : b.y + b.height - CORNER_PT[corner][1];
      const file = path.join(CROPS, `${PHASE}-${theme}-${w}-${name}-${corner}.png`);
      const png = PNG.sync.read(await page.screenshot({ clip: { x: x0, y: y0, width: CROP, height: CROP }, path: file }));
      rec[corner] = paint(png, corner, R);
    }
  }
  results.push(rec);
};

for (const theme of ['light', 'dark']) for (const [w, h] of [[1440, 900], [390, 844]]) for (const dpr of [1, 4]) {
  test(`${PHASE || 'report'} ${theme} ${w} dpr${dpr}: panels`, async ({ browser }) => {
    test.skip(!PHASE);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: w < 500 });
    const page = await ctx.newPage(); const results = [];
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    const vis = (sel) => page.locator(sel).filter({ visible: true }).first();
    // the build's identity, read from the page: the fan exists only after the raised-corner fix
    const rim = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--neu-c-rim-raise').trim());
    // Next step: the rail's tile, the rail's plate, a key
    await measureEl(page, 'railTile', vis('.srail-row:has-text("Venue")'), dpr, theme, w, results);
    await measureEl(page, 'railPlate', vis('.srail'), dpr, theme, w, results);
    await measureEl(page, 'key', vis('.neu-key.neu-rail-zoom, .neu-key'), dpr, theme, w, results);
    // Your plan
    if (w >= 1280) await page.locator('.srail-place', { hasText: 'Your plan' }).first().click();
    else await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
    await settled(page); await page.waitForTimeout(500);
    await measureEl(page, 'planTile', vis(PLAN_ROW), dpr, theme, w, results);
    // the big plate: open a door, then the door plate
    const door = vis(PLAN_ROW); if (await door.count()) { await door.scrollIntoViewIfNeeded(); await door.click(); await page.waitForTimeout(600); }
    await measureEl(page, 'bigPlate', vis('[data-dp-plate]'), dpr, theme, w, results);
    await ctx.close();
    fs.writeFileSync(path.join(DATA, `${PHASE}-panels-${theme}-${w}-dpr${dpr}.json`), JSON.stringify({ phase: PHASE, theme, w, dpr, rim, results }, null, 1));
    console.log('PANELS ' + JSON.stringify({ theme, w, dpr, rimFan: rim.split('inset').length - 1, results: results.map((r) => ({ n: r.name, f: r.found, radii: r.radii, R: r.R })) }));
    expect(results.length).toBeGreaterThan(0);
  });

  test(`${PHASE || 'report'} ${theme} ${w} dpr${dpr}: calendar day`, async ({ browser }, testInfo) => {
    test.skip(!PHASE);
    const six = ['f1', 'f2', 'f3'].map((id) => ({ id, week: 'This month', task: 'Step ' + id, done: false, leadDays: 0 }));
    const ev = { id: 'cr-cal', name: 'Event day plan', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: '2026-12-16', startTime: '15:00', startTimeSource: 'host',
      venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'count', guestCount: 30, guestEstimate: 30, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: six };
    const ctx = await browser.newContext({ baseURL: testInfo.project.use.baseURL, deviceScaleFactor: dpr, viewport: { width: w, height: h }, hasTouch: w < 500 });
    const page = await ctx.newPage(); const results = [];
    await bootDay(page, { width: w, height: h }, { at: '2026-12-15T10:00:00', event: ev, theme });
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    if (w >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click(); else await openSectionByName(page, 'Calendar');
    await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
    if (w < 1024) await page.locator('[data-cal-grid]').click();
    await expect(page.locator('[data-cal-month]')).toBeVisible(); await page.waitForTimeout(400);
    await measureEl(page, 'calDayPlain', page.locator('.cal-cell[data-date="2026-12-18"]:not(.is-out)').first(), dpr, theme, w, results);
    await measureEl(page, 'calDayEvent', page.locator('.cal-cell[data-date="2026-12-16"]:not(.is-out)').first(), dpr, theme, w, results, { pseudo: '::after' });
    await ctx.close();
    fs.writeFileSync(path.join(DATA, `${PHASE}-cal-${theme}-${w}-dpr${dpr}.json`), JSON.stringify({ phase: PHASE, theme, w, dpr, results }, null, 1));
    console.log('CAL ' + JSON.stringify({ theme, w, dpr, results: results.map((r) => ({ n: r.name, f: r.found, radii: r.radii, afterRadii: r.afterRadii })) }));
    expect(results.every((r) => r.found)).toBe(true);
  });
}

// ── the report: table.md and the composites ───────────────────────────────────────────────────────────────────────
test('report: table and BEFORE | AFTER composites', async ({ browser }) => {
  test.skip(!REPORT);
  const load = (phase) => { const o = {}; for (const f of fs.readdirSync(DATA)) if (f.startsWith(phase + '-') && f.endsWith('.json')) { const j = JSON.parse(fs.readFileSync(path.join(DATA, f))); for (const r of j.results) o[`${r.name}|${j.theme}|${j.w}|${j.dpr}`] = { ...r, rim: j.rim }; } return o; };
  const B = load('before'), A = load('after'); const keys = [...new Set([...Object.keys(B), ...Object.keys(A)])].sort();
  const f = (v) => (v == null ? 'n/a' : v);
  const rad = (r) => (r && r.found ? (r.radii.every((v) => v === r.radii[0]) ? `${r.radii[0]}` : r.radii.join('/')) + (r.afterRadii ? ` (::after ${r.afterRadii.every((v) => v === r.afterRadii[0]) ? r.afterRadii[0] : r.afterRadii.join('/')})` : '') : 'absent');
  const lines = ['| element | theme | vp | computed TL/TR/BL/BR before | after | rFit TR b>a | r45 TR b>a | rDep TR (top,right) b>a | rFit BR b>a | rim 45 gray b>a | rim 45 ratio b>a | right edge gray b>a | right edge ratio b>a | top edge gray b>a |', '|' + '---|'.repeat(14)];
  const rows = [];
  for (const k of keys) { const [name, theme, w, dpr] = k.split('|'); if (dpr !== '4') continue; const b = B[k], a = A[k];
    const g = (r, c, fn) => (r && r[c] ? fn(r[c]) : null); const pair = (x, y) => `${f(x)} > ${f(y)}`;
    rows.push({ name, theme, w });
    lines.push(`| ${name} | ${theme} | ${w} | ${rad(b)} | ${rad(a)} | ${pair(g(b, 'TR', (c) => c.rFit), g(a, 'TR', (c) => c.rFit))} | ${pair(g(b, 'TR', (c) => c.r45), g(a, 'TR', (c) => c.r45))} | ${pair(g(b, 'TR', (c) => `${c.rDepTop},${c.rDepRight}`), g(a, 'TR', (c) => `${c.rDepTop},${c.rDepRight}`))} | ${pair(g(b, 'BR', (c) => c.rFit), g(a, 'BR', (c) => c.rFit))} | ${pair(g(b, 'TR', (c) => c.arc[45].gray), g(a, 'TR', (c) => c.arc[45].gray))} | ${pair(g(b, 'TR', (c) => c.arc[45].ratio), g(a, 'TR', (c) => c.arc[45].ratio))} | ${pair(g(b, 'TR', (c) => c.arc[0].gray), g(a, 'TR', (c) => c.arc[0].gray))} | ${pair(g(b, 'TR', (c) => c.arc[0].ratio), g(a, 'TR', (c) => c.arc[0].ratio))} | ${pair(g(b, 'TR', (c) => c.arc[90].gray), g(a, 'TR', (c) => c.arc[90].gray))} |`); }
  const dprLines = ['', '| element | theme | vp | computed radii DPR1 before | DPR1 after | DPR4 before | DPR4 after |', '|---|---|---|---|---|---|---|'];
  for (const k of keys) { const [name, theme, w, dpr] = k.split('|'); if (dpr !== '1') continue; const k4 = [name, theme, w, '4'].join('|'); dprLines.push(`| ${name} | ${theme} | ${w} | ${rad(B[k])} | ${rad(A[k])} | ${rad(B[k4])} | ${rad(A[k4])} |`); }
  fs.writeFileSync(path.join(OUT, 'table.md'), lines.concat(dprLines).join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ before: B, after: A }, null, 1));
  // composites: BEFORE | AFTER, top-right corner, 48x48 css px at 4x shown at 4x again (768 px a side), labeled
  const b64 = (p) => (fs.existsSync(p) ? 'data:image/png;base64,' + fs.readFileSync(p).toString('base64') : '');
  const sha = { before: process.env.CR_SHA_BEFORE || 'before', after: process.env.CR_SHA_AFTER || 'after' };
  const ctx = await browser.newContext({ viewport: { width: 1640, height: 900 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const made = [];
  for (const theme of ['light', 'dark']) for (const w of [1440, 390]) for (const name of ['planTile', 'bigPlate', 'railPlate', 'key', 'calDayPlain']) {
    const pb = path.join(CROPS, `before-${theme}-${w}-${name}-TR.png`), pa = path.join(CROPS, `after-${theme}-${w}-${name}-TR.png`);
    if (!fs.existsSync(pb) || !fs.existsSync(pa)) continue;
    const k = [name, theme, w, 4].join('|'); const lab = (ph, r) => `${ph.toUpperCase()} ${sha[ph]}<br>computed R ${rad(r)}px &middot; rFit ${f(r && r.TR && r.TR.rFit)} &middot; r45 ${f(r && r.TR && r.TR.r45)} &middot; right-edge rim ${f(r && r.TR && r.TR.arc[0].gray)} gray &middot; 45&deg; rim ${f(r && r.TR && r.TR.arc[45].gray)} gray`;
    const bg = theme === 'dark' ? '#111' : '#eee', fg = theme === 'dark' ? '#ddd' : '#222';
    await page.setContent(`<body style="margin:0;background:${bg};color:${fg};font:15px/1.4 -apple-system,Helvetica,sans-serif"><div style="padding:10px 16px"><b>${name} &middot; ${theme} &middot; ${w}px viewport &middot; top-right corner, 48x48 css px, DPR 4 pixels shown 4x</b></div>
      <div style="display:flex;gap:24px;padding:0 16px"><div><div style="height:44px">${lab('before', B[k])}</div><img src="${b64(pb)}" style="width:768px;height:768px;image-rendering:pixelated;outline:1px solid #888"></div>
      <div><div style="height:44px">${lab('after', A[k])}</div><img src="${b64(pa)}" style="width:768px;height:768px;image-rendering:pixelated;outline:1px solid #888"></div></div></body>`);
    const file = path.join(OUT, `sidebyside-${name}-${theme}-${w}.png`); await page.screenshot({ path: file, clip: { x: 0, y: 0, width: 1640, height: 880 } }); made.push(file);
  }
  await ctx.close();
  console.log('COMPOSITES ' + JSON.stringify(made.map((m) => path.basename(m))));
  expect(made.length).toBeGreaterThan(0);
});
