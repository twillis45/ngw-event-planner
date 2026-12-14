// INDEPENDENT SCORE HARNESS 2 (12/14/2026). Not product source.
import { test, expect } from '@playwright/test';
import fs from 'fs';
import { boot, pasteDrafts, rows, saved, geometry, KEPT4, withOptions, DESKTOP, IPAD_P, IPAD_L, PHONE, REAL, NOCOUNT } from './flightsBuildKit.mjs';
const OUT = new URL('../review-artifacts/flights-build-score-2/', import.meta.url).pathname;
const OLD = 'http://127.0.0.1:4298/ngw-event-planner/hostv2/';
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const J = {}; const save = (k, v) => { J[k] = v; fs.writeFileSync(OUT + 'metrics2-2.json', JSON.stringify(J, null, 1)); };
const SIZES = { d1440: DESKTOP, p820: IPAD_P, l1180: IPAD_L };

for (const side of ['new', 'old']) {
  test.describe(`phone ${side}`, () => {
    if (side === 'old') test.use({ baseURL: OLD });
    test(`phone 390 ${side}`, async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-12-14T12:00:00-05:00'));
      const r = {};
      let fl = await boot(page, { ...PHONE, trip: withOptions(KEPT4) }); await page.waitForTimeout(600);
      await page.screenshot({ path: OUT + `phone-${side}-compare.png` });
      const p2 = await page.context().newPage(); await p2.clock.setFixedTime(new Date('2026-12-14T12:00:00-05:00'));
      fl = await boot(p2, PHONE); await pasteDrafts(p2, fl); await p2.waitForTimeout(600);
      await p2.screenshot({ path: OUT + `phone-${side}-drafts.png` });
      r.showing = await p2.evaluate(() => { const e = document.querySelector('[data-draft-showing]'); const rg = e.getBoundingClientRect(); const nodes = [...e.childNodes].map((n) => n.nodeType + ':' + n.textContent); return { x: rg.x, y: rg.y, w: rg.width, h: rg.height, nodes, text: e.textContent, font: getComputedStyle(e).font, ls: getComputedStyle(e).letterSpacing, fvn: getComputedStyle(e).fontVariantNumeric, kern: getComputedStyle(e).fontKerning }; });
      // experiment: collapse the text into ONE text node and re-shoot
      await p2.evaluate(() => { const e = document.querySelector('[data-draft-showing]'); e.textContent = e.textContent; });
      await p2.waitForTimeout(200); await p2.screenshot({ path: OUT + `phone-${side}-drafts-onenode.png` });
      save('phone_' + side, r);
    });
  });
}

