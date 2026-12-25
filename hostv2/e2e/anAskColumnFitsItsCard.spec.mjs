// ─── EVERY ASK COLUMN STANDS INSIDE ITS CARD (200% zoom, 188px and 195px, and the 390px phone; G1 review 12/25/2026) ──────────────────────
// Next-step asks draw their answers as a `.hc-row` turned into a column (AskColumn, src/parity/askKit.jsx): the budget options, the food decision
// and the rain backup here; the diets editor is a fifth user, a step of the Food page that no seed tried draws as the hero (NOT measured).
// `.hc-row` wraps, and a wrapping column sizes its one line to its widest item's max-content, so at 188px the Budget options stood 161px wide in a
// 112px card. Measured as rectangles: the column does not wrap, no child's right edge passes the card's, and the board does not scroll sideways.
// Made-up plan only (zzHeroHonestyKit's cookout).
import { test, expect } from './fixtures.mjs';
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
const measure = (page) => page.evaluate(() => {
  const card = document.querySelector('.board[data-shell-view="next"] .escreen.on .hero-card, .board[data-shell-view="next"] .escreen.on');
  const cr = card.getBoundingClientRect();
  const cols = [...card.querySelectorAll('.hc-row')].filter((e) => getComputedStyle(e).flexDirection === 'column');
  const app = document.querySelector('.app');
  return {
    cols: cols.length,
    wraps: cols.filter((e) => getComputedStyle(e).flexWrap !== 'nowrap').length,
    past: cols.flatMap((c) => [...c.children].map((k) => Math.round(k.getBoundingClientRect().right - cr.right)).filter((d) => d > 0.5)),
    sideways: app ? app.scrollWidth - app.clientWidth : 0,
  };
});
for (const [name, A] of Object.entries(ASKS)) for (const vp of [ZOOM(188), ZOOM(195), VP.P]) {
  test(`${name} ${vp.name}: the ask column does not wrap and stays inside its card`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await open(browser, { vp, ev: A.ev, today: TODAY, theme: 'dark', skipCalm: true });
    try {
      await page.waitForTimeout(500);
      const nx = (await snap(page)).next;
      const m = await measure(page);
      console.log('ASKCOL ' + name + ' ' + vp.w + ' ask "' + (nx && nx.ask) + '" ' + JSON.stringify(m));
      expect(nx && nx.ask, 'the seed draws the ask it names').toMatch(A.ask);
      expect(m.cols, 'the ask draws a column').toBeGreaterThan(0);
      expect(m.wraps, 'columns that wrap').toBe(0);
      expect(m.past, 'children past the card’s right edge').toEqual([]);
      expect(m.sideways, 'the board scrolls sideways').toBeLessThanOrEqual(0);
    } finally { await ctx.close(); }
  });
}

// THE CLASS, GUARDED AT THE SOURCE: a column `.hc-row` is AskColumn and nothing else. A hand-written `className="hc-row"` with flexDirection 'column'
// inherits the wrap. These three are the Create page's (not a Next-step ask; not measured here) and may only shrink: a new one fails.
const CREATE_PAGE_COLUMNS = 3;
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
  const outside = hits.filter((h) => !h.startsWith('CreatePage.jsx:'));
  expect(outside, 'a column hc-row written by hand: use AskColumn').toEqual([]);
  expect(hits.length, 'the Create page’s hand-written columns may only shrink').toBeLessThanOrEqual(CREATE_PAGE_COLUMNS);
});
