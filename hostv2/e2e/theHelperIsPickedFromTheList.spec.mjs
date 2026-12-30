// ─── ADDING A HELPER IS A PICK, NOT A TYPE (owner, 12/18/2026: "when adding helper should be a drop down of the guests and added helpers") ──
// UPDATED 12/28/2026 (owner approved): the form is the Helpers screen's "Give someone a job"; the job is picked there, and a typed one
// is "Something else…". The last option reads "Someone new…" and the typed field is "Who: helper name".
// One door writes a helper.
// Its Who is a drop down: the guests (not those who said no), the people already helping, then "Someone new", which opens the
// typed name as before. A guest who already has a job is listed with it (a person can have two). A picked guest writes the SAME
// timeline row a typed name writes, owner = the guest's name, because that is the field helperResponsibility matches on; no guest
// record is created and a new name is a plain helper. Made-up people only (@example.com).
import { test, expect } from './fixtures.mjs';
import { bootSpace, openHelpers, stored, PLAN } from './spaceSheetFixture.mjs';
import { boot as bootSynced, PLAN as SYNC_PLAN } from './helperSheetFixture.mjs';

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

// "Give someone a job", with "Something else…" picked so the job is typed. Returns the form.
const formUp = async (page) => {
  await page.locator('[data-hp-add]').click();
  const form = page.locator('[data-helper-form]');
  await form.locator('[data-hp-jobpick]').selectOption('else');
  return form;
};
const typeJob = (form, job) => form.getByLabel('The job, in your words').fill(job);
const openForm = async (page) => {
  await bootSpace(page, { vp: { width: 1440, height: 900 }, plan: plan() });
  await openHelpers(page);
  return formUp(page);
};

test('Who is a drop down of the guests and the people already helping, then Someone new', async ({ page }) => {
  const form = await openForm(page);
  const who = form.getByRole('combobox', { name: 'Who is helping' });
  await expect(who).toBeVisible();
  const opts = await who.locator('option').allTextContents();
  expect(opts.some((o) => o.trim() === 'Jordan Avery')).toBe(true);
  expect(opts.some((o) => /^Sam Ortiz\b.*Pick up the ice/.test(o.trim())), 'a guest with a job is shown with it').toBe(true);
  expect(opts.some((o) => /^Neighbor Ned\b.*Set out the cups/.test(o.trim())), 'a helper who is not a guest is listed').toBe(true);
  expect(opts.some((o) => /Declan Gone/.test(o)), 'a guest who said no is not offered').toBe(false);
  expect(opts[opts.length - 1].trim()).toBe('Someone new…');
  expect(opts.filter((o) => /Sam Ortiz/.test(o)).length, 'a person is listed once').toBe(1);
});

test('a picked guest writes the row the helper matcher reads, and no guest is created', async ({ page }) => {
  const form = await openForm(page);
  await form.getByRole('combobox', { name: 'Who is helping' }).selectOption({ label: 'Jordan Avery' });
  await typeJob(form, 'Runs the welcome table');
  await form.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(async () => ((await stored(page)).timeline || []).some((t) => t.owner === 'Jordan Avery' && t.task === 'Runs the welcome table')).toBe(true);
  const ev = await stored(page);
  expect(ev.guests.length, 'no guest record is created').toBe(3);
  await expect(page.locator('[data-hp-list="waiting"] [data-hp-person]').filter({ hasText: 'Jordan Avery' }).first()).toContainText('Runs the welcome table');
});

test('a person with a job can be given a second one', async ({ page }) => {
  const form = await openForm(page);
  const label = (await form.getByRole('combobox', { name: 'Who is helping' }).locator('option').allTextContents()).find((o) => /^Sam Ortiz/.test(o.trim()));
  await form.getByRole('combobox', { name: 'Who is helping' }).selectOption({ label });
  await typeJob(form, 'Brings the chairs');
  await form.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(async () => ((await stored(page)).timeline || []).filter((t) => t.owner === 'Sam Ortiz').length).toBe(2);
});

