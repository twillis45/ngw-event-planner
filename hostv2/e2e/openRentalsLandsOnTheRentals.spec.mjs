// ─── "OPEN RENTALS" OPENS THE RENTALS (owner screenshot 12/31/2026: iPad landscape, Money, Rentals picked) ─────────
// Every Money door to the rentals opens What to bring with its list open and on screen, and the picked line's small labels are
// whole, swept across every pick. Made-up cookout; its own viewports: phone, tall iPad, iPad landscape (three panes), wide.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const PLAN = { id: 'e2e-rent', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Our place', venueKind: 'home', venueConfirmed: true, guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [{ id: 'm', category: 'Music', budgeted: 200, actual: 0 }, { id: 'p', category: 'Photography and video', budgeted: 300, actual: 0 }], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };
const VIEWS = [[390, 844], [834, 1194], [1194, 834], [1440, 900]];
const listIsOpen = async (page) => {
  const first = page.locator('[data-space-bring] .fstat').first();
  await expect(first).toBeVisible();
  await expect(first).toBeInViewport();
};

for (const [w, h] of VIEWS) {
  test(`the picked Rentals key opens the list, and every pick's labels are whole at ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await bootNeu(page, PLAN, { section: 'Your money' });
    const legs = page.locator('[data-leg-band]');
    await expect(legs.first()).toBeVisible();
    const names = await legs.evaluateAll((els) => els.map((e) => e.getAttribute('data-leg-band')));
    expect(names).toContain('Rentals');
    for (const name of names) {
      await page.locator(`[data-leg-band="${name}"]`).click();
      const cut = await page.locator('[data-money-pick] .neu-wq-cell > *').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
      expect(cut, 'cut off with ' + name + ' picked').toEqual([]);
      await page.locator(`[data-leg-band="${name}"]`).click();
    }
    await page.locator('[data-leg-band="Rentals"]').click();
    await page.getByRole('button', { name: /^Open rentals/ }).click();
    await listIsOpen(page);
  });

  test(`the Rentals cost row opens the list at ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await bootNeu(page, PLAN, { section: 'Your money', query: '' });
    await page.locator('[data-part-rows="costs"] [data-row]', { hasText: 'Rentals' }).click();
    await listIsOpen(page);
  });
}
