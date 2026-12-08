// ─── A PLUS-ONE ROW SAYS WHO IT BRINGS (Wanda audit P0-8, P0-9) ─────────────
//
// The behavior half of src/lib/__tests__/aPlusOneIsEveryoneTheyBring.test.js
// and vendorCountsAreOneReader.test.js, on the audited event:
//   · Marcus's row reads "+3 (Nia + 2 boys)", never "+1 +3 (Nia + 2 boys)";
//   · the vendor sheet's "Booked so far" counts the seven hired vendors, not
//     the two friends on the list — "3 of 7", the board's own numbers.
import { test, expect, settled, openSectionByName, partSurface } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

// THE OLD GUESTS SHEET (G2c-2c, 11/28/2026): this spec drives the old Guests
// sheet. The shared kit is now the default Guests door (its own specs cover the
// same features); ?guests=old keeps the old sheet for one release, and this
// spec with it, until the old sheet retires.
test.use({ guestsOld: true });

const boot = async (page) => {
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda');
  });
  await page.goto('?elegant=1');
  await settled(page);
};

test('the guest row prints the party as written', async ({ page }) => {
  await boot(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  const sheet = partSurface(page);
  await expect(sheet.getByText('+3 (Nia + 2 boys)').first()).toBeVisible();
  expect(await sheet.textContent()).not.toContain('+1 +3');
});

test('"Booked so far" counts hired vendors only', async ({ page }) => {
  await boot(page);
  await openSectionByName(page, nameRe(PART_NAME.vendors));
  // The part page's own headline (the default since 12/1/2026); from 1024 the
  // lead vendor's card docks beside it, so the page is named, not "the last
  // surface". Its sheet one tap down reads the same 3 of 7 (measured 12/2).
  const kit = page.locator('[data-parts-kit="vendors"]');
  const sheet = (await kit.count()) ? kit : partSurface(page);
  const hero = sheet.getByText('Booked so far').first().locator('xpath=..');
  await expect(hero).toContainText('3 of 7');
});
