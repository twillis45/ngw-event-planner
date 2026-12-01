// ─── TWO TABS LOSE NOTHING ───────────────────────────────────────────────────
//
// Run 3 (11/6/2026, R3-5): with two tabs open, a guest added in tab A was wiped
// when tab B — still holding the older list — added one of its own. B wrote its
// stale guests array over A's. Rail viewports, as theCouplesSheSaidReachTheList
// explains; two pages in one context share storage the way two tabs do.
import { test, expect, settled, openSectionByName, withOldViews } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

// THE OLD GUESTS SHEET (G2c-2c): this spec drives the old Guests sheet. The
// shared kit is now the default Guests door; ?guests=old keeps the old sheet for
// one release, and this spec with it, until the old sheet retires. The kit
// re-renders from the same storage listener and adds names through the same
// addNamesEdit, so the guard is the shell's.
test.use({ guestsOld: true });


const RAIL = /tablet-land|tablet-tall|desktop|wide/;
const EV = { id: 'E2E_two_tabs', type: 'Get-Together', name: 'Book club', date: '2027-03-12', guestMode: 'list', guestEstimate: 6, budget: [], vendors: [], timeline: [], guests: [] };

const addGuest = async (page, name) => {
  // The Guests door wherever this viewport has it (rail, or a tall iPad's index).
  await openSectionByName(page, 'Guests', { settle: 0 });
  await page.getByLabel(/Add guest names/i).fill(name);
  await page.getByRole('button', { name: 'Add them' }).click();
  // The sheet's Done (it read "Close" until the shared sheet frame, 11/29/2026).
  // Not swallowed: a sheet left open hides the next door, and the second tab's
  // add then timed out with no hint why.
  await page.locator('.sheet .sheet-head').getByRole('button', { name: 'Done', exact: true }).click();
};

test('a guest added in one tab survives an edit in the other', async ({ page, context }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
  await context.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(withOldViews('./'));
  const tabB = await context.newPage();
  await tabB.goto(withOldViews(page.url()));
  await settled(page);
  await settled(tabB);
  await addGuest(page, 'Tab One Tina');
  await addGuest(tabB, 'Tab Two Tom');
  const names = () => page.evaluate(() => (JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests || []).map((g) => g.name).sort().join('|'));
  await expect.poll(names).toBe('Tab One Tina|Tab Two Tom');
  await page.reload();
  await expect.poll(names).toBe('Tab One Tina|Tab Two Tom');
});
