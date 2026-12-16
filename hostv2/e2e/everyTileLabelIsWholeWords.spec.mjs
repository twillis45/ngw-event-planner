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
  const wordsBroken = (k) => { const broken = []; const w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode; const re = /\S+/g; let m;
      while ((m = re.exec(n.textContent))) { const tops = new Set(); for (let i = m.index; i < m.index + m[0].length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (b.width) tops.add(Math.round(b.top / 3)); } if (tops.size > 1) broken.push(m[0]); } }
    return broken; };
  const read = (k) => { const tile = k.closest('button'); const cs = getComputedStyle(k); const kr = k.getBoundingClientRect(), tr = tile.getBoundingClientRect();
    return { broken: wordsBroken(k), spill: Math.max(0, kr.right - tr.right, tr.left - kr.left, kr.bottom - tr.bottom, tr.top - kr.top), sw: k.scrollWidth - k.clientWidth, fs: cs.fontSize, cw: Math.round(k.clientWidth * 10) / 10, tw: Math.round(tile.getBoundingClientRect().width * 10) / 10, pad: getComputedStyle(tile).paddingLeft + '/' + getComputedStyle(tile).paddingRight }; };
  const out = [];
  for (const k of document.querySelectorAll(sel)) {
    if (!k.getClientRects().length) continue;
    const tile = k.closest('button'); const base = read(k);
    const o = { t: k.textContent.trim(), where: tile.classList.contains('srail-row') ? 'rail' : 'page', ...base, states: [] };
    // every state a tile can wear, put on this tile alone: the selected one (bar + accent ink), the open one, the next one (lifted, bold)
    const marks = tile.classList.contains('srail-row') ? [['class', 'on']] : [['attr', 'data-yp-sel'], ['attr', 'data-yp-open'], ['attr', 'data-yp-next']];
    for (const [kind, name] of marks) {
      const had = kind === 'attr' ? tile.hasAttribute(name) : tile.classList.contains(name);
      if (kind === 'attr') tile.setAttribute(name, ''); else tile.classList.add(name);
      const r = read(k); o.states.push({ state: name, ...r, sameSize: r.fs === base.fs, sameWidth: Math.abs(r.tw - base.tw) <= 0.6 && r.pad === base.pad });
      if (!had) { if (kind === 'attr') tile.removeAttribute(name); else tile.classList.remove(name); }
    }
    out.push(o);
  }
  return out;
}, SEL);

for (const [type, themes] of [['Brunch', ['light', 'dark']], ['Wedding', ['light']]]) for (const theme of themes) test(`tile labels are whole words, and the selected tile keeps its label: ${type} ${theme}`, async ({ browser }) => {
  test.setTimeout(600000);
  const all = [];
  for (const w of WIDTHS) {
    const { ctx, page } = await bootPlan(browser, EVENTS[type], { w, h: w < 600 ? 844 : 900 }, theme);
    const more = page.locator('[data-yp-more]'); if (await more.count() && (await more.first().getAttribute('aria-expanded')) !== 'true') { await more.first().click(); await page.waitForTimeout(400); }
    if (process.env.REDPROOF_WORDBREAK) await page.evaluate(() => document.querySelectorAll('.neu-yp-key').forEach((k) => { k.style.setProperty('word-break', 'break-all', 'important'); k.style.setProperty('overflow-wrap', 'anywhere', 'important'); }));
    await page.waitForTimeout(300);
    // BEFORE/AFTER crop (Brunch light only): the tile list with Messages selected, the phase read from the label rule itself
    const crop = async (phase, name, sel) => { const el = page.locator(sel).first(); if (await el.count()) { await el.screenshot({ path: new URL('../review-artifacts/rail-scroll/' + name + '-' + phase + '.png', import.meta.url).pathname }); } };
    const phase = (await page.evaluate(() => getComputedStyle(document.querySelector('.board[data-shell-view="plan"] .neu-yp-key')).overflowWrap)) === 'anywhere' ? 'before' : 'after';
    if (type === 'Brunch' && theme === 'light' && w === 390) {
      await page.evaluate(() => { const m = document.querySelector('.board[data-shell-view="plan"] [data-yp-section="messages"]'); if (m) m.setAttribute('data-yp-sel', ''); });
      await crop(phase, 'tiles-390-messages', '.board[data-shell-view="plan"] [data-yp-group]:has([data-yp-section="messages"])');
    }
    let labels = await measure(page);
    if (w >= 1180) { // the rail's own tiles are drawn on the other views (the Your plan page has its tiles in the page, not the rail)
      await page.locator('[data-shell-place="next"]:visible').first().click(); await page.waitForTimeout(900);
      if (process.env.REDPROOF_WORDBREAK) await page.evaluate(() => document.querySelectorAll('.neu-yp-key').forEach((k) => { k.style.setProperty('word-break', 'break-all', 'important'); k.style.setProperty('overflow-wrap', 'anywhere', 'important'); }));
      labels = labels.concat((await measure(page)).filter((l) => l.where === 'rail'));
      if (type === 'Brunch' && theme === 'light' && (w === 1180 || w === 1440)) {
        await page.evaluate(() => { const m = document.querySelector('.srail [data-side-section="messages"]'); if (m) { m.classList.add('on'); const P = document.querySelector('.srail .srail-g:has(.srail-prog)'); const pr = P.getBoundingClientRect(), tr = m.getBoundingClientRect(); P.scrollTop += (tr.top + tr.height / 2) - (pr.top + pr.height / 2); } });
        await crop(phase, 'rail-' + w + '-messages', '.srail .srail-g:has(.srail-prog)');
      }
    }
    const bad = (l) => l.broken.length || l.spill > 1 || l.sw > 1;
    all.push({ w, n: labels.length,
      broken: labels.flatMap((l) => [l, ...l.states.map((x) => ({ ...x, t: l.t + ' [' + x.state + ']', where: l.where }))]).filter((l) => l.broken.length).map((l) => ({ t: l.t, where: l.where, broken: l.broken })),
      spill: labels.flatMap((l) => [l, ...l.states.map((x) => ({ ...x, t: l.t + ' [' + x.state + ']', where: l.where }))]).filter((l) => l.spill > 1 || l.sw > 1).map((l) => ({ t: l.t, where: l.where, spill: Math.round(l.spill), sw: l.sw })),
      selectedShrinks: labels.flatMap((l) => l.states.filter((x) => !x.sameSize || !x.sameWidth).map((x) => ({ t: l.t, state: x.state, fs: x.fs, baseFs: l.fs, tw: x.tw, baseTw: l.tw, pad: x.pad, basePad: l.pad }))) });
    await ctx.close();
  }
  console.log('TILEWORDS ' + JSON.stringify({ type, theme, all }));
  expect(all.filter((a) => a.n === 0), 'every width finds tile labels').toEqual([]);
  expect(all.flatMap((a) => a.broken.map((b) => ({ w: a.w, ...b }))), 'labels with a word broken across lines').toEqual([]);
  expect(all.flatMap((a) => a.spill.map((b) => ({ w: a.w, ...b }))), 'labels that spill their tile').toEqual([]);
  expect(all.flatMap((a) => a.selectedShrinks.map((b) => ({ w: a.w, ...b }))), 'a selected tile whose label has another size than its sibling').toEqual([]);
});
