// Reviewer: contrast of route-line parts, button hit tests (dead / covered controls), no-destination plan. OUT env.
import { test } from '@playwright/test';
import fs from 'fs'; import path from 'path';
import { boot, pasteDrafts, KEPT4, withOptions, DESKTOP, IPAD_L } from './flightsBuildKit.mjs';
const OUT = process.env.OUT;
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const measure = (page) => page.evaluate(() => {
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ground = (el) => { const ch = []; for (let e = el; e; e = e.parentElement) ch.push(e); let base = parse(getComputedStyle(document.documentElement).backgroundColor); if (!base || base.a < 1) base = parse(getComputedStyle(document.body).backgroundColor); if (!base || base.a < 1) base = { r: +document.documentElement.dataset.theme === 0 ? 0 : (document.documentElement.dataset.theme === 'dark' ? 30 : 230), g: document.documentElement.dataset.theme === 'dark' ? 32 : 233, b: document.documentElement.dataset.theme === 'dark' ? 36 : 237, a: 1 };
    for (const e of ch.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a), a: 1 }; } return base; };
  const ratio = (fg, bg) => { const a = lum(fg); const b = lum(bg); return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100; };
  const row = document.querySelector('[data-fare-row], [data-paste-draft]'); const out = {};
  const txt = (key, sel) => { const e = row.querySelector(sel); if (!e) return; const fg = parse(getComputedStyle(e).color); out[key] = { ratio: ratio(fg, ground(e)), fs: getComputedStyle(e).fontSize }; };
  txt('code', '[data-route-code]'); txt('clock', '[data-route-time]'); txt('meta', '.neu-fl-meta'); txt('chip', '[data-chip="lowest"]'); txt('price', '.neu-fl-price');
  const plane = row.querySelector('[data-route-plane]'); if (plane) out.plane = ratio(parse(getComputedStyle(plane).color), ground(plane));
  const dot = row.querySelector('[data-chip-dot]'); if (dot) out.dot = ratio(parse(getComputedStyle(dot).backgroundColor), ground(dot));
  const wire = row.querySelector('.neu-fl-wire'); if (wire) out.wire = ratio(parse(getComputedStyle(wire, '::before').backgroundColor), ground(wire));
  // controls: named, and the topmost element at the center is the control itself (covered = Keep bar etc.)
  out.controls = [...document.querySelectorAll('main.view button, main.view input, main.view a[href]')].filter((e) => e.getClientRects().length && !e.disabled).map((e) => { const r = e.getBoundingClientRect(); const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const inView = cy >= 0 && cy <= innerHeight; const top = inView ? document.elementFromPoint(cx, cy) : null; return { name: (e.getAttribute('aria-label') || e.textContent || e.type || '').trim().slice(0, 30), unnamed: !(e.getAttribute('aria-label') || e.textContent.trim() || e.labels && e.labels.length), inView, covered: inView && top && !(e === top || e.contains(top) || top.contains(e)) ? (top.closest('[data-keep-bar]') ? 'keepbar' : top.tagName) : null, w: r.width, h: r.height }; }).filter((c) => c.unnamed || c.covered);
  return out;
});
for (const theme of ['dark', 'light']) {
  test(`misc compare ${theme}`, async ({ page }) => { await boot(page, { ...DESKTOP, trip: withOptions(KEPT4), theme }); await page.waitForTimeout(400); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `misc-compare-${theme}.json`), JSON.stringify(await measure(page), null, 1)); });
  test(`misc drafts ${theme}`, async ({ page }) => { const fl = await boot(page, { ...DESKTOP, theme }); await pasteDrafts(page, fl); fs.writeFileSync(path.join(OUT, `misc-drafts-${theme}.json`), JSON.stringify(await measure(page), null, 1)); });
}
test('no destination: a plan with a home airport and no airports list', async ({ page }) => {
  const fl = await boot(page, { ...DESKTOP, trip: { ...withOptions(KEPT4), flights: { from: 'BWI', options: KEPT4 } } }); await page.waitForTimeout(400);
  const d = await page.evaluate(() => ({ stage: document.querySelector('[data-neu-flights]').getAttribute('data-flights-stage'), rows: [...document.querySelectorAll('[data-fare-row]')].map((r) => ({ codes: [...r.querySelectorAll('[data-route-code]')].map((c) => c.textContent), legs: r.querySelectorAll('[data-route-leg]').length, h: r.getBoundingClientRect().height })) }));
  fs.writeFileSync(path.join(OUT, 'misc-nodest.json'), JSON.stringify(d, null, 1)); await page.screenshot({ path: process.env.SHOTS + '/after-nodest-1440x900-dark.png' });
});
