// ─── A TILE OPENS AND CLOSES WITHOUT MOVING THE PLAN TILE LIST (?neu=1; owner 12/15 and 12/16/2026: "I hit Messages and it scrolled to top of plan tile list") ───
// A RULE, not one tile: the app's OWN tiles are iterated (read from the DOM, never a hand list). The list is scrolled so the tile is mid-view (the
// bottom of the list for the last tiles), the tile is pressed, the sheet or page opens, then it is closed with Escape (the close key; Back is the
// same overlay pop). The list's own scroll container (found by walking up from the tile: the nearest ancestor that scrolls) must read the same
// scrollTop (1px) after OPEN and after CLOSE, and focus must be back on the SAME tile. 390x844 (the Your plan page's tiles, More opened) and
// 1440x900 (the rail's tiles and the page's tiles). Numbers print as "TILEOPEN {json}".
import { test, expect } from './fixtures.mjs';
import { EVENTS, bootPlan } from './planR2Fixture.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
const CELLS = [
  { name: '390 plan page', vp: { w: 390, h: 844 }, sel: '.board[data-shell-view="plan"] [data-yp-group]:not([aria-label="The One-Event Pass"]) .yp-row:not([data-yp-more])', more: true },
  { name: '1440 rail', vp: { w: 1440, h: 900 }, sel: '.srail .srail-g:has(.srail-prog) > .srail-row' },
  { name: '1440 plan page', vp: { w: 1440, h: 900 }, sel: '.board[data-shell-view="plan"] [data-yp-group]:not([aria-label="The One-Event Pass"]) .yp-row:not([data-yp-more])', more: true },
];
const FIND = null; const FINDSRC = `window.__findSc = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p; } return document.scrollingElement; };`;
for (const cell of CELLS) test('every tile opens and closes without moving the list: ' + cell.name, async ({ browser }) => {
  test.setTimeout(420000);
  const { ctx, page } = await bootPlan(browser, EVENTS.Brunch || Object.values(EVENTS)[0], cell.vp, 'light');
  await page.evaluate(FINDSRC); // a plain statement in the page: the helper that finds a tile's own scroll container
  if (cell.more) { const m = page.locator('[data-yp-more]'); if (await m.count() && (await m.first().getAttribute('aria-expanded')) !== 'true') { await m.first().click(); await page.waitForTimeout(400); } }
  const keys = await page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).map((e, i) => e.getAttribute('data-yp-section') || e.getAttribute('data-yp-part') || e.getAttribute('data-side-section') || ('#' + i)), cell.sel);
  expect(keys.length, 'the list has tiles').toBeGreaterThan(8);
  const rows = [];
  for (let i = 0; i < keys.length; i++) {
    const at = (fn) => page.evaluate(([s, i, FIND]) => { const t = [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length)[i]; const sc = window.__findSc(t); return fn === 'top' ? Math.round(sc.scrollTop) : fn; }, [cell.sel, i, FIND]);
    // centre the tile in its scroller (the last tiles sit at the bottom), mark the tile so it can be found again
    const placed = await page.evaluate(([s, i, FIND]) => { const t = [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length)[i]; const sc = window.__findSc(t); t.setAttribute('data-probe-tile', '1');
      const sr = sc === document.scrollingElement ? { top: 0, height: innerHeight } : sc.getBoundingClientRect(), tr = t.getBoundingClientRect(); sc.scrollTop += (tr.top + tr.height / 2) - (sr.top + sr.height / 2); return Math.round(sc.scrollTop); }, [cell.sel, i, FIND]);
    await page.waitForTimeout(120);
    const before = await at('top');
    const box = await page.locator('[data-probe-tile]').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(700);
    const afterOpen = await page.evaluate(([FIND]) => { const t = document.querySelector('[data-probe-tile]'); const sc = window.__findSc(t); return Math.round(sc.scrollTop); }, [FIND]);
    const opened = await page.locator('[role="dialog"]:visible').count();
    await page.keyboard.press('Escape'); await page.waitForTimeout(700);
    if (await page.locator('[role="dialog"]:visible').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
    const end = await page.evaluate(([FIND]) => { const t = document.querySelector('[data-probe-tile]'); if (!t) return null; const sc = window.__findSc(t); const r = t.getBoundingClientRect(); return { top: Math.round(sc.scrollTop), focusOnIt: document.activeElement === t || t.contains(document.activeElement), inView: r.top >= -1 && r.bottom <= innerHeight + 1 }; }, [FIND]);
    await page.evaluate(() => document.querySelectorAll('[data-probe-tile]').forEach((e) => e.removeAttribute('data-probe-tile')));
    rows.push({ k: keys[i], opened, before, afterOpen, afterClose: end && end.top, focusOnIt: end && end.focusOnIt });
  }
  console.log('TILEOPEN ' + JSON.stringify({ cell: cell.name, rows }));
  const bad = rows.filter((r) => Math.abs(r.afterOpen - r.before) > 1 || r.afterClose === null || Math.abs(r.afterClose - r.before) > 1);
  expect(bad, 'tiles that moved the list on open or close').toEqual([]);
  const lost = rows.filter((r) => r.opened && !r.focusOnIt);
  expect(lost, 'tiles whose sheet did not give focus back to the same tile').toEqual([]);
  await ctx.close();
});
