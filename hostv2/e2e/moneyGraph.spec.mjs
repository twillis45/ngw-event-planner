// ─── YOUR MONEY, THE GRAPH ON A PHONE (?neu=1; canvas MN7 "the well", MN11 over the way back) ─────────────────────
// Owner 12/13/2026: "the mobile money graph is not presented well". The canvas draws the well NARROW (118 x 360) with
// its legend BESIDE it (a swatch, the name and the figure for every band, the line and what it is, "Spent so far"),
// no text inside the picture. The phone drew it full width with names laid over the bands, the spent line cutting
// through a name, the hatch under the text, and small bands left unnamed. These specs MEASURE at 360, 390 and 430,
// dark and light, under budget and over budget: nothing clipped, no two texts overlapping, 11px floor, 44px targets,
// 4.5:1 text, 3:1 marks, every number shown, and a scale that is honest.
import { readFileSync } from 'node:fs';
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll } from './neuBoardMeasure.mjs';
import { collect, labTab, rgbaFn, ratio as dotRatio, readDotPixels, DOT_EDGE_MIN, DOT_BODY_MIN } from './dotDomeFixture.mjs';

// THE MONEY PAGE STANDS IN A PLATE (owner 12/26/2026, "Keep new, update tests"): on a phone the plate takes the screen's margin (space.gapWays,
// --neu-col-x) and pads its content by the phone's small inset, space.gap (neu-panel-top.css, commit 23c06b67b), so the column starts that sum in
// from each side of the screen.
const TOK = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SP = TOK.space;
// ONE LEFT EDGE (owner 12/26/2026, "Go with all five"): a phone's money page keeps the whole page at INSET; the well is size.wellWPhone wide,
// the legend stands space.gap from it, and names wrap. Over budget the keys keep space.gapWays, where the turned budget label stands.
const WELL_W = TOK.size.wellWPhone;
const PLATE_PAD = SP.gap;
const INSET = SP.gapWays + PLATE_PAD;
const base = { id: 'e2e-mg', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };
const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const SCEN = { under: { ...base, totalBudget: 2000, vendors: V }, over: { ...base, totalBudget: 600, vendors: V } };
const money = (s) => Number(String(s).replace(/[^\d.]/g, ''));
const ONE_VENDOR = { ...SCEN.over, vendors: [V[0]] };   // two hired vendors fill all three ways, leaving no list line to pick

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
  // text boxes: every text node in the card or the way-back column, measured as its own range (a parent that also holds a child's text is not a second box)
  const scopes = [card];   // the way-back column stands inside the card
  const texts = [];
  for (const sc of scopes) { const walker = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT); for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const e = n.parentElement; if (!n.textContent.trim() || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden' || e.clientWidth <= 2) continue;   // a 1px visually-hidden line is read, not seen
    const r = document.createRange(); r.selectNodeContents(n); const cs = getComputedStyle(e);
    texts.push({ t: n.textContent.trim().slice(0, 30), boxes: [...r.getClientRects()].filter((q) => q.width > 0).map((q) => ({ l: q.left, r: q.right, tp: q.top, bt: q.bottom })), fs: parseFloat(cs.fontSize), ratio: ratio(px(cs.color), bgOf(e)), inWell: wq.contains(e) && !e.closest('[data-money-linelbl]'), cl: e.scrollWidth > e.clientWidth + 1 });
  } }
  const leg = document.querySelector('[data-money-leg]');
  const legRows = leg ? [...leg.querySelectorAll('[data-leg-band]')].map((b) => ({ name: b.querySelector('span:not(.neu-vp-swatch)').textContent.trim(), amt: b.querySelector('b').textContent.trim(), sw: b.querySelector('.neu-vp-swatch') ? b.querySelector('.neu-vp-swatch').getBoundingClientRect().width : 0 })) : null;
  const rowsEl = document.querySelector('[data-money-rows]'); const rr = rowsEl && rowsEl.getBoundingClientRect(); const firstBand = wq.querySelector('.neu-wq-band'); const fb = firstBand.getBoundingClientRect();
  const cr = card.getBoundingClientRect();
  const wc = document.querySelector('[data-money-wayscol]'); const wcb = wc && wc.getBoundingClientRect();
  return { ways: wcb && { l: wcb.left, r: wcb.right, t: wcb.top, b: wcb.bottom }, rows: rr && { l: rr.left, w: rr.width }, band: { l: fb.left, r: fb.right }, lineBox: { l: lr.left, r: lr.right }, vw: innerWidth, well: { l: w.left, r: w.right, t: w.top, b: w.bottom, w: w.width, h: w.height }, inner: { t: inner.top, b: inner.bottom, h: inner.height }, bands, lineY: lr.top + lr.height / 2, spentY: sr ? sr.top : null, lineRatio, spentRatio, hatched: !!past, texts, legRows, legText: leg ? leg.innerText : null, card: { l: cr.left, r: cr.right }, legBox: leg ? (() => { const b = leg.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; })() : null };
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


    // 0. THE BOARD'S WIDTHS (MN7 at 390, in the plate since 12/26/2026: INSET from each side, a column of the screen less twice INSET; the well size.wellWPhone x 360 at the column's left edge (owner 12/26/2026, "Go with all five"; was 118),
    //    a space.gap gap (was 18), the legend taking the rest; bands 8px inside the walls; the line overhanging 6px each side; the rows the full column)
    const col = g.vw - 2 * INSET;
    expect(Math.abs(g.well.l - INSET), `well starts ${INSET}px in from the screen`).toBeLessThanOrEqual(1);
    expect(Math.abs(g.card.l - INSET) + Math.abs(g.card.r - (g.vw - INSET)), 'the picture spans the column').toBeLessThanOrEqual(2);
    expect(Math.abs(g.rows.l - INSET) + Math.abs(g.rows.w - col), 'the rows span the column ' + col).toBeLessThanOrEqual(2);
    // under budget the legend is the column beside the well; over budget the way-back keys are (MN11), the legend then runs full width under
    const side = kind === 'over' ? g.ways : g.legBox;
    expect(side, 'the column beside the well').not.toBeNull();
    const gap = kind === 'over' ? SP.gapWays : SP.gap;   // MN11 draws gapWays between the well and the keys; before the legend, space.gap (owner 12/26/2026, "Go with all five")
    expect(Math.abs(side.l - (g.well.r + gap)), gap + 'px gap between well and its column').toBeLessThanOrEqual(1);
    expect(Math.abs((side.r - side.l) - (col - WELL_W - gap)), 'the column takes the rest').toBeLessThanOrEqual(1);
    expect(Math.abs(g.band.l - (g.well.l + 8)) + Math.abs(g.band.r - (g.well.r - 8)), 'bands 8px inside the walls').toBeLessThanOrEqual(1);
    expect(Math.abs((g.lineBox.l - g.well.l) + 6) + Math.abs((g.lineBox.r - g.well.r) - 6), 'the line overhangs the well by 6px each side').toBeLessThanOrEqual(1);

    // 1. the canvas shape: the well is size.wellWPhone wide and 360 tall, its legend beside it (to the right, not under)
    expect(Math.round(g.well.w), 'well width').toBe(WELL_W);
    expect(Math.round(g.well.h), 'well height (canvas 360)').toBe(360);
    expect(g.legRows, 'a legend beside the well').not.toBeNull();
    if (kind === 'over') expect(g.legBox.t, 'over budget the legend sits under the well row').toBeGreaterThanOrEqual(g.well.b - 1);
    else { expect(g.legBox.l).toBeGreaterThanOrEqual(g.well.r); expect(g.legBox.t).toBeLessThan(g.well.b); }

    // 2. every band is named in the legend with its figure and a swatch; no band is left unnamed
    expect(g.legRows.length).toBe(g.bands.length);
    for (const r of g.legRows) { expect(r.name.length, 'band name').toBeGreaterThan(0); expect(r.amt).toMatch(/^\$\d[\d,]*$/); expect(r.sw, 'swatch for ' + r.name).toBeGreaterThanOrEqual(12); }
    // the legend says what the line is, what the well fills to, and what is spent
    expect(g.legText).toMatch(/The line · your budget\s+\$[\d,]+/);
    expect(g.legText).toMatch(/The well fills to what it should cost: \$[\d,]+/);
    expect(g.legText).toMatch(/Spent so far · \$[\d,]+(\.\d\d)?\s*$/);   // the board's line says the spent figure and nothing after it

    // 3. no text inside the picture (names live in the legend), so nothing in the well can collide with the lines
    expect(g.texts.filter((t) => t.inWell).map((t) => t.t), 'text inside the well (the budget line\'s label hangs in the gutter)').toEqual([]);

    // 4. nothing clipped, nothing wider than the screen
    expect(g.card.l).toBeGreaterThanOrEqual(0); expect(g.card.r).toBeLessThanOrEqual(g.vw);
    expect(g.legBox.r).toBeLessThanOrEqual(g.card.r + 1);
    expect(g.texts.filter((t) => t.cl).map((t) => t.t), 'text wider than its box').toEqual([]);
    await noSideScroll(page);

    // 5. no two text boxes overlap
    const hits = [];
    for (let i = 0; i < g.texts.length; i++) for (let j = i + 1; j < g.texts.length; j++) {
      const a = g.texts[i], b = g.texts[j];
      if (a.boxes.some((x) => b.boxes.some((y) => x.l < y.r - 1 && y.l < x.r - 1 && x.tp < y.bt - 1 && y.tp < x.bt - 1))) hits.push(a.t + ' | ' + b.t);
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
    const spentAmt = money(/Spent so far · (\$[\d,]+(?:\.\d\d)?)/.exec(g.legText)[1]);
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

// ─── THE BOARD'S OWN ELEMENTS (MN7 and MN11, re-score 12/13/2026: the first spec passed while six board elements were missing) ────
// Each assert below is the board's copy or placement, read from project/MN7.dc.html and MN11.dc.html. The page headline
// ("Your money · left $73", "Over your $400 budget by $327") is NOT asserted: which number leads is the owner's ruling.
const CENTS = { ...base, totalBudget: 2000, vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 124.3 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 250 }] };
const LONG = { ...base, totalBudget: 2000, vendors: [{ id: 'v1', name: 'Hartwell Lakeside Wedding Photography and Videography Collective', category: 'Wedding photography and videography collective', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }] };
const SPARSE = { ...base, totalBudget: 300, guestEstimate: 2, vendors: [], foodChoices: undefined };
const ZERO = { ...base, totalBudget: 0, vendors: V };
const open = async (page, w, theme, plan, h = null) => {
  await page.setViewportSize({ width: w, height: h || { 360: 780, 390: 844, 430: 932 }[w] || 900 });
  await bootNeu(page, plan, { section: 'Your money', query: '&neu=1&theme=' + theme });
  await page.waitForTimeout(400);
};
const box = (page, sel) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, h: r.height, sw: e.scrollWidth, cw: e.clientWidth, txt: e.innerText }; }, sel);

