// ─── BOOKINGS ON A TRIP (owner 12/13/2026): flights, the stay, tables and tours; no hiring wording ───
import { test, expect } from '@playwright/test';
import { settled, dateIn, openSectionByName } from './fixtures.mjs';

const TRIP = { id: 'c-book', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX', venue: 'Nizuc Resort and Spa',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [{ id: 'v1', name: 'Dinner at Le Blanc', category: 'Restaurant', status: 'Confirmed', website: 'leblanc.example.com', phone: '555-010-2030' }, { id: 'v2', name: 'Snorkel tour', status: 'Contracted' }], budget: [], timeline: [],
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
    expect(text).toMatch(/3 of 4/);                       // flight chosen, stay named, one of two reservations confirmed
    expect(text).toMatch(/Delta/);
    await expect(root.locator('[data-part-rows="bookings"]').getByText('Dinner at Le Blanc')).toBeVisible();
    await expect(root.locator('[data-part-rows="stay"]').getByText('Nizuc Resort and Spa')).toBeVisible();
    // who to reach: the airline's own site, a saved website and phone as links, and an honest "add" where nothing is saved
    const c = page.locator('[data-trip-contacts]');
    // (12/15/2026: one shared block, lib/companyContacts; each row is data-contact="<kind>:<id>")
    await expect(c.locator('[data-contact^="airline:"] a[href^="https://www.delta.com"]')).toBeVisible();
    await expect(c.locator('[data-contact^="airline:"] a[data-contact="call"]')).toBeVisible();   // Delta's own number, read off its page
    await expect(c.locator('[data-contact="booking:v1"] a[href^="https://leblanc.example.com"]')).toBeVisible();
    await expect(c.locator('[data-contact="booking:v1"] a[href="tel:+15550102030"]')).toBeVisible();
    await expect(c.locator('[data-contact="booking:v2"]').getByRole('button', { name: 'Add a phone' })).toBeVisible();
    const lb = await c.locator('[data-contact="booking:v1"] a').first().boundingBox();
    expect(lb.height).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: `review-artifacts/couples-walk/bookings-${tag}.png`, fullPage: true });
  });
}
