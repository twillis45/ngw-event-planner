// ─── A PART PAGE'S TOP ROWS STAND CLEAR (owner's photos of a real iPad in landscape, 12/26/2026) ───
// The screen's name, the ⋯ menu and the part's progress line ("● ●  Arrival time  1 of 2", owner 12/18/2026: the row under the name, inside the
// first plate) are each drawn, on top of nothing, below the status bar; and the sidebar draws ONE rule between the four places and "Your plan".
// Venue's line is left off on the rail at every size: the card under it opens with the same words (IPAD review S2, 12/26/2026).
// A sheet is never the page's plate: with one open, the name and the line stay where they were (B1). A line scrolled off screen is not
// "covered" (S1). Measured as rectangles. SELF-PINNED (playwright.config.mjs).
import { test, expect } from './fixtures.mjs';
import { TOKENS, readScreen, boot } from './oneColumnRule.mjs';

const SIZES = [[1024, 768], [1180, 820], [1210, 834], [1366, 1024]];
// iPadOS draws its status bar over the top of the page: nothing may start above its foot. (The rail stage reads no safe-area inset, so none is emulated.)
const STATUS_BAR = 24;
const DOORS = [{ key: 'Date', progress: true }, { key: 'Venue', progress: true, leftOff: true, once: 'The space and access' }, { key: 'Food', progress: false },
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
    if (!kick.textContent.trim()) continue;
    const drawn = getComputedStyle(kick).visibility !== 'hidden';
    if (mayBeLeftOff) { if (drawn) bad.push(`the progress line "${kick.textContent.trim()}" is drawn over a card that says the same`); continue; }
    if (!drawn) { bad.push(`the progress line "${kick.textContent.trim()}" is not drawn`); continue; }
    const parts = [...kick.querySelectorAll('.neu-dt-kick-t, .neu-dt-kick-n, .neu-light')].map((e) => e.getBoundingClientRect());
    for (const r of parts) {
      if (r.top < nr.bottom - 0.5) bad.push(`the progress line (${box(r)}) runs into the name (${box(nr)})`);
      if (r.left < hr.left - 0.5 || r.right > hr.right + 0.5 || r.top < hr.top - 0.5) bad.push(`the progress line (${box(r)}) is outside its plate (${box(hr)})`);
      for (const w of words(host)) if (!kick.contains(w.el) && cross(r, w.r)) bad.push(`the progress line (${box(r)}) is over "${w.t}" (${box(w.r)})`);
    }
  }
  // the hairlines drawn across the sidebar between the places and the first key (no heading over the keys, owner 12/29/2026)
  const places = document.querySelector('.srail [aria-label="Places"]'); const cap = document.querySelector('.srail .srail-g:has(.srail-prog) .srail-row');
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

const openPart = async (browser, baseURL, w, h, key) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', baseURL, hasTouch: true });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  await boot(page, null, 'ev-x-retirement-party');
  await page.locator('.srail .srail-row').filter({ hasText: new RegExp(`^${key}`) }).first().click();
  await page.waitForTimeout(1800);
  return { ctx, page };
};

for (const [w, h] of SIZES)
  test(`a part page's top rows stand clear under the status bar — ${w}x${h}`, async ({ browser, baseURL }) => {
    test.setTimeout(240_000);
    const got = [];
    for (const d of DOORS) {
      const { ctx, page } = await openPart(browser, baseURL, w, h, d.key);
      const where = d.then ? `${d.key} after "${d.then}"` : d.key;
      try {
        if (d.then) { await page.getByRole('button', { name: d.then }).click(); await page.waitForTimeout(1800); }
        const rows = await page.evaluate(readRows, !!d.leftOff); const screen = await page.evaluate(readScreen, TOKENS);
        // (Next step's parts bar lies under a part page: not this page's key)
        got.push(...[...rows.bad, ...screen.over, ...screen.hidden.filter((k) => !k.startsWith('Plan parts')).map((k) => `the key "${k}" is covered`)].map((m) => `${where}: ${m}`));
        if (d.once) { const n = await page.getByText(d.once, { exact: true }).filter({ visible: true }).count(); if (n !== 1) got.push(`${where}: "${d.once}" is printed ${n} times`); }
        if (d.progress && !(await page.locator('.gk-part .view > .neu-dt-kick').count())) got.push(`${where}: premise: the page has a progress line`);
        if (rows.lines !== 1) got.push(`${where}: ${rows.lines} rules between the places and the keys, not 1`);
        const top = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.neu-screen-name, .view > .ltrow :is(.ic, button), .gk-part .view > .neu-dt-kick *')]
          .filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => r.top)));
        if (top < STATUS_BAR) got.push(`${where}: a top row starts at ${Math.round(top)}, under the status bar (${STATUS_BAR})`);
      } finally { await ctx.close(); }
    }
    expect(got, 'every top row stands clear').toEqual([]);
  });

