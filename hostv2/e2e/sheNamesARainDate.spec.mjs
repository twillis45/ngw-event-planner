// The rain date (audit batch 4, words approved 1/1/2027): named, shown to guests, moved only on her yes.
import { test, expect, settled } from './fixtures.mjs';

const EV = {
  id: 'cust-rain', name: 'Maya’s birthday', type: 'Birthday', createdAt: '2026-11-01', date: '2027-06-12',
  startTime: '15:00', startTimeSource: 'host', venue: 'Cheesman Park', indoorOutdoor: 'outdoor', guestMode: 'count', guestCount: 20,
  totalBudget: 900, guests: [], budget: [], timeline: [], vendors: [],
};
const seed = (page) => page.addInitScript((e) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, EV);
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const openDate = async (page) => {
  await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  await page.locator('[data-your-plan] button', { hasText: 'Date & time' }).first().click();
  await settled(page);
};

for (const [look, url] of [['default', '?elegant=1'], ['depth', '?elegant=1&neu=1']]) {
  test(`add, move and see the rain date, ${look}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seed(page); await page.goto(url); await settled(page);
    await page.keyboard.press('Escape');
    await openDate(page);
    await page.getByRole('button', { name: /Add a rain date/ }).click();
    await expect(page.locator('#sheet-title')).toHaveText('What’s the rain date?');
    const field = page.locator('[data-rain-sheet] input');
    await field.fill('2027-06-12');
    await expect(page.getByText('Pick a day after Saturday, June 12, the day of your party.')).toBeVisible();
    await field.fill('2027-06-13');
    await expect(page.getByText('Rain date saved.').first()).toBeVisible();
    await expect(page.getByText('Rain date: Sunday, June 13').first()).toBeVisible();
    expect((await stored(page)).date).toBe('2027-06-12');

    await page.goto('?invite-preview=cust-rain');
    await expect(page.locator('[data-invite-rain]').first()).toHaveText('Rain date: Sunday, June 13');

    await page.goto(url); await settled(page); await page.keyboard.press('Escape');
    await openDate(page);
    await page.getByRole('button', { name: 'Move to the rain date' }).click();
    await expect(page.locator('#sheet-title')).toHaveText('Move your party to Sunday, June 13?');
    await expect(page.getByText('Steps you haven’t finished move too. Finished ones stay done.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Keep Saturday, June 12' })).toBeVisible();
    await page.getByRole('button', { name: 'Move it' }).click();
    await expect(page.getByText('Moved to Sunday, June 13.').first()).toBeVisible();
    expect((await stored(page)).date).toBe('2027-06-13');
    expect((await stored(page)).rainDate || '').toBe('');
  });
}
