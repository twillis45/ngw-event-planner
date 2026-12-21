// The "private home / venue / public place" keys (.kind-keys > .mini) hold --tap-min on every
// width, mouse-only windows included: the shared .mini floor is gated on a phone or a coarse pointer
// and left them 32 tall on a mouse-only tablet or landscape window. Height is read against the token.
import { test, expect, settled } from './fixtures.mjs';

const EVENT = {
  id: 'e2e-kind', name: 'DC 70th', type: 'Birthday', date: '2027-06-18',
  endDate: '2027-06-21', isDestination: true, venueCity: 'Washington', state: 'DC',
  guestMode: 'count', guestCount: 10, totalBudget: 6000, budget: [], vendors: [], guests: [],
};

test('the venue kind keys are at least --tap-min tall', async ({ page }) => {
  await page.addInitScript((ev) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT);
  await page.goto('?elegant=1');
  await settled(page);
  const keys = page.locator('.kind-keys > .mini');
  await expect(keys.first()).toBeAttached();
  const { floor, heights } = await page.evaluate(() => ({
    floor: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tap-min')),
    heights: [...document.querySelectorAll('.kind-keys > .mini')].map((el) => el.getBoundingClientRect().height),
  }));
  expect(floor).toBeGreaterThan(0);
  expect(heights.length).toBeGreaterThanOrEqual(2);
  for (const h of heights) expect(h).toBeGreaterThanOrEqual(floor);
});
