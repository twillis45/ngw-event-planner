// ─── THE END TIME, WHERE PEOPLE READ IT (owner-approved wording 1/1/2027, audit batch 4) ───
// Shown only when she gave one: the guest invite, the helper page, the family page, The Day beside "doors", and
// Date & time, where she can also take it off (with Undo).
import { test, expect, settled } from './fixtures.mjs';
import { bootMorning, EV as MORNING } from './theMorningFixture.mjs';

const API = 'https://e2e-mock.invalid';
const EV = {
  id: 'cust-end', name: 'Maya’s birthday', type: 'Birthday', createdAt: '2026-11-01', date: '2027-06-12',
  startTime: '15:00', startTimeSource: 'host', endTime: '19:00', venue: 'Cheesman Park', guestMode: 'count',
  guestCount: 20, totalBudget: 900, guests: [], vendors: [], budget: [], timeline: [],
};
const seed = (page, ev = EV) => page.addInitScript((e) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, ev);
const phone = (page) => page.setViewportSize({ width: 390, height: 844 });

test('the guest invite reads start to end', async ({ page }) => {
  await phone(page); await seed(page);
  await page.goto('?invite-preview=cust-end');
  await expect(page.locator('[data-invite-time]').first()).toContainText('3:00 PM to 7:00 PM');
});

test('the helper page reads start to end', async ({ page }) => {
  await phone(page);
  await page.route(`${API}/api/public/helper/h-end`, (r) => r.fulfill({ status: 200, json: { ok: true, helper: {
    helperName: 'Jordan Avery', hostName: 'Casey Morgan', eventName: EV.name, eventDate: EV.date, startTime: '15:00',
    endTime: '19:00', venue: EV.venue, jobs: [{ kind: 'task', label: 'Bring folding chairs' }], answer: null } } }));
  await page.goto('?helper=h-end');
  await expect(page.locator('[data-surface="helper-link-v2"]')).toContainText('Saturday, June 12 · 3:00 PM to 7:00 PM');
});

test('the family page reads start to end', async ({ page }) => {
  await phone(page);
  const code = 'fam-' + 'e'.repeat(28);
  await page.route(`${API}/api/public/family/${code}`, (r) => r.fulfill({ status: 200, json: { ok: true, plan: {
    name: EV.name, type: EV.type, date: EV.date, startTime: '15:00', endTime: '19:00', venue: EV.venue } } }));
  await page.goto('?family=' + code);
  await expect(page.locator('[data-family="when"]')).toHaveText('Saturday, June 12 · 3:00 PM to 7:00 PM');
});

test('The Day says when it ends beside doors', async ({ page }) => {
  await bootMorning(page, { width: 390, height: 844 }, { event: { ...MORNING, endTime: '19:00' } });
  await page.locator('[data-shell-tabs] button', { hasText: 'The Day' }).click();
  await expect(page.locator('[data-neu-morning]')).toContainText('doors 3:00 PM');
  await expect(page.locator('[data-neu-morning]')).toContainText('ends 7:00 PM');
});

// Date & time once it is done is a row on Your plan with no section id, so it is found by its words.
const openDate = async (page) => {
  await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  await page.locator('[data-your-plan] button', { hasText: 'Date & time' }).first().click();
  await settled(page);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].endTime);
const SUB = 'Your invite and the details you send vendors name it';

test('Date & time names where it shows, and takes it off with Undo', async ({ page }) => {
  await phone(page); await seed(page);
  await page.goto('?elegant=1'); await settled(page);
  await openDate(page);
  await expect(page.getByText(SUB).first()).toBeVisible();
  await page.getByRole('button', { name: 'Remove the end time' }).click();
  await expect(page.getByText('End time removed.').first()).toBeVisible();
  await expect.poll(() => stored(page)).toBeFalsy();
  await expect(page.getByRole('button', { name: 'Remove the end time' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => stored(page)).toBe('19:00');
});

test('the depth look: the row says where it shows, and its sheet takes it off', async ({ page }) => {
  await phone(page); await seed(page);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  // The depth look opens on "one thing first"; Escape closes it, as a host would.
  await expect(page.locator('[data-neu-calm]:visible, [data-shell-tabs]:visible').first()).toBeVisible();
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await expect(page.locator('[data-neu-calm]')).toHaveCount(0); }
  await openDate(page);
  await expect(page.getByText(SUB).first()).toBeVisible();
  await page.getByText('Ends at 7 PM').first().click();
  await page.getByRole('button', { name: 'Remove the end time' }).click();
  await expect.poll(() => stored(page)).toBeFalsy();
  await expect(page.getByText('End time removed.').first()).toBeVisible();
});
