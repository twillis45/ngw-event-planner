// ─── THE PREVIEW SHOWS WHAT A GUEST SEES (owner, 12/3/2026: "Match what guest sees") ─
// A guest opens the invite from the server, which sends a count of yeses and
// never their names: "3 have said yes". The host's own device and the Your
// invite preview read the plan locally and showed first names ("Jordan, Casey
// + 1 more said yes") and colored-initial faces, so the host previewed a page
// no guest ever sees. Now the local invite shows the guest's line: the count
// only, no names, no faces. Made-up names; nothing is sent.
import { test, expect } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const CODE = 'preview-shows-guest-0001';
const EVENT = {
  id: 'cust-preview-guest', rsvpCode: CODE, name: 'Supper at ours', type: 'Dinner Party',
  date: '2027-03-06', startTime: '19:00', venue: 'The Willow Room', guestEstimate: 10, guestMode: 'list',
  guests: [
    { id: 'g1', name: 'Jordan Lee', rsvp: 'Yes', email: 'jordan@example.com' },
    { id: 'g2', name: 'Casey Morgan', rsvp: 'Yes', email: 'casey@example.com' },
    { id: 'g3', name: 'Avery Chen', rsvp: 'Yes', phone: '555-0142' },
    { id: 'g4', name: 'Sam Ortiz', email: 'sam@example.com' },
  ],
  vendors: [], budget: [], timeline: [],
};

test('the host’s own invite says "3 have said yes": no first names, no faces', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
  }, EVENT);
  await page.goto('?rsvp=' + CODE);
  await expect(page.getByRole('radio', { name: /Yes, I.m in/i }).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(2600);   // past the staged entrance
  const inv = page.locator('.inv2');
  await expect(inv.getByText('3 have said yes', { exact: true })).toBeVisible();
  const text = await inv.innerText();
  for (const first of ['Jordan', 'Casey', 'Avery']) expect(text, first).not.toContain(first);
  expect(text).not.toMatch(/more said yes|\bis in\b|\bare in\b/);
  await expect(inv.locator('.gav')).toHaveCount(0);
});
