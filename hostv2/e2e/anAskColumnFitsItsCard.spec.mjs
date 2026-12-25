// ─── EVERY ASK COLUMN STANDS INSIDE ITS CARD (200% zoom, 188px and 195px, and the 390px phone; G1 review 12/25/2026) ──────────────────────
// Next-step asks draw their answers as a `.hc-row` turned into a column (AskColumn, src/parity/askKit.jsx): the budget options, the food decision
// and the rain backup here; the diets editor is a fifth user, a step of the Food page that no seed tried draws as the hero (NOT measured).
// `.hc-row` wraps, and a wrapping column sizes its one line to its widest item's max-content, so at 188px the Budget options stood 161px wide in a
// 112px card. Measured as rectangles: the column does not wrap, no child's right edge passes the card's, and the board does not scroll sideways.
// Made-up plan only (zzHeroHonestyKit's cookout).
import { test, expect, settled } from './fixtures.mjs';
import { VP, open, snap, COOKOUT_CALM } from './zzHeroHonestyKit.mjs';

const TODAY = '2026-12-14';
const ZOOM = (w) => ({ name: w + 'x333 touch', w, h: 333, touch: true, mobile: true });
const Q = (id, over) => COOKOUT_CALM({ id: 'acf-' + id, ...over });
// ask: the headline the seed must draw, so a seed that drew some other ask fails by name.
const ASKS = {
  budget: { ev: Q('budget', { totalBudget: 0 }), ask: /spend|budget/i },
  rain: { ev: Q('rain', { rainPlan: '' }), ask: /rain|weather|backup/i },
  food: { ev: Q('food', { foodChoices: {} }), ask: /./ },
};
// root: the box the columns stand in (the ask card, or the Create page's row editor)
const measure = (page, root) => page.evaluate((sel) => {
  const card = document.querySelector(sel);
  const cr = card.getBoundingClientRect();
  const cols = [...card.querySelectorAll('.hc-row')].filter((e) => getComputedStyle(e).flexDirection === 'column');
  const app = document.querySelector('.app');
  // TEXT ON TEXT: inside one option row (.decopt, or the shared TierRow) no run of words shares glyph rectangles with another run. Text ranges,
  // not element boxes: a pill squeezed to nothing has a small box and its words still paint over the row's.
  const covered = [...card.querySelectorAll('.optrow, .decopt, .tier-row')].flatMap((row) => {
    const runs = []; const tw = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.textContent.trim() || getComputedStyle(n.parentElement).visibility === 'hidden') continue;
      const r = document.createRange(); r.selectNodeContents(n);
      runs.push({ el: n.parentElement, words: n.textContent.trim(), rects: [...r.getClientRects()] });
    }
    const hit = (p, q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 0.5 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1;
    return runs.flatMap((x, i) => runs.slice(i + 1).filter((y) => y.el !== x.el && x.rects.some((p) => y.rects.some((q) => hit(p, q)))).map((y) => y.words + ' over ' + x.words));
  });
  // WORDS IN THEIR TILE: every run of words in an option row ends inside that row. Text ranges again: an element's box can sit inside while its unwrapped words run out.
  const spilled = [...card.querySelectorAll('.optrow, .decopt, .tier-row')].flatMap((row) => {
    const t = row.getBoundingClientRect(); const out = []; const tw = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.textContent.trim() || getComputedStyle(n.parentElement).visibility === 'hidden') continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const by = Math.max(0, ...[...r.getClientRects()].map((q) => Math.max(q.right - t.right, t.left - q.left)));
      if (by > 0.5) out.push(n.textContent.trim() + ' ' + Math.round(by) + 'px');
    }
    return out;
  });
  return {
    cols: cols.length,
    wraps: cols.filter((e) => getComputedStyle(e).flexWrap !== 'nowrap').length,
    past: cols.flatMap((c) => [...c.children].map((k) => Math.round(k.getBoundingClientRect().right - cr.right)).filter((d) => d > 0.5)),
    covered: [...new Set(covered)],
    spilled: [...new Set(spilled)],
    sideways: app ? app.scrollWidth - app.clientWidth : 0,
  };
}, root);
const ASK_CARD = '.board[data-shell-view="next"] .escreen.on';
const fits = (m, already = 0) => {
  expect(m.cols, 'there is a column to measure').toBeGreaterThan(0);
  expect(m.wraps, 'columns that wrap').toBe(0);
  expect(m.past, 'children past the right edge').toEqual([]);
  expect(m.covered, 'words painted over words in one option row').toEqual([]);
  expect(m.spilled, 'words past their option tile').toEqual([]);
  expect(m.sideways, 'the column makes the board scroll sideways').toBeLessThanOrEqual(already);
};
for (const [name, A] of Object.entries(ASKS)) for (const vp of [ZOOM(188), ZOOM(195), VP.P]) {
  test(`${name} ${vp.name}: the ask column does not wrap and stays inside its card`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await open(browser, { vp, ev: A.ev, today: TODAY, theme: 'dark', skipCalm: true });
    try {
      await page.waitForTimeout(500);
      const nx = (await snap(page)).next;
      const m = await measure(page, ASK_CARD);
      console.log('ASKCOL ' + name + ' ' + vp.w + ' ask "' + (nx && nx.ask) + '" ' + JSON.stringify(m));
      expect(nx && nx.ask, 'the seed draws the ask it names').toMatch(A.ask);
      fits(m);
    } finally { await ctx.close(); }
  });
}