// where the page's name and progress line stand, and whether a sheet took either
const seats = () => {
  const at = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)}`; };
  const name = document.querySelector('.neu-screen-name'); const kick = document.querySelector('.gk-part .view > .neu-dt-kick');
  return { name: name ? at(name) : 'none', line: kick && getComputedStyle(kick).visibility !== 'hidden' ? [...kick.children].map(at).join(' ') : 'not drawn',
    onTop: !!kick && (() => { const r = (kick.querySelector('.neu-dt-kick-t') || kick).getBoundingClientRect(); return kick.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); })(),
    inSheet: [...document.querySelectorAll('.gk-sheet')].reduce((n, sh) => n + sh.querySelectorAll('[data-screen-name]').length + (sh.matches('[data-sn-host]') ? 1 : 0) + sh.querySelectorAll('[data-sn-host]').length, 0) };
};
const SHEETS = [['the ⋯ menu', (p) => p.locator('.gk-part .view > .ltrow button').first()], ['"Another time"', (p) => p.getByRole('button', { name: 'Another time' })], ['"Change the day"', (p) => p.getByRole('button', { name: /^Change the day/ })]];

for (const [w, h] of [[1210, 834], [1366, 1024], [844, 390]])
  test(`a sheet takes neither the page's name nor its progress line — ${w}x${h}`, async ({ browser, baseURL }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await openPart(browser, baseURL, w, h, 'Date');
    const got = [];
    try {
      for (const [door, key] of SHEETS) {
        await page.evaluate(() => { for (const e of document.querySelectorAll('.gk, .gk *')) if (e.scrollTop) e.scrollTop = 0; });
        const before = await page.evaluate(seats);
        expect(before.line, 'premise: the page draws its progress line').not.toBe('not drawn');
        expect(before.onTop, 'premise: nothing covers the line at rest').toBe(true);
        await key(page).click(); await expect(page.locator('.gk-sheet')).toBeVisible(); await page.waitForTimeout(1500);
        const open = await page.evaluate(seats);
        if (open.inSheet) got.push(`${door}: the sheet holds the page's name or is made its plate`);
        // the page under the sheet may have been scrolled to the key that opened it; unscroll before comparing places
        await page.keyboard.press('Escape'); await expect(page.locator('.gk-sheet')).toHaveCount(0); await page.waitForTimeout(1500);
        await page.evaluate(() => { for (const e of document.querySelectorAll('.gk, .gk *')) if (e.scrollTop) e.scrollTop = 0; });
        const after = await page.evaluate(seats);
        if (open.onTop) got.push(`${door}: the page's line is painted over the sheet's layer`);
        if (open.line === 'not drawn') got.push(`${door}: the page lost its line under the sheet`);
        for (const k of ['name', 'line']) if (after[k] !== before[k]) got.push(`${door}: after closing, the ${k} stands at ${after[k]}, was ${before[k]}`);
      }
      expect(got, 'sheets leave the page\'s top rows alone').toEqual([]);
    } finally { await ctx.close(); }
  });

// S1: a short window, so the page scrolls its own top off screen; a resize then seats the rows again
test('a progress line scrolled off screen is not judged covered — 1180x500', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await openPart(browser, baseURL, 1180, 500, 'Date');
  try {
    const read = () => page.evaluate(() => {
      const kick = document.querySelector('.gk-part .view > .neu-dt-kick'); let sc = kick; while (sc && !(sc.scrollHeight > sc.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      const host = document.querySelector('[data-sn-host]');
      return { top: sc ? sc.scrollTop : -1, drawn: getComputedStyle(kick).visibility !== 'hidden', host: host.className, pad: getComputedStyle(host).paddingTop, y: Math.round(kick.firstElementChild.getBoundingClientRect().top + (sc ? sc.scrollTop : 0)) };
    });
    const rest = await read();
    expect(rest.top, 'premise: the page has a scroller').toBeGreaterThanOrEqual(0);
    await page.evaluate(() => { let sc = document.querySelector('.gk-part .view > .neu-dt-kick'); while (!(sc.scrollHeight > sc.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement; sc.scrollTop = sc.scrollHeight; });
    const down = await read();
    expect(down.top, 'premise: it scrolled').toBeGreaterThan(rest.y);
    await page.evaluate(() => dispatchEvent(new Event('resize'))); await page.waitForTimeout(1500);
    expect(await read(), 'the same seat, padding and scroll after a resize while scrolled').toEqual(down);
  } finally { await ctx.close(); }
});
