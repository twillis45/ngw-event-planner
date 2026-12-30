// ─── A TAP GOES WHERE IT SAYS (navigation re-check, 12/25/2026) ──────────────
// Seven rows of the re-check, each driven by real taps on the built app: the three
// blockers (needs with nothing to add, a town counted as a booked stay, an
// airline's number on a tent company) and four places a tap did nothing or went
// somewhere else. Dates are far ahead so the calendar cannot move a premise.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { BRUNCH as B } from './plateSeeds.mjs';

const PHONE = { width: 390, height: 844 };
const IPAD_LAND = { width: 1180, height: 820 };
const FAR = '2031-05-14'; // a Wednesday outside every price-premium window
const FAR_END = '2031-05-18';
const BRUNCH = { ...B, id: 'e2e-tap-brunch', date: FAR };

test.use({ hasTouch: true });

const boot = async (page, ev, { vp = PHONE, q = './?neu=1&noanalytics=1' } = {}) => {
  await page.setViewportSize(vp);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(q); await settled(page);
};
const LISBON = { id: 'e2e-tap-trip', name: 'Lisbon with friends', type: 'Group Trip', isDestination: true, venue: 'Lisbon', venueCity: 'Lisbon', venueCountry: 'PT',
    date: FAR, endDate: FAR_END, createdAt: '2026-12-01', guestMode: 'count', guestEstimate: 6, guestCountSource: 'host', guests: [], timeline: [], budget: [],
    vendors: [{ id: 'v1', name: 'Delta Tent Rentals', category: 'Rentals', status: 'Considering' }, { id: 'v2', name: 'United Bakery', category: 'Food', status: 'Considering' }] };
const tap = async (l) => { await l.scrollIntoViewIfNeeded(); await l.tap(); };

test('where people stay: with every need dropped, there is still something to add', async ({ page }) => {
  await boot(page, { ...BRUNCH, isDestination: true, venueCity: 'Baltimore', venueState: 'MD', endDate: FAR_END, lodgingMustHaves: ['parking', 'kids'] },
    { q: './?demo=lodging&neu=1&noanalytics=1' });
  const need = page.locator('[data-find-need]');
  const add = page.locator('[data-find-add-one]');
  const M = Number((await page.locator('[data-find-count]').innerText()).match(/of (\d+)/)[1]);
  // under the fold's size, every need not asked for is already offered
  await expect(need).toHaveCount(2);
  await expect(add).toHaveCount(M - 2);
  await tap(need.first()); await expect(need).toHaveCount(1);
  await tap(need.first()); await expect(need).toHaveCount(0);
  await expect(add).toHaveCount(M);
  // adding past the fold keeps what she just added in view
  for (let n = 1; n <= 4; n += 1) { await tap(add.first()); await expect(need).toHaveCount(n); }
  await expect(add).toHaveCount(M - 4);
});

test('trip bookings: a town is not a booked stay', async ({ page }) => {
  await boot(page, LISBON);
  await openSectionByName(page, 'Bookings');
  const stay = page.locator('[data-part-rows="stay"]');
  await expect(stay).toContainText('Add it under Where you’re going');
  await expect(stay).not.toContainText('Lisbon');
  await expect(page.locator('[data-parts-kit="vendors"]')).toContainText('0 of 4');
  // and the row goes where its words say (review, 12/26/2026: it opened People you're hiring)
  await tap(stay.locator('[data-row]'));
  await expect(page.locator('#sheet-title')).toHaveText('Where you’re going');
  // the stay is added there, and Bookings then reads it
  await page.locator('.sheet [data-venue-field]').fill('The Harbor Inn');
  await tap(page.locator('.sheet').getByRole('button', { name: 'Save', exact: true }));
  await tap(page.locator('.sheet').getByRole('button', { name: 'Done', exact: true }).first());
  await expect(stay).toContainText('The Harbor Inn');
  await expect(page.locator('[data-parts-kit="vendors"]')).toContainText('1 of 4');
});