test('probes: short heights, 507 split view, page-wide type, thumb zone, sidebar width, tiles, purchase, brute-force sorts', async ({ page }) => {
  test.setTimeout(400_000);
  const R = {};
  // (a) popover at short heights
  R.pop = {};
  for (const [w, h] of [[1180, 640], [820, 640], [1180, 700], [1024, 768]]) {
    const p = await page.context().newPage(); const fl = await boot(p, { w, h }); await pasteDrafts(p, fl);
    await fl.locator('[data-filters-toggle]').click(); await p.waitForTimeout(300);
    R.pop[`${w}x${h}`] = await p.evaluate(() => { const pop = document.querySelector('[data-filters-panel]'); const r = pop.getBoundingClientRect(); const d = [...pop.querySelectorAll('button')].find((b) => /Done/.test(b.textContent)).getBoundingClientRect(); const cs = getComputedStyle(pop);
      return { top: r.top, bottom: r.bottom, doneTop: d.top, doneBottom: d.bottom, vh: innerHeight, scrolls: pop.scrollHeight > pop.clientHeight || [...pop.querySelectorAll('*')].some((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight), doneOnScreen: d.bottom <= innerHeight && d.top >= 0 }; });
    await p.screenshot({ path: OUT + `pop-${w}x${h}.png` }); await p.close();
  }
  // (b) split view 507 wide x 1024 high
  R.split = {};
  for (const [name, mk] of [['drafts', async (p, v) => { const fl = await boot(p, v); await pasteDrafts(p, fl); return fl; }], ['nocount', async (p, v) => { const fl = await boot(p, v); await pasteDrafts(p, fl, NOCOUNT); return fl; }], ['compare', async (p, v) => boot(p, { ...v, trip: withOptions(KEPT4) })]]) {
    const v = { w: 507, h: 1024 }; const p = await page.context().newPage(); const fl = await mk(p, v);
    R.split[name] = await p.evaluate(() => { const root = document.querySelector('[data-neu-flights]'); const clip = [...root.querySelectorAll('button,input,label,select')].filter((e) => e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5)).map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 20)); return { scrollW: document.documentElement.scrollWidth, innerW: innerWidth, clip, wide: matchMedia('(min-width: 720px)').matches }; });
    await p.screenshot({ path: OUT + `split507-${name}.png` }); await p.close();
  }
  // (c) page-wide largest type, thumb zone, sidebar real width, tiles, purchase words
  R.page = {};
  for (const [sk, v] of Object.entries(SIZES)) {
    const p = await page.context().newPage(); const fl = await boot(p, { ...v, trip: withOptions(KEPT4) });
    const hits = p.__hits;
    const o = await p.evaluate(() => { const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; let big = { fs: 0 }; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let x = w.nextNode(); x; x = w.nextNode()) { const e = x.parentElement; const t = x.textContent.trim(); if (!t || !vis(e) || e.closest('[aria-hidden=true],script,style')) continue; const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs > big.fs) big = { fs, t: t.slice(0, 20) }; }
      const row = document.querySelector('[data-fare-row]'); const rr = row.getBoundingClientRect(); const rp = row.querySelector('[data-row-price]'); const list = row.parentElement.getBoundingClientRect(); const side = document.querySelector('[data-flights-panel]').getBoundingClientRect();
      const btn = [...document.querySelectorAll('[data-flights-panel] button')].filter(vis).map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), cy: r.top + r.height / 2, h: r.height }; });
      const names = [...document.querySelectorAll('[data-neu-flights] button')].map((b) => b.textContent.trim()).filter((t) => /buy|purchase|pay|checkout|book now|reserve/i.test(t));
      return { bigPage: big, rowW: rr.width, listW: list.width, rowH: rr.height, rowPriceFs: parseFloat(getComputedStyle(rp.querySelector('b,strong,span') || rp).fontSize), panel: { x: side.x, y: side.y, w: side.width, h: side.height }, panelBtns: btn, vh: innerHeight, vw: innerWidth, purchaseButtons: names, rightEdge: Math.max(...[...document.querySelectorAll('[data-neu-flights] *')].filter(vis).map((e) => e.getBoundingClientRect().right)) }; });
    o.hits = hits; R.page[sk] = o;
    // tiles on every surface naming an airline
    const surf = {}; const tileOf = (el) => el.evaluate((e) => { const rows = [...e.querySelectorAll('.neu-fl-mark')]; return rows.map((m) => (m.textContent.trim() || (m.querySelector('img') ? 'img' : 'EMPTY'))); });
    surf.panel = await tileOf(fl.locator('[data-flights-panel]')); surf.changes = await p.evaluate(() => [...document.querySelectorAll('[data-flights-changes] .neu-fl-change')].map((c) => ({ t: c.textContent.slice(0, 30), mark: !!c.querySelector('.neu-fl-mark') })));
    await fl.locator('[data-fare-row]').nth(1).locator('[data-row-action]').click(); await p.waitForTimeout(300);
    surf.choose = await p.evaluate(() => { const root = document.querySelector('[data-neu-flights]'); return { airlineText: [...root.querySelectorAll('*')].filter((e) => !e.children.length && /(Delta|American|JetBlue|Southwest)/.test(e.textContent) ).length, marks: root.querySelectorAll('.neu-fl-mark').length, notChosen: [...root.querySelectorAll('[data-not-chosen]')].map((n) => ({ t: n.textContent.slice(0, 40), mark: !!n.querySelector('.neu-fl-mark') })) }; });
    await p.screenshot({ path: OUT + `choose2-${sk}.png` }); R.page[sk].surf = surf; await p.close();
  }
  save('probes', R);
});

