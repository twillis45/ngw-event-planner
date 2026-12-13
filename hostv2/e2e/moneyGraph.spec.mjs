// ─── YOUR MONEY, THE GRAPH ON A PHONE (?neu=1; canvas MN7 "the well", MN11 over the way back) ─────────────────────
// Owner 12/13/2026: "the mobile money graph is not presented well". The canvas draws the well NARROW (118 x 360) with
// its legend BESIDE it (a swatch, the name and the figure for every band, the line and what it is, "Spent so far"),
// no text inside the picture. The phone drew it full width with names laid over the bands, the spent line cutting
// through a name, the hatch under the text, and small bands left unnamed. These specs MEASURE at 360, 390 and 430,
// dark and light, under budget and over budget: nothing clipped, no two texts overlapping, 11px floor, 44px targets,
// 4.5:1 text, 3:1 marks, every number shown, and a scale that is honest.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll } from './neuBoardMeasure.mjs';

const base = { id: 'e2e-mg', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };
const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const SCEN = { under: { ...base, totalBudget: 2000, vendors: V }, over: { ...base, totalBudget: 600, vendors: V } };
const money = (s) => Number(String(s).replace(/[^\d.]/g, ''));

// everything measured is read from the page; the figures are compared with the figures the screen itself prints
const read = () => {
  const px = (c) => { const k = document.createElement('canvas'); k.width = k.height = 1; const x = k.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3]));
  const bgOf = (el) => { const stack = []; for (let e = el; e; e = e.parentElement) stack.push(e); let acc = [255, 255, 255]; for (const e of stack.reverse()) { const c = px(getComputedStyle(e).backgroundColor); if (c[3] > 0) acc = over(c, acc); } return acc; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const card = document.querySelector('[data-money-card]');
  const wq = card.querySelector('[data-money-wq]');
  const w = wq.getBoundingClientRect();
  const wellBg = bgOf(wq.querySelector('.neu-wq-in'));
  const bands = [...wq.querySelectorAll('.neu-wq-band')].map((b) => { const r = b.getBoundingClientRect(); const c = px(getComputedStyle(b).backgroundColor); return { h: r.height, ratio: ratio(over(c, wellBg), wellBg), key: b.className }; });
  const line = wq.querySelector('.neu-wq-line'); const spent = wq.querySelector('.neu-wq-spent');
  const lr = line.getBoundingClientRect();
  const sr = spent && spent.getBoundingClientRect();
  const inner = wq.querySelector('.neu-wq-in').getBoundingClientRect();
  const lineRatio = ratio(px(getComputedStyle(line).backgroundColor), wellBg);
  const spentRatio = spent ? ratio(px(getComputedStyle(spent).borderTopColor), wellBg) : null;
  const past = wq.querySelector('[data-money-past]');
  // text boxes: every element in the card that directly holds text
  const texts = [...card.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
    .map((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); const cs = getComputedStyle(e); return { t: e.textContent.trim().slice(0, 30), l: b.left, r: b.right, tp: b.top, bt: b.bottom, fs: parseFloat(cs.fontSize), ratio: ratio(px(cs.color), bgOf(e)), inWell: wq.contains(e), cl: e.scrollWidth > e.clientWidth + 1 }; });
  const leg = document.querySelector('[data-money-leg]');
  const legRows = leg ? [...leg.querySelectorAll('[data-leg-band]')].map((b) => ({ name: b.querySelector('span:not(.neu-vp-swatch)').textContent.trim(), amt: b.querySelector('b').textContent.trim(), sw: b.querySelector('.neu-vp-swatch') ? b.querySelector('.neu-vp-swatch').getBoundingClientRect().width : 0 })) : null;
  const rowsEl = document.querySelector('[data-money-rows]'); const rr = rowsEl && rowsEl.getBoundingClientRect(); const firstBand = wq.querySelector('.neu-wq-band'); const fb = firstBand.getBoundingClientRect();
  const cr = card.getBoundingClientRect();
  return { rows: rr && { l: rr.left, w: rr.width }, band: { l: fb.left, r: fb.right }, lineBox: { l: lr.left, r: lr.right }, vw: innerWidth, well: { l: w.left, r: w.right, t: w.top, b: w.bottom, w: w.width, h: w.height }, inner: { t: inner.top, b: inner.bottom, h: inner.height }, bands, lineY: lr.top + lr.height / 2, spentY: sr ? sr.top : null, lineRatio, spentRatio, hatched: !!past, texts, legRows, legText: leg ? leg.innerText : null, card: { l: cr.left, r: cr.right }, legBox: leg ? (() => { const b = leg.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; })() : null };
};

