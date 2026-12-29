// ─── THE SPACE SHEET LEADS WITH THE PLACE, AND ASKS FOR THE STREET ONCE ──────
//
// Owner report, 11/18/2026, on "Space & seats":
//   · the hero read "No helpers yet" while the helpers list sat at the bottom,
//     under the place checks and What to bring (ruling: the hero follows the
//     order, so it speaks to the place);
//   · "Venue / location — Set: 271 Whitaker Rd, Pasadena MD, Pasadena" sat
//     directly above "Guest arrival — Add your street address so guests know
//     exactly where to go." The street she typed is the address.
// UPDATED 12/18/2026 (Space sheet "People and things", Option 2): the sheet now leads with what the host is WAITING ON, and the place and
// its address are said once, on the Venue page. So these three keep their intent and flip their subject: the hero does not speak to
// helpers listed at the bottom or to the place, the street is not asked for (or printed) again, and a possessive place name is not here.
// UPDATED 12/28/2026 (owner approved): the screen is Gear; what was one "Waiting on" list is Gear's groups and the Helpers screen.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const openSpace = async (page) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, {
    id: 'e2e-space', name: 'Game night', type: 'Game Night', date: dateIn(10), recordKind: 'host_event',
    venue: '271 Whitaker Rd, Pasadena MD', venueKind: 'home', venueConfirmed: true, venueCity: 'Pasadena',
    guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', budget: [], vendors: [], guests: [],
  });
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Gear');
  const view = page.locator('[data-view="space"]');
  await expect(view.locator('[data-gear-counts]')).toBeVisible();
  await settled(page);
  return view;
};

test('the hero speaks to what is waiting, and does not repeat the place', async ({ page }) => {
  const sheet = await openSpace(page);
  const text = (await sheet.textContent()).replace(/\s+/g, ' ');
  await expect(sheet.locator('[data-gear-stat="toget"]')).toContainText('Still to get');
  await expect(sheet.getByText(/^Waiting on$/i), 'no "Waiting on" eyebrow (owner 12/25/2026)').toHaveCount(0);
  expect(text).not.toMatch(/\d of \d set/);   // the place block ("6 of 6 set") is not on this sheet any more
  expect(text).not.toMatch(/No helpers yet/i);
  expect(text).not.toMatch(/The 271 Whitaker/);
  await page.screenshot({ path: test.info().outputPath('gear.png') });
});

test('the street typed as the venue is not asked for again', async ({ page }) => {
  const sheet = await openSpace(page);
  const text = (await sheet.textContent()).replace(/\s+/g, ' ');
  expect(text).not.toMatch(/Add your street address/i);
  expect(text).not.toMatch(/Pasadena MD, Pasadena/);
  expect(text).not.toMatch(/Whitaker/);   // the address is said once, on the Venue page
});

// "The Vida's is set" (screenshot check at three sizes, 11/18/2026): a
// possessive place name takes no "The".
test('a place named for a person is not named here, so it never reads "The Vida\'s"', async ({ page }) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, {
    id: 'e2e-vida', name: 'Friendsgiving', type: 'Friendsgiving', date: dateIn(10), venue: "Vida's", venueKind: 'venue',
    guestMode: 'count', guestEstimate: 15, guestCountSource: 'host', budget: [], vendors: [], guests: [],
  });
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Gear');
  const view = page.locator('[data-view="space"]');
  await expect(view.locator('[data-gear-counts]')).toBeVisible();
  const text = (await view.textContent()).replace(/\s+/g, ' ');
  expect(text, 'the place is not named on this sheet: its home is the Venue page').not.toMatch(/Vida/);   // was /Set: Vida's/ on the place row, removed 12/18
});
