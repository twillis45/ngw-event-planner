// ─── RIDES, COVER AND "HOW TO REACH THEM" ON A TRIP'S BOOKINGS (owner 12/15/2026) ───
// A rental car or a shuttle is a booking with a company and a confirmation number; the trip's cover is an insurer and a policy number; every company the
// trip names is reachable from ONE block (Call, Email, Website, Directions), with a typed-entry control for what is missing and a count on the section.
// Never a search link. Sizes: 1440x900, 1180x820, 820x1180, 390x844; dark and light at the two ends.
import { test, expect } from '@playwright/test';
import { settled, dateIn, openSectionByName } from './fixtures.mjs';

const TRIP = { id: 'c-arr', name: 'Anniversary in Charleston', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(94), isDestination: true,
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Charleston', venueState: 'SC', guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [],
  lodging: { hotelName: 'The Harbor Inn', from: 'typed off the confirmation' },
  vendors: [{ id: 'v1', name: 'Husk dinner', category: 'Restaurant', status: 'Booked', phone: '555-010-2030' }],
  flights: { options: [{ airline: 'Delta', total: 640, status: 'chosen' }] } };
const SIZES = [[1440, 900, 'dark'], [1440, 900, 'light'], [1180, 820, 'dark'], [820, 1180, 'dark'], [390, 844, 'dark'], [390, 844, 'light']];
for (const [w, h, theme] of SIZES) {
  test(`rides, cover and contacts on Bookings, ${w}x${h} ${theme}`, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    await page.setViewportSize({ width: w, height: h });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, TRIP);
    await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await openSectionByName(page, 'Bookings'); await page.waitForTimeout(900);
    const root = page.locator('.gk-app').first();
    const arr = root.locator('[data-trip-arrangements]');
    await arr.scrollIntoViewIfNeeded();
    await expect(arr.locator('[data-arr-count]')).toHaveText(/0 of 2 saved/);
    // a ground booking: company, confirmation, saved on the plan
    await arr.locator('[data-arr-add="ground"]').click();
    await arr.getByLabel('Company').fill('Hertz');
    await arr.getByLabel('Confirmation number').fill('H123456');
    await arr.locator('[data-arr-save="ground"]').click();
    await expect(arr.locator('[data-part-rows="ground"]')).toContainText('Hertz');
    await expect(arr.locator('[data-part-rows="ground"]')).toContainText('Confirmation H123456');
    // the insurer
    await arr.getByLabel('Insurer').fill('Allianz');
    await arr.getByLabel('Policy number').fill('P-99');
    await arr.locator('[data-arr-save="cover"]').click();
    await expect(arr.locator('[data-arr-count]')).toHaveText(/2 of 2 saved/);
    // every company the trip names is in the one block: airline, stay, booking, ground, insurer
    const cc = root.locator('[data-company-contacts]');
    for (const name of ['Delta', 'The Harbor Inn', 'Husk dinner', 'Hertz', 'Allianz']) await expect(cc.locator(`[data-company="${name}"]`), name).toHaveCount(1);
    await expect(cc.locator('[data-company="Delta"] a[data-contact="call"]')).toHaveAttribute('href', /tel:/);      // Delta's own number, read off its page
    await expect(cc.locator('[data-company="Delta"] [data-cc-source]')).toContainText('delta.com');
    await expect(cc.locator('[data-company="Husk dinner"] a[data-contact="call"]')).toBeVisible();                   // typed by the host
    // missing: a typed-entry control, a count, never a search link
    const missing = cc.locator('[data-cc-missing]');
    await expect(missing).toContainText('still missing a phone');
    const before = parseInt((await missing.innerText()).match(/^\d+/)[0], 10);
    await cc.locator('[data-company="Hertz"] [data-add="phone"]').click();
    await cc.locator('[data-company="Hertz"] [data-adder="phone"] input').fill('800 654 3131');
    await cc.locator('[data-company="Hertz"] [data-adder="phone"] button').click();
    await expect(cc.locator('[data-company="Hertz"] a[data-contact="call"]')).toBeVisible();
    const after = (await missing.count()) ? parseInt((await missing.innerText()).match(/^\d+/)[0], 10) : 0;
    expect(after).toBe(before - 1);
    expect(await cc.locator('a[href*="google."], a[href*="bing."], a[href*="search?"]').count(), 'no search link').toBe(0);
    // it was saved on the plan, and survives a reload
    await page.reload(); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await openSectionByName(page, 'Bookings'); await page.waitForTimeout(900);
    await expect(page.locator('.gk-app [data-company="Hertz"] a[data-contact="call"]')).toBeVisible();
    // tap targets and fit
    const small = await page.locator('.gk-app [data-trip-arrangements] button, .gk-app [data-trip-arrangements] input, .gk-app [data-trip-arrangements] select, .gk-app [data-company-contacts] a, .gk-app [data-company-contacts] button')
      .evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => ({ t: (e.innerText || e.getAttribute('aria-label') || '').slice(0, 24), h: Math.round(e.getBoundingClientRect().height) })).filter((x) => x.h < 44));
    expect(small, 'under 44px').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: `review-artifacts/trip-workflows/arrangements-${w}-${theme}.jpg`, type: 'jpeg', quality: 60 });
  });
}
