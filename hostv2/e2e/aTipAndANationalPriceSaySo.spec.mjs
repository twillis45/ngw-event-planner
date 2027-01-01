// W24 and 4.14 (words owner-approved 1/1/2027), read off the screens: a booked caterer's tip is named beside the total
// and joins it only once typed; with no area picked, Hiring and Your money say the estimate is a national one.
import { test, expect, settled, openVendorCards } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const NOTE = 'A national estimate, not adjusted for your area.';
const mk = (extra) => ({
  id: 'cust-tip', demoSeed: true, name: 'Tip Probe', type: 'Wedding', date: '2027-05-15', guestMode: 'count', guestCount: 80, guests: [],
  budget: [], lodgingOptions: [], vendors: [{ id: 'c1', name: 'Sam Catering', category: 'Caterer', status: 'Confirmed', cost: 2000 }], ...extra,
});
const seed = async (page, ev) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-custom-events')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
};

test('the caterer’s tip: named, typed, added to the total, and undone', async ({ page }) => {
  await seed(page, mk({}));
  await openVendorCards(page);
  const sheet = page.locator('.sheet').last();
  await expect(sheet.getByText(NOTE)).toHaveCount(1);
  await sheet.locator('[data-vid="c1"]').click();
  const tip = sheet.locator('[data-tip="c1"]');
  await expect(tip.locator('[data-tip-row]')).toHaveText('Tip · Not in your total');
  await expect(tip).toContainText('Ask Sam Catering if a tip is expected or already included.');
  await tip.locator('[data-tip-row]').click();
  await expect(tip).toContainText('How much will you tip Sam Catering?');
  await tip.locator('input').fill('150');
  await tip.getByRole('button', { name: 'Add the tip' }).click();
  await expect(page.getByText('$150 tip added to your total.').first()).toBeVisible();
  await expect(tip.locator('[data-tip-row]')).toHaveText('Tip · $150, in your total');
  await page.getByRole('button', { name: 'Undo' }).first().click();
  await expect(tip.locator('[data-tip-row]')).toHaveText('Tip · Not in your total');
});

test('Your money names the open tip under Not in this total, and says the estimate is national', async ({ page }) => {
  await bootNeu(page, mk({ totalBudget: 20000 }), { section: 'Your money' });
  await expect(page.getByText(NOTE).filter({ visible: true }).first()).toBeVisible();
  const row = page.locator('[data-notin-row="tips"]').first();
  await expect(row).toContainText('Tip for Sam Catering');
  await expect(row).toContainText('Add what you plan to give');
});
