// Independent measure of the top of Compare / Drafts / expired, written by the scorer (not the builder). Run in the before and after worktrees; LABEL names the output.
import { test } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { openSectionByName } from './fixtures.mjs';
import { boot, pasteDrafts, KEPT4, TRIP, withOptions, REAL, DESKTOP, IPAD_P, IPAD_L, PHONE } from './flightsBuildKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.describe.configure({ timeout: 240000 });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const LABEL = process.env.LABEL || 'x';
const OUT = process.env.OUTDIR;
fs.mkdirSync(OUT, { recursive: true });
const EXPIRED = { ...KEPT4[0], expiresAt: '2020-01-01T00:00:00Z' };
const SIZES = [['1440x900', DESKTOP, false], ['1180x820', IPAD_L, true], ['820x1180', IPAD_P, true], ['390x844', PHONE, false], ['1024x768', { w: 1024, h: 768 }, true], ['1100x800', { w: 1100, h: 800 }, false]];
const SCREENS = {
  compare: (page, v) => boot(page, { ...v, trip: withOptions(KEPT4) }),
  drafts: async (page, v) => { const fl = await boot(page, v); await pasteDrafts(page, fl, REAL); return fl; },
  expired: (page, v) => boot(page, { ...v, trip: withOptions([EXPIRED, KEPT4[1], KEPT4[2]]) }),
  expiredSecond: (page, v) => boot(page, { ...v, trip: withOptions([KEPT4[1], EXPIRED, KEPT4[2]]) }),
};
const probe = (page) => page.evaluate(() => {
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom), r: Math.round(r.right) }; };
  const q = (s) => document.querySelector(s); const hero = q('.parthero'); const steps = q('[data-neu-fl-steps]');
  const first = q('[data-fare-row], [data-paste-draft]'); const price = q('[data-row-price]');
  const back = q('main.view > .navbar .backbtn'); const more = q('main.view .pageacts button'); const pill = steps && steps.querySelector('.neu-fl-back');
  const dots = steps && steps.querySelector('.neu-lc-dots'); const stepN = steps && steps.querySelector('.neu-fl-step-n'); const stepT = steps && steps.querySelector('.neu-fl-step-t');
  const hit = (a, b) => a && b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
  const items = { back: box(back), pill: box(pill), dots: box(dots), stepT: box(stepT), stepN: box(stepN), more: box(more) };
  const names = Object.keys(items); const overlaps = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) if (hit(items[names[i]], items[names[j]])) overlaps.push(names[i] + '/' + names[j]);
  const trunc = (e) => (e ? { scrollW: e.scrollWidth, clientW: e.clientWidth, text: e.textContent.trim() } : null);
  const vh = innerHeight;
  const prices = [...document.querySelectorAll('[data-row-price]')].map((e) => box(e));
  const keep = q('[data-keep-bar]'); const rowsAll = [...document.querySelectorAll('[data-fare-row], [data-paste-draft]')].map(box);
  const kb = box(keep); const covered = kb ? rowsAll.filter((r) => r.y < kb.b && kb.y < r.b && r.y < vh && r.b > kb.y).length : 0;
  const fl = q('[data-neu-flights]'); const cs = (e) => (e ? getComputedStyle(e) : null);
  const fixedBars = [...document.querySelectorAll('*')].filter((e) => { const p = cs(e).position; return (p === 'fixed' || p === 'sticky') && e.getClientRects().length && e.getBoundingClientRect().height > 20; }).map((e) => ({ c: (e.className && e.className.toString ? e.className.toString() : '').slice(0, 40), ...box(e) }));
  return { vh, vw: innerWidth, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, hero: box(hero), counterText: hero && hero.innerText.replace(/\s+/g, ' '), figFont: hero && cs(hero.querySelector('.fig')).fontSize,
    first: box(first), firstPct: first ? Math.round(first.getBoundingClientRect().y / vh * 1000) / 10 : null, price: box(price), pricePct: price ? Math.round(price.getBoundingClientRect().bottom / vh * 1000) / 10 : null, priceFont: price ? cs(price).fontSize : null,
    pricesInView: prices.filter((p) => p.b <= vh).length, priceCount: prices.length, items, overlaps, backTrunc: trunc(back), pillTrunc: trunc(pill), stepsPos: steps && cs(steps).position, flBox: box(fl), kb, covered, fixedBars, nrows: rowsAll.length };
});
for (const [tag, v, touch] of SIZES) for (const [name, open] of Object.entries(SCREENS)) {
  test(`${LABEL} ${name} ${tag}`, async ({ browser }) => {
    const ctx = await browser.newContext({ hasTouch: touch, timezoneId: 'America/New_York', locale: 'en-US', baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage(); await open(page, v); await page.waitForTimeout(500);
    const m = await probe(page);
    // small controls anywhere on the page, header included, excluding the dock/rail (list them with the zone)
    m.small = await page.evaluate(() => [...document.querySelectorAll('button, a[href], input, select, textarea, [role="tab"]')].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]')).map((el) => { const box = el.type === 'checkbox' && el.closest('label') ? el.closest('label') : el; const r = box.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), inMain: !!el.closest('main.view') }; }).filter((x) => x.h < 44 || x.w < 44));
    fs.writeFileSync(path.join(OUT, `${LABEL}-${name}-${tag}.json`), JSON.stringify(m, null, 1));
    await page.screenshot({ path: path.join(OUT, `${LABEL}-${name}-${tag}.png`) });
    await ctx.close();
  });
}
