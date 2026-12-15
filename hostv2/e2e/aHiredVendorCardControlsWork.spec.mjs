// ─── THE HIRED VENDOR CARD'S "DONE" AND "SET STATUS" DO WHAT THEY SAY ────────
// (dead-ends audit F2, 12/14/2026; owner: no dead ends.) After "Hire" on a vendor
// row in the depth look, the card's Done button and its "set status" chip changed
// nothing: Done left the card open, the chip opened a picker that was already
// showing. Done now leaves the card (as Escape does), and the chip lands the host
// on the status picker, naming the choice; picking a rung is saved on the vendor.
// Made-up plan only. Desktop and phone, ?neu=1.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

const EV = {
  createdAt: '2026-11-20', date: '2027-10-09', guestCount: 40, guestCountSource: 'host', guestMode: 'count',
  budget: [], timeline: [], guests: [], venue: '', venueCity: 'Annapolis', venueState: 'MD',
  id: 'vc-dead', name: 'Dana’s send-off', type: 'Retirement Party', vendors: [],
};
const saved = (page) => page.evaluate(() => {
  const all = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]');
  return (all[0] && all[0].vendors) || [];
});

const open = async (page) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
  }, EV);
  await page.goto('?elegant=1&neu=1&theme=dark');
  await settled(page);
  await openSectionByName(page, 'People you’re hiring', { settle: 900 });
  await page.getByRole('button', { name: /^Hire$/ }).first().click();
  await page.waitForTimeout(900);
};

test('Done on a hired vendor card leaves the card', async ({ page }) => {
  await open(page);
  const card = page.locator('.vcard.open');
  await expect(card).toHaveCount(1);
  await page.getByRole('button', { name: /^Done$/ }).last().click();
  await page.waitForTimeout(700);
  await expect(page.locator('.vcard.open'), 'Done closed the card').toHaveCount(0);
});

test('the set-status chip lands on the picker, and a pick is saved', async ({ page }) => {
  await open(page);
  const chip = page.locator('.vcard.open [data-vaction="booking"]').first();
  await expect(chip).toBeVisible();
  // The picker is a labeled group; it must be on screen after the press, with the status tab chosen.
  await chip.click();
  await page.waitForTimeout(500);
  const pick = page.locator('.vcard.open .vc-statuspick').first();
  await expect(pick).toBeVisible();
  const inView = await pick.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
  expect(inView, 'the picker is on screen').toBe(true);
  // The press moved the keyboard onto the picker (a visible state change: the ring on a rung), not nowhere.
  expect(await pick.evaluate((el) => el.contains(document.activeElement)), 'focus is on a rung of the picker').toBe(true);
  expect(await chip.getAttribute('aria-expanded'), 'the chip reports it is open').toBe('true');
  // Pick a rung: the saved vendor carries it and the chip names it.
  const rung = pick.locator('button').nth(1);
  const label = (await rung.innerText()).trim();
  await rung.click();
  await page.waitForTimeout(500);
  const v = (await saved(page))[0];
  expect(v.status, 'the pick is saved on the vendor').toBeTruthy();
  await expect(chip).toContainText(label);
});
