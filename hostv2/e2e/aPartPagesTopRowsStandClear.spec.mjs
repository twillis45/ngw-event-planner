// ─── A PART PAGE'S TOP ROWS STAND CLEAR (owner's photos of a real iPad in landscape, 12/26/2026) ───
// The screen's name, the ⋯ menu and the part's progress line ("● ●  Arrival time  1 of 2", owner 12/18/2026: the row under the name, inside the
// first plate) are each drawn, on top of nothing, below the status bar; and the sidebar draws ONE rule between the four places and "Your plan".
// Venue's line stands inside its two-pane plate's scroller, where the rail leaves it off (src/neuScreenName.js, since 9c7074df7, 12/18/2026):
// there "left off" holds; drawn, it must stand clear like the others. Measured as rectangles. SELF-PINNED (playwright.config.mjs).
import { test, expect } from './fixtures.mjs';
import { TOKENS, readScreen, boot } from './oneColumnRule.mjs';

const SIZES = [[1180, 820], [1210, 834], [1366, 1024]];
// iPadOS draws its status bar over the top of the page: nothing may start above its foot. (The rail stage reads no safe-area inset, so none is emulated.)
const STATUS_BAR = 24;
const DOORS = [{ key: 'Date', progress: true }, { key: 'Venue', progress: true, leftOff: true }, { key: 'Food', progress: false },
  { key: 'Food', progress: false, then: 'Go with drop-off catering' }];

const readRows = (mayBeLeftOff) => {
  const box = (r) => `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.right)},${Math.round(r.bottom)}`;
  const cross = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const words = (root) => { const out = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const c = getComputedStyle(n.parentElement); if (c.visibility === 'hidden' || c.display === 'none' || c.clip !== 'auto') continue;
      const range = document.createRange(); range.selectNodeContents(n); for (const r of range.getClientRects()) out.push({ r, el: n.parentElement, t: n.textContent.trim().slice(0, 30) }); }
    return out; };
  const name = document.querySelector('.neu-screen-name'); const host = document.querySelector('[data-sn-host]');
  const bad = [];
  if (!name || !host) return { bad: ['no screen name on a plate'], lines: 0 };
  const nr = name.getBoundingClientRect(); const hr = host.getBoundingClientRect();
  for (const kick of document.querySelectorAll('.gk-part .view > .neu-dt-kick')) {
    if (!kick.textContent.trim() || (mayBeLeftOff && kick.hasAttribute('data-sn-kick-off'))) continue;
    if (getComputedStyle(kick).visibility === 'hidden') { bad.push(`the progress line "${kick.textContent.trim()}" is not drawn`); continue; }
    const parts = [...kick.querySelectorAll('.neu-dt-kick-t, .neu-dt-kick-n, .neu-light')].map((e) => e.getBoundingClientRect());
    for (const r of parts) {
      if (r.top < nr.bottom - 0.5) bad.push(`the progress line (${box(r)}) runs into the name (${box(nr)})`);
      if (r.left < hr.left - 0.5 || r.right > hr.right + 0.5 || r.top < hr.top - 0.5) bad.push(`the progress line (${box(r)}) is outside its plate (${box(hr)})`);
      for (const w of words(host)) if (!kick.contains(w.el) && cross(r, w.r)) bad.push(`the progress line (${box(r)}) is over "${w.t}" (${box(w.r)})`);
    }
  }
  // the hairlines drawn across the sidebar between the places and the "Your plan" caption
  const places = document.querySelector('.srail [aria-label="Places"]'); const cap = document.querySelector('.srail .srail-prog');
  let lines = 0;
  if (places && cap) {
    const from = places.getBoundingClientRect().bottom; const to = cap.getBoundingClientRect().top;
    for (const el of document.querySelectorAll('.srail *')) {
      const r = el.getBoundingClientRect(); const c = getComputedStyle(el);
      if (parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none' && r.height && r.top >= from - 0.5 && r.top <= to) lines += 1;
      for (const ps of ['::before', '::after']) { const p = getComputedStyle(el, ps);
        if (p.content !== 'none' && parseFloat(p.height) > 0 && parseFloat(p.height) <= 1 && r.top <= to && r.bottom > from) lines += 1; }
    }
  }
  return { bad, lines };
};

for (const [w, h] of SIZES)
  test(`a part page's top rows stand clear under the status bar — ${w}x${h}`, async ({ browser, baseURL }) => {
    test.setTimeout(240_000);
    const got = [];
    for (const d of DOORS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', baseURL, hasTouch: true });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      const where = d.then ? `${d.key} after "${d.then}"` : d.key;
      try {
        await boot(page, null, 'ev-x-retirement-party');
        await page.locator('.srail .srail-row').filter({ hasText: new RegExp(`^${d.key}`) }).first().click();
        await page.waitForTimeout(1800);
        if (d.then) { await page.getByRole('button', { name: d.then }).click(); await page.waitForTimeout(1800); }
        const rows = await page.evaluate(readRows, !!d.leftOff); const screen = await page.evaluate(readScreen, TOKENS);
        // (Next step's parts bar lies under a part page: not this page's key)
        got.push(...[...rows.bad, ...screen.over, ...screen.hidden.filter((k) => !k.startsWith('Plan parts')).map((k) => `the key "${k}" is covered`)].map((m) => `${where}: ${m}`));
        if (d.progress && !(await page.locator('.gk-part .view > .neu-dt-kick').count())) got.push(`${where}: premise: the page has a progress line`);
        if (rows.lines !== 1) got.push(`${where}: ${rows.lines} rules between the places and "Your plan", not 1`);
        const top = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.neu-screen-name, .view > .ltrow :is(.ic, button), .gk-part .view > .neu-dt-kick *')]
          .map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => r.top)));
        if (top < STATUS_BAR) got.push(`${where}: a top row starts at ${Math.round(top)}, under the status bar (${STATUS_BAR})`);
      } finally { await ctx.close(); }
    }
    expect(got, 'every top row stands clear').toEqual([]);
  });