for (const w of [360, 390, 430]) for (const theme of ['dark', 'light']) for (const [kind, plan] of Object.entries(SCEN)) {
  test(`graph ${kind} at ${w} ${theme}: legend beside the well, nothing overlapping, honest scale`, async ({ page }) => {
    test.skip(page.viewportSize().width > 600 && w !== 430, 'phone widths are set per test');
    await page.setViewportSize({ width: w, height: { 360: 780, 390: 844, 430: 932 }[w] });
    await bootNeu(page, plan, { section: 'Your money', query: '&neu=1&theme=' + theme });
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme')), 'the theme under test is the one on the page').toBe(theme);
    await page.locator('[data-money-card]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const g = await page.evaluate(read);


    // 0. THE BOARD'S WIDTHS (MN7 at 390: 24px screen padding, a 342px column; the well 118 x 360 at the column's left edge,
    //    an 18px gap, the legend taking the rest; bands 8px inside the walls; the line overhanging 6px each side; the rows the full column)
    const col = g.vw - 48;
    expect(Math.abs(g.well.l - 24), 'well starts at the 24px screen padding').toBeLessThanOrEqual(1);
    expect(Math.abs(g.card.l - 24) + Math.abs(g.card.r - (g.vw - 24)), 'the picture spans the column').toBeLessThanOrEqual(2);
    expect(Math.abs(g.rows.l - 24) + Math.abs(g.rows.w - col), 'the rows span the column ' + col).toBeLessThanOrEqual(2);
    expect(Math.abs(g.legBox.l - (g.well.r + 18)), '18px gap between well and legend').toBeLessThanOrEqual(1);
    expect(Math.abs((g.legBox.r - g.legBox.l) - (col - 118 - 18)), 'legend column takes the rest (206 at 390)').toBeLessThanOrEqual(1);
    expect(Math.abs(g.band.l - (g.well.l + 8)) + Math.abs(g.band.r - (g.well.r - 8)), 'bands 8px inside the walls').toBeLessThanOrEqual(1);
    expect(Math.abs((g.lineBox.l - g.well.l) + 6) + Math.abs((g.lineBox.r - g.well.r) - 6), 'the line overhangs the well by 6px each side').toBeLessThanOrEqual(1);

    // 1. the canvas shape: the well is 118 wide and 360 tall, its legend beside it (to the right, not under)
    expect(Math.round(g.well.w), 'well width (canvas 118)').toBe(118);
    expect(Math.round(g.well.h), 'well height (canvas 360)').toBe(360);
    expect(g.legRows, 'a legend beside the well').not.toBeNull();
    expect(g.legBox.l).toBeGreaterThanOrEqual(g.well.r);
    expect(g.legBox.t).toBeLessThan(g.well.b);

    // 2. every band is named in the legend with its figure and a swatch; no band is left unnamed
    expect(g.legRows.length).toBe(g.bands.length);
    for (const r of g.legRows) { expect(r.name.length, 'band name').toBeGreaterThan(0); expect(r.amt).toMatch(/^\$\d[\d,]*$/); expect(r.sw, 'swatch for ' + r.name).toBeGreaterThanOrEqual(12); }
    // the legend says what the line is, what the well fills to, and what is spent
    expect(g.legText).toMatch(/The line · your budget\s+\$[\d,]+/);
    expect(g.legText).toMatch(/The well fills to what it should cost: \$[\d,]+/);
    expect(g.legText).toMatch(/Spent so far · \$[\d,]+/);

    // 3. no text inside the picture (names live in the legend), so nothing in the well can collide with the lines
    expect(g.texts.filter((t) => t.inWell).map((t) => t.t), 'text inside the well').toEqual([]);

    // 4. nothing clipped, nothing wider than the screen
    expect(g.card.l).toBeGreaterThanOrEqual(0); expect(g.card.r).toBeLessThanOrEqual(g.vw);
    expect(g.legBox.r).toBeLessThanOrEqual(g.card.r + 1);
    expect(g.texts.filter((t) => t.cl).map((t) => t.t), 'text wider than its box').toEqual([]);
    await noSideScroll(page);

    // 5. no two text boxes overlap
    const hits = [];
    for (let i = 0; i < g.texts.length; i++) for (let j = i + 1; j < g.texts.length; j++) {
      const a = g.texts[i], b = g.texts[j];
      if (a.l < b.r - 1 && b.l < a.r - 1 && a.tp < b.bt - 1 && b.tp < a.bt - 1) hits.push(a.t + ' | ' + b.t);
    }
    expect(hits, 'overlapping text').toEqual([]);

    // 6. type is 11px or more; text reads 4.5:1
    expect(g.texts.filter((t) => t.fs < 11).map((t) => t.t + ' ' + t.fs), 'text under 11px').toEqual([]);
    expect(g.texts.filter((t) => t.ratio < 4.5).map((t) => t.t + ' ' + t.ratio.toFixed(2)), 'text under 4.5:1').toEqual([]);

    // 7. marks read 3:1 against the well: every band, the budget line, the spent line
    expect(g.bands.filter((b) => b.ratio < 3).map((b) => b.ratio.toFixed(2)), 'bands under 3:1 on the well').toEqual([]);
    expect(g.lineRatio, 'budget line').toBeGreaterThanOrEqual(3);
    expect(g.spentRatio, 'spent line').toBeGreaterThanOrEqual(3);

    // 8. the scale is honest: a band's height is its figure over one scale, from zero; the budget line sits at its figure on the same scale
    const amts = g.legRows.map((r) => money(r.amt));
    const heights = [...g.bands].sort((a, b) => a.h - b.h).map((b) => b.h);
    const sortedAmts = [...amts].sort((a, b) => a - b);
    const perDollar = heights.map((h, i) => h / sortedAmts[i]);
    for (const p of perDollar) expect(Math.abs(p / perDollar[0] - 1), 'bands share one scale').toBeLessThan(0.03);
    const planned = money(/The line · your budget\s+(\$[\d,]+)/.exec(g.legText)[1]);
    const lineFromBase = g.inner.b - g.lineY;
    expect(Math.abs(lineFromBase / perDollar[0] - planned) / planned, 'the line stands at the budget on the same scale').toBeLessThan(0.03);
    expect(g.lineY, 'the budget line is inside the well, not off its top').toBeGreaterThanOrEqual(g.inner.t - 1);
    expect(g.lineY, 'the budget line is inside the well').toBeLessThanOrEqual(g.inner.b);
    const spentAmt = money(/Spent so far · (\$[\d,]+)/.exec(g.legText)[1]);
    expect(Math.abs((g.inner.b - g.spentY) / perDollar[0] - spentAmt) / spentAmt, 'the spent line stands at the spent figure').toBeLessThan(0.05);

    // 9. over budget is visibly different from under: hatched past the line only when expected is past it
    expect(g.hatched).toBe(kind === 'over');

    // 9b. the page scrolls to its last row with the places bar clear of it
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.evaluate(() => { const m = document.querySelector('.view'); if (m) m.scrollTop = m.scrollHeight; });
    const clear = await page.evaluate(() => { const rows = document.querySelector('[data-money-rows]'); const last = [...rows.querySelectorAll('button, a, [role="button"]')].pop() || rows; const nav = document.querySelector('.shell-tabs, [aria-label="Places"]'); if (!nav) return null; return nav.getBoundingClientRect().top - last.getBoundingClientRect().bottom; });
    if (clear !== null) expect(clear, 'last row sits above the places bar').toBeGreaterThanOrEqual(0);

    // 10. controls are real targets
    await tapTargets(page, '[data-money-card]', '.neu-wv, .neu-wq-cell');
  });
}
