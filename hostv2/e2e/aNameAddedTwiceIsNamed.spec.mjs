// ─── A NAME ADDED TWICE IS NAMED ─────────────────────────────────────────────
//
// Gold run (11/5/2026): "Ana Rivera" pasted twice went onto the list silently,
// and a reply later landed on the first Ana. Two guests can share a name, so
// the add is never refused — the receipt says so and leaves the call to her.
//
// Scoped to the rail viewports for the same reason as
// theCouplesSheSaidReachTheList: "Guests" is one click there, and what is under
// test is the receipt, not the phone's navigation.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

// THE OLD GUESTS SHEET (G2c-2c): this spec drives the old Guests sheet. The
// shared kit is now the default Guests door; ?guests=old keeps the old sheet for
// one release, and this spec with it, until the old sheet retires. The kit's own
// case is at the end of this file.
test.use({ guestsOld: true });


const RAIL = /tablet-land|tablet-tall|desktop|wide/;
const EV = {
  id: 'E2E_twice', type: 'Get-Together', name: 'Book club', date: '2027-03-12',
  guestMode: 'list', guestEstimate: 6, budget: [], vendors: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ana Rivera', rsvp: '' }],
};

const addNames = async (page, lines) => {
  await page.addInitScript((e) => {
    window.__t = [];
    new MutationObserver(() => document.querySelectorAll('[role=status]').forEach((n) => {
      const x = (n.innerText || '').trim(); if (x && window.__t[window.__t.length - 1] !== x) window.__t.push(x);
    })).observe(document, { subtree: true, childList: true, characterData: true });
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('./');
  // The Guests door wherever this viewport has it: the rail, or on a tall
  // iPad (no rail, 11/22/2026) the bar's All sections index.
  await settled(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 0 });
  await page.getByLabel(/Add guest names/i).fill(lines.join('\n'));
  await page.getByRole('button', { name: 'Add them' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.length))
    .toBe(1 + lines.length);
  return page.evaluate(() => window.__t);
};

test('a name already on the list is added AND named in the receipt', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
  const toasts = await addNames(page, ['Bea Chen', 'Ana Rivera']);
  expect(toasts.some((t) => /Ana Rivera is on the list twice/.test(t)), JSON.stringify(toasts)).toBe(true);
});

test('CONTROL — distinct names say nothing about twice', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
  const toasts = await addNames(page, ['Bea Chen', 'Jo Lane']);
  expect(toasts.some((t) => /twice/.test(t)), JSON.stringify(toasts)).toBe(false);
});

// ─── THE KIT'S OWN CASE (G2c-2c) ────────────────────────────────────────────
// The kit adds through the same addNamesEdit, and its page carries the saved
// line ([data-done], role=status). With the plan's answers set, the kit's list
// and its + sheet are there at once.
test.describe('in the Guests kit', () => {
  test.use({ guestsOld: false });
  const KIT_EV = { ...EV, id: 'E2E_twice_kit', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2027-03-01', guestCountSource: 'host' };
  const addInKit = async (page, lines) => {
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
      localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', '1');
      localStorage.setItem('ngw-v2-welcomed', '1');
    }, KIT_EV);
    await page.goto('./?guests=kit');
    await settled(page);
    await openSectionByName(page, PART_NAME.guests, { settle: 500 });
    const kit = page.locator('[data-guests-kit]');
    await kit.getByRole('button', { name: 'Add names' }).click();
    await page.locator('.gk-sheet #addname').fill(lines.join('\n'));
    // A list shows what will be added and says how many (contact comes with the name, 12/5/2026).
    await page.locator('.gk-sheet').getByRole('button', { name: lines.length > 1 ? 'Add ' + lines.length + ' guests' : 'Add', exact: true }).click();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.length))
      .toBe(1 + lines.length);
    return kit.locator('[data-done]');
  };
  test('a name already on the list is added AND named on the kit’s line', async ({ page }, testInfo) => {
    test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
    await expect(await addInKit(page, ['Bea Chen', 'Ana Rivera'])).toContainText('Ana Rivera is on the list twice');
  });
  test('CONTROL — distinct names say nothing about twice', async ({ page }, testInfo) => {
    test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
    await expect(await addInKit(page, ['Bea Chen', 'Jo Lane'])).not.toContainText('twice');
  });
});
