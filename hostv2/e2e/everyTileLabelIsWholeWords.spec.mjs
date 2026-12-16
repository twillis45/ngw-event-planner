// ─── NO TILE LABEL BREAKS INSIDE A WORD, AND A SELECTED TILE'S LABEL IS NOT SMALLER OR NARROWER (?neu=1; owner 12/16/2026: "Messages" showed as "Message" / "s") ───
// Every tile the app draws is read from the DOM (the Your plan page's tiles with More opened, and the rail's tiles where the rail is up), at 320, 360,
// 390, 430, 601, 820, 1180 and 1440, light and dark. For each label: (1) no word has its letters on two lines (each character's rect is read with a Range; a
// word's letters must share one line), (2) the label's box stays inside its tile and does not scroll (scrollWidth <= clientWidth + 1), (3) the selected tile's
// label has the SAME computed font size and the same content width as an unselected sibling's (the selected state adds a bar and a color, never padding that
// shrinks the text). Numbers print as "TILEWORDS {json}". Red-proof: REDPROOF_WORDBREAK=1 sets word-break:break-all on every label; (1) must fail.
import { test, expect } from './fixtures.mjs';
import { EVENTS, bootPlan } from './planR2Fixture.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
const WIDTHS = [320, 360, 390, 430, 601, 820, 1180, 1440];
const SEL = '.board[data-shell-view="plan"] .yp-row .neu-yp-key, .srail .srail-g:has(.srail-prog) > .srail-row .neu-yp-key';

const measure = (page) => page.evaluate((sel) => {
  const out = [];
  for (const k of document.querySelectorAll(sel)) {
    if (!k.getClientRects().length) continue;
    const tile = k.closest('button'); const cs = getComputedStyle(k);
    const broken = [];
    for (const n of (() => { const w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT); const a = []; while (w.nextNode()) a.push(w.currentNode); return a; })()) {
      const t = n.textContent; const re = /\S+/g; let m;
      while ((m = re.exec(t))) { const tops = new Set(); for (let i = m.index; i < m.index + m[0].length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (b.width) tops.add(Math.round(b.top / 3)); } if (tops.size > 1) broken.push(m[0]); }
    }
    const kr = k.getBoundingClientRect(), tr = tile.getBoundingClientRect();
    out.push({ t: k.textContent.trim(), sel: tile.hasAttribute('data-yp-sel') || tile.hasAttribute('data-yp-open') || tile.classList.contains('on'), where: tile.classList.contains('srail-row') ? 'rail' : 'page',
      broken, spill: Math.max(0, kr.right - tr.right, tr.left - kr.left, kr.bottom - tr.bottom, tr.top - kr.top), sw: k.scrollWidth - k.clientWidth, fs: cs.fontSize, cw: Math.round(k.clientWidth * 10) / 10, grp: tile.parentElement ? [...tile.parentElement.children].indexOf(tile) : 0 });
  }
  return out;
}, SEL);

for (const [type, themes] of [['Brunch', ['light', 'dark']], ['Wedding', ['light']]]) for (const theme of themes) test(`tile labels are whole words, and the selected tile keeps its label: ${type} ${theme}`, async ({ browser }) => {
  test.setTimeout(600000);
  const all = [];
  for (const w of WIDTHS) {
    const { ctx, page } = await bootPlan(browser, EVENTS[type], { w, h: w < 600 ? 844 : 900 }, theme);
    const more = page.locator('[data-yp-more]'); if (await more.count() && (await more.first().getAttribute('aria-expanded')) !== 'true') { await more.first().click(); await page.waitForTimeout(400); }
    if (process.env.REDPROOF_WORDBREAK) await page.addStyleTag({ content: '.neu-yp-key{ word-break:break-all !important; overflow-wrap:anywhere !important; }' });
    await page.waitForTimeout(300);
    const labels = await measure(page);
    const sel = labels.filter((l) => l.sel && l.where === 'page'), uns = labels.filter((l) => !l.sel && l.where === 'page');
    const metrics = sel.map((s) => { const sib = uns.find((u) => u.fs === s.fs) || uns[0]; return { t: s.t, fs: s.fs, sibFs: sib && sib.fs, cw: s.cw, sibCw: sib && sib.cw }; });
    all.push({ w, n: labels.length, broken: labels.filter((l) => l.broken.length).map((l) => ({ t: l.t, where: l.where, broken: l.broken })), spill: labels.filter((l) => l.spill > 1 || l.sw > 1).map((l) => ({ t: l.t, where: l.where, spill: Math.round(l.spill), sw: l.sw })),
      selectedShrinks: metrics.filter((m) => m.sibFs && m.fs !== m.sibFs) });
    await ctx.close();
  }
  console.log('TILEWORDS ' + JSON.stringify({ type, theme, all }));
  expect(all.filter((a) => a.n === 0), 'every width finds tile labels').toEqual([]);
  expect(all.flatMap((a) => a.broken.map((b) => ({ w: a.w, ...b }))), 'labels with a word broken across lines').toEqual([]);
  expect(all.flatMap((a) => a.spill.map((b) => ({ w: a.w, ...b }))), 'labels that spill their tile').toEqual([]);
  expect(all.flatMap((a) => a.selectedShrinks.map((b) => ({ w: a.w, ...b }))), 'a selected tile whose label has another size than its sibling').toEqual([]);
});
