// Wave 3 batch 5, on screen: the checklist and the venue page of a plan at a restaurant, a park and home
// (owner 12/29/2026: "it's mixing home and venue").
import { test, expect, settled, dateIn, openSectionByName, openPartMore, openChecklistStep } from './fixtures.mjs';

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
// Draft the checklist, open every step on one page, and open the named step.
const wholeList = async (page, step) => {
  await openSectionByName(page, 'Checklist');
  await page.getByRole('button', { name: 'Draft my checklist from the playbook' }).click();
  await openPartMore(page, 'checklist', 'Every step on one page');
  await openChecklistStep(page, step);
  return page.locator('.sheet').last().innerText();
};

test('a restaurant checklist asks the restaurant and drops the house work', async ({ page }) => {
  await boot(page, plan('Coyote Grill'));
  const list = await wholeList(page, 'Reserve the table');
  expect(list).toContain('Give the date, the time and your count.');
  expect(list).not.toMatch(/bag trash|Chill drinks|Hang decor/i);
});

test('a home checklist is not given the restaurant rows', async ({ page }) => {
  await boot(page, plan('Home'));
  const list = await wholeList(page, 'Send invites');
  expect(list).toMatch(/bag trash/i);
  expect(list).not.toMatch(/Reserve the table/);
});
