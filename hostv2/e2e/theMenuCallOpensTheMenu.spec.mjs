// "Make the call" on the menu step opens the menu, and "Lock the menu" there saves it, clears the step and offers Undo (owner, 1/1/2027:
// "yes, open the menu with a lock button"). The lib sweep is src/lib/__tests__/theMenuCallIsAnsweredOnTheMenu.test.js.
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';
import { dateIn, settled } from './fixtures.mjs';

const BASE = previewUrl(Number(process.env.PW_BASE_PORT || 5233));
const ev = { id: 'ev-menu', name: 'Backyard supper', type: 'Dinner Party', date: dateIn(9), startTime: '18:00', startTimeSource: 'host', venue: 'My house', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', totalBudget: 600, guestMode: 'count', guestCount: 8, guestEstimate: 8, guestCountSource: 'host', guestCountLocked: true, createdAt: dateIn(-200), foodChoices: { help: 'Fully DIY', format: 'Family-style' }, dietaryNoted: true, allergiesNoted: true };

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test.describe(`${viewport.width}px`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } });   // the lit key pulses and is never "stable"
    test('the step key opens the menu; the lock clears it, with Undo and Change', async ({ page }) => {
      await page.addInitScript((e) => {
        if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
        localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-theme', 'light');
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
        localStorage.setItem('ngw-welcomed', '1');
        localStorage.setItem('ngw-v2-welcomed', '1');
      }, ev);
      await page.goto(`${BASE}?neu=1`);
      const plan = page.getByRole('button', { name: 'Open the plan' });
      if (await plan.count()) await plan.click();
      await settled(page);
      // The lit key breathes and is never "stable" to a pointer check; the click is the key's own.
      await page.getByRole('button', { name: /^(Settle it|Make the call)/ }).first().dispatchEvent('click');
      // Straight to the menu: no stop on the calls list.
      const card = page.locator('[data-menu-lock]');
      await expect(card).toContainText('What are you cooking');
      await expect(page.getByText('Chosen already: Fully DIY')).toHaveCount(0);
      const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].menuLocked || false);
      const lock = card.getByRole('button', { name: 'Lock the menu' });
      await lock.dispatchEvent('click');
      await expect.poll(stored).toBe(true);
      await expect(lock).toHaveCount(0);
      await page.getByRole('button', { name: 'Undo' }).first().dispatchEvent('click');
      await expect.poll(stored).toBe(false);
      await lock.dispatchEvent('click');
      await expect.poll(stored).toBe(true);
      await card.getByRole('button', { name: 'Change' }).dispatchEvent('click');
      await expect.poll(stored).toBe(false);
    });
  });
}
