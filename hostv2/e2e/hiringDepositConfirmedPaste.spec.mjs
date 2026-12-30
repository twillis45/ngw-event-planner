// ─── HIRING, THE BOARDS: HR2 the deposit, HR10 paste their reply (?neu=1) ──────────────────────────
// HR2: a booked vendor with a deposit owed: "Deposit owed $100", the agreed price and what is left ("due on the day" where the
// card holds no date), Call | Text | Email, the hold, and the paste door.
// HR10: the paste door opens a sheet with a text box; with the server's read mocked, the lines that match the card say so,
// a new line goes on the card as a note, and "They confirmed the details" writes the card (confirmed, the note kept).
// The server read is mocked at the network: this spec does not prove the model reads well, only that the screen says what it returned.
// Measured: controls 44px, text 4.5:1, nothing covered. Phone. NOT red-proofed until the commit says so.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const PLAN = (vendor, id) => ({ id, name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Our place', venueKind: 'home', venueConfirmed: true, guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [vendor], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' });
const TENT = { id: 'v1', name: 'Party Rentals', category: 'Tent / canopy + chairs', status: 'Booked', coiWaived: true, cost: 320, depositAmt: 100, depositPaid: false, arrivalTime: '12:00', email: 'hello@partyrentals.example', phone: '3015550101' };
const KIT = '[data-parts-kit="vendors"]';

test('HR2 the deposit owed: the figure, the agreed price and balance, Call Text Email, the hold, the paste door', async ({ page }) => {
  test.skip(page.viewportSize().width >= 1100, 'the two-pane hiring board has its own spec');
  await bootNeu(page, PLAN(TENT, 'e2e-hr2'), { section: /People you.re hiring/ });
  const kit = page.locator(KIT).first();
  await expect(kit.getByText('Party Rentals').first()).toBeVisible();
  // The row's own word (REVIEW-vendor-kinds-2 fix 3, 12/30/2026): a rental is dropped off.
  await expect(kit.getByText(/Tent \/ canopy \+ chairs · drop-off 12:00 PM/)).toBeVisible();
  for (const k of ['Call', 'Text', 'Email']) await expect(kit.getByText(k, { exact: true }).first()).toBeVisible();
  await expect(kit.getByText('Deposit owed', { exact: true })).toBeVisible();
  await expect(kit.getByText('$100', { exact: true })).toBeVisible();
  await expect(kit.getByText(/Agreed \$320 · balance \$220 due on the day\./)).toBeVisible();
  await expect(kit.getByRole('button', { name: /Hold to mark the deposit paid/ })).toBeVisible();
  await expect(kit.getByRole('button', { name: /Paste their email or text/ })).toBeVisible();
  await tapTargets(page, KIT);
  await inkAndLight(page, KIT);
  await noSideScroll(page);
});

// HR4 (confirmed, "They replied: ...") is NOT covered here: a fixture with every step done hands over to the plan's own done card, so the focus card is not reached.

test('HR10 paste their reply: a text box, what they said against the card, one key that writes the card', async ({ page }) => {
  test.skip(page.viewportSize().width >= 1100, 'the two-pane hiring board has its own spec');
  const REPLY = 'Hey Todd — we’re good for noon Saturday. 2 canopies, 20 chairs. Balance $220 when we drop off.';
  await page.route('**/api/ai/parse-vendor-reply', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, confidence: 'high', truncated: false, disclaimer: '', fields: {
    arrival_time: { value: '12:00', evidence: 'noon Saturday' },
    extra_note: { value: '2 canopies, 20 chairs', evidence: '2 canopies, 20 chairs' },
    reconfirmed: { value: true, evidence: 'we’re good for noon Saturday' } } }) }));
  await bootNeu(page, PLAN(TENT, 'e2e-hr10'), { section: /People you.re hiring/ });
  await page.locator(KIT).first().getByRole('button', { name: /Paste their email or text/ }).click();
  const sheet = page.locator('[data-hr-paste-sheet]');
  await expect(sheet).toBeVisible();
  const box = sheet.locator('[data-hr-paste-text]');
  await expect(box).toBeVisible();
  await box.fill(REPLY);
  await sheet.getByRole('button', { name: 'Read what they said' }).click();
  const said = sheet.locator('[data-hr-said]');
  await expect(said.getByText('Arrives 12:00 PM')).toBeVisible();
  await expect(said.locator('[data-hr-said-row="arrival_time"]').getByText('matches your card')).toBeVisible();
  await expect(said.getByText('2 canopies, 20 chairs', { exact: true })).toBeVisible();
  await expect(said.locator('[data-hr-said-row="extra_note"]').getByText('goes on the card as a note')).toBeVisible();
  await tapTargets(page, '[data-hr-paste-sheet]');
  await inkAndLight(page, '[data-hr-paste-sheet]');
  await sheet.getByRole('button', { name: 'They confirmed the details' }).click();
  await expect(sheet).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'e2e-hr10').vendors[0]);
  expect(saved.reconfirmed72).toBe(true);
  expect(saved.replyNote).toBe('2 canopies, 20 chairs');
});
