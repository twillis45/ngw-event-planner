// ─── THE LIT KEY PULSES, AND ITS LIP STAYS READABLE (owner 12/15/2026: "the cta lip is no longer pulsing") ─────────────────────────
// The lit key's breath is two layers on one 2400ms beat (motion.dur.litBreath): the glow under the key (::after) and the LED before its words (::before).
// This spec measures, in a real browser, in light and dark at 1440x900 and 390x844:
//   1. the computed opacity of both layers, sampled across 2.6 s, swings by at least MIN_SWING (the animation runs and is not clipped to a still);
//   2. the RENDERED pixels under the key differ between the trough and the peak of the beat by at least MIN_PIXEL_DELTA (a layer that animates but is
//      painted over, clipped or the same color as the plate would pass 1 and fail here);
//   3. the lip (the accent line along the key's bottom edge) clears MIN_LIP:1 against the key face at its dimmest moment in light, so a pulse can never dim it back to "desaturated".
// BAR_PROBE=1 writes the numbers to review-artifacts/bar-accent/data/<phase>.json instead of only asserting.
import fs from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';
import { PNG } from './a11yKit.mjs';

const test = base;
test.use({ deviceScaleFactor: 2 });
const PHASE = process.env.BAR_PHASE || 'run';
const DATA = new URL('../review-artifacts/bar-accent/data/', import.meta.url).pathname; fs.mkdirSync(DATA, { recursive: true });
const SHOTS = new URL('../review-artifacts/bar-accent/', import.meta.url).pathname;

// The stated minimums. SWING is opacity (0 to 1); PIXEL_DELTA is the largest per-channel change (0 to 255) in the strip under the key; LIP is a WCAG ratio.
const MIN_SWING = 0.3;
const MIN_PIXEL_DELTA = 45;   // dark measures 55 and light 29 before the fix: light was the one that read as "no longer pulsing"
const MIN_LIP = 1.8;

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const TRIP = { id: 'c-ll', name: 'Cancun Couples Trip', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  // The kind of place is asked first (716494803): a trip that has not answered it shows the Venue keys. This one has.
  venue: 'Hotel Riu Cancún', venueKind: 'venue', venueConfirmed: true,
  isDestination: true, passRequired: true, passReasons: ['destination'], guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }, { id: 'stay', category: 'Lodging', budgeted: 900, actual: 300 }], timeline: [],
  flights: { from: 'BWI', airports: [{ code: 'CUN', name: 'Cancún Intl' }], options: [
    { airline: 'Delta', total: 683, source: 'duffel', searchedAt: '2026-12-13T20:42:00Z', offerId: 'k-de', expiresAt: '2099-01-01T00:00:00Z', departAt: dateIn(40) + 'T07:05:00', arriveAt: dateIn(40) + 'T09:20:00', stops: 0, durationMin: 195 }] } };

const boot = async (page, theme, vp) => {
  await page.setViewportSize(vp);
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, TRIP);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.mouse.move(0, 0);
};

// every key the depth look lights (neu.css "THE ONE LIT KEY" list); the first visible, enabled one that is not a purchase / send / delete
const LIT_KEYS = ['.hero.elegant .card.hero-card .cta', '.shell-cta .cta:first-of-type', '.gk.gk-v2 .primary', '.cta.big', '.neu-handoff-go', '.neu-live-done'];
const SAFE = /buy|pay|purchase|charge|send|delete|remove|\$\d|sign|subscribe|checkout|close/i;
const markLit = (page) => page.evaluate(([sels, safe]) => { const S = new RegExp(safe, 'i');
  for (const e of document.querySelectorAll(sels.join(','))) { if (!e.getClientRects().length || e.disabled || e.classList.contains('soft')) continue;
    if (S.test((e.textContent || '') + ' ' + (e.getAttribute('aria-label') || ''))) continue;
    e.scrollIntoView({ block: 'center' }); document.querySelectorAll('[data-pulse-key]').forEach((x) => x.removeAttribute('data-pulse-key')); e.setAttribute('data-pulse-key', '1');
    return (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40); }
  return null; }, [LIT_KEYS, SAFE.source]);

// opacity, transform and the animation's name and state of both layers, once per frame for `ms`
const sample = (page, ms) => page.evaluate((ms) => new Promise((done) => { const e = document.querySelector('[data-pulse-key]'); const out = { after: [], before: [], lipSeen: new Set(), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches }; const t0 = performance.now();
  const read = (ps) => { const c = getComputedStyle(e, ps); return { t: Math.round(performance.now() - t0), o: +(+c.opacity).toFixed(3), tf: c.transform, an: c.animationName, ps: c.animationPlayState, z: c.zIndex }; };
  const tick = () => { const m = /rgba\(77, 163, 255, ([\d.]+)\) 0px -2px 0px 0px inset/.exec(getComputedStyle(e).boxShadow); if (m) out.lipSeen.add(+m[1]); out.after.push(read('::after')); out.before.push(read('::before')); if (performance.now() - t0 < ms) requestAnimationFrame(tick); else { out.lipSeen = [...out.lipSeen]; done(out); } }; tick(); }), ms);
const swing = (rows) => { const o = rows.map((r) => r.o); return +(Math.max(...o) - Math.min(...o)).toFixed(3); };

// Pause every animation on the key's two layers at a point in the beat (0 = trough, .5 = peak), then crop the key and the strip below it.
const at = async (page, frac) => { await page.evaluate((frac) => { const e = document.querySelector('[data-pulse-key]');
  for (const a of document.getAnimations()) { const t = a.effect && a.effect.target; if (t !== e) continue; const d = a.effect.getComputedTiming().duration; a.pause(); a.currentTime = d * frac; } }, frac);
  await page.waitForTimeout(120); };
