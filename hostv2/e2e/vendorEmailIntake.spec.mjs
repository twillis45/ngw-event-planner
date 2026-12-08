// ─── THE SEND HAD NO ADDRESS TO SEND TO ─────────────────────────────────────
//
// The transport board measured two things that together made the vendor send
// unreachable on every event in the app: only 1 of 24 `openDraft` call sites
// passed a `vendorId` (and `emailTarget` requires one), and 0 of 126 seeded
// vendors carry an email — vendor `contact` holds a person's NAME.
//
// So the send button this product already owns had never rendered anywhere,
// and its absence read as a missing feature rather than a missing address.
// Silence was the defect: the control genuinely cannot render without an
// address, but the host can be told why and handed the field that fixes it.
import { test, expect, settled, openSectionByName, openVendorCards } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const boot = async (page) => {
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda');
  });
  await page.goto('?elegant=1');
  await settled(page);
  const rail = page.locator('.srail-row', { hasText: nameRe(PART_NAME.vendors) });
  if (await rail.count()) { await openSectionByName(page, nameRe(PART_NAME.vendors)); } else {
    await openSectionByName(page, nameRe(PART_NAME.vendors));
  }
  await openVendorCards(page);   // the cards are one tap down from the vendors page (#417)
  await settled(page);
};

// NOT ASSERTED IN THE BROWSER, and the reason is worth recording: the
// missing-address sentence is deliberately gated on `session`, because a
// signed-out host cannot send at all -- telling them "no email for X yet"
// would invite them to add an address that still produces no send button,
// which is a worse lie than silence. The e2e build has no session, so the
// sentence correctly does not appear and cannot be driven here.
//
// Its wiring is pinned at source level in sendLedger.test.js instead, beside
// the other draft-sheet pins. What CAN be driven is the field the sentence
// promises, below.

test('the vendor card carries the field the sentence promises', async ({ page }) => {
  // The intake was never missing — nothing pointed at it. If this field ever
  // moves, the sentence above becomes a lie and this is what says so.
  await boot(page);
  await page.locator('.vcard').first().click();
  await settled(page);
  // A visible "Email" label since the grouped vendor detail (cohesion batch B).
  const field = page.locator('.vcard.open .vc-more').getByLabel('Email', { exact: true });
  await expect(field).toBeVisible();
  await field.fill('not-an-email');
  // The one contact rule (lib/contactFormat, owner-approved 12/3/2026) checks
  // a field when she leaves it, and names the exact fault: no @ here.
  await field.blur();
  await settled(page);
  // Its own validation still speaks — a malformed address must not silently
  // become a send target.
  await expect(page.locator('.vc-more').first()).toContainText('That email is missing the @.');
});
