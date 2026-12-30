// ─── THE GEAR SCREEN (?neu=1; GEAR.md + WHO-GOT-IT.md items 6-7, owner approved 12/28/2026) ──────────────────────────────
// "Space & gear" is now "Gear": what someone is bringing, what is still to get, what is covered, what was borrowed. A phone is a
// list, then a sheet with Done; from 601 wide, two panes. The place moved to Venue (About the place). Made-up plans; nothing is sent.
import { test, expect, openSectionByName, partTitle } from './fixtures.mjs';
import { bootSpace, openGear, PLAN, stored } from './spaceSheetFixture.mjs';

const EV = PLAN({
  id: 'e2e-gear-screen', name: 'Winter cookout', type: 'Cookout',
  guests: [{ id: 'g1', name: 'Renee Carter', rsvp: 'Yes', email: 'renee@example.com', phone: '410-555-0101' }],
  capacityHelpers: { canopies: 'Renee Carter' },
  borrowed: [{ id: 'bor-1', what: 'Coffee urn', from: 'Aunt Rose' }],
});
const VPS = [[360, 780], [390, 844], [820, 1180], [1194, 834], [1440, 900]];
const open = async (page, [width, height], theme = 'light', plan = EV) => {
  await bootSpace(page, { vp: { width, height }, theme, plan });
  await openSectionByName(page, 'Gear');
  await page.locator('[data-view="space"]').waitFor();
  await page.waitForTimeout(700);
};
const shot = async (page, name) => { if (process.env.HP_SHOTS) await page.screenshot({ path: process.env.HP_SHOTS + '/' + name + '.png' }); };

for (const vp of VPS) for (const theme of ['light', 'dark']) {
  test('Gear at ' + vp[0] + ' ' + theme + ': groups, the bringer on the row, confirm moves it to Covered', async ({ page }) => {
    await open(page, vp, theme);
    await expect(page.locator('[data-gear-stat="brought"]')).toContainText('1');
    const row = page.locator('[data-gear-list="brought"] [data-gear="g:canopies"]');
    await expect(row).toContainText('Renee Carter');
    await expect(row).toContainText('Not confirmed');
    await expect(page.locator('[data-gear-list="borrowed"] [data-gear]')).toContainText('from Aunt Rose');
    await shot(page, 'gear-list-' + vp[0] + '-' + theme);
    await row.click();
    const d = page.locator('[data-gear-detail="canopies"]');
    await expect(d).toBeVisible();
    await expect(d.locator('[data-gear-set="no"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(d.locator('[data-gear-mark-line]')).toHaveText('Mark it when Renee tells you. Nobody is messaged.');
    await expect(d.locator('[data-gear-reach] a')).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const small = await page.evaluate(() => [...document.querySelectorAll('[data-view="space"] button, [data-view="space"] a, [data-gear-next]')]
      .filter((n) => n.offsetParent && !n.closest('[data-sib-live]')).map((n) => ({ t: n.textContent.trim().slice(0, 30), h: n.getBoundingClientRect().height })).filter((x) => x.h < 44));
    expect(small).toEqual([]);
    await shot(page, 'gear-one-' + vp[0] + '-' + theme);
    await d.locator('[data-gear-set="yes"]').click();
    await expect.poll(async () => ((await stored(page)).helperConfirmed || {}).canopies).toBe(true);
    await expect(page.locator('[data-gear-list="covered"] [data-gear="g:canopies"]')).toHaveCount(1);
    expect((await stored(page)).sendLedger || {}).toEqual({});
  });
}

for (const vp of [[390, 844], [820, 1180], [1194, 834], [1440, 900]]) {
  test('+ can be clicked at ' + vp[0] + ' and opens Add something borrowed', async ({ page }) => {
    await open(page, vp);
    const b = page.locator('[data-borrowed-add]');
    expect(await b.evaluate((n) => { const r = n.getBoundingClientRect(); return n.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })).toBe(true);
    await b.click({ timeout: 3000 });
    await expect(page.locator('[data-borrowed-form]')).toBeVisible();
  });
}

// Removed from the old screen, proved reachable elsewhere: the buffet seating note.
test('a buffet: Tables and seats says a seat for each guest, and opens Who sits where', async ({ page }) => {
  await open(page, [390, 844], 'light', PLAN({ id: 'e2e-gear-buffet', type: 'Dinner Party', foodChoices: { format: 'Buffet' }, guestEstimate: 12 }));
  const t = page.locator('[data-gear-tables]');
  await expect(t).toContainText('A buffet needs a seat for each guest, not a place at a table');
  await expect(t).toContainText('12 seats');
  await t.locator('button').click();
  await expect(page.locator('[data-part="seating"]').first()).toBeVisible();
});

// Removed from the old screen, proved reachable elsewhere: a trip's Your days.
test('a trip: Gear has no tables row or Your days row, and Your days is its own door', async ({ page }) => {
  await open(page, [390, 844], 'light', PLAN({ id: 'e2e-gear-trip', name: 'Lake week', type: 'Group Trip', date: '2027-01-08', endDate: '2027-01-11', venueKind: 'venue', venue: 'Lakeside Cabins' }));
  await expect(page.locator('[data-gear-tables]')).toHaveCount(0);
  await openSectionByName(page, 'Your days');
  await expect(partTitle(page)).toHaveText('Your days');
});

test('Venue: About the place holds indoors or outside, the destination switch and the rain plan', async ({ page }) => {
  await bootSpace(page, { vp: { width: 390, height: 844 }, theme: 'light', plan: EV });
  await openSectionByName(page, 'Venue');
  await page.getByRole('button', { name: /About the place/ }).first().click();
  const about = page.locator('[data-about-place]');
  await expect(about.locator('[data-indoor-outdoor]')).toHaveCount(3);
  await expect(about.locator('[data-space-destination]')).toBeVisible();
  await about.locator('[data-indoor-outdoor="outdoor"]').click();
  await expect(about.locator('[data-about-rain]')).toBeVisible();
  await shot(page, 'about-390-light');
});

test('a wide screen: two panes, ↑ ↓ move and N adds', async ({ page }) => {
  await open(page, [1194, 834]);
  await expect(page.locator('[data-neu-gear-pair]')).toBeVisible();
  const name = page.locator('[data-gear-name]');
  const first = await name.textContent();
  await page.keyboard.press('ArrowDown');
  await expect(name).not.toHaveText(first);
  await page.keyboard.press('n');
  await expect(page.locator('[data-borrowed-form]')).toBeVisible();
});

// The Tables and seats row broke one word to a line in the narrow list pane (seen on the 820 picture, 12/30/2026).
test('Tables and seats: the name on one line, its sub-line on two at most · 820', async ({ page }) => {
  await bootSpace(page, { vp: { width: 820, height: 1180 } });
  await openGear(page);
  await expect(page.locator('[data-gear-tables] .nm small')).toBeVisible();
  const lines = await page.locator('[data-gear-tables] .nm').evaluate((el) => {
    const count = (n) => { const r = document.createRange(); r.selectNodeContents(n); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; };
    return { name: count(el.firstChild), sub: count(el.querySelector('small')) };
  });
  expect(lines.name, 'the name').toBe(1);
  expect(lines.sub, 'the sub-line').toBeLessThanOrEqual(2);
});
