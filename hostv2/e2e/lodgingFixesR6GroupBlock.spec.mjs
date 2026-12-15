// Re-score 12/15/2026, N2: a hotel typed off the host's own confirmation shows guests no code, rate or book-by date until the
// host says it is a group block. Default No; Yes shows them in the note guests get; the answer survives a reload.
import { test, expect } from './fixtures.mjs';
import { groupBooked, bootCockpit, bodyText, dateIn } from './lodgingFixesSeed.mjs';

const HOTEL = () => groupBooked({ foodChoices: { dest_lodging: 'A room block I guarantee fills' }, lodgingOptions: [],
  lodging: { hotelName: 'The Grand', rate: 727, code: 'CONF-12345', from: 'typed off the confirmation', totalCost: 3200, deadline: dateIn(60) } });
const stored = (page) => page.evaluate(() => (JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {}).lodging || {});

test('R6 unanswered: the guest note has no code or rate; Yes adds them; a reload keeps Yes', async ({ page }) => {
  await bootCockpit(page, HOTEL());
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  const ask = page.locator('[data-group-block]');
  await expect(ask).toContainText(/Is this a group room block guests book with/);
  await expect(ask.getByRole('button', { name: 'No' })).toHaveAttribute('aria-pressed', 'true');
  const noteText = () => page.locator('pre.lc-draft').first().innerText();   // what guests are told, not the host's own booking-code line
  let t = await noteText();
  expect(t).not.toMatch(/CONF-12345|\$727|Book by/);
  await ask.getByRole('button', { name: 'Yes' }).click();
  await page.waitForTimeout(400);
  expect((await stored(page)).groupBlock).toBe(true);
  t = await noteText();
  expect(t).toMatch(/CONF-12345/);
  expect(t).toMatch(/\$727 a night/);
  await page.reload();
  await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 });
  await expect(page.locator('[data-group-block]').getByRole('button', { name: 'Yes' })).toHaveAttribute('aria-pressed', 'true');
});

test('R6 a rented house and a couple are not asked', async ({ page }) => {
  await bootCockpit(page, groupBooked());
  await expect(page.locator('[data-group-block]')).toHaveCount(0);
});

test('R6 the venue-address warning is gone once the stay is booked', async ({ page }) => {
  await bootCockpit(page, groupBooked());
  expect(await bodyText(page)).not.toMatch(/The venue address isn.t set yet/);
});
