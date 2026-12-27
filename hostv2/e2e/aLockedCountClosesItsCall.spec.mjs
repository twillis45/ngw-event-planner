// "Lock 20 in" closes "Confirm 20 guests" (owner bug, 12/27/2026, Android phone, depth light: the tap did nothing to see). A finger on the key: the
// call leaves the open list, the receipt says so, and its Undo brings the call back. The lib sweep over every playbook is
// src/lib/__tests__/aLockedCountClosesItsCall.test.js. Its own viewports, 390x844 and 412x870.
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';
import { atRest, dateIn, settled, sheetSettled } from './fixtures.mjs';

const BASE = previewUrl(Number(process.env.PW_BASE_PORT || 5233));
const ev = { id: 'ev-lock', name: 'Mom’s birthday', type: 'Birthday', date: dateIn(90), guestMode: 'count', guestEstimate: 20, guestCountSource: 'host' };

for (const viewport of [{ width: 390, height: 844 }, { width: 412, height: 870 }]) {
  test.describe(`${viewport.width}px phone`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });
    test('the lock settles the call, and Undo reopens it', async ({ page }) => {
      await page.addInitScript((e) => {
        if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
        localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-theme', 'light');
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
        localStorage.setItem('ngw-welcomed', '1');
        localStorage.setItem('ngw-v2-welcomed', '1');
      }, ev);
      await page.goto(`${BASE}?neu=1`);
      await page.getByRole('button', { name: 'Open the plan' }).tap();
      await settled(page);
      await page.getByRole('button', { name: 'Your plan', exact: true }).tap();
      await expect(page.getByRole('heading', { level: 2, name: 'Your plan' })).toBeVisible();
      await atRest(page);
      await page.getByRole('button', { name: /^Calls to make Open choices/ }).tap();
      await page.getByRole('button', { name: /^Confirm 20 guests/ }).tap();
      await page.getByRole('button', { name: 'Make the call' }).tap();
      await sheetSettled(page);

      const lock = page.getByRole('button', { name: 'Lock 20 in' });
      const star = page.getByText(/^\d+ to settle$/).last();
      const open = async () => Number((await star.innerText()).match(/\d+/)[0]);
      const before = await open();
      await lock.scrollIntoViewIfNeeded();
      await lock.tap();   // a real finger: Playwright refuses it if anything covers the key

      await expect(page.locator('div.toast')).toContainText('20 locked in');
      await expect(lock).toHaveCount(0);
      await expect.poll(open).toBe(before - 1);
      await page.locator('div.toast').getByRole('button', { name: 'Undo' }).tap();
      await expect.poll(open).toBe(before);
    });
  });
}
