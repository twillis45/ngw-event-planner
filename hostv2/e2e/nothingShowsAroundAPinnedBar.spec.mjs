// ─── NOTHING SHOWS AROUND A PINNED BAR (live check v2026.12.04.16, 12/5/2026) ─
// Seen at 390: in trim mode the pinned gap card ("$68 over, expected … Done")
// stuck at the top of the shopping list, and an outlined button from the list
// peeked out above and around it while the list scrolled.
//
// THE CLASS: a `position:sticky` bar pinned over a scrolling list lets the
// content it scrolls over show through. Chrome and Safari pin `top:0` at the
// scroller's PADDING edge, so in the sheet (`.sheet-body`, 18px of top
// padding) every bar pinned at `top:0` left an 18px strip between itself and
// the sheet's top edge, and a rounded bar left its corners open too. The
// opened item's pane bar was the one bar built right (it pins at minus the
// pane's padding and paints its own background up to the edge).
//
// THE MEASURE, not a look: scroll the bar's own scroller until the bar is
// pinned, then hit-test every point from the scroller's top edge down to the
// bar's bottom, across the bar's width. Each point must land on the bar (or
// something inside it) or on a plain backdrop behind it (one of its
// ancestors). Anything else is list content showing through.
//
// Every pinned-at-the-top bar a host can reach in the shopping sheet is here:
// the trim gap, and the opened item's bar at 390 (in the list) and at 1194
// (in its pane, where it was already right and is kept right). The dish
// "opened in place" for a bringer wears the same .fo-bar and the same rule. Demo data; nothing sent.
import { test, expect, settled, openSectionByName, toFoodSheet, quietDateIn } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const PLAN = { id: 'pin-cover', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 200 };

const boot = async (page, [w, h], open) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1' + (open ? '&open=' + open : ''));
  await settled(page);
  if (!open) { await openSectionByName(page, nameRe(PART_NAME.food)); await toFoodSheet(page); }
  return page.locator('.sheet').last();
};

// Pin the bar, then list every point between its scroller's top edge and its
// own bottom edge that lands on something that is neither the bar's nor behind it.
// `above`: a bar pinned in the same scroller ABOVE this one (the trim gap over
// an opened item). This bar then pins at that bar's bottom, not the edge, and
// a point on that bar counts as covered too.
const showThrough = (locator, above) => locator.evaluate(async (bar, aboveSel) => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  let sc = bar.parentElement;
  while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
  sc = sc || document.scrollingElement;
  const edge = () => (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top + sc.clientTop);
  // Scroll the bar to where it pins, then on until its own block runs out
  // (keeping 40px of the block under it), capped at 300px past.
  const block = bar.parentElement.getBoundingClientRect();
  const b0 = bar.getBoundingClientRect();
  const past = Math.max(0, Math.min(300, block.bottom - b0.bottom - 40));
  sc.scrollTop += (b0.top - edge()) + past;
  await frame();
  const b = bar.getBoundingClientRect();
  const top = edge();
  const ab = aboveSel ? sc.querySelector(aboveSel) : null;
  const pinAt = ab ? ab.getBoundingClientRect().bottom - top : parseFloat(getComputedStyle(sc).paddingTop || '0');
  const pinned = past > 20 && Math.abs(b.top - top - pinAt) < 2 + (ab ? 0 : pinAt);
  const out = [];
  for (let y = Math.ceil(top) + 0.5; y < b.bottom - 0.5; y += 2) {
    for (let x = Math.ceil(b.left) + 0.5; x < b.right; x += 4) {
      const hit = document.elementFromPoint(x, y);
      if (!hit || hit === bar || bar.contains(hit) || hit.contains(bar) || (ab && ab.contains(hit))) continue;
      out.push(`${Math.round(x)},${Math.round(y)} ${hit.tagName.toLowerCase()}.${String(hit.className).trim().replace(/\s+/g, '.')}`);
    }
  }
  return { pinned, gapAbove: Math.round(b.top - top), count: out.length, first: out.slice(0, 6) };
}, above || null);

