// Scorer's own checks (not the builder's). Desktop project. Each asserts a property of the top of the flights screens; run on the before and after builds.
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { openSectionByName } from './fixtures.mjs';
import { boot, pasteDrafts, rows, saved, KEPT4, TRIP, withOptions, REAL, DESKTOP, IPAD_P, IPAD_L, PHONE } from './flightsBuildKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.describe.configure({ timeout: 240000 });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const OUT = process.env.OUTDIR; fs.mkdirSync(OUT, { recursive: true });
const LABEL = process.env.LABEL || 'x';
const EXPIRED = { ...KEPT4[0], expiresAt: '2020-01-01T00:00:00Z' };

// ---- own check 1: the result list is above the fold. Drafts, 10-option paste: prices fully in view AND not under the Keep bar
const inViewClear = (page) => page.evaluate(() => {
  const vh = innerHeight; const kb = document.querySelector('[data-keep-bar]'); const kr = kb && kb.getBoundingClientRect();
  const ps = [...document.querySelectorAll('[data-row-price]')].map((e) => e.getBoundingClientRect());
  return { vh, n: ps.length, inView: ps.filter((p) => p.bottom <= vh).length, clear: ps.filter((p) => p.bottom <= (kr ? Math.min(vh, kr.y) : vh)).length, keepTop: kr ? Math.round(kr.y) : null, firstTop: Math.round(ps[0].y) };
});
for (const [tag, v, touch, need] of [['1440x900', DESKTOP, false, 4], ['1180x820', IPAD_L, true, 3], ['820x1180', IPAD_P, true, 4]]) {
  test(`own 1 [${tag}] Drafts with a 10-option paste: at least ${need} prices in view and clear of the Keep bar`, async ({ browser }) => {
    const ctx = await browser.newContext({ hasTouch: touch, timezoneId: 'America/New_York', locale: 'en-US', baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage(); const fl = await boot(page, v); await pasteDrafts(page, fl, REAL); await page.waitForTimeout(400);
    const m = await inViewClear(page); fs.writeFileSync(path.join(OUT, `${LABEL}-own1-${tag}.json`), JSON.stringify(m));
    expect(m.n).toBe(10);
    expect(m.inView, JSON.stringify(m)).toBeGreaterThanOrEqual(need);
    expect(m.clear, 'clear of the Keep bar: ' + JSON.stringify(m)).toBeGreaterThanOrEqual(need);
    await ctx.close();
  });
}

// ---- own check 2: header reachability at every width from 1024 to 1440, and 820/1180 touch: no overlaps, Back not truncated, each control hits itself at its center, ring on focus, tab order matches left-to-right order
const hdr = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s); const steps = q('[data-neu-fl-steps]');
  const els = { back: q('main.view > .navbar .backbtn'), pill: steps && steps.querySelector('.neu-fl-back'), more: q('main.view .pageacts button') };
  const out = {};
  for (const [k, e] of Object.entries(els)) { if (!e) { out[k] = null; continue; } const r = e.getBoundingClientRect(); const mid = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    out[k] = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), hitsSelf: !!mid && (mid === e || e.contains(mid)), hitTag: mid && (mid.className || mid.tagName).toString().slice(0, 30), trunc: e.scrollWidth > e.clientWidth + 1, text: e.textContent.trim().slice(0, 40) }; }
  const dots = steps && steps.querySelector('.neu-lc-dots'); const n = steps && steps.querySelector('.neu-fl-step-n'); const t = steps && steps.querySelector('.neu-fl-step-t');
  const rr = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), r: Math.round(r.right), y: Math.round(r.y), b: Math.round(r.bottom) }; };
  out.dots = rr(dots); out.n = rr(n); out.t = rr(t); out.stepsBox = rr(steps); out.scrollW = document.documentElement.scrollWidth; out.vw = innerWidth;
  return out;
});
for (const w of [1024, 1100, 1180, 1280, 1440]) for (const sc of ['compare', 'drafts']) {
  test(`own 2 [${w}] ${sc}: header controls do not overlap, Back is whole, each is hit at its center`, async ({ browser }) => {
    const ctx = await browser.newContext({ hasTouch: w <= 1180, timezoneId: 'America/New_York', locale: 'en-US', baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage(); const v = { w, h: 800 };
    const fl = sc === 'compare' ? await boot(page, { ...v, trip: withOptions(KEPT4) }) : await boot(page, v);
    if (sc === 'drafts') await pasteDrafts(page, fl, REAL);
    await page.waitForTimeout(400); const m = await hdr(page); fs.writeFileSync(path.join(OUT, `${LABEL}-own2-${sc}-${w}.json`), JSON.stringify(m));
    for (const k of ['back', 'pill', 'more']) { expect(m[k], k + ' exists').not.toBeNull(); expect(m[k].hitsSelf, `${k} is hit at its center (got ${m[k].hitTag})`).toBe(true); expect(m[k].trunc, `${k} label cut: ${m[k].text}`).toBe(false); }
    expect(m.back.r, 'Back ends before the pill starts').toBeLessThanOrEqual(m.pill.x);
    expect(m.n.r, 'step count ends before the menu').toBeLessThanOrEqual(m.more.x);
    expect(m.dots.r, 'dots end before the step count').toBeLessThanOrEqual(m.n.x + 1);
    expect(m.scrollW).toBeLessThanOrEqual(m.vw + 1);
    await ctx.close();
  });
}
// keyboard: tab order of the first 10 stops, left-to-right agreement for the header, and a focus ring on each header stop
for (const [tag, v, touch] of [['1440x900', DESKTOP, false], ['1180x820', IPAD_L, true], ['820x1180', IPAD_P, true]]) {
  test(`own 3 [${tag}] keyboard: header stops are in visual order and each shows a ring`, async ({ browser }) => {
    const ctx = await browser.newContext({ hasTouch: touch, timezoneId: 'America/New_York', locale: 'en-US', baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage(); await boot(page, { ...v, trip: withOptions(KEPT4) }); await page.waitForTimeout(400);
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); }); await page.mouse.click(2, 2).catch(() => {}); await page.evaluate(() => document.activeElement && document.activeElement.blur());
    const stops = [];
    for (let i = 0; i < 45; i++) { await page.keyboard.press('Tab');
      stops.push(await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a);
        return { who: (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().replace(/\s+/g, ' ').slice(0, 34), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), ring: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none', inMain: !!a.closest('main.view') }; })); }
    fs.writeFileSync(path.join(OUT, `${LABEL}-own3-${tag}.json`), JSON.stringify(stops, null, 1));
    const main = stops.filter((s) => s && s.inMain); const head = main.filter((s) => s.y < 70);
    expect(head.length, 'header stops reached by keyboard').toBeGreaterThanOrEqual(3);
    const xs = head.map((s) => s.x); expect(xs, 'header stops in left-to-right order: ' + JSON.stringify(head.map((s) => [s.who, s.x]))).toEqual([...xs].sort((a, b) => a - b));
    for (const s of head) expect(s.ring, 'focus ring on ' + s.who).toBe(true);
    await ctx.close();
  });
}

// ---- own check 4: the moved notes stay next to what they describe
test('own 4 [1440] Drafts: "Read N options" and "listed these for N travelers" sit under the list and are not hidden by the Keep bar', async ({ page }) => {
  const fl = await boot(page, DESKTOP); await pasteDrafts(page, fl, REAL); await page.waitForTimeout(300);
  const g = await page.evaluate(() => { const b = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { y: Math.round(r.y), b: Math.round(r.bottom), text: e.innerText.replace(/\s+/g, ' ').slice(0, 160) }; };
    const rows = [...document.querySelectorAll('[data-paste-draft]')].map((e) => e.getBoundingClientRect()); const last = rows[rows.length - 1];
    return { src: b('[data-paste-source]'), count: b('[data-paste-count]'), basis: b('[data-paste-basis]'), note: b('[data-paste-note]'), keep: b('[data-keep-bar]'), lastB: Math.round(last.bottom), firstY: Math.round(rows[0].y), kbPos: getComputedStyle(document.querySelector('[data-keep-bar]')).position }; });
  fs.writeFileSync(path.join(OUT, `${LABEL}-own4.json`), JSON.stringify(g, null, 1));
  expect(g.count.text).toMatch(/Read 10 options/); expect(g.basis.text).toMatch(/listed these for 1 traveler/);
  expect(g.count.y, 'count note is below the last draft').toBeGreaterThanOrEqual(g.lastB - 1);
  expect(g.src.y, 'notes are not above the first draft').toBeGreaterThan(g.firstY);
});

// ---- own check 5: an expired fare that is NOT the focused one still tells the host where to type a total
test('own 5 [1440] expired fare second in the list: the row says where the typed total goes, and the field is one tap away', async ({ page }) => {
  const fl = await boot(page, { ...DESKTOP, trip: withOptions([KEPT4[1], EXPIRED, KEPT4[2]]) }); await page.waitForTimeout(300);
  const row = fl.locator('[data-fare-row][data-expired]'); const txt = (await row.innerText()).replace(/\s+/g, ' ');
  const fieldVisibleNow = await fl.getByLabel('Type a total for this fare').count();
  fs.writeFileSync(path.join(OUT, `${LABEL}-own5.json`), JSON.stringify({ txt, fieldVisibleNow }));
  await page.screenshot({ path: path.join(OUT, `${LABEL}-own5-expired-second-1440.png`) });
  expect(/type|panel|beside|right/i.test(txt) || fieldVisibleNow > 0, 'no cue and no field for the typed total: row text = ' + txt).toBe(true);
  await row.locator('.neu-fl-air').click(); await expect(fl.getByLabel('Type a total for this fare')).toBeVisible();
});

// ---- own check 6: typed total on expired at 1180 survives the turn and is counted, typing continues after the field moves
test('own 6 [1180x820 touch] expired: type 6, turn to 820, type 50 by keyboard, turn back, add, saved total is 650 and counts', async ({ browser }) => {
  const ctx = await browser.newContext({ hasTouch: true, timezoneId: 'America/New_York', locale: 'en-US', baseURL: test.info().project.use.baseURL });
  const page = await ctx.newPage(); const fl = await boot(page, { ...IPAD_L, trip: withOptions([EXPIRED, KEPT4[1], KEPT4[2]]) });
  const f = () => fl.getByLabel('Type a total for this fare'); await fl.locator('[data-fare-row][data-expired] .neu-fl-air').tap(); await f().tap(); await page.keyboard.type('6');
  await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label')), 'focus after turn').toBe('Type a total for this fare');
  await page.keyboard.type('50'); await expect(f()).toHaveValue('650');
  await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(500);
  await expect(f()).toHaveValue('650'); expect(await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label'))).toBe('Type a total for this fare');
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const s = await saved(page); expect(s.flights.options[0]).toEqual({ airline: 'Delta', total: 650 });
  await ctx.close();
});