for (const w of [360, 390, 430]) test(`MN7 footnote at ${w}: the board's closing line, with the plan's own sizing`, async ({ page }) => {
  await open(page, w, 'dark', SCEN.under);
  const f = await box(page, '[data-money-footnote]');
  expect(f, 'a footnote under the rows').not.toBeNull();
  expect(f.txt.trim()).toMatch(/^(Sized for [\d–-]+ guests\. )?Every band is an estimate until something is booked\.$/);
  const sizedLine = await box(page, '[data-money-sized]');
  const n = (/sized for ([\d–-]+) guests/.exec(sizedLine ? sizedLine.txt : '') || [])[1];
  if (n) expect(f.txt, 'the guest count is the one the page already states, from the sizing engine').toContain('Sized for ' + n + ' guests.');
  const rows = await box(page, '[data-money-rows]');
  expect(f.t, 'under the rows').toBeGreaterThanOrEqual(rows.b - 1);
  expect(f.r, 'inside the column').toBeLessThanOrEqual(w - INSET + 1);
});

for (const w of [360, 390]) for (const kind of ['under', 'over']) test(`MN7 legend is never taller than the well, and a long name wraps whole at ${w} (${kind})`, async ({ page }) => {
  await open(page, w, 'dark', kind === 'over' ? { ...LONG, totalBudget: 600 } : LONG);
  const wq = await box(page, '[data-money-wq]');
  const leg = await box(page, '.neu-vp-wellrow > .neu-vp-leg');
  if (kind === 'under') {
    expect(leg, 'the legend beside the well').not.toBeNull();
    expect(leg.h, 'legend height at most the well').toBeLessThanOrEqual(wq.h + 1);
    expect(leg.sw, 'no sideways clipping in the legend').toBeLessThanOrEqual(leg.cw + 1);
  }
  const names = await page.evaluate(() => [...document.querySelectorAll('[data-leg-band]')].map((b) => ({ t: b.getAttribute('title') || '', txt: b.innerText.replace(/\s+/g, ' '), cut: [...b.querySelectorAll('span')].some((x) => x.scrollWidth > x.clientWidth + 1) })));
  expect(names.length).toBeGreaterThan(0);
  for (const n of names) expect(n.t.length, 'a full-name title on ' + n.txt).toBeGreaterThan(0);
  // never an ellipsis, never a cut (owner 12/26/2026, "Go with all five"): a long name or figure wraps
  expect(await page.evaluate(() => [...document.querySelectorAll('[data-leg-band] > :is(span, b), [data-money-wayscol] .neu-wq-wn')].filter((e) => getComputedStyle(e).textOverflow === 'ellipsis' || e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent)), 'cut or ellipsized').toEqual([]);
  expect(names.some((n) => /videography collective/i.test(n.txt)), 'the long name is there whole').toBe(true);
});