test('independent sorts, layover boundary, as-listed gate for 1..6, expired row at 1180', async ({ page }) => {
  test.setTimeout(400_000);
  const R = {};
  const mins = (s) => { const h = /(\d+)\s*h/.exec(s); const m = /(\d+)\s*m(?!\w)/.exec(s); return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0); };
  const p = await page.context().newPage(); const fl = await boot(p, DESKTOP); await pasteDrafts(p, fl);
  // brute force from the rows' own text: price, total travel, stops
  const data = await p.evaluate(() => [...document.querySelectorAll('[data-paste-draft]')].map((li) => ({ t: li.innerText.replace(/\s+/g, ' '), price: +li.querySelector('[data-row-price]').textContent.split('per person')[0].replace(/[^0-9.]/g, '') })));
  const parse = (t) => { const durs = [...t.matchAll(/(?:Nonstop|\d+ stops?)\s*·\s*((?:\d+h)?(?:\s*\d+m)?)/g)].map((m) => mins(m[1])); const stops = [...t.matchAll(/(Nonstop|(\d+) stops?)/g)].map((m) => (m[1] === 'Nonstop' ? 0 : +m[2])); return { dur: durs.length >= 2 ? durs[0] + durs[1] : null, stops: stops.length >= 2 ? stops[0] + stops[1] : null, n: durs.length }; };
  const rowsP = data.map((d) => ({ price: d.price, ...parse(d.t) }));
  const minPrice = Math.min(...rowsP.map((r) => r.price)); const minDur = Math.min(...rowsP.filter((r) => r.dur != null).map((r) => r.dur)); const minStops = Math.min(...rowsP.filter((r) => r.stops != null).map((r) => r.stops));
  R.brute = { rowsP, minPrice, minDur, minStops, tabs: await p.evaluate(() => [...document.querySelectorAll('[data-tab-answer]')].map((e) => e.textContent.trim())) };
  await p.close();
  // layover boundary
  R.layover = {};
  for (const lay of ['3h 59m', '4h 00m', '4h 01m']) { const q = await page.context().newPage(); const f = await boot(q, DESKTOP); await pasteDrafts(q, f, REAL.replace('HOU 4h 00m layover', 'HOU ' + lay + ' layover'));
    await f.locator('[data-filters-toggle]').click(); await f.locator('[data-filters-panel]').getByRole('button', { name: 'Layovers 4h or less' }).click(); await f.locator('[data-filters-panel]').getByRole('button', { name: 'Done' }).click(); R.layover[lay] = await f.locator('[data-draft-showing]').innerText(); await q.close(); }
  R.layover.base = REAL.match(/.{0,30}layover.{0,20}/g).slice(0, 4);
  // as-listed gate for n = 1..6 on fresh pages
  R.gate = [];
  for (let n = 1; n <= 6; n++) { const q = await page.context().newPage(); const f = await boot(q, DESKTOP); await pasteDrafts(q, f, NOCOUNT);
    const before = { dis: await rows(f).first().locator('input[type=checkbox]').isDisabled(), tabs: await q.evaluate(() => [...document.querySelectorAll('[data-tab-answer]')].map((e) => e.textContent.trim())) };
    await f.locator(`[data-paste-travelers] [data-travelers="${n}"]`).click({ timeout: 8000 }); await q.waitForTimeout(250);
    const after = await q.evaluate(() => ({ price: document.querySelector('[data-paste-draft] [data-row-price]').textContent.replace(/\s+/g, ' '), tabs: [...document.querySelectorAll('[data-tab-answer]')].map((e) => e.textContent.trim()), group: !!document.querySelector('[data-paste-travelers]'), dis: document.querySelector('[data-paste-draft] input[type=checkbox]').disabled }));
    R.gate.push({ n, before, after }); if (n === 3) await q.screenshot({ path: OUT + 'gate-3-after.png' }); await q.close(); }
  // expired row at three sizes: overlap and height
  R.expired = {};
  for (const [sk, v] of Object.entries(SIZES)) { const q = await page.context().newPage(); const f = await boot(q, { ...v, trip: withOptions([{ ...KEPT4[0], expiresAt: '2020-01-01T00:00:00Z' }, KEPT4[1], KEPT4[2]]) });
    R.expired[sk] = await q.evaluate(() => { const row = document.querySelector('[data-fare-row][data-expired]'); const rr = row.getBoundingClientRect(); const bs = [...row.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height, r: r.right }; });
      const inter = (a, b) => !(a.r <= b.x || b.r <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y); const ov = []; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) if (inter(bs[i], bs[j])) ov.push([bs[i].t, bs[j].t]);
      const txt = row.querySelector('p, [class*=expired], .neu-fl-notes') ; const clipped = [...row.querySelectorAll('button')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent.trim());
      return { rowH: rr.height, rowW: rr.width, buttons: bs, overlaps: ov, clippedButtons: clipped, vh: innerHeight, nextRowTop: document.querySelectorAll('[data-fare-row]')[1].getBoundingClientRect().top }; }); await q.close(); }
  save('sorts', R);
});
