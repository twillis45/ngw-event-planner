// ─── A TIME FIELD SHOWS THE STORED TIME (12/26/2026: The Day > Full agenda, "guests arrive", was fed "1:00 PM" and
// showed an empty box) ─────────────────────────────────────────────────────────────────────────────────────────
// A time is stored "13:00" or "1:00 PM" (a plan made from a sentence). <input type="time"> draws only "13:00", so every
// field reads through lib/clock's clock24. Seeded with the 12-hour words; made-up plans.
// test/everyTimeFieldReadsTheOneClock.test.mjs holds the fields this does not open.
import { test, expect, settled, openVendorCards, quietDateIn, goToStage } from './fixtures.mjs';
import { groupBooked, bootCockpit } from './lodgingFixesSeed.mjs';

const PLAN = { id: 'e2e-clock', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '1:00 PM',
  guestMode: 'count', guestCount: 12, totalBudget: 800, budget: [], guests: [], timeline: [],
  vendors: [{ id: 'v1', name: 'Ironwood', category: 'Venue', status: 'Confirmed', cost: 1200, arrivalTime: '2:00 PM' }] };
const ROS = { ...PLAN, id: 'e2e-clock-ros', rosEdited: true, ros: [{ id: 'r1', time: '2:30 PM', segment: 'Food out', owner: 'Host' }] };

const boot = async (page, plan) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1');
  await settled(page);
};
const press = async (page, name) => {
  await page.getByRole('button', { name, exact: true }).first().click();
  await settled(page);
};

test('Full agenda: "guests arrive" shows 1 PM', async ({ page }) => {
  await boot(page, PLAN);
  await goToStage(page, 'The Day');
  await settled(page);
  await press(page, 'Full agenda');
  await expect(page.locator('.later-row').getByLabel('What time guests arrive')).toHaveValue('13:00');
});

test('the run of show\'s own step time shows 2:30 PM', async ({ page }) => {
  await boot(page, ROS);
  await goToStage(page, 'The Day');
  await settled(page);
  await expect(page.getByLabel('Time for Food out')).toHaveValue('14:30');
});

test('a vendor\'s arrival shows 2 PM', async ({ page }) => {
  await boot(page, PLAN);
  await openVendorCards(page);
  await settled(page);
  await page.locator('.vcard', { hasText: 'Ironwood' }).first().click();
  await expect(page.locator('#v-arrive-v1')).toHaveValue('14:00');
});

test('a stay\'s check-in and check-out show their times', async ({ page }) => {
  const stay = groupBooked();
  await bootCockpit(page, { ...stay, lodging: { ...stay.lodging, checkInTime: '4:00 PM', checkOutTime: '11:00 AM' } });
  await expect(page.locator('#lc-checkin')).toHaveValue('16:00');
  await expect(page.locator('#lc-checkout')).toHaveValue('11:00');
});