test('Someone new opens the typed name, and the row stays a plain helper', async ({ page }) => {
  const form = await openForm(page);
  await form.getByRole('combobox', { name: 'Who is helping' }).selectOption({ label: 'Someone new…' });
  const typed = form.getByLabel('Who: helper name');
  await expect(typed).toBeVisible();
  await expect(typed).toBeFocused();
  await typed.fill('Aunt Rose');
  await typeJob(form, 'Runs the welcome table');
  await form.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(async () => ((await stored(page)).timeline || []).some((t) => t.owner === 'Aunt Rose')).toBe(true);
  expect((await stored(page)).guests.length).toBe(3);
});

test('nothing picked keeps today’s message, and the drop down is keyboard-operable', async ({ page }) => {
  const form = await openForm(page);
  await typeJob(form, 'Pours the coffee');
  await form.getByRole('button', { name: 'Add this helper' }).click();
  await expect(page.getByText('Give them a name first.').first()).toBeVisible();
  const who = form.getByRole('combobox', { name: 'Who is helping' });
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
  await openHelpers(page);
  return formUp(page);
};

test('two guests with one name are two options, and the second one is the one linked', async ({ page }) => {
  const form = await openTwins(page);
  const who = form.getByRole('combobox', { name: 'Who is helping' });
  const opts = (await who.locator('option').allTextContents()).map((o) => o.trim());
  expect(opts.filter((o) => /^Sam Ortiz/.test(o))).toEqual(['Sam Ortiz', 'Sam Ortiz (2)']);
  await who.selectOption({ label: 'Sam Ortiz (2)' });
  await typeJob(form, 'Brings the chairs');
  await form.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(async () => ((await stored(page)).timeline || []).some((t) => t.task === 'Brings the chairs')).toBe(true);
  const row = ((await stored(page)).timeline || []).find((t) => t.task === 'Brings the chairs');
  expect(row.guestId).toBe('g-sam2');
  expect(row.owner).toBe('Sam Ortiz');
  // saved, then reloaded: the id is still on the row
  await page.reload(); await page.waitForTimeout(800);
  expect(((await stored(page)).timeline || []).find((t) => t.task === 'Brings the chairs').guestId).toBe('g-sam2');
});

test('Someone new carries no guest id', async ({ page }) => {
  const form = await openTwins(page);
  await form.getByRole('combobox', { name: 'Who is helping' }).selectOption({ label: 'Someone new…' });
  await form.getByLabel('Who: helper name').fill('Aunt Rose');
  await typeJob(form, 'Pours the coffee');
  await form.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(async () => ((await stored(page)).timeline || []).some((t) => t.owner === 'Aunt Rose')).toBe(true);
  expect('guestId' in ((await stored(page)).timeline.find((t) => t.owner === 'Aunt Rose'))).toBe(false);
});

test('the guest id reaches the account: the synced plan carries it on the row', async ({ page }) => {
  const sent = [];
  page.on('request', (r) => { if (/\/rest\/v1\/events/.test(r.url()) && r.method() !== 'GET') sent.push(r.postData() || ''); });
  await bootSynced(page, { plan: { ...SYNC_PLAN, guests: [...SYNC_PLAN.guests, { id: 'g-jordan2', name: 'Jordan Avery', rsvp: 'Yes' }] }, neu: true });
  await openHelpers(page);
  const form = await formUp(page);
  await form.getByRole('combobox', { name: 'Who is helping' }).selectOption({ label: 'Jordan Avery (2)' });
  await typeJob(form, 'Carries the cooler');
  await form.getByRole('button', { name: 'Add this helper' }).click();
  await expect.poll(() => sent.some((b) => b.includes('Carries the cooler') && b.includes('g-jordan2')), { timeout: 15000 }).toBe(true);
});
