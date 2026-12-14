// INDEPENDENT SCORE HARNESS (12/14/2026). Not product source. Collects numbers and screenshots; asserts little.
import { test, expect } from '@playwright/test';
import fs from 'fs';
import { boot, pasteDrafts, rows, saved, smallControls, lowContrast, KEPT4, withOptions, DESKTOP, IPAD_P, IPAD_L, PHONE, REAL, NOCOUNT } from './flightsBuildKit.mjs';
const OUT = new URL('../review-artifacts/flights-build-score-2/', import.meta.url).pathname;
const SKY = fs.readFileSync(new URL('../../src/lib/__tests__/fixtures/skyscanner-bwi-cun.txt', import.meta.url), 'utf8');
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US', hasTouch: true });
const SIZES = { d1440: DESKTOP, p820: IPAD_P, l1180: IPAD_L };
const results = {};
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

async function measure(page, v, name) {
  const m = await page.evaluate(({ w, h }) => {
    const root = document.querySelector('[data-neu-flights]');
    const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    const rect = (e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
    const firstRow = root.querySelector('[data-fare-row],[data-paste-draft]');
    const price = firstRow && firstRow.querySelector('[data-row-price]'); const act = firstRow && (firstRow.querySelector('[data-row-action]') || firstRow.querySelector('input[type=checkbox]'));
    let big = { fs: 0, t: '' }; const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let x = tw.nextNode(); x; x = tw.nextNode()) { const e = x.parentElement; const t = x.textContent.trim(); if (!t || !vis(e) || e.closest('[inert],[aria-hidden=true]')) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs > big.fs) big = { fs, t: t.slice(0, 20) }; }
    const actions = [...root.querySelectorAll('[data-row-action]')].filter(vis).map((b) => ({ t: b.textContent.trim(), words: b.textContent.trim().split(/\s+/).length, h: Math.round(b.getBoundingClientRect().height), lines: Math.round(b.getBoundingClientRect().height / parseFloat(getComputedStyle(b).lineHeight || 20)) }));
    const over = [...root.querySelectorAll('*')].filter((e) => vis(e) && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className).slice(0, 5);
    const tiles = [...root.querySelectorAll('[data-fare-row],[data-paste-draft]')].map((li) => { const t = li.querySelector('.neu-fl-mark,[data-mark]'); return { air: (li.querySelector('.neu-fl-air') || {}).textContent, tile: t ? (t.textContent.trim() || (t.querySelector('img') ? 'img' : '')) : 'NONE' }; });
    const tabs = [...root.querySelectorAll('[data-tab-answer]')].map((e) => ({ k: e.closest('[data-sort],[data-compare-sort-key]').getAttribute('data-sort') || e.closest('[data-compare-sort-key]').getAttribute('data-compare-sort-key'), a: e.textContent.trim() }));
    return { vp: { w, h }, scrollW: document.documentElement.scrollWidth, firstPrice: price && rect(price), firstAction: act && rect(act), firstRow: firstRow && rect(firstRow), big, actions, over, tiles, tabs, nrows: root.querySelectorAll('[data-fare-row],[data-paste-draft]').length,
      pricesInView: [...root.querySelectorAll('[data-row-price]')].filter((e) => e.getBoundingClientRect().bottom <= h).length };
  }, { w: v.w, h: v.h });
  m.small = await smallControls(page, '[data-neu-flights]'); m.lowc = await lowContrast(page, '[data-neu-flights]');
  // border contrast of enabled controls
  m.borders = await page.evaluate(() => { const parse = (c) => { const mm = /rgba?\(([^)]+)\)/.exec(c); return mm[1].split(/[ ,/]+/).filter(Boolean).map(Number); };
    const bgOf = (el) => { let base = [30, 32, 36]; const ch = []; for (let e = el.parentElement; e; e = e.parentElement) ch.push(e); for (const e of ch.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); const a = c.length > 3 ? c[3] : 1; if (a > 0) base = [0, 1, 2].map((i) => c[i] * a + base[i] * (1 - a)); } return base; };
    const out = []; document.querySelector('[data-neu-flights]').querySelectorAll('button:not(:disabled), select, input[type=checkbox]:not(:disabled)').forEach((el) => { if (!el.getClientRects().length) return; const cs = getComputedStyle(el, el.type === 'checkbox' ? '::before' : null); out.push({ who: (el.getAttribute('aria-label') || el.textContent || el.type).trim().slice(0, 24), w: parseFloat(cs.borderTopWidth), c: parse(cs.borderTopColor).slice(0, 3), a: parse(cs.borderTopColor)[3] ?? 1, bg: bgOf(el) }); }); return out; });
  m.borders = m.borders.map((b) => ({ who: b.who, w: b.w, ratio: Math.round(ratio(b.c, b.bg) * 100) / 100, a: b.a })).filter((b) => b.ratio < 3 || b.w < 1);
  await page.screenshot({ path: OUT + name + '.png' });
  return m;
}
async function halo(page, fl) {
  await fl.locator('button, input, a[href]').first().evaluate((el) => el.focus()); const bad = []; let n = 0;
  for (let i = 0; i < 45; i++) { await page.keyboard.press('Tab'); const r = await page.evaluate(() => { const a = document.activeElement; const root = document.querySelector('[data-neu-flights]'); if (!a || !root.contains(a)) return null;
    const ring = (el) => { const cs = getComputedStyle(el); return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || /0px 0px 0px [2-9]px/.test(cs.boxShadow); }; const lab = a.closest('label'); return { who: (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 30), ring: ring(a) || (!!lab && ring(lab)) }; }); if (!r) break; n++; if (!r.ring) bad.push(r.who); }
  return { tabbed: n, noRing: bad };
}