const crop = async (page, name) => { const b = await page.locator('[data-pulse-key]').boundingBox(); const vp = page.viewportSize(); const pad = 28;
  const clip = { x: Math.max(0, Math.floor(b.x) - pad), y: Math.max(0, Math.floor(b.y) - 6), width: 0, height: 0 };
  clip.width = Math.min(vp.width - clip.x, Math.ceil(b.width) + 2 * pad); clip.height = Math.min(vp.height - clip.y, Math.ceil(b.height) + 6 + pad);
  const buf = await page.screenshot({ clip }); fs.writeFileSync(SHOTS + name + '.png', buf); const png = PNG.sync.read(buf); const k = png.width / clip.width;
  return { png, k, b, clip }; };
// the largest per-channel change, and the mean, over the strip from the key's bottom edge to 24 css px below it, across the key's middle 60%
const delta = (A, B) => { const y0 = Math.round((A.b.y + A.b.height - A.clip.y - 2) * A.k), y1 = Math.min(A.png.height, Math.round((A.b.y + A.b.height - A.clip.y + 24) * A.k));
  const x0 = Math.round((A.b.x - A.clip.x + A.b.width * 0.2) * A.k), x1 = Math.round((A.b.x - A.clip.x + A.b.width * 0.8) * A.k); let max = 0, sum = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * A.png.width + x) * 4; for (let c = 0; c < 3; c++) { const d = Math.abs(A.png.data[i + c] - B.png.data[i + c]); max = Math.max(max, d); sum += d; n++; } }
  return { max, mean: +(sum / n).toFixed(2) }; };
// the lip: the accent line along the key's bottom edge, against the key face 6 css px above it, at the pixel row the line paints
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const lip = (A) => { const px = (x, y) => { const i = (Math.round(y * A.k) * A.png.width + Math.round(x * A.k)) * 4; return [A.png.data[i], A.png.data[i + 1], A.png.data[i + 2]]; };
  const cx = A.b.x - A.clip.x + A.b.width * 0.5, bottom = A.b.y - A.clip.y + A.b.height; const face = px(cx, bottom - 6); let best = 0, row = null;
  for (const o of [0.5, 1, 1.5]) { const p = px(cx, bottom - o); const r = ratio(p, face); if (r > best) { best = r; row = p; } }
  return { face, row, contrast: +best.toFixed(2) }; };

// THE HALO ROUND THE LED (owner 12/15/2026: "pulse on ctas has lost intensity", 92a16f5e5, lit.led.glowMin/Max): the blur the LED wears now, and the
// two tokens it swells between. Fade alone and the glow under the key both passed while a later !important shadow had taken the halo away.
const halo = (page) => page.evaluate(() => { const e = document.querySelector('[data-pulse-key]'); const px = (k) => parseFloat(getComputedStyle(e).getPropertyValue(k));
  const m = /0px 0px ([\d.]+)px/.exec(getComputedStyle(e, '::before').boxShadow);
  return { blur: m ? Number(m[1]) : null, min: px('--neu-led-glow-min'), max: px('--neu-led-glow-max') }; });

const VPS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const rows = [];
for (const theme of ['light', 'dark']) for (const [vname, vp] of Object.entries(VPS)) {
  test(`the lit key pulses and its lip reads: ${theme}, ${vname} ${vp.width}x${vp.height}`, async ({ page }) => {
    await boot(page, theme, vp);
    const name = await markLit(page); expect(name, 'a lit key is on screen').toBeTruthy();
    await page.waitForTimeout(300);
    const s = await sample(page, 2600);
    const row = { theme, vname, key: name, reduced: s.reduced, afterName: s.after[0].an, afterState: s.after[0].ps, afterZ: s.after[0].z, beforeName: s.before[0].an,
      lipVar: await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--neu-c-accent-lip').trim()), lipAlphasSeen: s.lipSeen, afterSwing: swing(s.after), beforeSwing: swing(s.before), afterRange: [Math.min(...s.after.map((r) => r.o)), Math.max(...s.after.map((r) => r.o))] };
    await at(page, 0); const haloLo = await halo(page); const lo = await crop(page, `${PHASE}_${theme}_${vname}_trough`);
    await at(page, 0.5); const haloHi = await halo(page); const hi = await crop(page, `${PHASE}_${theme}_${vname}_peak`);
    row.pixelDelta = delta(lo, hi); row.lipTrough = lip(lo); row.lipPeak = lip(hi);
    rows.push(row); fs.writeFileSync(DATA + `${PHASE}.json`, JSON.stringify(rows, null, 1));
    expect(s.reduced, 'the measure is made with motion allowed').toBe(false);
    expect(row.afterSwing, `the glow layer's opacity swings (${JSON.stringify(row.afterRange)})`).toBeGreaterThanOrEqual(MIN_SWING);
    expect(row.beforeSwing, 'the LED layer swings').toBeGreaterThanOrEqual(MIN_SWING);
    expect([haloLo.blur, haloHi.blur], 'the halo round the LED swells from the low token to the high one').toEqual([haloLo.min, haloHi.max]);
    expect(haloHi.max, 'the two halo tokens differ').toBeGreaterThan(haloLo.min);
    expect(row.pixelDelta.max, `the pixels under the key change between trough and peak (${JSON.stringify(row.pixelDelta)})`).toBeGreaterThanOrEqual(MIN_PIXEL_DELTA);
    if (theme === 'light') expect(row.lipTrough.contrast, `the lip at its dimmest, ${JSON.stringify(row.lipTrough)}`).toBeGreaterThanOrEqual(MIN_LIP);
  });
}
