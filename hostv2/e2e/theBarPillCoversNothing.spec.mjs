// ─── THE BAR PILL COVERS NOTHING (CI 12/26/2026: on the tall iPad the Space page's key was drawn over its own ⋯, so a tap on ⋯ pressed the key) ──
// On the side-rail stage a single-column part page carries its key as a pill at the top right of the plate's first line, which it shares with the
// screen's name and the ⋯ menu (src/neuScreenName.js seats them). Whatever the label's length: the name and the ⋯ stay clear, the ⋯ takes its own
// tap, and no word of the page under it is drawn beneath the pill. Geometry only; no label is pinned.
import { test, expect, dateIn, openSectionByName } from './fixtures.mjs';
import { bootSpace } from './spaceSheetFixture.mjs';
import { PLAN as LONG_LABEL_PLAN } from './helperSheetFixture.mjs';

for (const vp of [{ width: 1024, height: 1366 }, { width: 1024, height: 768 }, { width: 860, height: 430 }]) {
  test(`Space: the bar pill covers neither the name, the ⋯ nor the words under it, ${vp.width}x${vp.height}`, async ({ page }) => {
    // that plan's Space page asks for its chairs in a whole sentence: the long label the pane has to make room for
    await bootSpace(page, { vp, plan: { ...LONG_LABEL_PLAN, date: dateIn(20) } });
    await openSectionByName(page, 'Space, seats');
    const kit = page.locator('[data-parts-kit="space"]');
    await expect(kit.locator('.action button').first(), 'premise: the page has its bar pill').toBeVisible();
    await expect.poll(() => kit.evaluate((root) => {
      const pill = root.querySelector('.action button'); const p = pill.getBoundingClientRect();
      const hits = (r) => r.width > 1 && r.right > p.left && r.left < p.right && r.bottom > p.top && r.top < p.bottom;
      const covered = [];
      const view = root.querySelector('.view'); const range = document.createRange();
      const walk = document.createTreeWalker(view, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const el = n.parentElement;
        if (!n.nodeValue.trim() || el.closest('.ltrow h1') || getComputedStyle(el).visibility === 'hidden') continue;
        range.selectNodeContents(n);
        if ([...range.getClientRects()].some(hits)) covered.push(n.nodeValue.trim());
      }
      const more = view.querySelector('.ltrow button.ic'); const m = more.getBoundingClientRect();
      const own = more.contains(document.elementFromPoint(m.left + m.width / 2, m.top + m.height / 2));
      return { covered, moreTakesItsTap: own };
    }), { message: 'the pill is drawn over the page' }).toEqual({ covered: [], moreTakesItsTap: true });
  });
}
