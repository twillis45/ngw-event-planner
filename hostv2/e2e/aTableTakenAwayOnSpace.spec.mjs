// A table taken away on the Space sheet gives its guests their seat back (audit G8, 12/29/2026). The sheet keeps its own
// stepper only while nobody is confirmed, so the guest here sat down and then moved to Maybe. Made-up plan.
import { test, expect } from './fixtures.mjs';
import { bootSpace, openSpaceSheet, stored, PLAN } from './spaceSheetFixture.mjs';

test('one fewer table unseats whoever sat at it', async ({ page }) => {
  await bootSpace(page, { plan: PLAN({ guestMode: 'list', tables: 3, guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Maybe', table: 3 }, { id: 'g2', name: 'Dee Park', rsvp: 'Maybe', table: 1 }] }) });
  const sheet = await openSpaceSheet(page);
  await sheet.getByRole('button', { name: 'One fewer table' }).click();
  await expect.poll(async () => (await stored(page)).tables).toBe(2);
  expect((await stored(page)).guests.map((g) => g.table)).toEqual([null, 1]);
});
