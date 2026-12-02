// ─── WHAT'S SPENT HAS ONE SOURCE (owner, 12/2/2026, live v2026.12.02.3, iPad
// landscape, Your money: "What's spent not being tracked") ─────────────────
// The page read "$0 spent · $0 booked, not paid · of $300" with "What it
// should cost ✓ Nothing yet". Every way a host records money going out moves
// the page's one figure: "$X spent" in the lead, "What's spent" on the path,
// and the bar's room left. Made-up plans only; nothing is sent.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'ws-money', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300 };
const DJ = { id: 'dj', name: 'Sable & Sound', category: 'DJ', status: 'Contracted', cost: 200, depositAmt: 50, email: 'dj@example.com', phone: '(555) 010-2200' };

const boot = async (page, [w, h], ev) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&parts=new&shell=new');
  await settled(page);
  await openSectionByName(page, 'Your money', { settle: 700 });
  const kit = page.locator('[data-parts-kit="money"]');
  await expect(kit).toBeVisible();
  return kit;
};
const openPath = async (kit) => {
  if (await kit.locator('[data-path-aside]').count()) return;
  const fold = kit.locator('[data-path-fold] button');
  if ((await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await expect(kit.locator('[data-path]')).toBeVisible();
};
const backToPage = async (page, kit) => {
  await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
  await page.keyboard.press('Escape');
  await expect(kit).not.toHaveAttribute('data-under', '');
};

for (const vp of [[1194, 834], [390, 844]]) {
  test.describe(`${vp[0]}`, () => {
    test('nothing priced yet: what it should cost is open, not done beside “Nothing yet”', async ({ page }) => {
      const kit = await boot(page, vp, PLAN);
      await openPath(kit);
      const cost = kit.locator('[data-step="cost"]');
      await expect(cost).toContainText('Nothing yet');
      await expect(cost).not.toHaveAttribute('data-state', 'done');
      await expect(kit.locator('[data-part-action]')).toHaveText('Log a payment');
    });

    test('Log a payment records and moves what’s spent', async ({ page }) => {
      const kit = await boot(page, vp, PLAN);
      await expect(kit.locator('[data-part-lead]')).toContainText('$0 spent');
      await kit.locator('[data-part-action]').click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      await sheet.getByLabel('Payment category').fill('Cake');
      await sheet.getByLabel('Payment amount').fill('40');
      await sheet.getByRole('button', { name: 'Record payment' }).click();
      await backToPage(page, kit);
      await expect(kit.locator('[data-part-lead]')).toContainText('$40 spent');
      await openPath(kit);
      await expect(kit.locator('[data-step="spent"]')).toContainText('$40 so far');
      await expect(kit.locator('[data-step="spent"]')).toHaveAttribute('data-state', 'done');
    });

    test('a vendor set to “Deposit paid” counts the deposit as spent', async ({ page }) => {
      const kit = await boot(page, vp, { ...PLAN, vendors: [DJ] });
      await expect(kit.locator('[data-part-lead]')).toContainText('$0 spent');
      await kit.getByRole('button', { name: 'More' }).click();
      await page.locator('[data-more] [data-row="vendors"]').click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      await sheet.locator('[data-vaction="booking"]').first().click();
      await sheet.getByRole('button', { name: /^Deposit paid — / }).click();
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].vendors[0].depositPaid)).toBe(true);
      // The deposit is in, so the chip that asks for it is gone.
      await expect(sheet.getByRole('button', { name: 'Mark deposit paid' })).toHaveCount(0);
      await backToPage(page, kit);
      await expect(kit.locator('[data-part-lead]')).toContainText('$50 spent');
      await openPath(kit);
      await expect(kit.locator('[data-step="spent"]')).toContainText('$50 so far');
      await expect(kit.locator('[data-step="owed"]')).toContainText('$150');
    });

    test('a shopping line bought at the host’s own price is spent without a headcount', async ({ page }) => {
      // A line the host added with its own price, checked off as bought.
      const kit = await boot(page, vp, { ...PLAN, foodAdd: [{ id: 'add-cake', name: 'Bakery cake', cost: 18 }], foodGot: { 'add-cake': true } });
      await expect(kit.locator('[data-part-lead]')).toContainText('$18 spent');
      await openPath(kit);
      await expect(kit.locator('[data-step="spent"]')).toContainText('$18 so far');
    });
  });
}
