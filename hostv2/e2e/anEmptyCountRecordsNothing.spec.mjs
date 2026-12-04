// ─── AN EMPTY COUNT RECORDS NOTHING (orchestrator, 12/2/2026) ─────────────────
// After's "How many came?" read the field with Number(value), and Number('') is
// 0, so "Record it" on an empty field recorded that nobody came: the turnout
// read as recorded and the next plan sized its food and chairs from 0. An empty
// field is left unset and the host is asked to "Add a count". A real number
// still records. One guard (AfterPage.jsx recordTurnout) serves both buttons:
// the stage's own "Record it" and, behind ?parts=new, the path's lit bottom
// button. Made-up plan only (@example.com, 555 numbers).
import { test, expect, settled, dateIn } from './fixtures.mjs';

const PAST = {
  id: 'e2e-after-empty-count', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01',
  date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host',
  guests: [
    { id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '555-0101' },
    { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' },
    { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' },
  ],
  vendors: [], budget: [], timeline: [],
};

// The stage's own "Record it" is the old path's: the flip makes the path the
// default (#417), so the two no-flag tests name ?parts=old; the path's lit
// button is covered by the two "on the path" tests below.
const boot = async (page, ev = PAST, query = '?elegant=1&parts=old') => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(query);
  await settled(page);
};
const reconciled = (page) => page.evaluate((id) => {
  try { const p = JSON.parse(localStorage.getItem('ngw-profile') || '{}'); return !!(p.hostIntelligence && p.hostIntelligence.reconciled && p.hostIntelligence.reconciled[id]); } catch { return false; }
}, PAST.id);

test('"Record it" with the count left empty records nothing and asks for a count', async ({ page }) => {
  await boot(page);
  const field = page.locator('#v2-actual-attendance');
  await expect(field).toBeVisible({ timeout: 15_000 });
  await expect(field).toHaveValue('');
  await page.getByRole('button', { name: 'Record it', exact: true }).click();
  await expect(page.locator('.toast').first()).toContainText('Add a count');
  await page.waitForTimeout(400);
  expect(await reconciled(page)).toBe(false);
  await expect(page.getByText('Turnout recorded')).toHaveCount(0);
  await expect(field).toBeVisible();
});

test('a real count still records', async ({ page }) => {
  await boot(page);
  const field = page.locator('#v2-actual-attendance');
  await expect(field).toBeVisible({ timeout: 15_000 });
  await field.fill('2');
  await page.getByRole('button', { name: 'Record it', exact: true }).click();
  await expect.poll(() => reconciled(page)).toBe(true);
  await expect(page.getByText(/Turnout recorded/)).toBeVisible();
});

// Behind ?parts=new: with every yes thanked and the recap published, the lit
// step is How many came, and the bottom button is "Record it".
const READY = {
  ...PAST,
  guests: PAST.guests.map((g) => (g.rsvp === 'Yes' ? { ...g, thankYouSent: true } : g)),
  recapNote: 'What a night. Thank you all.',
};
const bottom = (page) => page.locator('[data-after-page] [data-part-action]');

test('on the path, the lit "Record it" with the count left empty records nothing', async ({ page }) => {
  await boot(page, READY, '?elegant=1&parts=new');
  await expect(bottom(page)).toHaveText('Record it', { timeout: 15_000 });
  await expect(page.locator('#v2-actual-attendance')).toHaveValue('');
  await bottom(page).click();
  await expect(page.locator('.toast').first()).toContainText('Add a count');
  await page.waitForTimeout(400);
  expect(await reconciled(page)).toBe(false);
  await expect(bottom(page)).toHaveText('Record it');
});

test('on the path, a real count from the lit button records', async ({ page }) => {
  await boot(page, READY, '?elegant=1&parts=new');
  await expect(bottom(page)).toHaveText('Record it', { timeout: 15_000 });
  // The page settles once after load on wide layouts; fill until the count holds.
  const field = page.locator('#v2-actual-attendance');
  await expect(async () => {
    await field.fill('2');
    await page.waitForTimeout(250);
    await expect(field).toHaveValue('2', { timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await bottom(page).click();
  await expect.poll(() => reconciled(page)).toBe(true);
});
