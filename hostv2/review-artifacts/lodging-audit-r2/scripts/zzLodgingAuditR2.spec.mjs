// INDEPENDENT LODGING AUDIT, ROUND 2 (2026-12-14). Read-only against product code.
// Closes the round-1 gaps: honeymoon and retreat, the real names route, the destination flip, guest and
// co-host views, the two timeouts, light and plain looks, rotation on every stage, money numbers.
// Nothing here clicks a purchase, send, charge or delete control.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';

const ROOT = process.env.LA2_ROOT || '/private/tmp/claude-501/s/510490168880/scratchpad/r2/out';
const ONLY = (process.env.LA2_ONLY || 'types,flip').split(',');
fs.mkdirSync(`${ROOT}/data`, { recursive: true });
export const UNFURL = { ok: true, title: 'House in Nashville · ★4.86 · 4 bedrooms · 6 beds · 3 baths', price: 2180, image: 'https://a0.muscache.com/im/pictures/mock-e2e-fixture.jpg', facts: { beds: 6, bedrooms: 4 }, sleeps: 10, rating: 4.86, ratingCount: 214 };
const grab = (page) => page.evaluate(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const controls = [...document.querySelectorAll('input,textarea,select,button,a[href]')].filter(vis).slice(0, 160).map((e) => ({
    t: e.tagName.toLowerCase() + (e.type && e.tagName === 'INPUT' ? ':' + e.type : ''),
    l: (e.getAttribute('aria-label') || e.placeholder || e.innerText || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 80), dis: !!e.disabled || undefined }));
  const main = document.querySelector('.lc-main, [data-vp], main, .view, .sheet') || document.body;
  return { url: location.search, h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight,
    text: main.innerText.replace(/\n{2,}/g, '\n').slice(0, 4500), controls };
});
export const mk = (page, rec, pre, shotDir = ROOT) => {
  let n = 0;
  const snap = async (name, extra) => {
    n += 1; const id = `${pre}-${String(n).padStart(2, '0')}-${name}`;
    try { await page.screenshot({ path: `${shotDir}/${id}.png` }); } catch (e) { rec.fails.push(`shot ${id}: ${e.message.slice(0, 80)}`); }
    try { rec.steps.push({ id, ...(await grab(page)), ...(extra || {}) }); } catch (e) { rec.fails.push(`grab ${id}: ${e.message.slice(0, 80)}`); }
  };
  const step = async (name, fn, ms = 30000) => {
    const t0 = Date.now();
    try { await Promise.race([fn(), new Promise((_, rj) => setTimeout(() => rj(new Error('step timeout ' + ms)), ms))]); }
    catch (e) { rec.fails.push(`${name}: ${String(e.message).split('\n')[0].slice(0, 200)} (after ${Date.now() - t0}ms)`); try { await snap('FAIL-' + name.replace(/\W+/g, '_').slice(0, 30)); } catch {} }
  };
  return { snap, step };
};
export const create = async (page, text, q = '?elegant=1&neu=1') => {
  await page.goto('./' + q);
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder(/crab feast/i).first().fill(text);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
};
export const lastEv = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
export const enter = async (page, q = '?elegant=1&neu=1') => {
  await page.goto('./' + q); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(500);
};
export const railText = (page) => page.evaluate(() => [...document.querySelectorAll('.srail-row, [data-yp-section]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
export const useTown = async (page) => { const b = page.getByRole('button', { name: /Use this town/i }); if (await b.count()) { await b.first().click(); await page.waitForTimeout(1500); } };
const TYPES = { honey: 'Honeymoon in Maui June 10-17 for 2', retreat: 'Team retreat in Austin May 4-6 for 10',
  bach: 'Bachelor weekend in Nashville March 6-9 for 8', bachelorette: 'Bachelorette weekend in Austin April 2-4 for 9', reunion: 'Family reunion in Asheville Aug 3 to Aug 7 for 12' };

test.describe.configure({ mode: 'parallel' });

// (1) honeymoon and retreat. The typed sentence stops at "Which occasion is it?": drive the real picker.
if (ONLY.includes('types')) for (const [k, occ] of [['honey', /^Couples Trip$/i], ['retreat', /^Group Trip$/i]]) test(`r2 type ${k}`, async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const rec = { kind: 'type-' + k, text: TYPES[k], steps: [], fails: [], console: [] };
  page.on('pageerror', (e) => rec.console.push('pageerror ' + String(e.message).slice(0, 200)));
  const { snap, step } = mk(page, rec, 'r2type-' + k);
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
  await step('typed', async () => {
    await page.goto('./?elegant=1&neu=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill(TYPES[k]);
    await page.waitForTimeout(1500); await snap('typed');
    rec.putButton = await page.getByRole('button', { name: /^Put my plan together$/ }).count();
    rec.putDisabled = rec.putButton ? await page.getByRole('button', { name: /^Put my plan together$/ }).first().isDisabled() : null;
  });
  await step('picker', async () => {
    const q = page.getByPlaceholder(/Search occasions/i).first();
    await q.fill(k === 'honey' ? 'honeymoon' : 'retreat'); await page.waitForTimeout(800); rec.searchTextForWord = (await page.evaluate(() => document.body.innerText.match(/Nothing matches[^\n]*/)?.[0] || 'has matches')); await snap('picker-search');
    rec.pickerResults = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width).map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter((t) => t && t.length < 40));
    
  });
  await step('pick', async () => {
    const q = page.getByPlaceholder(/Search occasions/i).first();
    if (await q.count()) { await q.fill('trip'); await page.waitForTimeout(600); }
    const opt = page.getByRole('button', { name: occ }).filter({ visible: true }).first();
    rec.optionFound = await opt.count(); await opt.click({ timeout: 5000 }); await page.waitForTimeout(800); await snap('picked');
    await page.getByRole('button', { name: /^Put my plan together$/ }).click(); 
    await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
  }, 60000);
  rec.created = await lastEv(page).catch(() => null);
  if (!rec.created || !/trip/i.test(rec.created.type || '')) rec.fails.push('flow did not create the plan; seeding needed');
  await step('hero', async () => { await enter(page); await snap('next-step'); rec.rail = await railText(page); });
  await step('lodging-url', async () => { await page.goto('./?demo=lodging&neu=1'); await page.waitForTimeout(1800); await snap('lodging-by-url'); });
  await step('lodging-start', async () => { await useTown(page); await page.waitForTimeout(500); await snap('lodging-after-town'); });
  fs.writeFileSync(`${ROOT}/data/r2-type-${k}.json`, JSON.stringify(rec, null, 1));
});

// (3) the destination flip for bachelor, bachelorette, reunion: every path
if (ONLY.includes('flip')) for (const k of ['bach', 'bachelorette', 'reunion']) test(`r2 flip ${k}`, async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const rec = { kind: 'flip-' + k, text: TYPES[k], steps: [], fails: [], sheets: {} };
  const { snap, step } = mk(page, rec, 'r2flip-' + k);
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
  await step('create', async () => { await create(page, TYPES[k]); rec.created = await lastEv(page); });
  await step('enter', async () => { await enter(page); rec.railBefore = await railText(page); await snap('plan-before'); });
  // crawl every section: open each rail row, record controls whose label mentions travel/destination/stay/lodging/town/trip
  await step('crawl', async () => {
    const t0 = Date.now();
    for (const name of ['Date & time', 'Venue', 'Guests & invite', 'Space, seats & helpers', 'Your checklist', 'Make it yours', 'You & settings', 'Split the costs']) {
      if (Date.now() - t0 > 100000) { rec.sheets[name] = { error: 'skipped, deadline' }; continue; }
      try {
        await enter(page); await openSectionByName(page, name, { timeout: 5000 }); await settled(page);
        const g = await grab(page);
        rec.sheets[name] = { hits: g.controls.filter((c) => /destination|travel|lodg|stay|town|trip|hotel|airbnb|overnight/i.test(c.l)).map((c) => c.l),
          textHits: (g.text.match(/[^\n]*(destination|travel|lodging|stay|overnight)[^\n]*/gi) || []).slice(0, 8) };
      } catch (e) { rec.sheets[name] = { error: String(e.message).split('\n')[0].slice(0, 100) }; }
    }
  }, 140000);
  await step('space-toggle', async () => {
    await enter(page);
    await openSectionByName(page, /Space, seats/, { timeout: 5000 }); await settled(page); await snap('space-sheet');
    const btn = page.locator('.line', { hasText: 'Destination event' }).getByRole('button').first();
    rec.toggleSeen = await btn.count();
    rec.toggleBefore = rec.toggleSeen ? (await btn.innerText()) : null;
    if (rec.toggleSeen) { await btn.scrollIntoViewIfNeeded(); await snap('toggle-before'); await btn.click(); await page.waitForTimeout(800); rec.toggleAfter = await btn.innerText(); await snap('toggle-after'); }
    rec.evAfterToggle = await lastEv(page).then((e) => e && ({ isDestination: e.isDestination, destinationBasis: e.destinationBasis, type: e.type, venueCity: e.venueCity }));
  });
  await step('rail-after', async () => { await enter(page); rec.railAfter = await railText(page); await snap('plan-after'); });
  await step('lodging-after', async () => {
    await page.goto('./?demo=lodging&neu=1'); await page.waitForTimeout(1800); await snap('lodging-after-flip');
  });
  fs.writeFileSync(`${ROOT}/data/r2-flip-${k}.json`, JSON.stringify(rec, null, 1));
});
