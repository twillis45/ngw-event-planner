// Calling a plan off and putting it back (audit batch 4, words approved 1/1/2027).
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

const EV = {
  id: 'cust-off', name: 'Maya’s birthday', type: 'Birthday', createdAt: '2026-11-01', date: '2027-06-12',
  startTime: '15:00', startTimeSource: 'host', venue: 'Cheesman Park', guestMode: 'list', invitesSentAt: '2026-12-01T00:00:00Z',
  guests: [{ id: 'g1', name: 'Ana', phone: '303-555-0101', rsvp: 'Yes' }], totalBudget: 900, budget: [], timeline: [],
  vendors: [{ id: 'v1', name: 'Bay Catering', category: 'Catering', status: 'Booked', cost: 400, phone: '303-555-0102' }],
};
const seed = (page) => page.addInitScript((e) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, EV);
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const openPlans = async (page) => { await page.locator('[data-tt-title]').first().click(); await expect(page.locator('#sheet-title')).toHaveText('Your plans'); };

for (const [look, url] of [['default', '?elegant=1'], ['depth', '?elegant=1&neu=1']]) {
  test(`call it off and put it back, ${look}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seed(page); await page.goto(url); await settled(page);
    await page.keyboard.press('Escape');
    await openPlans(page);
    await page.getByRole('button', { name: 'This party is off…' }).click();
    await expect(page.locator('#sheet-title')).toHaveText('Call off “Maya’s birthday”?');
    await expect(page.getByText('Nothing is deleted. Anyone who opens your links will see it’s off. Reminders stop, except for money you owe vendors or are due back.')).toBeVisible();
    await page.getByLabel('Add a few words for guests (optional)').fill('We’ll find another day.');
    await page.getByRole('button', { name: 'Call it off' }).click();
    const off = page.locator('[data-plan-off]');
    await expect(off).toContainText('This party is off.');
    await expect(off).toContainText('Your plan is still here.');
    await expect(page.getByText('“Maya’s birthday” is off. Your guests haven’t been told yet.').first()).toBeVisible();
    await expect(page.locator('[data-pp-prog]')).toHaveCount(0);
    await expect(page.locator('[data-tt-head]')).not.toContainText(/\bdays?\b/i);
    await expect(off.getByRole('button', { name: 'Tell your guests' })).toBeVisible();
    await expect(off.getByRole('button', { name: 'Cancel your vendors' })).toBeVisible();
    expect((await stored(page)).calledOff.words).toBe('We’ll find another day.');

    await openPlans(page);
    await expect(page.locator('.sl-item.is-cur')).not.toContainText(/\d+ days/);
    await expect(page.getByRole('button', { name: 'This party is off…' })).toHaveCount(0);
    await page.keyboard.press('Escape');

    await off.getByRole('button', { name: 'Tell your guests' }).click();
    await expect(page.getByText('Your guests haven’t been told it’s off.').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Text 1 guest, one at a time' })).toBeVisible();
    await page.goto(url); await settled(page); await page.keyboard.press('Escape');

    await off.getByRole('button', { name: 'Cancel your vendors' }).click();
    await expect(page.locator('textarea').first()).toHaveValue(/cancel/i);
    await page.goto(url); await settled(page); await page.keyboard.press('Escape');

    await off.getByRole('button', { name: 'It’s back on' }).click();
    await expect(page.locator('#sheet-title')).toHaveText('Put “Maya’s birthday” back on?');
    await expect(page.getByText('Your links will show the plan again, and reminders restart. Anyone you told it was off needs to hear from you.')).toBeVisible();
    await page.getByRole('button', { name: 'Put it back on' }).click();
    await expect(page.getByText('“Maya’s birthday” is back on.').first()).toBeVisible();
    await expect(page.locator('[data-plan-off]')).toHaveCount(0);
    expect((await stored(page)).calledOff || null).toBeNull();
  });
}

test('a vendor told it was off can be told it is back on', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page); await page.goto('?elegant=1'); await settled(page);
  await page.keyboard.press('Escape');
  await openPlans(page);
  await page.getByRole('button', { name: 'This party is off…' }).click();
  await page.getByRole('button', { name: 'Call it off' }).click();
  await page.locator('[data-plan-off]').getByRole('button', { name: 'Cancel your vendors' }).click();
  await page.getByRole('button', { name: 'Mark it sent' }).click();
  await expect.poll(async () => (await stored(page)).vendors[0].toldOff).toBe(true);
  await page.goto('?elegant=1'); await settled(page); await page.keyboard.press('Escape');
  await page.locator('[data-plan-off]').getByRole('button', { name: 'It’s back on' }).click();
  await page.getByRole('button', { name: 'Put it back on' }).click();
  await page.goto('?elegant=1&parts=new'); await settled(page);
  await openSectionByName(page, 'People you’re hiring', { settle: 900 });
  await page.locator('[data-parts-kit="vendors"] [data-row="vendor-v1"]').click();
  await page.locator('.sheet .vcard.open [data-vwrite]').click();
  await expect(page.locator('textarea').first()).toHaveValue(/is back on for Saturday, June 12\. Are you still free, and is the price the same\? Please write back so I know\./);
  await expect(page.locator('[data-vendor-moment] option:checked')).toHaveText('It’s back on');
});