// THE CREATE PAGE'S ROW EDITORS are the same column (date, town, budget): the route into creation is the splash's "Start my event".
for (const row of ['date', 'city', 'budget']) for (const w of [188, 195, 390]) {
  test(`create ${row} editor ${w}: the column does not wrap and stays inside its row`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 422 });
    await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private mode */ } });
    await page.goto('./');
    await settled(page);
    await page.getByText('Start my event', { exact: false }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill('cookout for 80 in June 2027');
    // What the Create page scrolls sideways BEFORE any editor is open: at 188px its own heading is 3px wider than the page (the word
    // "planning?" at the mega size; measured 12/25/2026, a separate open finding). The editor must add nothing to it.
    const closed = await page.evaluate(() => { const a = document.querySelector('.app'); return a.scrollWidth - a.clientWidth; });
    await page.locator('[data-heard-row="' + row + '"]').click();
    await expect(page.locator('.heard-editor')).toBeVisible();
    await page.waitForTimeout(500);
    const m = await measure(page, '.heard-editor');
    console.log('CREATECOL ' + row + ' ' + w + ' closed ' + closed + ' ' + JSON.stringify(m));
    fits(m, closed);
  });
}

// THE CLASS, GUARDED AT THE SOURCE: a column `.hc-row` is AskColumn and nothing else. A hand-written `className="hc-row"` with flexDirection 'column'
// inherits the wrap. askKit.jsx is where AskColumn itself is written.
test('a column hc-row is written once, as AskColumn', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = new URL('../src/', import.meta.url);
  const hits = [];
  const walk = (d) => { for (const f of readdirSync(d, { withFileTypes: true })) {
    if (f.isDirectory()) { if (f.name !== '__tests__') walk(new URL(f.name + '/', d)); continue; }
    if (!/\.jsx$/.test(f.name)) continue;
    readFileSync(new URL(f.name, d), 'utf8').split('\n').forEach((l, i) => { if (/className="hc-row"/.test(l) && /flexDirection: 'column'/.test(l) && !/AskColumn/.test(l) && f.name !== 'askKit.jsx') hits.push(f.name + ':' + (i + 1)); });
  } };
  walk(dir);
  expect(hits, 'a column hc-row written by hand: use AskColumn').toEqual([]);
});
