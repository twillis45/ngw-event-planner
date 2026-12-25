// A BACKUP PLACE NAME DOES NOT CRASH THE STAY FORM (12/25/2026). Typing a backup name with its note empty threw
// "li is not defined". The form's door here is the bookmarklet's hand-off (#lodging=…). Made-up plan and listing;
// the geocoder is mocked. Its own viewport, 390x844.
import { test, expect, quietDateIn, settled } from './fixtures.mjs';

const TRIP = { id: 'e2e-stay-form', name: 'Test Trip', type: 'Group Trip', isDestination: true, venueCity: 'Nashville', venueState: 'TN',
  date: quietDateIn(90), guestMode: 'count', guestEstimate: 8, guestCount: 8, guestCountSource: 'host', totalBudget: 4800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const HANDED = encodeURIComponent(JSON.stringify([{ url: 'https://www.airbnb.com/rooms/1234567', lines: ['Made-up Lake House', 'Sleeps 10', '$2,180 total'] }]));

test('a backup place name with an empty note does not crash the stay form', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('https://nominatim.openstreetmap.org/**', (route) => route.fulfill({ status: 200, json: [] }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-welcomed', '1');
  }, TRIP);
  await page.goto('?elegant=1#lodging=' + HANDED);
  await settled(page);

  const backup = page.getByRole('textbox', { name: 'Backup place 1' });
  await expect(backup).toBeVisible();
  await backup.pressSequentially('Made-up Inn');
  await expect(backup, 'the form is still there after a backup name').toHaveValue('Made-up Inn');
  await expect(page.getByRole('textbox', { name: 'Note about backup 1' })).toHaveValue('');
  expect(errors, 'no page error').toEqual([]);
});
