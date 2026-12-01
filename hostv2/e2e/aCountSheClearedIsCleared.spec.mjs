// ─── A COUNT SHE CLEARED IS CLEARED ──────────────────────────────────────────
//
// Run 2 (11/6/2026, R2-16): "Exact guest count" could not be emptied — an empty
// draft doubled as "not editing", so Backspace snapped the field back to 10 and
// typing appended: deleting 10 to type 15 saved 1015, typing "-5" saved 105.
// Edited here the way a person edits: click, Backspace, type, Enter.
// Rail viewports only, as theCouplesSheSaidReachTheList explains.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

// THE OLD GUESTS SHEET (G2c-2c): this spec drives the old Guests sheet. The
// shared kit is now the default Guests door; ?guests=old keeps the old sheet for
// one release, and this spec with it, until the old sheet retires. The kit's
// typed count: theKitKeepsTheOwnersRulings.
test.use({ guestsOld: true });


const RAIL = /tablet-land|tablet-tall|desktop|wide/;
const EV = {
  id: 'E2E_clear_count', type: 'Game Night', name: 'Game night', date: '2027-03-12',
  guestMode: 'count', guestEstimate: 10, budget: [], vendors: [], timeline: [], guests: [],
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guestEstimate);

const open = async (page) => {
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('./');
  // The Guests door wherever this viewport has it: the rail, or on a tall
  // iPad (no rail, 11/22/2026) the bar's All sections index.
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 0 });
  const f = page.getByRole('spinbutton', { name: 'Exact guest count' }).last();
  await f.waitFor({ state: 'visible', timeout: 20000 });
  return f;
};

test('deleting 10 and typing 15 saves 15', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
  const f = await open(page);
  await f.click();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await expect(f).toHaveValue('');
  await page.keyboard.type('15');
  await page.keyboard.press('Enter');
  await expect.poll(() => stored(page)).toBe(15);
});

test('clearing the field and leaving it keeps the count she had', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
  const f = await open(page);
  await f.click();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Tab');
  await expect(f).toHaveValue('10');
  expect(await stored(page)).toBe(10);
});
