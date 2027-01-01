// Wave 3 batch 5, on screen: the checklist and the venue page of a plan at a restaurant, a park and home
// (owner 12/29/2026: "it's mixing home and venue").
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const plan = (venue, more = {}) => ({
  id: 'e2e-place', name: 'Maya turns 40', type: 'Birthday', date: dateIn(45), startTime: '19:00',
  venue, venueKind: venue === 'Home' ? 'home' : 'venue', venueConfirmed: true, venueCity: 'Denver', venueState: 'CO',
  guestMode: 'count', guestCount: 20, guestCountSource: 'host', totalBudget: 2000, budget: [], vendors: [], guests: [], ...more,
});
const boot = async (page, ev, theme = 'dark') => {
  await page.addInitScript(([e, th]) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-theme', th);
  }, [ev, theme]);
  await page.goto('?elegant=1');
  await settled(page);
};
const text = (page) => page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));

test('a restaurant checklist asks the restaurant and drops the house work', async ({ page }) => {
  await boot(page, plan('Coyote Grill'));
  await openSectionByName(page, 'Checklist');
  await page.getByRole('button', { name: 'Draft my checklist from the playbook' }).click();
  await expect(page.getByText('Reserve the table').first()).toBeVisible();
  expect(await text(page)).not.toMatch(/bag trash|Chill drinks|Hang decor/i);
});

test('a home checklist is not given the restaurant rows', async ({ page }) => {
  await boot(page, plan('Home'));
  await openSectionByName(page, 'Checklist');
  await page.getByRole('button', { name: 'Draft my checklist from the playbook' }).click();
  await expect(page.getByRole('button', { name: 'Draft my checklist from the playbook' })).toHaveCount(0);
  expect(await text(page)).not.toMatch(/Reserve the table/);
});
