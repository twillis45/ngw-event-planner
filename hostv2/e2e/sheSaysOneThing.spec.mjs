// Audit batch 2 on screen: a day with no plan is asked (2.2), a hotel venue asks once who sleeps there (M3), a place
// she named is not asked again (3.s1), and the trip's dinner has its own hour (M5).
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { SANTA_FE } from './tripDatesKit.mjs';

const SHOTS = process.env.B2_SHOTS || '';
const SIZES = [[390, 844], [1440, 900]];
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${page.viewportSize().width}.png` }); };
const fresh = async (page, event) => {
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1'); localStorage.clear();
    if (!e) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, event || null);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0]);
const STAY = { id: 'E2E_b2', type: 'Birthday', name: 'Mom’s 80th', date: '2027-06-10', endDate: '2027-06-13', createdAt: '2026-12-01T12:00:00Z',
  guestMode: 'count', guestEstimate: 10, venue: 'Blue Sands Resort', venueKind: 'venue', venueConfirmed: true, venueCity: 'Santa Fe', venueState: 'NM',
  isDestination: true, budget: [], timeline: [], guests: [], vendors: [] };

for (const [w, h] of SIZES) {
  test(`a baptism is asked, not planned as a baby shower (${w})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await fresh(page);
    await page.goto('?elegant=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill('Baptism for Leo June 12 2027, 30 people');
    const ask = page.getByText('We have no plan for this yet: baptism.', { exact: false });
    await expect(ask).toBeVisible();
    await ask.scrollIntoViewIfNeeded(); await shot(page, 'no-plan');
  });
  test(`a resort venue asks once whether everyone sleeps there (${w})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await fresh(page, STAY);
    await page.goto('./');
    await settled(page);
    await openSectionByName(page, 'Venue', { settle: 800 });
    const q = page.getByText('Is everyone staying at Blue Sands Resort too?');
    await expect(q).toBeVisible(); await shot(page, 'stay-ask');
    await page.getByText('Yes, they stay there').click();
    await expect.poll(async () => (await stored(page)).lodging?.hotelName).toBe('Blue Sands Resort');
    await expect(q).toHaveCount(0);
  });
}
test('the trip dinner keeps its own hour', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fresh(page);
  await page.goto('?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill(SANTA_FE);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await page.getByRole('button', { name: /^Open your plan$/ }).click();
  await settled(page);
  const tabs = page.locator('[data-shell-tabs]');
  if (await tabs.count()) { await tabs.getByRole('button', { name: /Your plan/ }).click(); await settled(page); }
  await page.locator('[data-trip-days]').click();
  const time = page.locator('[data-dinner-time]');
  await time.fill('19:00');
  await time.blur();
  await expect.poll(async () => (await stored(page)).celebration?.time).toBe('19:00');
  await time.scrollIntoViewIfNeeded(); await shot(page, 'dinner-time');
});

const toPlan = async (page) => {
  const tabs = page.locator('[data-shell-tabs]');
  if (await tabs.count()) { await tabs.getByRole('button', { name: /Your plan/ }).click(); await settled(page); }
};
test('Undo of the dinner time returns the earlier time', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fresh(page);
  await page.goto('?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill(SANTA_FE);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await page.getByRole('button', { name: /^Open your plan$/ }).click();
  await settled(page);
  await toPlan(page);
  await page.locator('[data-trip-days]').click();
  const time = page.locator('[data-dinner-time]');
  const before = (await stored(page)).celebration?.time;
  await time.fill('19:00');
  await time.blur();
  await expect.poll(async () => (await stored(page)).celebration?.time).toBe('19:00');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(async () => (await stored(page)).celebration?.time).toBe(before);
});
for (const look of ['', '&neu=1']) {
  test(`the reception place is shown, changed, undone and removed${look ? ' (depth look)' : ''}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fresh(page);
    await page.goto('?elegant=1' + look);
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill('Wedding June 12 2027, ceremony at St. Mark’s Church then reception at Ruby Hall');
    await page.getByRole('button', { name: /^Put my plan together$/ }).click();
    await page.getByRole('button', { name: /^Open your plan$/ }).click();
    await settled(page);
    // The depth look opens on its one first ask; step past it to the plan.
    if (look) { await page.getByRole('button', { name: 'Open the plan' }).click(); await settled(page); }
    await toPlan(page);
    await openSectionByName(page, 'Venue');
    // The page asks what kind of place the church is first; her places show once that is answered.
    await (look ? page.locator('[data-vn-key="venue"]') : page.getByRole('radio', { name: /^A venue/ })).first().click();
    await settled(page);
    const field = page.getByLabel('Reception place');
    await expect(field).toHaveValue('Ruby Hall');
    await field.scrollIntoViewIfNeeded(); await shot(page, look ? 'reception-depth' : 'reception');
    await field.fill('Oak Room');
    await field.blur();
    await expect.poll(async () => (await stored(page)).secondPlace?.name).toBe('Oak Room');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(async () => (await stored(page)).secondPlace?.name).toBe('Ruby Hall');
    await field.fill('');
    await field.blur();
    await expect.poll(async () => (await stored(page)).secondPlace).toBeFalsy();
    await expect(field).toHaveCount(0);
  });
}
