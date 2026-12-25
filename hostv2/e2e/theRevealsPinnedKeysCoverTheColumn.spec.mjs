// ─── THE REVEAL'S PINNED KEYS COVER THE WHOLE COLUMN (owner 12/25/2026: a stray vertical line beside the keys) ───
// The keys are pinned over the scrolling card. Their painted row must reach both edges of the scroller, or the card's edge and
// shadow show in the strip beside them. The keys themselves stay as wide as the card. Measured on the built bundle at 390x664
// (short enough that the card runs under the keys), both themes. Red-proof: drop the row's negative margin and this fails.
import { test, expect } from './fixtures.mjs';

const SEED = "New Year's Eve party for 40 people on December 31 2027 in Nashville";

for (const theme of ['dark', 'light']) {
  test(`nothing of the card shows beside the reveal's pinned keys (${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private */ } });
    await page.goto(`./?neu=1&elegant=1&theme=${theme}`);
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill(SEED);
    await page.getByRole('button', { name: /^Put my plan together$/ }).click();
    await expect(page.locator('.rv-spinewrap.resolved')).toBeVisible({ timeout: 30000 });
    await page.waitForTimeout(1500);

    const m = await page.locator('.reveal-stage').evaluate((stage) => {
      const box = (s) => stage.querySelector(s).getBoundingClientRect();
      const view = box('.reveal-inner'), card = box('.rv-spine-col'), row = box('.actions-row'), key = box('.actions-row .cta.big');
      // hit test down the two strips between the card's edges and the scroller's edges, over the keys' height
      const bare = [];
      for (const x of [(view.left + card.left) / 2, (view.right + card.right) / 2]) {
        for (let y = row.top + 1; y < row.bottom - 1; y += 4) {
          const hit = document.elementFromPoint(x, y);
          if (!hit || !hit.closest('.actions-row')) bare.push([Math.round(x), Math.round(y), hit && hit.className]);
        }
      }
      return { under: card.bottom > row.top, view: [view.left, view.right], card: [card.left, card.right], row: [row.left, row.right], key: [key.left, key.right], bare };
    });

    expect(m.under, 'premise: the card runs under the pinned keys').toBe(true);
    expect(m.row[0], 'the pinned row reaches the left edge of the scroller').toBeLessThanOrEqual(m.view[0]);
    expect(m.row[1], 'the pinned row reaches the right edge of the scroller').toBeGreaterThanOrEqual(m.view[1]);
    expect(m.bare, 'points beside the keys where something other than the pinned row shows').toEqual([]);
    expect(m.key, 'the lit key is as wide as the card').toEqual(m.card);
  });
}
