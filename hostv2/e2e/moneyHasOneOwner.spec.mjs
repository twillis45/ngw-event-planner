import { test, expect, settled, openMoneySheet, openVendorCards } from './fixtures.mjs';
const seed = {
  id: 'rc-money', name: 'Money truth', type: 'Dinner Party', date: '2027-06-12',
  totalBudget: 5000, guestCount: 12, guestMode: 'count', guests: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 3000, actual: 3000 }, { id: 'flowers', category: 'Flowers', budgeted: 500, actual: 100 }],
  vendors: [{ id: 'caterer', name: 'Real Caterer', category: 'Catering', budgetCategory: 'Food', status: 'Contracted', cost: 3000, depositPaid: true, depositAmt: 500 }],
};
// Figures are computed from the fixture's own records or read as relations,
// never typed in (coordinator, 12/5/2026: the grocery-default source moves
// expected costs, and a fixed figure would move with it or hide a fault).
const usd = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
const c2 = (n) => Math.round(n * 100) / 100;
const fig = (t, re) => { const m = t.match(re); return m ? Number(m[1].replace(/,/g, '')) : 0; };
// The sheet's one sentence: "$E expected: $S paid, $B booked but not paid and $T still estimated."
const sentence = async (page) => {
  const t = (await page.locator('.sheet').last().innerText()).replace(/\s+/g, ' ');
  const m = t.match(/\$[\d,]+(?:\.\d\d)? expected: (?:[^.]|\.\d)*\./);
  expect(m, 'premise: the sheet says what the plan is expected to cost, in parts').not.toBeNull();
  const s = m[0];
  return { text: s, expected: fig(s, /^\$([\d,.]+) expected/), spent: fig(s, /\$([\d,.]+) paid/), booked: fig(s, /\$([\d,.]+) booked but not paid/), notBooked: fig(s, /\$([\d,.]+) not booked yet/) || 0, estimated: fig(s, /\$([\d,.]+) still estimated/) };
};
// The seed's committed money: the caterer's contract (its deposit paid) and the
// flowers already bought. The food line's own "actual" is a conflicting record,
// not a second payment (the test below names it).
const CATERER = seed.vendors[0];
const FLOWERS_PAID = seed.budget.find((r) => r.id === 'flowers').actual;
const SEED_SPENT = CATERER.depositAmt + FLOWERS_PAID;
const SEED_BOOKED = CATERER.cost - CATERER.depositAmt;
const boot = async page => {
  await page.addInitScript(ev => {
    if (localStorage.getItem('rc-money-seeded')) return;
    localStorage.clear();
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('rc-money-seeded', '1');
  }, seed);
  await page.goto('?elegant=1');
  await settled(page);
  await openMoneySheet(page);
};
test('money shows owned commitments, separate expectations, and conflicting records', async ({ page }, testInfo) => {
  await boot(page);
  const sheet = page.locator('.sheet').last();
  // Spent and booked, no "spoken for" (budget audit, 12/5/2026): what is
  // committed is the deposit and the flowers spent, the caterer's balance booked.
  await expect(sheet).toContainText(`${usd(SEED_SPENT)} paid, ${usd(SEED_BOOKED)} booked but not paid`);
  await expect(sheet).toContainText('Expected costs');
  // Audit #51 (rule 4): her budget line, not "budget entry"; the figures are unchanged.
  await expect(sheet).toContainText('Food: your budget line $3,000; vendor payments $500');
  await expect(sheet).not.toContainText('Over by');
  await page.screenshot({ path: testInfo.outputPath('money-truth.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('a manual payment changes spent, persists, and has Undo', async ({ page }) => {
  await boot(page);
  const sheet = page.locator('.sheet').last();
  await sheet.getByRole('button', { name: 'Log a payment' }).click();
  await sheet.getByLabel('Budget entry').selectOption('flowers');
  await sheet.getByLabel('Payment amount').fill('-1');
  await sheet.getByRole('button', { name: 'Record payment' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].budget.find(r => r.id === 'flowers').actual)).toBe(100);
  await sheet.getByLabel('Payment amount').fill('25.50');
  await sheet.getByRole('button', { name: 'Record payment' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].budget.find(r => r.id === 'flowers').actual)).toBe(125.5);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].budget.find(r => r.id === 'flowers').actual)).toBe(100);
  await sheet.getByRole('button', { name: 'Log a payment' }).click();
  await sheet.getByLabel('Budget entry').selectOption('flowers');
  await sheet.getByLabel('Payment amount').fill('25.50');
  for (const control of await sheet.locator('form button, form input, form select').all()) {
    const box = await control.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
  }
  await sheet.getByRole('button', { name: 'Record payment' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].budget.find(r => r.id === 'flowers').actual)).toBe(125.5);
  await page.reload();
  await settled(page);
  await openMoneySheet(page);
  // The record keeps its cents (storage above), and so does the summary (the
  // 11/05 ruling): the seed's spent plus the $25.50 she recorded.
  await expect(sheet).toContainText(`${usd(c2(SEED_SPENT + 25.5))} paid`);
});


