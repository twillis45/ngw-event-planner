// ─── BOOKINGS ON A TRIP (owner 12/13/2026): flights, the stay, tables and tours; no hiring wording ───
import { test, expect } from '@playwright/test';
import { settled, dateIn, openSectionByName } from './fixtures.mjs';

const TRIP = { id: 'c-book', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX', venue: 'Nizuc Resort and Spa',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [{ id: 'v1', name: 'Dinner at Le Blanc', category: 'Restaurant', status: 'Confirmed' }], budget: [], timeline: [],
  flights: { from: 'IAD', airports: [{ code: 'CUN', name: 'Cancún Intl' }], options: [{ airline: 'Delta', total: 640, status: 'chosen' }, { airline: 'United', total: 590 }] } };

for (const [tag, w, h] of [['phone', 390, 844], ['desktop', 1440, 900]]) {
  test('Bookings on a trip is flights, stay and reservations: ' + tag, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, TRIP);
    await page.goto('./?neu=1&noanalytics=1'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await openSectionByName(page, 'Bookings'); await page.waitForTimeout(900);
    const root = page.locator('.gk-app').first();
    const text = await root.innerText();
    expect(text).not.toMatch(/People you.re hiring|No one hired|Who you need/i);
    expect(text).toMatch(/Booked so far/);
    expect(text).toMatch(/3 of 3/);                       // flight chosen, stay named, one reservation confirmed
    expect(text).toMatch(/Delta/);
    await expect(root.getByText('Dinner at Le Blanc')).toBeVisible();
    await expect(root.getByText('Nizuc Resort and Spa')).toBeVisible();
    await page.screenshot({ path: `review-artifacts/couples-walk/bookings-${tag}.png`, fullPage: true });
  });
}
