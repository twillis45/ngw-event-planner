// ─── THE GUESTS ARE THE LEFT PLATE BY DEFAULT (owner 12/17/2026: "the guests themselves must be visible by default") ───
// On a wide screen (?neu=1, the pair look) the left plate used to show a ring, four counts and an "Open the room" key; the list came only after
// that tap. Now the plate opens on the guests with the ring and counts as its header, the list scrolls INSIDE the plate (25 guests never push
// the page), Updates and questions stays on the right, and a guest tapped on the left opens on the right. Made-up plan (@example.com), nothing sent.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const VIEWPORTS = [{ name: '1440x900', width: 1440, height: 900 }, { name: '1194x834', width: 1194, height: 834 }];
const NAMES = ['Jordan Hale', 'Dee Park', 'Ana Ruiz', 'Rob Wu', 'Sam Ortiz', 'Lena Cho', 'Kim Nash', 'Priya Shah', 'Marcus Bell', 'Tess Moon', 'Omar Haddad', 'Ivy Reed', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Gray', 'Ruth Katz', 'Hank Ross', 'Nora Stone', 'Gus Webb', 'Ada Yang', 'Finn Zhu', 'Jade Diaz', 'Cole Pike'];
const RS = ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Maybe', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'No', 'No', 'No', 'Pending', 'Pending'];
const EV = {
  id: 'e2e-gld', name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 25, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') })),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
};

for (const vp of VIEWPORTS) test('Guests on a wide screen opens on the guests, at ' + vp.name, async ({ page }) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
  const here = page.locator('[data-neu-guests-pair]');
  await expect(here).toBeVisible({ timeout: 15_000 });
  const left = page.locator('[data-gp-pane="replies"]'), right = page.locator('[data-gp-pane="updates"]');

  await test.step('no tap: the guests are in the left plate, under the ring and counts', async () => {
    await expect(left.locator('[data-gp-ring]')).toBeVisible();
    await expect(left.getByText('Open the room')).toHaveCount(0);
    await expect(left.getByText('One ring, the whole list')).toHaveCount(0);
    await expect(left.locator('[data-gp-list] [data-neu-g-room] .neu-g-tok').first()).toBeVisible();
    const ring = await left.locator('[data-gp-ring]').evaluate((el) => el.getBoundingClientRect());
    const first = await left.locator('[data-gp-list] .neu-g-tok').first().evaluate((el) => el.getBoundingClientRect());
    expect(first.top, 'the list is under the ring').toBeGreaterThan(ring.bottom - 1);
  });

  await test.step('the list scrolls inside its plate; the page does not grow', async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1)).toBe(true);
    const pane = await left.evaluate((el) => el.getBoundingClientRect().bottom);
    expect(pane, 'the plate ends inside the window').toBeLessThanOrEqual(vp.height);
    const list = left.locator('[data-gp-list]');
    expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight), 'a list of 25 is taller than its window').toBe(true);
    expect(await list.evaluate((el) => getComputedStyle(el).overflowY)).toBe('auto');
  });

  await test.step('Updates and questions stays on the right; a tapped guest opens there', async () => {
    await expect(right.locator('[data-gp-updates]')).toBeVisible();
    await left.locator('.neu-g-tok', { hasText: 'Ana' }).first().click();
    await expect(right.locator('[data-gp-detail]')).toContainText('Ana Ruiz');
    await expect(left.locator('[data-gp-ring]')).toBeVisible();
  });
});
