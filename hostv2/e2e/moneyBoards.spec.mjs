// ─── YOUR MONEY, THE BOARDS: MN3 Log a payment, MN6 Expected costs, MN9 Not in this total (?neu=1) ──────────────────
// Each test opens the real screen from the money page and measures it: the board's copy and order, controls 44px or more,
// text 4.5:1, nothing covered, no sideways scroll. Made-up cookout plan (it carries nice-to-haves). Runs at the phone and
// desktop projects. NOT red-proofed yet.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, phone, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const PLAN = { id: 'e2e-mnb', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };

test('MN3 Log a payment: the keypad, the categories and Record payment, each a real target', async ({ page }) => {
  await bootNeu(page, PLAN, { section: 'Your money' });
  await page.locator('[data-row="pay"], [data-money-rows] button', { hasText: 'Log a payment' }).first().click();
  const sheet = page.locator('div').filter({ has: page.getByRole('group', { name: 'Amount keys' }) }).filter({ has: page.getByRole('button', { name: 'Record payment' }) }).last();
  await sheet.evaluate((el) => el.setAttribute('data-e2e-pay', ''));
  await expect(sheet.getByText('Log a payment', { exact: true })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Cancel' })).toBeVisible();
  await expect(sheet.getByRole('radiogroup', { name: 'Category' }).getByRole('radio')).toHaveCount(5);
  await expect(sheet.getByRole('radio', { name: 'Something else' })).toBeVisible();
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']) await expect(sheet.getByRole('button', { name: k, exact: true })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Record payment' })).toBeDisabled();
  await sheet.getByRole('button', { name: '4', exact: true }).click(); await sheet.getByRole('button', { name: '8', exact: true }).click();
  await expect(sheet.getByRole('textbox', { name: 'Payment amount' })).toHaveValue(/48/);
  await expect(sheet.getByRole('button', { name: 'Record payment' })).toBeEnabled();
  await tapTargets(page, '[data-e2e-pay]');
  await inkAndLight(page, '[data-e2e-pay]');
  await noSideScroll(page);
});

test('MN6 Expected costs: what is booked plus estimates, the total, and the nice-to-haves left out', async ({ page }) => {
  await bootNeu(page, PLAN, { section: 'Your money' });
  if (phone(page)) await page.getByRole('tab', { name: 'Line by line' }).click();
  const scope = phone(page) ? '[data-money-lines]' : '[data-part-rows="costs"]';
  await expect(page.locator(scope).first()).toBeVisible();
  if (phone(page)) await expect(page.locator('[data-money-lines] .neu-wl-total')).toContainText('What it should cost');
  else await expect(page.locator('[data-money-total]')).toContainText('What it should cost');
  await page.getByRole('tab', { name: 'The well' }).click({ trial: true }).catch(() => {});
  await expect(page.locator('[data-money-nice]').first()).toHaveText(/^Nice-to-haves, not in this total: \$\d[\d,]*–\$\d[\d,]* for \d+ lines?\.$/);
  await tapTargets(page, scope);
  await inkAndLight(page, scope);
  await noSideScroll(page);
});

test('MN9 Not in this total: the range as the headline and four doors, in the board\'s order', async ({ page }) => {
  await bootNeu(page, PLAN, { section: 'Your money' });
  const box = page.locator('[data-money-notin]');
  await box.scrollIntoViewIfNeeded();
  await expect(box.locator('.neu-nit-lbl')).toHaveText('Not in this total');
  const range = await box.locator('[data-notin-range]').innerText();
  expect(range).toMatch(/^\$\d[\d,]*–\$\d[\d,]*$/);
  expect(await page.locator('[data-money-nice]').first().innerText()).toContain(range);
  const rows = await box.locator('[data-notin-row]').evaluateAll((bs) => bs.map((b) => b.innerText.replace(/\s+/g, ' ').trim()));
  expect(rows[0]).toMatch(/^Nice-to-haves \d+ lines? — in the plan, not in the total$/);
  expect(rows.slice(1)).toEqual(['Food per head From the food plan, at the area’s prices', 'Real prices Where you typed one, it replaces the estimate', 'Where prices come from National averages unless your area has a better source']);
  await tapTargets(page, '[data-money-notin]');
  await inkAndLight(page, '[data-money-notin]');
  await noSideScroll(page);
});
