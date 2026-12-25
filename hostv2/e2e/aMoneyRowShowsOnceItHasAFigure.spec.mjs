// ─── A MONEY ROW SHOWS ONCE IT HAS A FIGURE (owner 12/25/2026, money option A) ───────────────────────────────
// With a budget and nothing priced, the page read "$200 left of your $200 budget", "What it should cost · Nothing yet" and
// "Owed to vendors · Nothing booked yet". Ruled: the cost and vendor rows appear once they have a figure, the count follows the
// rows, the hero says "$200 / your budget / Nothing is priced yet.", and Vendors stays reachable from ⋯ meanwhile. Made-up plans.
import fs from 'node:fs';
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const SHOTS = new URL('../review-shots/money-rows/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const PLAN = { id: 'money-rows', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 200 };
const PRICED = { ...PLAN, budget: [{ id: 'cake', category: 'Cake', budgeted: 45, actual: 0 }] };
const PAID = { ...PLAN, budget: [{ id: 'cake', category: 'Cake', budgeted: 45, actual: 45 }] };

const boot = async (page, [width, height], ev) => {
  await page.setViewportSize({ width, height });
  await page.addInitScript((e) => {
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await openSectionByName(page, 'Your money', { settle: 700 });
  const kit = page.locator('[data-parts-kit="money"]');
  await expect(kit).toBeVisible();
  if (!(await kit.locator('[data-path-aside]').count())) {
    const fold = kit.locator('[data-path-fold] button');
    if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  }
  return kit;
};
const rows = (kit) => kit.locator('[data-path] [data-step]').evaluateAll((els) => els.map((e) => e.getAttribute('data-step')));

for (const vp of [[390, 844], [820, 1180], [1440, 900]]) {
  test('nothing priced yet, at ' + vp[0] + ': two rows, the ruled hero, vendors from ⋯', async ({ page }) => {
    const kit = await boot(page, vp, PLAN);
    await expect.poll(() => rows(kit)).toEqual(['budget', 'spent']);
    const hero = kit.locator('[data-part-hero]');
    await expect(hero).toContainText('$200');
    await expect(hero).toContainText('your budget');
    await expect(hero).not.toContainText('left of');
    await expect(kit).toContainText('Nothing is priced yet.');
    expect((await kit.innerText()).match(/nothing is priced yet/gi), 'said once').toHaveLength(1);
    await expect(kit).not.toContainText('Based on what everything should cost');
    await expect(kit.locator('[data-how]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'no side scroll').toBeLessThanOrEqual(0);
    await page.screenshot({ path: SHOTS + 'none-' + vp[0] + '.png' });
    await kit.getByRole('button', { name: 'More' }).click();
    await expect(page.locator('[data-more]')).toContainText('Review vendor payments');
  });
  test('a cost priced, at ' + vp[0] + ': the cost row arrives, the vendor row waits for its figure, the hero as before', async ({ page }) => {
    const kit = await boot(page, vp, PRICED);
    await expect.poll(() => rows(kit)).toEqual(['budget', 'cost', 'spent']);
    await expect(kit.locator('[data-part-hero]')).toContainText('left of your $200 budget');
    // Past a phone the priced page draws its own head, which never carried the basis line.
    if (vp[0] === 390) await expect(kit).toContainText('Based on what everything should cost, not what you’ve paid yet.');
    await expect(kit).not.toContainText('Nothing is priced yet.');
    await page.screenshot({ path: SHOTS + 'priced-' + vp[0] + '.png' });
  });
  test('a cost paid, at ' + vp[0] + ': all four rows', async ({ page }) => {
    const kit = await boot(page, vp, PAID);
    await expect.poll(() => rows(kit)).toEqual(['budget', 'cost', 'spent', 'owed']);
  });
}
