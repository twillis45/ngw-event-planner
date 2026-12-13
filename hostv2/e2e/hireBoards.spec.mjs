// ─── HIRING, THE BOARDS: HR3 The details, HR5 the vendor's card (?neu=1) ───────────────
// A booked vendor with nothing sent: the card says who they are, offers Call / Text / Email as keys, shows the ladder's
// step in words ("They have the details", n of 2 covered), and the details plate has the message, the one lit key
// ("Hold to text them") and the paste door. Measured: controls 44px,
// text 4.5:1, one lit key, nothing covered, no sideways scroll. Made-up vendor. Phone project (the desktop two-pane
// hiring board has its own spec). NOT red-proofed yet. HR2, HR4, HR7, HR8, HR10 (deposit, confirmed, money, paperwork, paste their reply) are not covered here.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const PLAN = { id: 'e2e-hire', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

test('HR3/HR5 the vendor card and the details plate: keys, the ladder step, one lit key', async ({ page }) => {
  test.skip(page.viewportSize().width >= 1100, 'the two-pane hiring board has its own spec');
  await bootNeu(page, PLAN, { section: /People you.re hiring/ });
  const kit = page.locator('[data-parts-kit="vendors"]').first();
  await expect(kit.getByText('Sam Example Photo').first()).toBeVisible();
  for (const k of ['Call', 'Text', 'Email']) await expect(kit.getByText(k, { exact: true }).first()).toBeVisible();
  await expect(kit.getByText(/^\d+ of \d+\s*covered$/)).toBeVisible();
  await expect(kit.getByText('Send Sam Example Photo the details')).toBeVisible();
  await expect(kit.getByRole('button', { name: /Hold to text them/ })).toBeVisible();
  await expect(kit.getByRole('button', { name: /Paste their email or text/ })).toBeVisible();
  await tapTargets(page, '[data-parts-kit="vendors"]');
  await inkAndLight(page, '[data-parts-kit="vendors"]');
  await noSideScroll(page);
});