for (const [sk, v] of Object.entries(SIZES)) {
  test(`score ${sk}`, async ({ page }) => {
    test.setTimeout(300_000);
    const R = {}; results[sk] = R;
    // COMPARE 4
    let fl = await boot(page, { ...v, trip: withOptions(KEPT4) });
    R.compare4 = await measure(page, v, `compare4-${sk}`); R.compare4.halo = await halo(page, fl);
    // panel == first row of each sort, tab answers vs brute force
    R.compare4.sorts = [];
    for (const k of ['suggested', 'cheapest', 'fastest', 'stops']) { await fl.locator(`[data-compare-sort-key="${k}"]`).click();
      R.compare4.sorts.push(await page.evaluate((k) => { const root = document.querySelector('[data-neu-flights]'); const first = root.querySelector('[data-fare-row]'); const tab = root.querySelector(`[data-compare-sort-key="${k}"] [data-tab-answer]`);
        return { k, first: first.querySelector('.neu-fl-air').textContent.trim(), firstPrice: first.querySelector('[data-row-price]').textContent.split('\n')[0], panel: (root.querySelector('[data-panel-airline]') || {}).textContent, tab: tab.textContent.trim(), order: [...root.querySelectorAll('[data-fare-row] .neu-fl-air')].map((e) => e.textContent.trim()) }; }, k)); }
    // chosen / undo
    await fl.locator('[data-fare-row]').nth(1).locator('[data-row-action]').click(); await page.waitForTimeout(300); await page.screenshot({ path: OUT + `choose-${sk}.png` });
    await fl.getByRole('button', { name: /^Undo/ }).click(); await page.waitForTimeout(300); R.chosen = await measure(page, v, `chosen-${sk}`);
    // compare 1
    const p1 = await page.context().newPage(); fl = await boot(p1, { ...v, trip: withOptions([KEPT4[0]]) }); R.compare1 = await measure(p1, v, `compare1-${sk}`); await p1.close();
    // expired
    const p2 = await page.context().newPage(); fl = await boot(p2, { ...v, trip: withOptions([{ ...KEPT4[0], expiresAt: '2020-01-01T00:00:00Z' }, KEPT4[1], KEPT4[2]]) }); R.expired = await measure(p2, v, `expired-${sk}`); await p2.close();
    // typed fare (Type view then add Spirit; also United)
    const p3 = await page.context().newPage(); fl = await boot(p3, { ...v, trip: withOptions(KEPT4) });
    await fl.getByRole('button', { name: 'Type another total' }).click(); await p3.waitForTimeout(300); R.typedView = await measure(p3, v, `typedview-${sk}`);
    await fl.getByLabel('Airline for this fare').selectOption('United'); await fl.getByLabel('Total for this fare').fill('640'); await fl.getByRole('button', { name: 'Add to my fares' }).click(); await p3.waitForTimeout(400);
    R.typedAdded = await measure(p3, v, `typedadded-${sk}`); await p3.close();
    // DRAFTS kayak
    const p4 = await page.context().newPage(); fl = await boot(p4, v); await pasteDrafts(p4, fl);
    R.draftsKayak = await measure(p4, v, `drafts-kayak-${sk}`); R.draftsKayak.halo = await halo(p4, fl);
    R.draftsKayak.sorts = [];
    for (const k of ['suggested', 'cheapest', 'fastest', 'stops']) { await fl.locator(`[data-draft-sort] [data-sort="${k}"]`).click();
      R.draftsKayak.sorts.push(await p4.evaluate((k) => { const root = document.querySelector('[data-neu-flights]'); const rowsEl = [...root.querySelectorAll('[data-paste-draft]')]; return { k, tab: root.querySelector(`[data-sort="${k}"] [data-tab-answer]`).textContent.trim(), firstTxt: rowsEl[0].innerText.replace(/\s+/g, ' ').slice(0, 120), prices: rowsEl.map((r) => r.querySelector('[data-row-price]').textContent.split('\n')[0]) }; }, k)); }
    // popover
    await fl.locator('[data-filters-toggle]').click(); await p4.waitForTimeout(300); R.popover = await measure(p4, v, `drafts-popover-${sk}`);
    R.popover.rect = await p4.evaluate(() => { const r = document.querySelector('[data-filters-panel]').getBoundingClientRect(); const d = [...document.querySelectorAll('[data-filters-panel] button')].find((b) => /Done/.test(b.textContent)).getBoundingClientRect(); return { y: r.y, b: r.bottom, doneB: d.bottom, vh: innerHeight }; });
    await p4.keyboard.press('Escape');
    // zero result
    await fl.locator('[data-filters-toggle]').click(); const pop = fl.locator('[data-filters-panel]'); await pop.locator('[data-filter-airline="Southwest"]').getByRole('button', { name: 'Only' }).click(); await pop.locator('[data-filter-price]').first().click(); await pop.getByRole('button', { name: 'Done' }).click(); await p4.waitForTimeout(300);
    R.zero = await measure(p4, v, `drafts-zero-${sk}`); await fl.locator('[data-filters-clear]').click(); await p4.waitForTimeout(200);
    // multi keep
    const boxes = rows(fl).locator('input[type=checkbox]'); await boxes.nth(0).check(); await boxes.nth(2).check(); await boxes.nth(3).check();
    await fl.locator('[data-keep-bar]').getByRole('button', { name: /^Keep \d+ fares?$/ }).click(); await p4.waitForTimeout(300);
    R.multikeep = { stage: await fl.getAttribute('data-flights-stage'), kept: (await saved(p4)).flights.options.length, keptRows: await fl.locator('[data-paste-draft][data-kept]').count() };
    await p4.screenshot({ path: OUT + `drafts-multikept-${sk}.png` }); await p4.close();
    // DRAFTS skyscanner
    const p5 = await page.context().newPage(); fl = await boot(p5, v); await pasteDrafts(p5, fl, SKY); R.draftsSky = await measure(p5, v, `drafts-sky-${sk}`); await p5.close();
    // NOCOUNT: as listed
    const p6 = await page.context().newPage(); fl = await boot(p6, v); await pasteDrafts(p6, fl, NOCOUNT); R.nocount = await measure(p6, v, `drafts-nocount-${sk}`);
    R.nocount.chk = await p6.evaluate(() => [...document.querySelectorAll('[data-paste-draft] input[type=checkbox]')].map((c) => c.disabled)); R.nocount.keepDisabled = await fl.locator('[data-keep-bar]').getByRole('button', { name: /^Keep/ }).isDisabled();
    R.nocount.tabAnswers = await p6.evaluate(() => [...document.querySelectorAll('[data-tab-answer]')].map((e) => e.textContent.trim()));
    const trav = []; try { for (let n = 1; n <= 6; n++) { await fl.locator(`[data-paste-travelers] [data-travelers="${n}"]`).click({ timeout: 5000 }); trav.push({ n, dis: await rows(fl).first().locator('input[type=checkbox]').isDisabled() }); } } catch (e) { trav.push({ err: String(e).slice(0, 300) }); } R.nocount.trav = trav;
    await p6.close();
    fs.writeFileSync(OUT + `metrics-${sk}.json`, JSON.stringify(R, null, 1));
  });
}
