// ─── WHO'S GOING ON A TRIP FOR TWO (owner 12/13/2026) ───
// Two travelers with what each needs; no guest list, invite or headcount; allergies and diets are two lists that reach the food plan.
import { test, expect } from '@playwright/test';
import { settled, dateIn, openSectionByName } from './fixtures.mjs';

const TRIP = { id: 'c-pair', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };

for (const [tag, w, h] of [['phone', 390, 844], ['desktop', 1440, 900]]) {
  test('a trip for two: Who\'s going holds the two travelers and what each needs: ' + tag, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, TRIP);
    await page.goto('./?neu=1&noanalytics=1'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await openSectionByName(page, 'Who’s going'); await page.waitForTimeout(800);
    const pt = page.locator('[data-pair-travelers]');
    await expect(pt).toBeVisible();
    await expect(pt.locator('[data-traveler]')).toHaveCount(2);
    // no party wording on this page
    const text = await pt.innerText();
    expect(text).not.toMatch(/Can guests bring|Planning for|invite|RSVP|headcount/i);
    // fill the first traveler: a name, two allergies, a diet
    const first = pt.locator('[data-traveler="0"]');
    await first.getByLabel(/Name as it is on their ID/).fill('Sam Lee'); await first.getByLabel(/Name as it is on their ID/).blur();
    await first.getByRole('button', { name: 'Nut allergy', pressed: false }).click();
    await first.getByRole('button', { name: 'Shellfish' }).click();
    await first.getByRole('button', { name: 'Vegetarian' }).click();
    await expect(first.getByRole('button', { name: 'Nut allergy' })).toHaveAttribute('aria-pressed', 'true');
    await expect(first.getByRole('button', { name: 'Shellfish' })).toHaveAttribute('aria-pressed', 'true');
    // saved, and written to the food plan's own answers, apart
    const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'c-pair'));
    expect(ev.travelers[0]).toMatchObject({ name: 'Sam Lee', allergies: ['Nut allergy', 'Shellfish'], diets: ['Vegetarian'] });
    expect(ev.foodChoices.allergies).toEqual(['Nut allergy', 'Shellfish']);
    expect(ev.foodChoices.dietary).toEqual(['Vegetarian']);
    // abroad: the second name is still missing, so the page says so, and never asks for a number
    await expect(pt.locator('[data-traveler-gaps]')).toContainText('name as it is on their passport');
    expect(await pt.innerText()).not.toMatch(/passport number|ID number/i);
    // the plates sit inside the screen, not against its edge (the walk caught them flush at 390)
    const pb = await first.boundingBox();
    expect(pb.x).toBeGreaterThanOrEqual(14);
    expect(pb.x + pb.width).toBeLessThanOrEqual(w - 14);
    // tap targets
    const box = await first.getByRole('button', { name: 'Vegan' }).boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
  });
}