test('the audited default sample keeps its contract total when the caterer is paid', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-retirement-party');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1');
  await settled(page);
  await expect(page.locator('body')).toContainText('Margaret');
  await expect(page.locator('body')).not.toContainText('Known costs are $3,027 over');
  await openMoneySheet(page);
  // The sample's figures are read, not typed (its expected cost moves with the
  // food prices: $13,561 → $13,568 → $13,446 → $13,448 between 11/20 and 12/2,
  // and the grocery default moves it again). What must hold is the arithmetic:
  // the parts add up to expected, and paying the caterer moves money from
  // booked to spent without changing the contract total or the expected cost.
  const before = await sentence(page);
  expect(before.booked, `premise: the caterer has a balance booked (${before.text})`).toBeGreaterThan(0);
  // Paid and booked keep their cents; the estimate and the total it sits in are
  // whole dollars (owner ruling, 12/5/2026), so they may part by 50¢ each.
  expect(Math.abs(c2(before.spent + before.booked + before.notBooked + before.estimated - before.expected)), `the parts add up (${before.text})`).toBeLessThanOrEqual(before.estimated > 0 ? 1 : 0);
  await page.screenshot({ path: testInfo.outputPath('sample-before-payment.png'), fullPage: true });
  await page.getByRole('button', { name: 'Review vendor payments' }).click();
  // It opens People you're hiring, whose cards are one tap down on the part
  // page (the default since 12/1/2026; a no-op on ?parts=old).
  await openVendorCards(page);
  const card = page.locator('.vcard').filter({ hasText: 'Hearthstone Catering Co.' });
  await card.locator('.vc-head').click();
  await card.getByRole('button', { name: 'Mark paid in full', exact: true }).click();
  // The app's own receipt before moving on (CI #150, 11/16/2026: switching
  // sheets the instant the tap landed read the old total twice on one shard).
  // A tap that misses still fails here, at the step that missed.
  // The toast and the screen-reader live region (#neu-ax-live, 1a6d40a81, 12/12/2026) both carry the
  // sentence, so the sentence alone matches twice (and on the desktop the part page prints it too, not as a toast). The line the host sees is the one that is not the live region.
  await expect(page.getByText('Hearthstone Catering Co. marked paid in full').and(page.locator(':not(.neu-ax-live)'))).toBeVisible();
  await openMoneySheet(page);
  const after = await sentence(page);
  expect(Math.abs(c2(after.spent + after.booked + after.notBooked + after.estimated - after.expected)), `the parts add up (${after.text})`).toBeLessThanOrEqual(after.estimated > 0 ? 1 : 0);
  expect(after.expected, 'paying does not change what the plan is expected to cost').toBe(before.expected);
  expect(c2(after.spent + after.booked), 'the contract total is kept').toBe(c2(before.spent + before.booked));
  expect(after.spent, 'the caterer’s balance is now spent').toBeGreaterThan(before.spent);
  await expect(page.locator('.sheet').last()).not.toContainText('Over by');
  await page.screenshot({ path: testInfo.outputPath('sample-after-payment.png'), fullPage: true });
});

test('a fresh event can record its first expense', async ({ page }, testInfo) => {
  await page.addInitScript(ev => {
    localStorage.clear();
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ ...ev, budget: [], vendors: [] }]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, seed);
  await page.goto('?elegant=1');
  await settled(page);
  await openMoneySheet(page);
  const sheet = page.locator('.sheet').last();
  await sheet.getByRole('button', { name: 'Log a payment' }).click();
  // Flowers is not one of the plan's categories, so the host picks "New budget
  // entry". The form defaults to the plan's own category (issue #100, D-9: a
  // grocery payment used to become a second food line beside the estimate).
  await sheet.getByLabel('Budget entry').selectOption('new');
  // Category is a pick now (a phone shows no list for a datalist); a new one is typed under "New category…".
  await sheet.getByLabel('Payment category').selectOption({ label: 'New category…' });
  await sheet.getByLabel('New category').fill('Flowers');
  await sheet.getByLabel('Payment amount').fill('12.50');
  await page.screenshot({ path: testInfo.outputPath('first-payment-form.png'), fullPage: true });
  await sheet.getByRole('button', { name: 'Record payment' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].budget[0].actual)).toBe(12.5);
  // Kept to the cent in storage and in the summary (the 11/05 ruling).
  await expect(sheet).toContainText(`${usd(12.5)} paid`);
});

// Gold run (11/5/2026): $9,999,999 was recorded silently. A payment larger than
// the whole plan is asked about once, and recorded only when she taps again.
test('a payment larger than the whole plan is asked about once, then kept', async ({ page }) => {
  await boot(page);
  const sheet = page.locator('.sheet').last();
  const flowers = () => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].budget.find(r => r.id === 'flowers').actual);
  await sheet.getByRole('button', { name: 'Log a payment' }).click();
  await sheet.getByLabel('Budget entry').selectOption('flowers');
  await sheet.getByLabel('Payment amount').fill('9999999');
  await sheet.getByRole('button', { name: 'Record payment' }).click();
  await expect(sheet.getByRole('alert')).toContainText(/\$9,999,999.* is more than your whole plan/);
  expect(await flowers()).toBe(100);
  await sheet.getByRole('button', { name: 'Record payment' }).click();
  await expect.poll(flowers).toBe(10000099);
});
