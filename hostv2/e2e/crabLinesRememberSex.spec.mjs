// ─── CRAB LINES REMEMBER MALE OR FEMALE (owner, 12/5/2026) ───────────────────
//
// "We regressed used to be able to mix and match male female sizes and
// quanties." Crab order's male/female buttons only ever copied a price into
// the add form: the line forgot which was picked, so "2 dozen large male" and
// "1 half bushel large female" both read as plain "large". Each line now keeps
// its sex: from the price button, or from the form's own Male / Female / Either.
//
// Also pinned: a line's id was 'cl-' + lines.length + size + unit, so removing a
// line and adding the same size and unit again made two lines with one id, one
// React key, and one pair of count/price input ids.
//
// The app's own sample crab feast; every request that is not a GET is aborted.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = 'my-crab-feast';

const boot = async (page) => {
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((id) => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', id);
  }, EV);
  await page.goto('');
  await settled(page);
};

const openCrabs = async (page) => {
  await openSectionByName(page, PART_NAME.crabs);
  const sheet = page.getByRole('dialog', { name: PART_NAME.crabs });
  await expect(sheet).toBeVisible();
  return sheet;
};

const pick = (sheet, group, option) =>
  sheet.getByRole('radiogroup', { name: group }).getByRole('radio', { name: option, exact: true }).click();

const addLine = async (sheet, { size, unit, qty, price, sex }) => {
  await pick(sheet, 'Crab size', size);
  await pick(sheet, 'Crab unit', unit);
  await sheet.getByLabel('How many').fill(String(qty));
  if (price) await sheet.getByRole('button', { name: price, exact: true }).click();
  if (sex) await pick(sheet, 'Male or female', sex);
  await sheet.getByRole('button', { name: 'Add it', exact: true }).click();
};

// A line row is the one holding a line's count input; its label is the row's first text.
const lineRows = (sheet) => sheet.locator('.line:has(input[id^="crabline-"])');
const lineLabels = (sheet) => lineRows(sheet).locator('> div:first-child > span:first-child').allInnerTexts();

test('a large male dozen and a large female half bushel keep their sex after a reload', async ({ page }) => {
  await boot(page);
  let sheet = await openCrabs(page);
  // The price button sets the sex with the price.
  await addLine(sheet, { size: 'large', unit: 'dozen', qty: 2, price: 'male $72' });
  await addLine(sheet, { size: 'large', unit: 'half bushel', qty: 1, price: 'female $145' });
  expect(await lineLabels(sheet)).toEqual(['2× dozen large male', '1× half bushel large female']);
  // 24 + 36 crabs; $144 + $145.
  await expect(sheet).toContainText('about 60 crabs');
  await expect(sheet).toContainText('about $289 from your prices');

  await page.reload();
  await settled(page);
  sheet = await openCrabs(page);
  expect(await lineLabels(sheet)).toEqual(['2× dozen large male', '1× half bushel large female']);
  await expect(sheet).toContainText('about 60 crabs');
  await expect(sheet).toContainText('about $289 from your prices');
});

test('male or female is set without a reference price, and Either is no sex', async ({ page }) => {
  await boot(page);
  const sheet = await openCrabs(page);
  await expect(sheet.getByRole('radiogroup', { name: 'Male or female' }).getByRole('radio', { name: 'Either', exact: true }))
    .toHaveAttribute('aria-checked', 'true');
  await addLine(sheet, { size: 'medium', unit: 'bushel', qty: 1, sex: 'Female' });
  await addLine(sheet, { size: 'jumbo', unit: 'dozen', qty: 1 });
  expect(await lineLabels(sheet)).toEqual(['1× bushel medium female', '1× dozen jumbo']);
});

test('remove then add again gives every line its own id, and one line’s count stays its own', async ({ page }) => {
  await boot(page);
  const sheet = await openCrabs(page);
  await addLine(sheet, { size: 'large', unit: 'dozen', qty: 1 });
  await addLine(sheet, { size: 'large', unit: 'dozen', qty: 2 });
  await lineRows(sheet).first().getByRole('button', { name: 'Remove line' }).click();
  await addLine(sheet, { size: 'large', unit: 'dozen', qty: 3 });

  const counts = lineRows(sheet).locator('input[id$="-count"]');
  await expect(counts).toHaveCount(2);
  const ids = await counts.evaluateAll((els) => els.map((e) => e.id));
  expect(new Set(ids).size, `duplicate line ids: ${ids.join(', ')}`).toBe(2);

  await counts.nth(0).fill('10');
  await expect(counts.nth(0)).toHaveValue('10');
  await expect(counts.nth(1)).toHaveValue('12');
  expect(await lineLabels(sheet)).toEqual(['2× dozen large', '3× dozen large']);
});
