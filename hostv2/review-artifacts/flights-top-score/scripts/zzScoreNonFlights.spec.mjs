// Scorer: the counter box and header on non-flights pages, and the flights Choose view, as numbers (diff before vs after)
import { test } from '@playwright/test';
import fs from 'fs'; import path from 'path';
import { openSectionByName } from './fixtures.mjs';
import { boot, KEPT4, TRIP, withOptions, DESKTOP, IPAD_P, IPAD_L, PHONE } from './flightsBuildKit.mjs';
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.describe.configure({ timeout: 240000 });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const LABEL = process.env.LABEL || 'x'; const OUT = process.env.OUTDIR; fs.mkdirSync(OUT, { recursive: true });
const SIZES = [['1440x900', DESKTOP, false], ['1180x820', IPAD_L, true], ['820x1180', IPAD_P, true], ['390x844', PHONE, false], ['1024x768', { w: 1024, h: 768 }, true]];
const snap = (page) => page.evaluate(() => { const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
  const q = (s) => document.querySelector(s); const h = q('.parthero'); const cs = (e) => getComputedStyle(e);
  return { view: q('main.view') && q('main.view').dataset.view, title: (q('main.view h1, main.view h2') || {}).textContent, hero: box(h), lbl: box(h && h.querySelector('.lbl')), fig: box(h && h.querySelector('.fig')), figFont: h && cs(h.querySelector('.fig')).fontSize, dir: h && cs(h).flexDirection, margin: h && cs(h).margin,
    back: box(q('main.view > .navbar .backbtn')), more: box(q('main.view .pageacts button')), ltrow: box(q('main.view > .ltrow')), ltPos: q('main.view > .ltrow') && cs(q('main.view > .ltrow')).position, partpage: box(q('.partpage')) }; });
for (const [tag, v, touch] of SIZES) {
  test(`${LABEL} nonflights ${tag}`, async ({ browser }) => {
    const ctx = await browser.newContext({ hasTouch: touch, timezoneId: 'America/New_York', locale: 'en-US', baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage(); const out = {};
    await boot(page, { ...v, trip: { ...TRIP, flights: {} } }); out.bookingsFind = await snap(page);
    for (const [k, name] of [['checklist', /Your checklist/], ['venue', /Where you.re going/]]) {
      try { await openSectionByName(page, name); await page.waitForTimeout(450); out[k] = await snap(page); } catch (e) { out[k] = 'no such section'; }
    }
    // the flights Choose view (the shell counter stays) at the same size
    const p2 = await ctx.newPage(); await boot(p2, { ...v, trip: withOptions(KEPT4) });
    await p2.locator("[data-fare-row] [data-row-action]").first().click({ timeout: 5000 }).catch(() => {}); await p2.waitForTimeout(300);
    out.afterChoose = await snap(p2);
    const seek = p2.getByRole("button", { name: /See kept/i }).first(); if (await seek.count()) { await seek.click({ timeout: 5000 }).catch(() => {}); await p2.waitForTimeout(400); }
    out.afterChooseStage = await p2.locator('[data-neu-flights]').getAttribute('data-flights-stage'); out.afterChooseSnap = await snap(p2);
    // lodging cockpit demo
    const p3 = await ctx.newPage(); await p3.setViewportSize({ width: v.w, height: v.h }); await p3.goto('./?demo=lodging&neu=1&noanalytics=1', { timeout: 15000 }).catch(() => {}); await p3.waitForTimeout(1200); out.lodgingDemo = await snap(p3);
    fs.writeFileSync(path.join(OUT, `${LABEL}-nonflights-${tag}.json`), JSON.stringify(out, null, 1));
    await ctx.close();
  });
}
