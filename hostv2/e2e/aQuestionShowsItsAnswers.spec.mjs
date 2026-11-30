// ─── A QUESTION THAT NAMES ITS ANSWERS SHOWS THEM (owner, 11/30/2026; render
// approved: "Approved with renders before code change") ───────────────────────
// The home asked "Seated dinner or buffet / family-style?" over one card,
// "Family-style", with Plated 3-course, Buffet and Grazing + small plates
// behind "Other ways ▸" — a question and an answer that didn't match. With
// four options or fewer, every one is a row: ours first and tagged, its lit
// "Go with …" right under it (on the phone's first screen), the others after.
// "Other ways" folds only a longer list. The owner's sample, at 390 and 1194.
import { test, expect, settled } from './fixtures.mjs';

const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(() => {
    localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1');
  await settled(page);
};

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`every answer is a row, ours first, "Go with" right under it — ${w}`, async ({ page }) => {
    await boot(page, w, h);
    const hero = page.locator('.hero.elegant');
    await expect(hero.locator('.ask, h2').first()).toContainText('Seated dinner or buffet');
    const rows = hero.locator('.decopts .decopt');
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(0)).toContainText('Family-style');
    await expect(rows.nth(0)).toContainText('our pick');
    await expect(hero.locator('.decopt-disc')).toHaveCount(0);
    const go = hero.locator('[data-pick-go]');
    await expect(go).toHaveText(/Go with family-style/);
    // The lit act sits between our pick and the other answers, on the first screen.
    const [pickBox, goBox, nextBox] = await Promise.all([rows.nth(0).boundingBox(), go.boundingBox(), rows.nth(1).boundingBox()]);
    expect(goBox.y).toBeGreaterThan(pickBox.y);
    expect(goBox.y).toBeLessThan(nextBox.y);
    expect(goBox.y + goBox.height).toBeLessThanOrEqual(h);
  });
}
