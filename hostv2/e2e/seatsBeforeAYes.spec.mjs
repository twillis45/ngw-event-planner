// ─── SEATS BEFORE ANYONE SAYS YES (tracker #85; owner 12/28/2026) ────────────
// The host may seat and finish while replies are open: the card says "Seats set
// for now", never everyone. A guest who said no holds no chair. Demo data.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const g = (id, name, rsvp, table = null) => ({ id, name, rsvp, table });
const plan = (guests) => ({ id: 'seat85', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30), tables: 1,
  guestMode: 'list', guests, budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707', foodChoices: { service_style: 'Sit-down — everyone at the table' } });
const open = async (page, [w, h], guests, query = '&neu=1') => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan(guests));
  await page.goto('?elegant=1&parts=new&shell=new' + query);
  await settled(page);
  await openSectionByName(page, 'Who sits where');
  await settled(page);
};
const page85 = (page) => page.locator('[data-parts-kit="seating"], [data-bx="seating"]').first();

for (const vp of [[360, 780], [390, 844], [820, 1180], [1180, 820], [1440, 900], [2560, 1440]]) {
  const at = vp[0] + 'x' + vp[1];

  test(`${at}: nobody has said yes, she seats both and a no holds no chair`, async ({ page }) => {
    await open(page, vp, [g('r', 'Rae Reed', ''), g('b', 'Bo Lane', 'Maybe'), g('c', 'Cy Moss', 'No', 1)]);
    await expect(page.locator('[data-neu-seats]')).toBeVisible();
    await expect(page.locator('body')).toContainText('0 of 2');
    await expect(page.locator('[data-seat-empty]')).toHaveCount(0);
    // The spread places yes replies only, so with none waiting it is not offered.
    await expect(page.locator('[data-bx-spread]')).toHaveCount(0);
    await expect(page.locator('[data-seat-room]')).not.toContainText('Cy');
    await page.locator('[data-seat-tray]').getByRole('button', { name: /Rae/ }).click();
    await page.getByRole('button', { name: /^Seat Rae Reed at / }).click();
    await expect(page.locator('body')).toContainText('1 of 2');
    await page.screenshot({ path: `test-results/seats85-${at}-open.png` });
  });

  test(`${at}: everyone who has not said no has a table, so the card says set for now`, async ({ page }) => {
    await open(page, vp, [g('r', 'Rae Reed', '', 1), g('b', 'Bo Lane', 'Yes', 1), g('c', 'Cy Moss', 'No', 1)]);
    const card = page.locator('[data-part-handoff="seating"]').filter({ hasText: 'Seats set for now.' });
    await expect(card.first()).toBeVisible();
    await expect(card.first()).toContainText('One table, 2 people.');
    await expect(page.locator('body')).not.toContainText(/everyone (has a seat|seated)|everyone’s (in a )?seat/i);
    await expect(page.locator('body')).toContainText('2 of 2');
    await page.screenshot({ path: `test-results/seats85-${at}-fornow.png` });
  });
}
