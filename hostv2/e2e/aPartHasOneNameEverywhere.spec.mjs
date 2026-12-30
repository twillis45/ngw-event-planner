// ─── A PLAN PART HAS ONE NAME ON EVERY SURFACE (owner 12/17/2026, P2-3: partTitle(event, key)) ───
// On a trip and on a plan for two, the sidebar, Your plan's tiles, the What's counted panel and the part's page must name a part the
// same way. Before partTitle, four calls named a part without the event; this spec reads the screen, not the source, and compares the
// surfaces with each other. (test/everyPartHasOneName.test.mjs is the source half: no one-argument call can come back.)
import { test, expect, settled } from './fixtures.mjs';
import { newPage, seedPlan } from './focusLandingKit.mjs';

const CLOCK = '2026-12-17T10:00:00';
const base = { createdAt: '2026-11-20', date: '2027-06-04', endDate: '2027-06-07', startTime: '15:00', startTimeSource: 'host', guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [], totalBudget: 2400, isDestination: true, foodChoices: {} };
const TRIP = { ...base, id: 'name-trip', name: 'Lake week', type: 'Group Trip', venue: 'Lakeside Cabins', venueCity: 'Tahoe City', venueConfirmed: true };
const PAIR = { ...base, id: 'name-pair', name: 'Our weekend', type: 'Couples Trip', guestEstimate: 2, venue: 'The Harbor Inn', venueCity: 'Annapolis', venueConfirmed: true };
const CASES = [
  { ev: TRIP, want: { location: 'Where you’re going', headcount: 'Who’s going' } },
  { ev: PAIR, want: { location: 'Where you’re going', headcount: 'Who’s going', lodging: 'Where you are staying' } },
];

const names = async (page) => page.evaluate(() => {
  const t = (el) => (el ? [...el.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join('').replace(/\s+/g, ' ').trim() : null);
  const all = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : null);
  const out = { wc: {}, rail: {}, tiles: {}, railDoors: {}, tileDoors: {} };
  for (const el of document.querySelectorAll('#whats-counted [data-plan-part]')) {
    const n = el.querySelector('.neu-wc-n, .neu-wc-k-n'); if (n) out.wc[el.getAttribute('data-plan-part')] = all(n).replace(/\s*(Needs you|Open|Handled|Set|Done).*$/i, '');
  }
  for (const el of document.querySelectorAll('.srail-row[data-yp-part]')) out.rail[el.getAttribute('data-yp-part')] = t(el.querySelector('.srail-l'));
  for (const el of document.querySelectorAll('.srail-row[data-side-section]')) out.railDoors[el.getAttribute('data-side-section')] = t(el.querySelector('.srail-l'));
  for (const el of document.querySelectorAll('.yp-row[data-yp-part]')) out.tiles[el.getAttribute('data-yp-part')] = [...el.querySelectorAll('.yp-name')].map(t);
  for (const el of document.querySelectorAll('.yp-row[data-yp-section]')) out.tileDoors[el.getAttribute('data-yp-section')] = t(el.querySelector('.yp-name'));
  return out;
});

for (const { ev, want } of CASES) {
  test(`${ev.type}: the sidebar, the tiles, What's counted and the part page say the same name`, async ({ browser }) => {
    const { ctx, page } = await newPage(browser, { w: 1440, h: 900 });
    await seedPlan(page, ev, CLOCK, 'dark');
    await page.goto('?elegant=1&neu=1&theme=dark&noanalytics=1');
    await settled(page);
    await page.waitForTimeout(600);
    if (!(await page.locator('[data-yp-prog]').isVisible())) await page.locator('.srail [data-shell-place="plan"]').click();   // the sidebar has no heading over its keys (owner 12/29/2026): the Your plan row is the door
    await page.waitForTimeout(500);
    if (await page.locator('#whats-counted').getAttribute('inert') !== null) await page.locator('[data-yp-prog]').click();
    await page.waitForTimeout(700);
    const n = await names(page);
    // What's counted names each part the trip's way.
    for (const [id, name] of Object.entries(want)) expect([id, n.wc[id]]).toEqual([id, name]);
    // The door that holds a part says what the panel says of it (one voice per workflow), on the tile and in the sidebar's list.
    const DOOR = { location: 'venue', headcount: 'guests' };
    for (const [id, k] of Object.entries(DOOR)) {
      if (!n.wc[id]) continue;
      expect([k, 'tile', n.tileDoors[k]]).toEqual([k, 'tile', n.wc[id]]);
      expect([k, 'sidebar', n.railDoors[k]]).toEqual([k, 'sidebar', n.wc[id]]);
    }
    // The part with no door of its own is named alike by the panel, the tile and the sidebar.
    expect(n.wc.datetime).toBe('Date & time');
    expect(n.rail.datetime).toBe('Date & time');
    expect(n.tiles.datetime.filter(Boolean)).toEqual(Array(n.tiles.datetime.filter(Boolean).length).fill('Date & time'));
    // And the place's own page is titled the same.
    await page.locator('.yp-row[data-yp-section="venue"]').click();
    await settled(page);
    // (At 1440 a tile selects: the part's page opens in the detail pane beside the list.)
    await expect(page.getByRole('complementary', { name: /, detail$/ }).getByRole('heading', { level: 2 }).first()).toHaveText(n.wc.location, { timeout: 10_000 });
    await ctx.close();
  });
}
