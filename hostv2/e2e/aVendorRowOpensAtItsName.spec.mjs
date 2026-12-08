// ─── A VENDOR ROW OPENS AT THE VENDOR'S NAME ─────────────────────────────────
// (#409 live check, 12/1/2026, behind ?parts=new: a tap on a vendor row in
// People you're hiring "timed out" waiting for the open card.) The card did
// open, but the sheet centered it, and an open card is taller than a phone, so
// the host landed mid-card at "The day" and "Money", the name out of sight.
// scrollIntoViewOnOpen now brings an element taller than the view to its top.
// Phone, in today's shell and the new one. Made-up plan only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = {
  createdAt: '2026-11-20', date: dateIn(40), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  id: 'vr-open', name: 'Dana’s send-off', type: 'Retirement Party', vendors: [
    { id: 'a', name: 'Sam’s Sound', category: 'DJ', status: 'Inquired', phone: '(555) 010-2211' },
    { id: 'b', name: 'Lena Photo', category: 'Photographer', status: 'Booked', depositAmt: 200, cost: 900, email: 'lena@example.com' },
  ],
};

for (const shell of ['', '&shell=new']) {
  test(`390${shell ? ' new shell' : ''}: a vendor row opens the sheet at that vendor's name`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, EV);
    await page.goto('?elegant=1&parts=new' + shell);
    await settled(page);
    await openSectionByName(page, PART_NAME.vendors, { settle: 900 });
    const kit = page.locator('[data-parts-kit="vendors"]');
    await kit.locator('[data-part-rows="vendors"] [data-row="vendor-b"]').click();
    const card = page.locator('.sheet[role="dialog"] .vcard.open');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Lena Photo');
    await page.waitForTimeout(600);
    // The card's name is on screen, inside the sheet's scroll area.
    const m = await card.evaluate((el) => {
      const body = el.closest('.sheet-body') || el.closest('.sheet');
      const b = body.getBoundingClientRect();
      const name = [...el.querySelectorAll('*')].find((n) => n.childElementCount === 0 && n.textContent.trim() === 'Lena Photo') || el;
      const r = name.getBoundingClientRect();
      return { nameTop: Math.round(r.top), nameBottom: Math.round(r.bottom), bodyTop: Math.round(b.top), bodyBottom: Math.round(b.bottom) };
    });
    expect(m.nameTop, 'the name is not scrolled above the sheet').toBeGreaterThanOrEqual(m.bodyTop);
    expect(m.nameBottom, 'the name is not below the fold').toBeLessThanOrEqual(m.bodyBottom);
  });
}
