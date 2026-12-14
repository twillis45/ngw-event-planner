// INDEPENDENT RE-SCORE HARNESS (12/14/2026, score 2). Not product source. Measures the four builder fixes on the built bundle (new) and on a
// scratch build with the four faults put back (fault, port 4299), the touch rotation, the 507 split view, the after-pick phone, and the open items.
import { test, expect } from '@playwright/test';
import fs from 'fs';
import { boot, pasteDrafts, rows, saved, KEPT4, withOptions, DESKTOP, IPAD_P, IPAD_L, PHONE, REAL, NOCOUNT } from './flightsBuildKit.mjs';
const OUT = new URL('../review-artifacts/flights-build-score-2/', import.meta.url).pathname;
const FAULT = 'http://127.0.0.1:4299/ngw-event-planner/hostv2/';
const OLD = 'http://127.0.0.1:4298/ngw-event-planner/hostv2/';
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const J = {}; const save = (k, v) => { J[k] = v; fs.writeFileSync(OUT + `metrics-b-${k}.json`, JSON.stringify(v, null, 1)); };
const EXP = withOptions([{ ...KEPT4[0], expiresAt: '2020-01-01T00:00:00Z' }, KEPT4[1], KEPT4[2]]);

const expiredProbe = (page) => page.evaluate(() => {
  const row = document.querySelector('[data-fare-row][data-expired]'); const rr = row.getBoundingClientRect();
  const bs = [...row.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: r.right }; });
  const inter = (a, b) => !(a.r <= b.x || b.r <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y); const ov = [];
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) if (inter(bs[i], bs[j])) ov.push([bs[i].t, bs[j].t]);
  const clipped = [...row.querySelectorAll('button')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent.trim());
  const all = [...document.querySelectorAll('[data-fare-row]')]; const live = all.filter((r) => !r.hasAttribute('data-expired'));
  const lp = live[0] && live[0].querySelector('[data-row-price]'); const lpb = lp ? Math.round(lp.getBoundingClientRect().bottom) : null;
  const pricesInView = live.filter((r) => r.querySelector('[data-row-price]').getBoundingClientRect().bottom <= innerHeight).length;
  const wide = [...document.querySelectorAll('[data-neu-flights] *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).length;
  return { rowH: Math.round(rr.height), rowW: Math.round(rr.width), buttons: bs.map(({ r, ...k }) => k), overlaps: ov, clipped, vh: innerHeight, firstLivePriceBottom: lpb, livePricesOnScreen: pricesInView, liveRows: live.length, pastRight: wide, scrollW: document.documentElement.scrollWidth,
    pass: ov.length === 0 && clipped.length === 0 && rr.height <= 220 && lpb != null && lpb <= innerHeight };
});