test('MN7 the spent line keeps its cents, and says only the spent figure', async ({ page }) => {
  await open(page, 390, 'dark', CENTS);
  const t = (await box(page, '.neu-vp-spent')).txt;
  expect(t.trim()).toMatch(/^Spent so far · \$[\d,]+\.\d\d$/);
  expect(t).toContain('$374.30');
});

for (const [who, plan] of [['two vendors', SCEN.over], ['one vendor', ONE_VENDOR]]) test(`MN11 over budget, ${who}: the flexible line and the way-back keys stand beside the well, the legend under`, async ({ page }) => {
  await open(page, 390, 'dark', plan);
  const wq = await box(page, '[data-money-wq]');
  const flex = await box(page, '[data-money-flex]');
  expect(flex, 'the flexible line').not.toBeNull();
  expect(flex.txt.trim()).toBe('Start with what’s still flexible.');
  const col = await box(page, '[data-money-wayscol]');
  expect(col.l, 'keys beside the well, not under it').toBeGreaterThanOrEqual(wq.r);
  expect(col.t, 'level with the top of the well').toBeLessThan(wq.t + 40);
  expect(col.b, 'no taller than the well').toBeLessThanOrEqual(wq.b + 1);
  const keys = await page.evaluate(() => [...document.querySelectorAll('[data-money-wayscol] .neu-wq-way')].map((k) => { const r = k.getBoundingClientRect(); return { l: r.left, r: r.right, h: r.height, t: k.getAttribute('title') }; }));
  expect(keys.length).toBeGreaterThan(0);
  for (const k of keys) { expect(k.h, 'a key is a 44px target').toBeGreaterThanOrEqual(44); expect(k.t, 'a key carries its full name').toBeTruthy(); }
  // owner 12/29 "skip it with undo": only a way that skips a list line is picked, so the tally is there exactly when one is offered, and with the keys
  const [pickable, tallies] = await page.evaluate(() => [document.querySelectorAll('[data-money-wayscol] .neu-wq-way[aria-pressed]').length, document.querySelectorAll('[data-money-wayscol] [data-money-tally]').length]);
  expect(tallies).toBe(pickable > 0 ? 1 : 0);
  if (plan === ONE_VENDOR) expect(tallies, 'a list line is offered, so the tally stands with the keys').toBe(1);
  const hint = await box(page, '[data-money-waysfoot]');
  expect(hint.txt).toContain('Open the list');
  expect(hint.txt).toContain('Hatched: the part past your line.');
});