test('trip bookings: a business that starts like an airline gets no airline\u2019s number', async ({ page }) => {
  await boot(page, LISBON);
  await openSectionByName(page, 'Bookings');
  const contacts = page.locator('[data-trip-contacts]');
  await expect(contacts.locator('[data-contact="booking:v1"]')).toBeVisible();
  for (const id of ['v1', 'v2']) await expect(contacts.locator(`[data-contact="booking:${id}"] a`)).toHaveCount(0);
});

test('your money: the over-budget row opens something', async ({ page }) => {
  await boot(page, { ...BRUNCH, totalBudget: 600 });
  await openSectionByName(page, 'Your money');
  const row = page.locator('[data-parts-kit="money"] [data-part-rows="risks"] [data-row]', { hasText: /over your budget/ });
  await expect(page.locator('.sheet')).toHaveCount(0);
  await tap(row);
  await expect(page.locator('.sheet')).toBeVisible();
  // and closing it comes back to Your money, not the plan
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect(page.locator('[data-parts-kit="money"]')).toBeVisible();
});

// UPDATED 12/28/2026 (owner approved): the list is Gear's own, and an item is a sheet with Done on a phone.
test('what to bring: Done on an item returns to the list', async ({ page }) => {
  await boot(page, { ...BRUNCH, venue: 'Our place', venueKind: 'home', venueConfirmed: true });
  await openSectionByName(page, 'Gear');
  const view = page.locator('[data-view="space"]');
  await tap(view.locator('[data-gear-list="toget"] button[data-gear]').first());
  await expect(page.locator('[data-gear-detail]')).toBeVisible();
  await tap(page.locator('.gk-sheet').getByRole('button', { name: 'Done', exact: true }));
  await expect(page.locator('[data-gear-detail]')).toHaveCount(0);
  await expect(view.locator('[data-gear-list="toget"]')).toBeVisible();
});

for (const q of ['./?noanalytics=1', './?neu=1&noanalytics=1']) {
  test('iPad landscape, Messages: "Open the guests" opens Guests ' + q, async ({ page }) => {
    await boot(page, BRUNCH, { vp: IPAD_LAND, q });
    const kit = page.locator('[data-guests-kit]');
    await openSectionByName(page, 'Messages');
    await tap(page.locator('[data-open-guests]'));
    await expect(kit).toHaveAttribute('data-guests-kit', 'guests');
    // Back is one level: the page she came from (the depth look draws no back key beside the rail, so Escape is that step there)
    const back = kit.locator('.backbtn').first();
    if (await back.isVisible()) await tap(back); else await page.keyboard.press('Escape');
    await expect(kit).toHaveAttribute('data-guests-kit', 'updates');
  });
}

test('budget dial: Under, On target and Over each set a budget that reads that way', async ({ page }) => {
  await boot(page, { ...BRUNCH, totalBudget: 600 });
  await openSectionByName(page, 'Your money');
  await tap(page.locator('[data-parts-kit="money"] [data-how]').first());
  await tap(page.locator('.sheet').getByRole('button', { name: /^Your budget/ }));
  const seg = page.locator('.neu-bd-seg');
  const change = page.locator('[data-bop-change]:visible').first();
  await expect(seg.or(change).first()).toBeVisible();
  if (!(await seg.count())) await tap(change);
  await expect(seg).toBeVisible();
  const amount = async () => Number((await page.locator('.neu-bd-amt').innerText()).replace(/\D/g, ''));
  const cost = Number((await page.locator('.neu-bd-fig').innerText()).replace(/\D/g, ''));
  for (const [key, lean, state] of [['Over', 'over', /to spare/], ['Under', 'under', /short/], ['On target', 'on', /on target/]]) {
    await tap(seg.getByRole('button', { name: key, exact: true }));
    await expect(page.locator('[data-neu-budget-dial]')).toHaveAttribute('data-lean', lean);
    await expect(page.locator('[data-bd-state]')).toHaveText(state);
    await expect(seg.locator('[aria-current]')).toHaveText(key);
    const n = await amount();
    if (lean === 'over') expect(n).toBeGreaterThan(cost);
    if (lean === 'under') expect(n).toBeLessThan(cost);
  }
});
