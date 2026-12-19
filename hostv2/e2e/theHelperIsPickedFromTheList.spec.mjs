// ─── ADDING A HELPER IS A PICK, NOT A TYPE (owner, 12/18/2026: "when adding helper should be a drop down of the guests and added helpers") ──
// One door writes a helper (the sheet's "Add a helper" form; the part page's row and the board's face button both open that sheet).
// Its Who is a drop down: the guests (not those who said no), the people already helping, then "Someone new", which opens the
// typed name as before. A guest who already has a job is listed with it (a person can have two). A picked guest writes the SAME
// timeline row a typed name writes, owner = the guest's name, because that is the field helperResponsibility matches on; no guest
// record is created and a new name is a plain helper. Made-up people only (@example.com).
import { test, expect } from './fixtures.mjs';
import { bootSpace, openSpaceSheet, stored, PLAN } from './spaceSheetFixture.mjs';

const plan = () => PLAN({
  guestMode: 'list',
  guests: [
    { id: 'g-jordan', name: 'Jordan Avery', email: 'jordan@example.com', rsvp: 'Yes' },
    { id: 'g-sam', name: 'Sam Ortiz', rsvp: 'Yes' },
    { id: 'g-no', name: 'Declan Gone', rsvp: 'No' },
  ],
  timeline: [
    { id: 't-ice', task: 'Pick up the ice', owner: 'Sam Ortiz', week: 'Week of', done: false },
    { id: 't-cups', task: 'Set out the cups', owner: 'Neighbor Ned', week: 'Week of', done: false },
  ],
});

const openForm = async (page) => {
  await bootSpace(page, { vp: { width: 1440, height: 900 }, plan: plan() });
  const sheet = await openSpaceSheet(page);
  await sheet.locator('[data-helper-add]').click();
  return sheet;
};

test('Who is a drop down of the guests and the people already helping, then Someone new', async ({ page }) => {
  const sheet = await openForm(page);
  const who = sheet.getByRole('combobox', { name: 'Who is helping' });
  await expect(who).toBeVisible();
  const opts = await who.locator('option').allTextContents();
  expect(opts.some((o) => o.trim() === 'Jordan Avery')).toBe(true);
  expect(opts.some((o) => /^Sam Ortiz\b.*Pick up the ice/.test(o.trim())), 'a guest with a job is shown with it').toBe(true);
  expect(opts.some((o) => /^Neighbor Ned\b.*Set out the cups/.test(o.trim())), 'a helper who is not a guest is listed').toBe(true);
  expect(opts.some((o) => /Declan Gone/.test(o)), 'a guest who said no is not offered').toBe(false);
  expect(opts[opts.length - 1].trim()).toBe('Someone new');
  expect(opts.filter((o) => /Sam Ortiz/.test(o)).length, 'a person is listed once').toBe(1);
});

test('a picked guest writes the row the helper matcher reads, and no guest is created', async ({ page }) => {
  const sheet = await openForm(page);
  await sheet.getByRole('combobox', { name: 'Who is helping' }).selectOption({ label: 'Jordan Avery' });
  await sheet.getByLabel('What this helper is covering').fill('Runs the welcome table');
  await sheet.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(async () => ((await stored(page)).timeline || []).some((t) => t.owner === 'Jordan Avery' && t.task === 'Runs the welcome table')).toBe(true);
  const ev = await stored(page);
  expect(ev.guests.length, 'no guest record is created').toBe(3);
  await expect(sheet.locator('[data-wait-row="helper"]').filter({ hasText: 'Jordan Avery' }).first()).toContainText('Runs the welcome table');
});

test('a person with a job can be given a second one', async ({ page }) => {
  const sheet = await openForm(page);
  const label = (await sheet.getByRole('combobox', { name: 'Who is helping' }).locator('option').allTextContents()).find((o) => /^Sam Ortiz/.test(o.trim()));
  await sheet.getByRole('combobox', { name: 'Who is helping' }).selectOption({ label });
  await sheet.getByLabel('What this helper is covering').fill('Brings the chairs');
  await sheet.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(async () => ((await stored(page)).timeline || []).filter((t) => t.owner === 'Sam Ortiz').length).toBe(2);
});

test('Someone new opens the typed name, and the row stays a plain helper', async ({ page }) => {
  const sheet = await openForm(page);
  await sheet.getByRole('combobox', { name: 'Who is helping' }).selectOption({ label: 'Someone new' });
  const typed = sheet.getByLabel('Helper name');
  await expect(typed).toBeVisible();
  await expect(typed).toBeFocused();
  await typed.fill('Aunt Rose');
  await sheet.getByLabel('What this helper is covering').fill('Runs the welcome table');
  await sheet.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(async () => ((await stored(page)).timeline || []).some((t) => t.owner === 'Aunt Rose')).toBe(true);
  expect((await stored(page)).guests.length).toBe(3);
});

test('nothing picked keeps today’s message, and the drop down is keyboard-operable', async ({ page }) => {
  const sheet = await openForm(page);
  await sheet.getByLabel('What this helper is covering').fill('Pours the coffee');
  await sheet.getByRole('button', { name: 'Add this helper' }).click();
  await expect(page.getByText('Give them a name first.').first()).toBeVisible();
  const who = sheet.getByRole('combobox', { name: 'Who is helping' });
  await who.focus();
  await expect(who).toBeFocused();
  await who.press('ArrowDown');
  await expect(who).not.toHaveValue('');
});