for (const theme of ['dark', 'light']) test(`over budget has its own tone in ${theme}, and the hatch is a mark that reads 3:1`, async ({ page }) => {
  const tone = async (plan) => { const p = await page.context().newPage(); await open(p, 390, theme, plan); const r = await p.evaluate(read2); r.lamp = await readLamp(p, plan, theme); await p.close(); return r; };   // a fresh page each: the seed runs once per page
  const under = await tone(SCEN.under);
  const over = await tone(SCEN.over);
  expect(over.figColor, 'over headline differs from under').not.toBe(under.figColor);
  // the state shows as amber text (dark) or, where light never colours text, an amber lamp beside it
  expect(Math.max(over.warm, over.lampWarm), 'over headline is amber: its text or its lamp').toBeGreaterThan(60);
  expect(Math.max(under.warm, under.lampWarm), 'under headline is not').toBeLessThan(30);
  // THE LAMP IS A STATUS DOT, SO IT IS READ AS ONE (owner 12/15/2026 12:46, "every status dot is a dome"; everyStatusMarkIsCarved.spec.mjs). It was graded here as a flat
  // fill at 3:1 (the 12/13 premise, older than that ruling); a dome's body averages toward its tile, so its body clears DOT_BODY_MIN.needs and its rim DOT_EDGE_MIN,
  // both read from the pixels by the dot spec's own reader (dotDomeFixture.mjs). The 3 is not lowered: it is the rim's floor. The lower body floor is LIGHT amber only
  // (everyStatusDotIsSeen); the dark lamp body is held at DOT_BODY_MIN.other (3), as it was (Opus review of this commit, 12/25/2026).
  if (over.lampWarm > 60) {
    expect(over.lamp, 'the lamp is on screen where its pixels can be read').not.toBeNull();
    expect(dotRatio(over.lamp.px.edge, over.lamp.tile), 'the lamp rim reads 3:1 on the page').toBeGreaterThanOrEqual(DOT_EDGE_MIN);
    expect(dotRatio(over.lamp.px.mean, over.lamp.tile), 'the lamp body reads on the page, as an amber dot does').toBeGreaterThanOrEqual(theme === 'light' ? DOT_BODY_MIN.needs : DOT_BODY_MIN.other);
  }
  expect(over.figRatio, 'over headline text 4.5:1 on the page').toBeGreaterThanOrEqual(4.5);
  expect(over.hatchRatio, 'hatch stripe against the well 3:1').toBeGreaterThanOrEqual(3);
});
// the over-budget lamp (`.fig.warn::before`) as the one dot recipe's reader sees it: its pixels and the tile it sits on
const LAMP_SCALE = 4;
const readLamp = async (p, plan, theme) => {
  // The lamp is a 7px dot: its rim is under one device pixel wide at scale 1, so a crop on a 1x project reads the rim as the tile (measured: the rim read 2.54 at a 1x crop on the desktop project, where a 3x crop passed;
  // the same page). It is read in a context at LAMP_SCALE on every project, the page and the viewport unchanged.
  const ctx = await p.context().browser().newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: LAMP_SCALE, baseURL: test.info().project.use.baseURL });
  try {
    const q = await ctx.newPage();
    await q.route('https://e2e-mock.invalid/**', (route) => route.fulfill({ status: 200, json: { ok: true } }));
    await open(q, 390, theme, plan);
    const { dots } = await q.evaluate(collect, [{ kind: 'lamp', state: 'needs', sel: '[data-part="money"] .parthero .fig.warn', pseudo: '::before' }]);
    const d = dots.find((x) => x.kind === 'lamp' && x.box);
    if (!d) return null;
    const lab = await labTab(q);
    return { px: await readDotPixels(q, d.box), tile: await lab.evaluate(rgbaFn, d.tile) };
  } finally { await ctx.close(); }
};
function read2() {
  const px = (c) => { const k = document.createElement('canvas'); k.width = k.height = 1; const x = k.getContext('2d', { willReadFrequently: true }); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = (el) => { let acc = [255, 255, 255]; const st = []; for (let e = el; e; e = e.parentElement) st.push(e); for (const e of st.reverse()) { const c = px(getComputedStyle(e).backgroundColor); if (c[3] > 0) acc = [0, 1, 2].map((i) => c[i] * c[3] + acc[i] * (1 - c[3])); } return acc; };
  const fig = document.querySelector('.parthero .fig'); const fc = px(getComputedStyle(fig).color);
  const wellBg = bgOf(document.querySelector('.neu-wq-in'));
  const past = document.querySelector('[data-money-past]');
  let hatchRatio = null;
  if (past) {
    // the stripe is the needs colour at 34% over whatever band sits under it; read both from the page's own tokens
    // the stripe colour is read from the hatch's own gradient (alpha included), not assumed
    const gi = getComputedStyle(past).backgroundImage; const m = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/.exec(gi) || [];
    const needs = m.length ? [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : Number(m[4])] : [227, 165, 74, 0.34];
    const band = px(getComputedStyle(document.querySelector('.neu-wq-band:last-child')).backgroundColor);
    const bandOn = [0, 1, 2].map((i) => band[i] * band[3] + wellBg[i] * (1 - band[3]));
    const stripe = [0, 1, 2].map((i) => needs[i] * needs[3] + bandOn[i] * (1 - needs[3]));
    hatchRatio = ratio(stripe, wellBg);
  }
  const lampStyle = getComputedStyle(fig, '::before'); const lamp = lampStyle.content !== 'none' && lampStyle.content !== 'normal' ? px(lampStyle.backgroundColor) : null;
  return { warm: fc[0] - fc[2], lampWarm: lamp ? lamp[0] - lamp[2] : 0, figColor: getComputedStyle(fig).color, figRatio: ratio(fc, bgOf(fig)), hatchRatio };
}

test('MN7 first views: both rows can be scrolled clear of the fixed bar (390x844, 360x780)', async ({ page }) => {
  for (const [w, h] of [[390, 844], [360, 780]]) {
    await open(page, w, 'dark', SCEN.under, h);
    const r = await page.evaluate(async () => {
      const btn = [...document.querySelectorAll('button')].find((b) => /Review vendor payments|Open your money/.test(b.textContent));
      const owed = document.querySelector('[data-row="owed"]'); const foot = document.querySelector('[data-money-footnote]');
      let sc = owed; while (sc && !(sc.scrollHeight > sc.clientHeight + 5 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      const out = {};
      for (const [k, el] of [['owed', owed], ['footnote', foot]]) { el.scrollIntoView({ block: 'end' }); await new Promise((r) => setTimeout(r, 200)); out[k] = el.getBoundingClientRect().bottom; }
      out.barTop = btn.getBoundingClientRect().top;
      return out;
    });
    expect(r.owed, `the Owed row ends above the bar at ${w}`).toBeLessThanOrEqual(r.barTop + 0.5);
    expect(r.footnote, `the footnote ends above the bar at ${w}`).toBeLessThanOrEqual(r.barTop + 0.5);
  }
});

test('edge plans: a sparse plan and a $0 budget leave no broken graph', async ({ page }) => {
  for (const [name, plan] of [['sparse', SPARSE], ['zero', ZERO]]) {
    await open(page, 390, 'dark', plan);
    const g = await page.evaluate(() => { const wq = document.querySelector('[data-money-wq]'); if (!wq) return { none: true, sw: document.documentElement.scrollWidth, vw: innerWidth }; const bands = [...wq.querySelectorAll('.neu-wq-band')]; const leg = [...document.querySelectorAll('[data-leg-band]')]; const w = wq.getBoundingClientRect(); const line = wq.querySelector('.neu-wq-line').getBoundingClientRect(); return { none: false, n: bands.length, leg: leg.length, well: [w.width, w.height], lineIn: line.top >= w.top - 1 && line.bottom <= w.bottom + 1, nan: bands.some((b) => !isFinite(b.getBoundingClientRect().height)), sw: document.documentElement.scrollWidth, vw: innerWidth }; });
    expect(g.sw, name + ' no sideways scroll').toBeLessThanOrEqual(g.vw + 1);
    if (!g.none) { expect(g.n, name + ': a name for every band').toBe(g.leg); expect(g.nan).toBe(false); expect(g.well).toEqual([WELL_W, TOK.size.wellH]); if (name === 'sparse') expect(g.lineIn, 'the line inside the well').toBe(true); }
  }
});

// ─── THE HEADLINE LEADS WITH THE ANSWER AND ITS DENOMINATOR (owner 12/13/2026, "go with recommendation for headline") ───────
// Under budget "$623 left of your $2,000 budget"; over "Over your $600 budget by $777". The budget is the plan's own (the seed),
// the expected cost is the page's own figure (the legend's "fills to what it should cost"), and the headline figure is their
// difference, computed here, never typed. No "(est.)" in the headline: the footnote says every band is an estimate.
for (const theme of ['dark', 'light']) for (const kind of ['under', 'over']) test(`the money headline at 390 (${kind}, ${theme}): the answer and its budget`, async ({ page }) => {
  await open(page, 390, theme, SCEN[kind]);
  const h = await page.evaluate(() => { const e = document.querySelector('.parthero'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; });
  const legend = await page.evaluate(() => document.querySelector('[data-money-leg]').innerText);
  const expected = money(/should cost: (\$[\d,]+)/.exec(legend)[1]);
  const budget = SCEN[kind].totalBudget;
  const f = (n) => '$' + Math.abs(n).toLocaleString('en-US');
  // the same shape in both states: the figure first, its words beneath (so the headline does not jump when a plan crosses its budget)
  const want = kind === 'under' ? `${f(budget - expected)} left of your ${f(budget)} budget` : `${f(expected - budget)} over your ${f(budget)} budget`;
  expect(h).toBe(want + ' Based on what everything should cost, not what you\u2019ve paid yet.');
  if (process.env.MONEY_SHOTS) await page.screenshot({ path: `review-artifacts/money-headline-after/${kind}-${theme}-390.png` });
  expect(h).not.toContain('(est.)');
  // the figure's left edge is the plate's padding in from the title's left edge (the title stands above the plate, the figure inside it;
  // owner 12/26/2026, "Keep new, update tests"). A lamp hangs outside the column, it never pushes the figure in
  const x = await page.evaluate(() => { const L = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().left; }; const fig = document.querySelector('.parthero .fig'); const note = document.querySelector('.parthero .lbl'); const t = [...document.querySelectorAll('h1, [role="heading"]')].find((e) => /^Your money$/.test(e.textContent.trim())); return { fig: L(fig), note: L(note), title: t ? L(t) : null, order: fig.compareDocumentPosition(note) }; });
  expect(x.title, 'the page title').not.toBeNull();
  expect(Math.abs(x.fig - x.title - PLATE_PAD), 'figure left == title left + the plate padding').toBeLessThanOrEqual(1);
  expect(Math.abs(x.note - x.title - PLATE_PAD), 'words left == title left + the plate padding').toBeLessThanOrEqual(1);
  expect(x.order & 4, 'the words come after the figure').toBeTruthy();
  expect(await page.locator('body').innerText()).toContain('Your money');
});

// ─── RE-SCORE 2 (12/13/2026): NOTHING CLIPPED, NOTHING HIDDEN, THE GUEST COUNT ONCE ───────────────────────────────────────
// In page: is any part of `el` hidden by an ancestor's overflow (walking up to the root)? Returns the first clipping ancestor or null.
const CLIP = `(el) => { const r = el.getBoundingClientRect(); for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) { const o = getComputedStyle(a); if (o.overflowX === 'visible' && o.overflowY === 'visible') continue; const b = a.getBoundingClientRect(); if (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5 || r.left < b.left - 0.5 || r.right > b.right + 0.5) return (a.className || a.tagName) + ' ' + [b.top, b.bottom].join('-') + ' vs ' + [r.top, r.bottom].join('-'); } return null; }`;
const OVERLONG = { ...LONG, totalBudget: 600 };
for (const w of [360, 390, 430]) for (const theme of ['dark', 'light']) for (const [name, plan] of [['standard names', SCEN.over], ['a long vendor name', OVERLONG]]) test(`MN11 over budget at ${w} (${theme}, ${name}): every key and the tally reachable by scrolling the page, none clipped, no word broken`, async ({ page }) => {
  await open(page, w, theme, plan);
  if (process.env.MONEY_SHOTS) { await page.evaluate(() => document.querySelector('[data-money-wq]').scrollIntoView({ block: 'start' })); await page.screenshot({ path: `review-artifacts/money-ways-after/over-${w}-${theme}-${name.replace(/ /g, '-')}.png` }); }
  const keys = await page.locator('[data-money-wayscol] .neu-wq-way, [data-money-wayscol] [data-money-tally]').count();
  expect(keys, 'three keys and the tally at least').toBeGreaterThanOrEqual(2);
  const sc = await page.evaluate(() => { const c = document.querySelector('[data-money-wayscol]'); return { own: c.scrollHeight - c.clientHeight }; });
  expect(sc.own, 'the column has no scroller of its own').toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => [...document.querySelectorAll('[data-money-wayscol] ul, [data-money-wayscol] li, .neu-wq-legbelow ul, .neu-wq-legbelow li')].map((e) => getComputedStyle(e).listStyleType).filter((t) => t !== 'none')), 'no bullet markers beside the keys').toEqual([]);
  for (let i = 0; i < keys; i++) {
    const el = page.locator('[data-money-wayscol] .neu-wq-way, [data-money-wayscol] [data-money-tally]').nth(i);
    await el.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const m = await el.evaluate((e, clipSrc) => { const r = e.getBoundingClientRect(); const clip = eval(clipSrc)(e); const bar = document.querySelector('[data-bottom-bar], .neu-af-dock, nav[aria-label="Places"]'); return { t: r.top, b: r.bottom, l: r.left, r: r.right, vh: innerHeight, vw: innerWidth, clip, txt: e.innerText.slice(0, 30) }; }, CLIP);
    expect(m.clip, 'clipped by an ancestor: ' + m.txt).toBeNull();
    expect(m.t, 'inside the viewport (top) ' + m.txt).toBeGreaterThanOrEqual(0);
    expect(m.b, 'inside the viewport (bottom) ' + m.txt).toBeLessThanOrEqual(m.vh);
    expect(m.l).toBeGreaterThanOrEqual(0); expect(m.r).toBeLessThanOrEqual(m.vw + 1);
  }
  // no word is broken mid-word: every word is narrower than the label it sits in
  const broken = await page.evaluate(() => { const bad = []; for (const wt of document.querySelectorAll('[data-money-wayscol] .neu-wq-wn')) { const room = wt.clientWidth; const cs = getComputedStyle(wt); for (const word of wt.textContent.split(/\s+/).filter(Boolean)) { const t = document.createElement('span'); t.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:' + cs.font + ';letter-spacing:' + cs.letterSpacing; t.textContent = word; document.body.appendChild(t); const w = t.getBoundingClientRect().width; t.remove(); if (w > room + 0.5) bad.push(word + ' ' + Math.round(w) + '>' + Math.round(room)); } } return bad; });
  expect(broken, 'words split across lines').toEqual([]);
});

for (const w of [360, 390, 430]) for (const theme of ['dark', 'light']) for (const kind of ['under', 'over']) test(`MN7 legend at ${w} (${theme}, ${kind}, a long category name): every band has a visible row, none over another thing`, async ({ page }) => {
  await open(page, w, theme, kind === 'over' ? OVERLONG : LONG);
  await page.evaluate(() => document.querySelector('.neu-vp-spent').scrollIntoView({ block: 'center' }));
  const g = await page.evaluate((clipSrc) => {
    const clip = eval(clipSrc);
    const rows = [...document.querySelectorAll('[data-leg-band]')];
    const spent = document.querySelector('.neu-vp-spent');
    const others = [document.querySelector('.neu-vp-leg-top'), spent].filter(Boolean);
    const R = (e) => e.getBoundingClientRect();
    const out = { n: rows.length, bands: document.querySelectorAll('.neu-wq-band').length, hidden: [], overlap: [], clipped: [] };
    rows.forEach((r, i) => {
      const b = R(r); const mid = document.elementFromPoint(b.left + b.width / 2, Math.min(Math.max(b.top + b.height / 2, 1), innerHeight - 1));
      if (b.height < 1) out.hidden.push(r.innerText);
      const c = clip(r); if (c) out.clipped.push(r.innerText + ' ' + c);
      rows.slice(i + 1).forEach((q) => { const o = R(q); if (b.bottom > o.top + 1 && b.top < o.bottom - 1) out.overlap.push(r.innerText + ' / ' + q.innerText); });
      others.forEach((q) => { const o = R(q); if (b.bottom > o.top + 1 && b.top < o.bottom - 1) out.overlap.push(r.innerText + ' / ' + q.className); });
    });
    return out;
  }, CLIP);
  expect(g.n, 'a legend row for every band in the well').toBe(g.bands);
  expect(g.hidden).toEqual([]);
  expect(g.overlap, 'a row over another element').toEqual([]);
  expect(g.clipped, 'a row hidden by an ancestor').toEqual([]);
});

for (const w of [360, 390, 430]) test(`MN7 the guest count is said once at ${w}`, async ({ page }) => {
  await open(page, w, 'dark', SCEN.under);
  const n = await page.evaluate(() => (document.body.innerText.match(/sized for [\d–-]+ guests/gi) || []).length);
  expect(n, 'the guest count appears once (the board has it in the footnote only)').toBe(1);
  expect(await page.locator('[data-money-footnote]').innerText()).toMatch(/Sized for [\d–-]+ guests\./);
});

test('MN11 the keys stand gapWays from the well (the board), the legend space.gap (owner 12/26/2026, "Go with all five")', async ({ page }) => {
  const page2 = await page.context().newPage();
  await open(page, 390, 'dark', SCEN.over);
  const wq = await box(page, '[data-money-wq]'); const col = await box(page, '[data-money-wayscol]');
  expect(Math.abs(col.l - wq.r - SP.gapWays)).toBeLessThanOrEqual(1);
  await open(page2, 390, 'dark', SCEN.under);
  const wq2 = await box(page2, '[data-money-wq]'); const leg = await box(page2, '.neu-vp-wellrow > .neu-vp-leg');
  expect(Math.abs(leg.l - wq2.r - SP.gap)).toBeLessThanOrEqual(1);
});

// ─── EST. HONESTY AND THE LINE'S OWN LABEL (owner "go" 12/13/2026) ───────────────────────────────────────────────────────
const BASIS = 'Based on what everything should cost, not what you\u2019ve paid yet.';
const ratioOf = `(fg, bg) => { const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const f = m.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; }; const a = lum(fg), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }`;
for (const w of [360, 390, 430]) for (const theme of ['dark', 'light']) for (const kind of ['under', 'over']) test(`the money headline carries its basis line at ${w} (${kind}, ${theme}): once, under the words, in the secondary tier`, async ({ page }) => {
  await open(page, w, theme, SCEN[kind]);
  const g = await page.evaluate((b) => { const hero = document.querySelector('.parthero'); const lbls = [...hero.querySelectorAll('.lbl')]; const basis = lbls.filter((e) => e.textContent.trim() === b); const wq = document.querySelector('[data-money-wq]'); const fig = hero.querySelector('.fig'); return { n: (document.body.innerText.split(b).length - 1), inHero: basis.length, order: basis[0] ? [fig.compareDocumentPosition(lbls[0]) & 4, lbls[0].compareDocumentPosition(basis[0]) & 4] : null, colors: lbls.map((e) => getComputedStyle(e).color), wellTop: wq.getBoundingClientRect().top, basisBottom: basis[0] ? basis[0].getBoundingClientRect().bottom : null, vh: innerHeight }; }, BASIS);
  if (process.env.MONEY_SHOTS && w === 360) { console.log('MEAS', kind, theme, 'wellTop', Math.round(g.wellTop), 'basisBottom', Math.round(g.basisBottom)); await page.screenshot({ path: `review-artifacts/money-basis-after/${kind}-${theme}-360.png` }); }
  const ty = await page.evaluate((b) => { const hero = document.querySelector('.parthero'); const basis = [...hero.querySelectorAll('.lbl')].find((e) => e.textContent.trim() === b); const words = basis.previousElementSibling; const cb = getComputedStyle(basis), cw = getComputedStyle(words); return { fsB: parseFloat(cb.fontSize), fsW: parseFloat(cw.fontSize), wtB: Number(cb.fontWeight), wtW: Number(cw.fontWeight), gap: basis.getBoundingClientRect().top - words.getBoundingClientRect().bottom, colorB: cb.color, colorW: cw.color }; }, BASIS);
  expect(ty.fsB, 'a caption, smaller than the words above it').toBeLessThan(ty.fsW);
  expect(ty.fsB).toBeGreaterThanOrEqual(11);
  expect(ty.wtB, 'lighter than the words above it').toBeLessThan(ty.wtW);
  expect(ty.wtB).toBeLessThan(600);
  expect(ty.gap, 'a clear gap above the caption').toBeGreaterThanOrEqual(6);
  expect(ty.colorB, 'same colour tier').toBe(ty.colorW);
  if (w === 360 && theme === 'dark') { console.log('MEAS360', kind, 'wellTop', Math.round(g.wellTop)); expect(g.wellTop, 'well top at 360x780').toBeLessThanOrEqual(468); }
  expect(g.n, 'the sentence appears once on the page').toBe(1);
  expect(g.inHero, 'and sits in the headline block').toBe(1);
  expect(g.order && g.order.every(Boolean), 'figure, then its words, then the basis').toBe(true);
  expect(new Set(g.colors).size, 'the same secondary text colour as the words (no new tier)').toBe(1);
  expect(g.basisBottom, 'above the well').toBeLessThanOrEqual(g.wellTop);
  expect(g.wellTop, 'the well still starts in the first 60% of the screen').toBeLessThanOrEqual(g.vh * 0.6);
});

test('the money headline has no basis line without a budget (the old wording stays)', async ({ page }) => {
  await open(page, 390, 'dark', ZERO);
  expect(await page.evaluate(() => document.body.innerText.includes('Based on what everything should cost'))).toBe(false);
});

for (const w of [360, 390, 430]) for (const theme of ['dark', 'light']) for (const kind of ['under', 'over']) test(`a phone says the budget in words, with no turned label, at ${w} (${kind}, ${theme})`, async ({ page }) => {
  await open(page, w, theme, SCEN[kind]);
  // owner 12/27/2026 (MONEY4 review item C, "drop the sideways label on phones where it touches the text beside it"; under budget: 12/26/2026, "Go with all five").
  // Where it touches depends on the budget line's height and the keys, so a phone draws none; the headline and the legend say the figure.
  await expect(page.locator('[data-money-linelbl]')).toBeHidden();
  await expect(page.locator('.neu-vp-leg-top')).toContainText(/The line · your budget\s*\$[\d,]+/);
  await expect(page.locator('.parthero')).toContainText(kind === 'over' ? 'over your $600 budget' : 'of your $2,000 budget');
});

for (const w of [1024, 1280]) for (const theme of ['dark', 'light']) for (const kind of ['under', 'over']) test(`the budget line is labelled at the line at ${w} (${kind}, ${theme}): the figure on the first screen, in the gutter, clear of everything`, async ({ page }) => {
  await open(page, w, theme, SCEN[kind]);
  const g = await page.evaluate(([rsrc, kind]) => {
    const ratio = eval(rsrc); const R = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
    const lbl = document.querySelector('[data-money-linelbl]'); if (!lbl) return { none: true };
    const bgOf = (e) => { for (let a = e; a; a = a.parentElement) { const c = getComputedStyle(a).backgroundColor; if (!/rgba?\(.*, 0\)$|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; };
    const title = [...document.querySelectorAll('h1, [role="heading"]')].find((e) => /^Your money$/.test(e.textContent.trim()));
    const others = { line: document.querySelector('.neu-wq-line'), title, hero: document.querySelector('.parthero'), switch: document.querySelector('.neu-wv') && document.querySelector('.neu-wv').parentElement, legend: document.querySelector('[data-money-leg]'), ways: document.querySelector('[data-money-wayscol]'), past: document.querySelector('[data-money-past]'), more: document.querySelector('button[aria-label="More"]') };
    const l = R(lbl); const x = (o) => l.l < o.r - 0.5 && o.l < l.r - 0.5 && l.t < o.b - 0.5 && o.t < l.b - 0.5;
    const hits = []; for (const [k, e] of Object.entries(others)) if (e && x(R(e))) hits.push(k);
    const bandHits = [...document.querySelectorAll('.neu-wq-band')].filter((e) => x(R(e))).length;
    const texts = []; const walker = document.createTreeWalker(document.querySelector('.view') || document.body, NodeFilter.SHOW_TEXT); for (let n = walker.nextNode(); n; n = walker.nextNode()) { const e = n.parentElement; if (e === lbl || !n.textContent.trim() || !e.getClientRects().length || e.clientWidth <= 2) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 0 && x({ l: q.left, r: q.right, t: q.top, b: q.bottom })) texts.push(n.textContent.trim().slice(0, 24)); }
    const cs = getComputedStyle(lbl); let hid = false; for (let a = lbl; a; a = a.parentElement) if (a.getAttribute && a.getAttribute('aria-hidden') === 'true') hid = true;
    let clip = null; for (let a = lbl.parentElement; a && a !== document.documentElement; a = a.parentElement) { const o = getComputedStyle(a); if (o.overflowX === 'visible' && o.overflowY === 'visible') continue; const b = a.getBoundingClientRect(); if (l.l < b.left - 0.5 || l.r > b.right + 0.5 || l.t < b.top - 0.5 || l.b > b.bottom + 0.5) { if (!a.matches('.view')) clip = a.className; } }
    const note = document.querySelector('.parthero .lbl');
    const legBox = document.querySelector('[data-money-leg]') ? R(document.querySelector('[data-money-leg]')) : null;
    const waysBox = document.querySelector('[data-money-wayscol]') ? R(document.querySelector('[data-money-wayscol]')) : null;
    return { none: false, box: l, wq: R(document.querySelector('[data-money-wq]')), line: R(others.line), side: waysBox || legBox, hits, bandHits, texts, txt: lbl.textContent.trim(), fs: parseFloat(cs.fontSize), ratio: ratio(cs.color, bgOf(lbl)), hid, vw: innerWidth, vh: innerHeight, clip, sameTier: note ? cs.color === getComputedStyle(note).color : null, planned: document.querySelector('.neu-vp-leg-v, [data-money-leg] b') && document.querySelector('.neu-vp-leg-v').textContent.trim() };
  }, [ratioOf, kind]);
  if (process.env.MONEY_SHOTS) await page.screenshot({ path: `review-artifacts/money-label-after/${kind}-${theme}-${w}.png` });
  expect(g.none, 'a label at the line').toBe(false);
  expect(g.txt, 'the label carries the budget figure').toBe('your budget ' + g.planned);
  expect(g.hid, 'hidden from a screen reader (the legend says it)').toBe(true);
  expect(g.box.l).toBeGreaterThanOrEqual(0); expect(g.box.r).toBeLessThanOrEqual(g.vw); expect(g.box.t).toBeGreaterThanOrEqual(0);
  expect(g.box.b, 'on the first screen, no scrolling').toBeLessThanOrEqual(g.vh);
  expect(g.box.l, 'in the gutter, outside the well').toBeGreaterThanOrEqual(g.wq.r - 0.5);
  expect(g.box.r, 'and short of the column beside the well').toBeLessThanOrEqual(g.side.l + 0.5);
  expect(g.clip, 'clipped by an ancestor').toBeNull();
  expect(g.hits, 'overlaps the line, title, headline, switch, hatch, legend or keys').toEqual([]);
  expect(g.bandHits, 'overlaps a band').toBe(0);
  expect(g.texts, 'overlaps text').toEqual([]);
  const gapToLine = g.box.t >= g.line.b ? g.box.t - g.line.b : g.line.t - g.box.b;
  expect(gapToLine, 'clear of the line, and attached to it (within 14px)').toBeGreaterThanOrEqual(2); expect(gapToLine).toBeLessThanOrEqual(14);
  expect(g.fs).toBeGreaterThanOrEqual(11);
  expect(g.ratio, 'contrast').toBeGreaterThanOrEqual(4.5);
  if (g.sameTier !== null) expect(g.sameTier, 'the existing secondary tier').toBe(true);   // the .parthero caption it is compared with is drawn on a phone only
});

// The picked tally (re-score 3): picking a list line skips it (owner 12/29 "skip it with undo"), and the tally says that key's saving and what the page's own figures are then still over.
for (const theme of ['dark', 'light']) test(`MN11 the picked tally says what is picked and what is still over (${theme})`, async ({ page }) => {
  await open(page, 390, theme, ONE_VENDOR);
  const way = page.locator('[data-money-wayscol] .neu-wq-way[aria-pressed]').first();
  const key = page.locator('[data-money-wayscol] .neu-wq-way[data-way="' + await way.getAttribute('data-way') + '"]');
  const saving = money(await key.locator('b').innerText());
  await key.click();
  await expect(key).toHaveAttribute('aria-pressed', 'true');
  const legend = await page.evaluate(() => document.querySelector('[data-money-leg]').innerText);
  const over = money(/should cost: (\$[\d,]+)/.exec(legend)[1]) - ONE_VENDOR.totalBudget;
  const t = await page.evaluate(() => { const e = document.querySelector('[data-money-tally]'); const c = document.querySelector('[data-money-wayscol]').getBoundingClientRect(); const b = e.getBoundingClientRect(); return { txt: e.innerText.trim(), inCol: b.left >= c.left - 0.5 && b.right <= c.right + 0.5 }; });
  const f = (n) => '$' + Math.abs(n).toLocaleString('en-US');
  expect(t.txt).toBe(`Skipped: \u2212${f(saving)} \u00b7 ${over > 0 ? `now ${f(over)} over` : 'back under your budget'}`);
  expect(t.inCol, 'inside the keys column').toBe(true);
});

// ─── ONE LEFT EDGE (MONEY2 review, 12/27/2026) ───────────────────────────────────────────────────────────────────────────
const textLeft = (page, sel) => page.evaluate((q) => [...document.querySelectorAll(q)].map((e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode()) && !n.textContent.trim()); const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().left; }), sel);

for (const w of [360, 390, 430]) test(`the view switch stays put between The well and Line by line at ${w}`, async ({ page }) => {
  await open(page, w, 'dark', SCEN.under);
  const a = await box(page, '[data-money-views]');
  await page.getByRole('tab', { name: 'Line by line' }).click();
  await expect(page.locator('[data-money-lines]')).toBeVisible();
  const b = await box(page, '[data-money-views]');
  expect(Math.abs(a.l - b.l), `left edge ${a.l} in the well view, ${b.l} line by line`).toBeLessThanOrEqual(0.5);
});

for (const w of [360, 390, 430]) test(`the legend's names and Spent so far share one left edge at ${w}`, async ({ page }) => {
  await open(page, w, 'dark', SCEN.under);
  const names = await textLeft(page, '.neu-vp-band > span');
  const [spent] = await textLeft(page, '.neu-vp-spent');
  expect(names.length).toBeGreaterThan(0);
  for (const n of names) expect(Math.abs(n - spent), `name at ${n}, Spent so far at ${spent}`).toBeLessThanOrEqual(0.5);
});

// THE LEGEND LAYS OUT BY ITS OWN WIDTH, at every screen width (AUDIT-fixes-systematic row 4, 12/27/2026): while a row's content is size.legendStack wide
// the figure stands beside its name, narrower it stands under it, and every row of one legend does the same. A name never meets its figure and is never cut.
const BIG = { ...base, totalBudget: 40000, vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 12500, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 18400, depositPaid: true, depositAmt: 200 }] };
const LEGEND_PLANS = { ...SCEN, 'long under': LONG, 'long over': { ...LONG, totalBudget: 600 }, 'five digits under': BIG, 'five digits over': { ...BIG, totalBudget: 600 } };
for (const w of [360, 390, 430, 600, 601, 768, 820, 1024, 1180, 1280, 1440]) for (const [kind, plan] of Object.entries(LEGEND_PLANS)) test(`the legend's figure stands under or beside its name by the legend's own width at ${w} (${kind})`, async ({ page }) => {
  await open(page, w, 'dark', plan);
  const g = await page.evaluate(() => [...document.querySelectorAll('[data-leg-band]')].filter((row) => row.getClientRects().length).map((row) => {
    const rects = (e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; };
    const name = row.querySelector(':scope > span'), amt = row.querySelector(':scope > b');
    const n = rects(name), a = rects(amt), box = row.getBoundingClientRect(), cs = getComputedStyle(row);
    return { band: row.getAttribute('data-leg-band'), content: row.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
      under: a[0].top >= n[n.length - 1].bottom - 1,
      left: Math.abs(a[0].left - n[0].left), own: a[0].top - n[n.length - 1].bottom, above: n[0].top - box.top, below: box.bottom - a[a.length - 1].bottom,
      meets: n.some((x) => a.some((y) => x.left < y.right - 0.5 && y.left < x.right - 0.5 && x.top < y.bottom - 0.5 && y.top < x.bottom - 0.5)),
      cut: name.scrollWidth > name.clientWidth + 1 || amt.scrollWidth > amt.clientWidth + 1 || getComputedStyle(name).textOverflow === 'ellipsis' };
  }));
  expect(g.length).toBeGreaterThan(0);
  expect(g.filter((r) => r.meets || r.cut).map((r) => r.band), 'a name meets its figure, or is cut').toEqual([]);
  expect(g.filter((r) => r.under !== r.content < TOK.size.legendStack).map((r) => `${r.band}: content ${r.content}px, figure ${r.under ? 'under' : 'beside'}`)).toEqual([]);
  expect(g.filter((r) => r.under && r.left > 0.5).map((r) => r.band), 'a figure under its name starts where the name does').toEqual([]);
  // a stacked figure belongs to its own name: the next name is at least gapRow further off than its own (MONEY4 review item 2)
  expect(g.slice(0, -1).map((r, i) => (r.under && r.below + g[i + 1].above < r.own + TOK.space.gapRow - 0.5 ? `${r.band}: ${r.own}px to its name, ${r.below + g[i + 1].above}px to the next` : null)).filter(Boolean)).toEqual([]);
});

// ONE PHONE BREAKPOINT: a screen breakpoint.phoneMax wide is a phone in every money rule, one past it is not (the static half is
// hostv2/test/onePhoneBreakpoint.test.mjs)
test('the money page at the phone breakpoint is the phone’s, one past it is not', async ({ page }) => {
  await open(page, TOK.breakpoint.phoneMax, 'dark', SCEN.under, 900);
  expect(Math.round((await box(page, '[data-money-wq]')).r - (await box(page, '[data-money-wq]')).l)).toBe(WELL_W);
  await expect(page.locator('[data-money-linelbl]')).toBeHidden();
  await open(page, TOK.breakpoint.phoneMax + 1, 'dark', SCEN.under, 900);
  expect(Math.round((await box(page, '[data-money-wq]')).r - (await box(page, '[data-money-wq]')).l)).toBe(TOK.size.wellW);
});

// THE REASON ON A WAY-BACK KEY IS SHOWN WHOLE (owner 12/27/2026, MONEY4 review item A: never ending in an ellipsis, 601 up included)
for (const w of [601, 768, 820, 1024, 1180, 1280, 1440]) for (const [name, plan] of [['standard names', SCEN.over], ['a long vendor name', OVERLONG]]) test(`a way-back reason is shown whole at ${w} (${name})`, async ({ page }) => {
  await open(page, w, 'dark', plan);
  const g = await page.evaluate(() => [...document.querySelectorAll('.neu-wq-way small')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().width > 2)
    .map((e) => ({ t: e.textContent, clamp: getComputedStyle(e).webkitLineClamp, over: getComputedStyle(e).textOverflow, cut: e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1 })));
  expect(g.length, 'the keys give their reason').toBeGreaterThan(0);
  expect(g.filter((r) => r.cut || r.clamp !== 'none' || r.over === 'ellipsis').map((r) => r.t)).toEqual([]);
});
