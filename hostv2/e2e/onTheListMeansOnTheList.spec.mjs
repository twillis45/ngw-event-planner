// ─── "ON THE LIST" MEANS ON THE LIST ─────────────────────────────────────────
//
// Gold run (11/5/2026): a headcount host with five names saw "—" over "on the
// list — counted, never chased": the number was the yes-count, the label said
// the list. Rail viewports only, as theCouplesSheSaidReachTheList explains.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

// THE OLD GUESTS SHEET (G2c-2c): this spec drives the old Guests sheet. The
// shared kit is now the default Guests door; ?guests=old keeps the old sheet for
// one release, and this spec with it, until the old sheet retires. The kit's
// headcount host: theKitKeepsTheOwnersRulings.
test.use({ guestsOld: true });


const RAIL = /tablet-land|tablet-tall|desktop|wide/;
const names = ['Ana Rivera', 'Bea Chen', 'Cara Odom', 'Dee Patel', 'Eve Brooks'];

const boot = async (page, guestMode) => {
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, {
    id: 'E2E_onlist_' + guestMode, type: 'Get-Together', name: 'Book club', date: '2027-03-12',
    guestMode, guestEstimate: 5, budget: [], vendors: [], timeline: [],
    guests: names.map((name, i) => ({ id: 'g' + i, name, rsvp: '' })),
  });
  await page.goto('./');
  // The Guests door wherever this viewport has it: the rail, or on a tall
  // iPad (no rail, 11/22/2026) the bar's All sections index.
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 0 });
  await page.getByText('Your people').first().waitFor({ state: 'visible', timeout: 20000 });
  return page.evaluate(() => {
    const eb = [...document.querySelectorAll('*')].find((x) => x.children.length === 0 && (x.textContent || '').trim() === 'Your people');
    return eb ? (eb.parentElement.innerText || '').replace(/\s+/g, ' ') : '';
  });
};

test('a headcount host with five names and no replies reads 5 on the list', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
  const hero = await boot(page, 'count');
  expect(hero).toMatch(/Your people 5 on the list/);
});

test('CONTROL — a list host still sees the yes-count, not the list size', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
  const hero = await boot(page, 'list');
  expect(hero).toMatch(/Your people — no yes replies yet/);
});