const openChips = async (sheet) => {
  const g = sheet.getByRole('button', { name: /^Food \d+ of \d+ bought/ });
  if (!(await g.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await g.click();
  await sheet.getByRole('button', { name: 'Open Chips' }).click();
  await expect(sheet.locator('[data-food-open]')).toHaveCount(1);
};

for (const vp of [[390, 844], [1194, 834]]) {
  test.describe(`${vp[0]}`, () => {
    test('the trim gap covers the list it is pinned over', async ({ page }) => {
      const sheet = await boot(page, vp, 'trim');
      const gap = sheet.locator('[data-trim-gap]');
      await expect(gap).toHaveAttribute('data-trim-gap', 'over');
      const r = await showThrough(gap);
      expect(r.pinned, JSON.stringify(r)).toBe(true);
      expect(r.count, 'list content shows around the pinned trim gap: ' + JSON.stringify(r)).toBe(0);
    });

    // The reported screen itself: trim mode used to land on the list's head,
    // so the gap pinned over it with Share and Change half under it.
    test('trim mode lands with nothing half under the gap', async ({ page }) => {
      const sheet = await boot(page, vp, 'trim');
      const gap = sheet.locator('[data-trim-gap]');
      await expect(gap).toBeVisible();
      await expect(sheet.locator('[data-shop-share]')).toBeVisible();
      const under = await gap.evaluate((g) => {
        let sc = g.parentElement;
        while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
        const top = sc.getBoundingClientRect().top, bottom = g.getBoundingClientRect().bottom;
        return [...sc.querySelectorAll('button, [role="button"], h2, h3, .shelf-label')]
          .filter((e) => !g.contains(e) && e.getClientRects().length)
          .map((e) => [e, e.getBoundingClientRect()])
          .filter(([, r]) => r.height > 0 && r.top < bottom - 0.5 && r.bottom > top + 0.5)
          .map(([e, r]) => `${e.tagName.toLowerCase()}.${String(e.className).trim().replace(/\s+/g, '.')} "${e.textContent.trim().slice(0, 20)}" ${Math.round(r.top)}-${Math.round(r.bottom)} (gap ends ${Math.round(bottom)})`);
      });
      expect(under, 'controls half under the pinned gap at landing').toEqual([]);
    });

    test('the opened item\'s bar covers what it is pinned over', async ({ page }) => {
      const sheet = await boot(page, vp);
      await openChips(sheet);
      const bar = page.locator('[data-food-open] .fo-bar').first();
      const r = await showThrough(bar);
      expect(r.pinned, JSON.stringify(r)).toBe(true);
      expect(r.count, 'content shows around the opened item\'s pinned bar: ' + JSON.stringify(r)).toBe(0);
    });

    // Live check v2026.12.05.2 at 390: in trim mode the opened item's bar
    // pinned at the same top as the gap, so the gap (drawn over it) hid it
    // whole: no close, no check while she read the item. TWO BARS PINNED IN ONE
    // SCROLLER: the inner one stacks under the outer one's bottom. At 1194 the
    // item opens in its own pane (its own scroller), and is kept right there.
    test('in trim mode the opened item\'s bar stacks under the gap', async ({ page }) => {
      const sheet = await boot(page, vp, 'trim');
      await expect(sheet.locator('[data-trim-gap]')).toHaveAttribute('data-trim-gap', 'over');
      // Trim mode lists one group, biggest first, already open (the report's item).
      await sheet.getByRole('button', { name: 'Open Brownies' }).click();
      await expect(sheet.locator('[data-food-open]')).toHaveCount(1);
      const bar = page.locator('[data-food-open] .fo-bar').first();
      const inPane = await bar.evaluate((b) => !!b.closest('.fo-pane'));
      const r = await showThrough(bar, inPane ? null : '[data-trim-gap]');
      expect(r.pinned, JSON.stringify(r)).toBe(true);
      expect(r.count, 'the opened item\'s bar is covered or shows content around it: ' + JSON.stringify(r)).toBe(0);
      const seen = await bar.evaluate((b) => {
        const q = b.getBoundingClientRect();
        const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        return !!hit && b.contains(hit);
      });
      expect(seen, 'the opened item\'s bar is hidden under the pinned gap').toBe(true);
    });
  });
}
