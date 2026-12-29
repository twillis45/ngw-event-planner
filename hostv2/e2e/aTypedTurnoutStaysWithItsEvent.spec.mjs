// ─── A COUNT HALF TYPED STAYS WITH ITS EVENT, ON EVERY LAYOUT (audit DL5 review, 12/29/2026) ──
// Only the wide After layout started again on a switch: on a phone, 77 typed for one dinner stayed with "Record it" lit for the next.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const past = (id, name, n, d) => ({
  id, name, type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(d), startTime: '18:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: n, guestCountSource: 'host',
  guests: [], vendors: [], budget: [], timeline: [],
});

test('a typed count does not follow her to another event', async ({ page }) => {
  await page.addInitScript((es) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(es)); localStorage.setItem('ngw-hostv2-last-event', es[0].id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [past('e2e-a', 'Alpha Supper', 9, -2), past('e2e-b', 'Bravo Supper', 5, -3)]);
  await page.goto('?elegant=1&neu=1');
  await settled(page);
  const field = page.locator('.neu-af-count');
  await field.fill('77');
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Bravo');
  await page.getByText('Bravo Supper').last().click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('ngw-hostv2-last-event'))).toBe('e2e-b');
  await expect(field).not.toHaveValue('77');
});
