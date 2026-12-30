// ─── EVERY PART PAGE'S ⋯ SHEET TAKES THE FOCUS, KEEPS IT, AND GIVES IT BACK ──
// The new-path counterpart of a11yFloor's "EVERY section that opens as a dialog
// traps the keyboard", which is pinned to ?parts=old (#417): since the flip a
// section opens its part page, not a dialog, and what a part page opens as a
// modal is its ⋯ sheet. aria-modal="true" is a promise that the page behind is
// inert; each ⋯ sheet must take the focus when it opens, keep twelve presses of
// Tab and Shift+Tab inside, and hand the focus back to ⋯ on Escape. Where the
// part page sits beside its lead card, that card is inert only while the sheet
// is open: after Escape it takes the focus again and its own Done closes it.
// Measured, not looked at. Made-up names only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const EV = {
  id: 'pm-focus', name: 'Our Thanksgiving', type: 'Thanksgiving Hosting', date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 60000,
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes' }],
  budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(),
};
// Every part page the kit has (PART_TITLE in src/PartsKitV2.jsx), by the title
// its section row carries.
const PARTS = [
  ['food', /Food & supplies/], ['venue', /^Venue/], ['money', /Your money/], ['vendors', /People you.re hiring/],
  ['calls', /Calls to make/], ['checklist', /Your checklist/], ['date', /Date & time/], ['space', /Gear/],
  ['seating', /Who sits where/], ['risks', /What could go wrong/], ['meaning', /Make it yours/],
];

const boot = async (page) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
};
const inSheet = (page, part) => page.evaluate((p) => {
  const m = document.querySelector(`[data-more="${p}"]`); const d = m && m.closest('[role="dialog"]');
  return !!d && d.contains(document.activeElement);
}, part);

test('every part page’s ⋯ sheet is a modal that takes the focus, keeps Tab inside, and gives it back', async ({ page }) => {
  test.setTimeout(180_000);
  await boot(page);
  const findings = [];
  const checked = [];
  for (const [part, title] of PARTS) {
    await page.goto('?elegant=1');
    await settled(page);
    await openSectionByName(page, title).catch(() => {});
    // UPDATED 12/28/2026: Gear is its own screen; its ⋯ is there only when the plan has decor to list.
    const kit = page.locator(part === 'space' ? '[data-view="space"]' : `[data-parts-kit="${part}"]`);
    if (!(await kit.count())) continue;
    const more = kit.getByRole('button', { name: 'More', exact: true }).first();
    if (!(await more.count())) continue;
    // Where a part page opens beside its lead card (desktop, wide, iPad held
    // sideways), that card (the shell's .sheet, aria-modal="false") goes inert
    // under the ⋯ sheet; it must come back once the sheet closes.
    const card = page.locator('.sheet[role="dialog"][aria-modal="false"]').filter({ visible: true });
    const beside = (await card.count()) > 0;
    await more.focus();
    await page.keyboard.press('Enter');
    const sheet = page.locator(`[data-more="${part}"]`);
    await expect(sheet).toBeVisible();
    const dialog = page.locator('[role="dialog"]', { has: sheet }).last();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    checked.push(part);
    if (!(await inSheet(page, part))) findings.push(`[${part}] the focus did not move into the sheet`);
    let outside = 0;
    for (let i = 0; i < 12; i++) { await page.keyboard.press(i % 3 === 2 ? 'Shift+Tab' : 'Tab'); if (!(await inSheet(page, part))) outside++; }
    if (outside) findings.push(`[${part}] ${outside} of 12 presses left the sheet`);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    if (!(await more.evaluate((b) => b === document.activeElement))) findings.push(`[${part}] Escape did not give the focus back to ⋯`);
    if (beside) {
      if (await card.evaluate((d) => d.inert)) findings.push(`[${part}] the beside card stayed inert after the sheet closed`);
      const done = card.getByRole('button', { name: 'Done', exact: true }).first();
      if (!(await done.evaluate((b) => { b.focus(); return b === document.activeElement; }))) {
        findings.push(`[${part}] the beside card's Done cannot take the focus after the sheet closed`);
      } else {
        await page.keyboard.press('Enter');
        await expect(card).toHaveCount(0).catch(() => findings.push(`[${part}] the beside card's own Done did not close it`));
      }
    }
  }
  expect(checked.length, `only ${checked.join(', ') || 'no part'} had a ⋯ sheet — the sweep proved too little`).toBeGreaterThanOrEqual(3);
  expect(findings).toEqual([]);
  console.log('checked:', checked.join(', '));
});
