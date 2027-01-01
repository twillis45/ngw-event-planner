// A table taken away gives its guests their seat back (audit G8, 12/29/2026). Since Gear replaced the Space sheet (12/28/2026) the
// stepper is on Who sits where, one tap from Gear. The guest here sat down and then moved to Maybe. Made-up plan.
import { test, expect } from './fixtures.mjs';
import { bootSpace, openGear, stored, PLAN } from './spaceSheetFixture.mjs';

test('one fewer table unseats whoever sat at it', async ({ page }) => {
  await bootSpace(page, { plan: PLAN({ guestMode: 'list', tables: 3, guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Maybe', table: 3 }, { id: 'g2', name: 'Dee Park', rsvp: 'Maybe', table: 1 }] }) });
  const gear = await openGear(page);
  await gear.locator('[data-gear-tables] button').click();
  await page.getByRole('button', { name: 'One table fewer' }).first().click();
  await expect.poll(async () => (await stored(page)).tables).toBe(2);
  expect((await stored(page)).guests.map((g) => g.table)).toEqual([null, 1]);
});
