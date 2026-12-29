// A count the app supplied is still asked, and one tap makes it hers (audit G5, owner-approved words 12/29/2026). Made-up plan.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const PLAN = {
  id: 'e2e-typical-count', name: 'Saturday Brunch', type: 'Brunch', date: dateIn(30), startTime: '11:00 AM', recordKind: 'host_event', createdAt: '2026-10-01',
  venue: '42 Elm Ct, Springfield, VA 22150', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueKind: 'home',
  guestEstimate: 25, guestCountSource: 'playbook-typical', budget: [], vendors: [], guests: [], timeline: [],
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);

// One key, not two (review, 12/29/2026): a plain line says the number is typical, above the lit key that takes it.
test('a typical count says so above the one key that takes it', async ({ page }) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&neu=1');
  await settled(page);
  await openSectionByName(page, 'Guests');
  const line = page.getByText('25 is typical for this kind of event.', { exact: true });
  await expect(line).toBeVisible();
  await expect(page.getByRole('button', { name: /is typical/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Plan for 25', exact: true }).click();
  await expect.poll(async () => (await stored(page)).guestCountSource).toBe('host');
  expect((await stored(page)).guestEstimate).toBe(25);
  await expect(line).toHaveCount(0);
});
