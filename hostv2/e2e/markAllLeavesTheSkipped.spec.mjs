// ─── "MARK ALL" NEVER THANKS A SKIPPED GUEST (audit DL11, 12/29/2026) ──
// After, the thank-yous (?neu=1): a guest she chose to skip stays skipped, and is in neither the key's count nor its write.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const yes = (id, name, over = {}) => ({ id, name, rsvp: 'Yes', ...over });
const PAST = {
  id: 'e2e-mark-all', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01',
  date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'list', recapNote: 'Thank you all for coming.', guestEstimate: 3, guestCountSource: 'host', vendors: [], budget: [], timeline: [],
  guests: [yes('g1', 'Jordan Hale'), yes('g2', 'Dee Park'), yes('g3', 'Ana Ruiz', { thankYouSkipped: true })],
};

test('a skipped guest stays skipped after Mark all', async ({ page }) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PAST);
  await page.goto('?elegant=1&neu=1');
  await settled(page);
  await page.locator('[data-turnout-record]').click();
  const all = page.locator('[data-thanks-all]');
  await expect(all).toHaveText('Mark all 2 thanked');
  await expect(page.locator('#after-gifts .neu-af-sub')).toContainText('0 of 3 thanked');
  await all.click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.map((g) => [g.thankYouSent === true, g.thankYouSkipped === true])))
    .toEqual([[true, false], [true, false], [false, true]]);
  // Thanked plus skipped is done, so the page moves on (audit review, 12/29/2026); it used to stay here for good.
  const after = page.locator('[data-after-page]');
  await expect(after).toHaveAttribute('data-after-step', 'lesson');
  await page.locator('#v2-lesson').fill('Start the rice sooner.');
  // by keyboard: a tap on the lit key where Mark all just was is held for a moment, so a double tap cannot save by accident
  await page.locator('[data-lesson-save]').press('Enter');
  await expect(after).toHaveAttribute('data-after-step', 'done');
  await expect(page.locator('.neu-af-done')).toContainText('Every yes is thanked or skipped.');
  await page.locator('[data-step-row="thanks"]').click();
  await expect(all).toHaveCount(0);   // reopened with nobody left to thank, there is no Mark all to press
  await expect(page.locator('#after-gifts .neu-af-sub')).toContainText('2 of 3 thanked');
});