for (const side of ['new', 'fault']) test.describe(`fixes ${side}`, () => {
  if (side === 'fault') test.use({ baseURL: FAULT });
  test(`F1 expired row ${side}`, async ({ page }) => {
    test.setTimeout(200_000); const R = {};
    for (const [k, v] of [['1440x900', DESKTOP], ['820x1180', IPAD_P], ['1180x820', IPAD_L], ['1024x768', { w: 1024, h: 768 }], ['507x1024', { w: 507, h: 1024 }]]) {
      const p = await page.context().newPage(); await boot(p, { ...v, trip: EXP }); await p.waitForTimeout(300);
      R[k] = (v.w >= 720) ? await expiredProbe(p) : { note: 'phone layout: no [data-fare-row]', rows: await p.locator('[data-neu-flights] .neu-fl-card').count() };
      if (side === 'new' && k === '1180x820') { await p.screenshot({ path: OUT + 'expired-l1180-new.png' }); await p.evaluate(() => document.querySelector('[data-fare-row][data-expired]').scrollIntoView({ block: 'start' })); await p.waitForTimeout(150); await p.screenshot({ path: OUT + 'expired-l1180-new-rowtop.png' }); }
      if (side === 'fault' && k === '1180x820') await p.screenshot({ path: OUT + 'expired-l1180-fault.png' });
      await p.close();
    }
    save('F1_' + side, R);
  });
  test(`F2 every Remove removes ${side}`, async ({ page }) => {
    test.setTimeout(300_000); const R = {};
    for (const [k, v] of [['1440x900', DESKTOP], ['820x1180', IPAD_P], ['390x844', PHONE]]) {
      R[k] = [];
      for (let i = 0; i < 4; i++) {
        const p = await page.context().newPage(); const fl = await boot(p, { ...v, trip: withOptions(KEPT4) }); const air = KEPT4[i].airline;
        const before = (await saved(p)).flights.options.length;
        await fl.getByRole('button', { name: 'Remove ' + air }).click(); await p.waitForTimeout(350);
        const after = (await saved(p)).flights.options; R[k].push({ air, before, after: after.length, gone: !after.some((o) => o.airline === air) }); await p.close();
      }
    }
    save('F2_' + side, R);
  });
  test(`F3 traveler control ${side}`, async ({ page }) => {
    test.setTimeout(300_000); const R = {};
    for (const [k, v] of [['390x844', PHONE], ['820x1180', IPAD_P], ['1180x820', IPAD_L], ['1440x900', DESKTOP]]) {
      const p = await page.context().newPage(); const fl = await boot(p, v); await pasteDrafts(p, fl, NOCOUNT);
      const grp = fl.locator('[data-paste-travelers]'); const price = () => p.evaluate(() => document.querySelector('[data-paste-draft] [data-row-price]').textContent.replace(/\s+/g, ' ').trim());
      const o = { before: await grp.count(), priceBefore: await price() };
      const pick = async (n) => { const b = fl.locator(`[data-paste-travelers] [data-travelers="${n}"]`); await b.click({ timeout: 4000 }); await p.waitForTimeout(250); };
      try { await pick(2); o.after2 = await grp.count(); o.price2 = await price(); o.pressed2 = await fl.locator('[data-paste-travelers] [aria-pressed="true"]').count();
        await pick(3); o.after3 = await grp.count(); o.price3 = await price(); o.pressed3 = await p.evaluate(() => [...document.querySelectorAll('[data-paste-travelers] [data-travelers]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('data-travelers')));
        o.keepBar = await fl.locator('[data-keep-bar]').count() ? (await fl.locator('[data-keep-bar]').innerText()).replace(/\s+/g, ' ') : null; o.ok = /185\.33/.test(o.price3) && /278/.test(o.price2);
      } catch (e) { o.err = String(e).slice(0, 160); o.ok = false; }
      if (side === 'new') await p.screenshot({ path: OUT + `travelers-after-${k}.png` });
      R[k] = o; await p.close();
    }
    save('F3_' + side, R);
  });
  test(`F4 507 split ${side}`, async ({ page }) => {
    test.setTimeout(200_000); const R = {};
    for (const [name, mk] of [['drafts', async (p, v) => { const fl = await boot(p, v); await pasteDrafts(p, fl); return fl; }], ['nocount', async (p, v) => { const fl = await boot(p, v); await pasteDrafts(p, fl, NOCOUNT); return fl; }], ['compare', async (p, v) => boot(p, { ...v, trip: withOptions(KEPT4) })]]) {
      for (const w of [507, 480]) {
        const v = { w, h: 1024 }; const p = await page.context().newPage(); await mk(p, v);
        R[name + w] = await p.evaluate(() => { const root = document.querySelector('[data-neu-flights]'); const vis = (e) => e.getClientRects().length;
          const clip = [...root.querySelectorAll('button,input,label,select')].filter((e) => vis(e) && (e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5)).map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 20));
          const scrollers = [...root.querySelectorAll('*')].filter((e) => vis(e) && /(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1).map((e) => String(e.className).slice(0, 30));
          return { scrollW: document.documentElement.scrollWidth, innerW: innerWidth, clip, scrollers, pass: clip.length === 0 && scrollers.length === 0 }; });
        if (side === 'new' && w === 507) await p.screenshot({ path: OUT + `split507-${name}-new.png` });
        await p.close();
      }
    }
    save('F4_' + side, R);
  });
});

// phone after a traveler pick: new versus the old (pre-redesign) bundle, and the pre-pick states are compared by pixels in the d spec
for (const side of ['new', 'old']) test.describe(`phone pick ${side}`, () => {
  if (side === 'old') test.use({ baseURL: OLD });
  test(`phone after pick ${side}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-14T12:00:00-05:00'));
    const fl = await boot(page, PHONE); await pasteDrafts(page, fl, NOCOUNT); await page.waitForTimeout(400);
    await page.screenshot({ path: OUT + `phone-prepick-${side}.png`, fullPage: true });
    const grp = fl.locator('[data-paste-travelers]'); const R = { before: await grp.count() };
    await fl.locator('[data-travelers="2"]').first().click(); await page.waitForTimeout(400);
    await page.screenshot({ path: OUT + `phone-afterpick-${side}.png`, fullPage: true });
    R.after = await grp.count();
    R.afterGeom = await page.evaluate(() => { const g = document.querySelector('[data-paste-travelers]'); if (!g) return null; const bs = [...g.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), pressed: b.getAttribute('aria-pressed') }; });
      const row = g.querySelector('.neu-fl-chiprow'); return { btns: bs, chiprowScrolls: row ? row.scrollWidth > row.clientWidth + 1 : null, scrollW: document.documentElement.scrollWidth, small: bs.filter((b) => b.h < 44), rowH: row ? Math.round(row.getBoundingClientRect().height) : null }; });
    R.pageH = await page.evaluate(() => document.documentElement.scrollHeight);
    save('phonepick_' + side, R);
  });
});

// the touch rotation, one session each
test.describe('rotation (touch)', () => {
  test.use({ hasTouch: true });
  const turn = async (page, v) => { await page.setViewportSize({ width: v.w, height: v.h }); await page.waitForTimeout(500); };
  const ring = (page) => page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const cs = getComputedStyle(a); const lab = a.closest('label'); const rg = (el) => { const c = getComputedStyle(el); return (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2) || /0px 0px 0px [2-9]px/.test(c.boxShadow); };
    return { who: (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 30), ring: rg(a) || (!!lab && rg(lab)) }; });
  const inView = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
  const reachable = async (page, loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && !!top && (top === el || el.contains(top)); });
  const mark = (page, sel) => page.evaluate((s) => document.querySelectorAll(s).forEach((e) => { e.__m = 1; }), sel);
  const kept = (page, sel) => page.evaluate((s) => { const a = [...document.querySelectorAll(s)]; return a.length > 0 && a.every((e) => e.__m === 1); }, sel);
  const over = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

  test('R1 compare: sort tab, focused fare, keyboard focus ring, commit reachable, screenshots', async ({ page }) => {
    test.setTimeout(200_000); const R = [];
    const fl = await boot(page, { ...IPAD_L, trip: withOptions(KEPT4) }); const fare = fl.locator('[data-fare-row]');
    await mark(page, '[data-neu-flights]'); await mark(page, '[data-fare-row]'); await mark(page, '[data-flights-panel]');
    await fl.locator('[data-compare-sort-key="fastest"]').tap(); await page.waitForTimeout(200);
    await fare.nth(2).locator('.neu-fl-air').tap(); await page.waitForTimeout(200);
    const air = (await fare.nth(2).locator('.neu-fl-air').innerText()).trim();
    const pre = { sortFastest: await fl.locator('[data-compare-sort-key="fastest"]').getAttribute('aria-pressed'), focused: await fare.nth(2).getAttribute('data-focused') !== null, panel: (await fl.locator('[data-flights-panel] [data-panel-airline]').innerText()).trim() };
    await page.keyboard.press('Tab'); await fl.locator('[data-compare-sort-key="cheapest"]').focus(); // keyboard modality then focus on a tab: halo ring expected
    const ringBefore = await ring(page); const whoBefore = ringBefore && ringBefore.who;
    for (const v of [IPAD_P, IPAD_L, IPAD_P, IPAD_L]) {
      await turn(page, v);
      R.push({ at: `${v.w}x${v.h}`, noRemount: await kept(page, '[data-neu-flights]') && await kept(page, '[data-fare-row]') && await kept(page, '[data-flights-panel]'),
        sortFastest: await fl.locator('[data-compare-sort-key="fastest"]').getAttribute('aria-pressed'), focusedRow: await fare.nth(2).getAttribute('data-focused') !== null, panelAir: (await fl.locator('[data-flights-panel] [data-panel-airline]').innerText()).trim(), air,
        focusedInView: await inView(fare.nth(2)), commitReachable: await reachable(page, fare.nth(2).locator('[data-row-action]')), overflowPx: await over(page), activeRing: await ring(page), sameFocus: ((await ring(page)) || {}).who === whoBefore, scrollY: await page.evaluate(() => Math.round(scrollY)) });
      if (v === IPAD_P && R.length === 1) await page.screenshot({ path: OUT + 'rot-compare-p820.png' });
      if (v === IPAD_L && R.length === 2) await page.screenshot({ path: OUT + 'rot-compare-l1180.png' });
    }
    save('R1', { pre, ringBefore, R });
  });
  test('R2 drafts: ticks, sort, scroll anchor, open popover with focus, keep bar', async ({ page }) => {
    test.setTimeout(200_000); const R = [];
    const fl = await boot(page, { ...IPAD_L }); await pasteDrafts(page, fl);
    await mark(page, '[data-neu-flights]'); await mark(page, '[data-paste-draft]'); await mark(page, '[data-filters-toggle]');
    const boxes = rows(fl).locator('input[type="checkbox"]'); await boxes.nth(1).check(); await boxes.nth(3).check(); await boxes.nth(8).check();
    await fl.locator('[data-draft-sort] [data-sort="fastest"]').tap();
    const ids = () => rows(fl).evaluateAll((els) => els.filter((li) => li.querySelector('input[type="checkbox"]').checked).map((li) => li.innerText.replace(/\s+/g, ' ').slice(0, 40)).sort());
    const t0 = await ids(); const anchor = rows(fl).nth(7); const anchorTxt = (await anchor.innerText()).slice(0, 30); await anchor.evaluate((el) => el.scrollIntoView({ block: 'start' })); await page.waitForTimeout(150);
    for (const v of [IPAD_P, IPAD_L, IPAD_P]) { await turn(page, v);
      R.push({ at: `${v.w}x${v.h}`, noRemount: await kept(page, '[data-neu-flights]') && await kept(page, '[data-paste-draft]') && await kept(page, '[data-filters-toggle]'), ticksSame: JSON.stringify(await ids()) === JSON.stringify(t0), sort: await fl.locator('[data-draft-sort] [data-sort="fastest"]').getAttribute('aria-pressed'),
        bar: (await fl.locator('[data-keep-bar]').innerText()).replace(/\s+/g, ' ').slice(0, 40), anchorInView: await inView(rows(fl).nth(7)), keepReachable: await reachable(page, fl.locator('[data-keep-bar]').getByRole('button', { name: /^Keep/ })), overflowPx: await over(page) }); }
    await page.screenshot({ path: OUT + 'rot-drafts-p820.png' });
    await rows(fl).first().evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await fl.locator('[data-filters-toggle]').tap(); const pop = fl.locator('[data-filters-panel]'); await expect(pop).toBeVisible();
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    const fid = () => page.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 40) : ''; }); const was = await fid(); const P = [];
    for (const v of [IPAD_L, IPAD_P, IPAD_L]) { await turn(page, v); const r = await pop.evaluate((el) => { const b = el.getBoundingClientRect(); const d = [...el.querySelectorAll('button')].find((x) => /Done/.test(x.textContent)).getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), doneBottom: Math.round(d.bottom), vh: innerHeight }; });
      P.push({ at: `${v.w}x${v.h}`, open: await pop.isVisible(), focusSame: (await fid()) === was, focusInside: await page.evaluate(() => document.querySelector('[data-filters-panel]').contains(document.activeElement)), ring: await ring(page), ...r, doneReachable: await reachable(page, pop.getByRole('button', { name: 'Done' })) }); }
    await page.screenshot({ path: OUT + 'rot-drafts-popover-l1180.png' });
    await page.keyboard.press('Escape');
    save('R2', { R, P, was, anchorTxt, t0 });
  });
  test('R3 traveler pick and R4 typed total', async ({ page }) => {
    test.setTimeout(200_000); const R = [];
    let fl = await boot(page, { ...IPAD_P }); await pasteDrafts(page, fl, NOCOUNT); await mark(page, '[data-neu-flights]');
    await fl.locator('[data-paste-travelers] [data-travelers="2"]').tap(); await rows(fl).first().locator('input[type="checkbox"]').check();
    const pr = () => rows(fl).first().locator('[data-row-price]').innerText().then((t) => t.replace(/\s+/g, ' '));
    for (const v of [IPAD_L, IPAD_P]) { await turn(page, v); R.push({ at: `${v.w}x${v.h}`, noRemount: await kept(page, '[data-neu-flights]'), price: await pr(), checked: await rows(fl).first().locator('input[type="checkbox"]').isChecked(), pressed2: await fl.locator('[data-paste-travelers] [data-travelers="2"]').getAttribute('aria-pressed'), controlPresent: await fl.locator('[data-paste-travelers]').count() }); }
    await fl.locator('[data-paste-travelers] [data-travelers="3"]').tap(); await page.waitForTimeout(250); R.push({ at: 'after rotation, picked 3', price: await pr() });
    const p2 = await page.context().newPage(); fl = await boot(p2, { ...IPAD_P, trip: withOptions(KEPT4) });
    await fl.getByRole('button', { name: 'Type another total' }).click(); await fl.getByLabel('Airline for this fare').selectOption('Spirit'); const field = fl.getByLabel('Total for this fare'); await field.tap(); await p2.keyboard.type('650'); const T = [];
    for (const v of [IPAD_L, IPAD_P]) { await turn(p2, v); T.push({ at: `${v.w}x${v.h}`, value: await field.inputValue(), airline: await fl.getByLabel('Airline for this fare').inputValue(), focusInField: await p2.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label')), addReachable: await reachable(p2, fl.getByRole('button', { name: 'Add to my fares' })), overflowPx: await over(p2) }); }
    await fl.getByRole('button', { name: 'Add to my fares' }).click(); T.push({ saved: (await saved(p2)).flights.options.at(-1) });
    save('R3R4', { R, T });
  });
});

// open items, measured only (not credited or penalized beyond the numbers)
test('O top of screen, 4th price, Keep bar, page-wide largest type', async ({ page }) => {
  test.setTimeout(300_000); const R = {};
  const big = () => page.evaluate(() => { const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; let b = { fs: 0 }; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let x = w.nextNode(); x; x = w.nextNode()) { const e = x.parentElement; const t = x.textContent.trim(); if (!t || !vis(e) || e.closest('[aria-hidden=true],script,style')) continue; const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs > b.fs) b = { fs, t: t.slice(0, 22), top: Math.round(r.top) }; } return b; });
  for (const [k, v] of [['1440x900', DESKTOP], ['820x1180', IPAD_P], ['1180x820', IPAD_L]]) {
    const p = await page.context().newPage(); let fl = await boot(p, v); await pasteDrafts(p, fl);
    R['drafts_' + k] = await p.evaluate(() => { const rs = [...document.querySelectorAll('[data-paste-draft]')]; const bar = document.querySelector('[data-keep-bar]'); const bb = bar && bar.getBoundingClientRect();
      const covered = bb ? rs.map((r, i) => ({ i, c: r.getBoundingClientRect().bottom > bb.top && r.getBoundingClientRect().top < bb.bottom && bb.top < innerHeight })).filter((x) => x.c).map((x) => x.i) : [];
      const fp = rs[0].querySelector('[data-row-price]').getBoundingClientRect(); const fa = rs[0].querySelector('input[type=checkbox]').getBoundingClientRect();
      return { firstPriceTop: Math.round(fp.top), firstPriceBottom: Math.round(fp.bottom), firstActionTop: Math.round(fa.top), vh: innerHeight, pricesInView: rs.filter((r) => r.querySelector('[data-row-price]').getBoundingClientRect().bottom <= innerHeight).length, bar: bb ? { top: Math.round(bb.top), h: Math.round(bb.height), text: bar.innerText.replace(/\s+/g, ' ').slice(0, 40) } : null, rowsCoveredByBar: covered }; });
    R['drafts_' + k].bigType = await big(); await p.screenshot({ path: OUT + `drafts-${k}.png` }); await p.close();
    const q = await page.context().newPage(); fl = await boot(q, { ...v, trip: withOptions(KEPT4) });
    R['compare_' + k] = await q.evaluate(() => { const rs = [...document.querySelectorAll('[data-fare-row]')]; return { vh: innerHeight, pricesInView: rs.filter((r) => r.querySelector('[data-row-price]').getBoundingClientRect().bottom <= innerHeight).length, rows: rs.length, fourthBottom: Math.round(rs[3].querySelector('[data-row-price]').getBoundingClientRect().bottom), firstPriceTop: Math.round(rs[0].querySelector('[data-row-price]').getBoundingClientRect().top) }; });
    R['compare_' + k].bigType = await big(); await q.screenshot({ path: OUT + `compare4-${k}.png` }); await q.close();
  }
  save('O', R);
});
