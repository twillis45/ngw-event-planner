// ─── ADDING A HELPER IS A PICK, NOT A TYPE (owner, 12/18/2026: "when adding helper should be a drop down of the guests and added helpers") ──
// One door writes a helper (the sheet's "Add a helper" form; the part page's row and the board's face button both open that sheet).
// Its Who is a drop down: the guests (not those who said no), the people already helping, then "Someone new", which opens the
// typed name as before. A guest who already has a job is listed with it (a person can have two). A picked guest writes the SAME
// timeline row a typed name writes, owner = the guest's name, because that is the field helperResponsibility matches on; no guest
// record is created and a new name is a plain helper. Made-up people only (@example.com).
import { test, expect } from './fixtures.mjs';
import { bootSpace, openSpaceSheet, stored, PLAN } from './spaceSheetFixture.mjs';
import { boot as bootSynced, PLAN as SYNC_PLAN } from './helperSheetFixture.mjs';
import { openSectionByName, openPartMore, sheetSettled } from './fixtures.mjs';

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

// ─── two guests with one name are two people; the pick is by id and survives save, reload and the account sync ──────────────────
const twins = () => PLAN({
  guestMode: 'list',
  guests: [{ id: 'g-sam1', name: 'Sam Ortiz', rsvp: 'Yes' }, { id: 'g-sam2', name: 'Sam Ortiz', rsvp: 'Yes' }, { id: 'g-pri', name: 'Priya Nair', rsvp: 'Yes' }],
});
const openTwins = async (page) => {
  await bootSpace(page, { vp: { width: 1440, height: 900 }, plan: twins() });
  const sheet = await openSpaceSheet(page);
  await sheet.locator('[data-helper-add]').click();
  return sheet;
};

test('two guests with one name are two options, and the second one is the one linked', async ({ page }) => {
  const sheet = await openTwins(page);
  const who = sheet.getByRole('combobox', { name: 'Who is helping' });
  const opts = (await who.locator('option').allTextContents()).map((o) => o.trim());
  expect(opts.filter((o) => /^Sam Ortiz/.test(o))).toEqual(['Sam Ortiz', 'Sam Ortiz (2)']);
  await who.selectOption({ label: 'Sam Ortiz (2)' });
  await sheet.getByLabel('What this helper is covering').fill('Brings the chairs');
  await sheet.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(async () => ((await stored(page)).timeline || []).some((t) => t.task === 'Brings the chairs')).toBe(true);
  const row = ((await stored(page)).timeline || []).find((t) => t.task === 'Brings the chairs');
  expect(row.guestId).toBe('g-sam2');
  expect(row.owner).toBe('Sam Ortiz');
  // saved, then reloaded: the id is still on the row
  await page.reload(); await page.waitForTimeout(800);
  expect(((await stored(page)).timeline || []).find((t) => t.task === 'Brings the chairs').guestId).toBe('g-sam2');
});

test('Someone new carries no guest id', async ({ page }) => {
  const sheet = await openTwins(page);
  await sheet.getByRole('combobox', { name: 'Who is helping' }).selectOption({ label: 'Someone new' });
  await sheet.getByLabel('Helper name').fill('Aunt Rose');
  await sheet.getByLabel('What this helper is covering').fill('Pours the coffee');
  await sheet.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(async () => ((await stored(page)).timeline || []).some((t) => t.owner === 'Aunt Rose')).toBe(true);
  expect('guestId' in ((await stored(page)).timeline.find((t) => t.owner === 'Aunt Rose'))).toBe(false);
});

test('the guest id reaches the account: the synced plan carries it on the row', async ({ page }) => {
  const sent = [];
  page.on('request', (r) => { if (/\/rest\/v1\/events/.test(r.url()) && r.method() !== 'GET') sent.push(r.postData() || ''); });
  await bootSynced(page, { plan: { ...SYNC_PLAN, guests: [...SYNC_PLAN.guests, { id: 'g-jordan2', name: 'Jordan Avery', rsvp: 'Yes' }] }, neu: true });
  await openSectionByName(page, 'Space, seats');
  await page.waitForTimeout(600);
  if (await page.locator('[data-bx-bring]').count()) await page.locator('[data-bx-bring]').first().click();
  else await openPartMore(page, 'space', 'Everything on one page');
  await page.locator('.sheet').last().waitFor({ state: 'visible', timeout: 8000 });
  await sheetSettled(page);
  const sheet = page.locator('.sheet').last();
  await sheet.locator('[data-helper-add]').click();
  await sheet.getByRole('combobox', { name: 'Who is helping' }).selectOption({ label: 'Jordan Avery (2)' });
  await sheet.getByLabel('What this helper is covering').fill('Carries the cooler');
  await sheet.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(() => sent.some((b) => b.includes('Carries the cooler') && b.includes('g-jordan2')), { timeout: 15000 }).toBe(true);
});
