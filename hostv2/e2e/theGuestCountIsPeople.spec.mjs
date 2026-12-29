// ─── THE RECAP COUNTS PEOPLE, NOT REPLIES (known fault ENG-F3) ──────────────
// A reply is one row and can be five people. "N of us were there" and "You + N
// others going" name people, so they read the server's goingPeople (on the
// host's own device, the plan's list through guestTally). "N have said yes"
// still counts replies. A server that sends no goingPeople gets no number: a
// count of replies is never shown as people.
// The API is mocked; made-up names; nothing real is sent.
import { test, expect } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const CODE = 'the-guest-count-is-people-01';
const EVENT = {
  id: 'ev-people', name: 'Supper at ours', type: 'Dinner Party',
  date: '2027-03-06', startTime: '19:00', venue: 'The Willow Room', rsvpCode: CODE,
  goingCount: 2, goingPeople: 7,
};
const PAST = { ...EVENT, date: '2026-10-03' };

const open = async (page, event, mine) => {
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, event } }));
  await page.route(`${API}/api/public/rsvp/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, submitted_at: '2026-12-03T12:00:00Z' } }));
  if (mine) {
    await page.route(`${API}/api/public/rsvp/${CODE}/mine`, (r) => r.fulfill({ status: 200, json: { ok: true, reply: mine } }));
    await page.addInitScript((tag) => localStorage.setItem('ngw-rsvp-idemp-' + tag, '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), event.id + ':' + CODE);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('?rsvp=' + CODE);
  await expect(page.locator('section.inv2')).toBeVisible();
};

test('the recap counts the people who were there', async ({ page }) => {
  await open(page, PAST);
  await expect(page.getByText('7 of us were there — thank you for celebrating.')).toBeVisible();
});

test('a server that sends no people count gets no number', async ({ page }) => {
  const { goingPeople, ...old } = PAST;
  await open(page, old);
  await expect(page.getByText('Thank you for celebrating.')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('of us');
});

test('before her reply the line counts replies; after it, the others are people', async ({ page }) => {
  await open(page, EVENT);
  await expect(page.getByText('2 have said yes')).toBeVisible();
  await page.waitForTimeout(2600);   // past the staged entrance
  await page.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
  await page.getByRole('textbox', { name: 'Your name' }).fill('Casey Morgan');
  await page.getByRole('button', { name: /^Send my reply$/ }).click();
  await expect(page.getByText('You + 7 others going')).toBeVisible();
});

test('a reply she already sent is taken out with her whole party', async ({ page }) => {
  await open(page, EVENT, { guest_name: 'Casey Morgan', rsvp: 'Yes', plus_one: 'Pat', kids: 2 });
  await expect(page.getByText('You + 3 others going')).toBeVisible();
});

test('her own party comes out as the capped number the server added', async ({ page }) => {
  await open(page, { ...EVENT, goingPeople: 23 }, { guest_name: 'Casey Morgan', rsvp: 'Yes', plus_one: '703-555-0142', kids: 500 });
  await expect(page.getByText('You + 3 others going')).toBeVisible();
});

test('on the host’s own device the recap counts the list’s people', async ({ page }) => {
  const local = {
    ...PAST, id: 'custom', rsvpCode: CODE, custom: true,
    guests: [
      { id: 'g1', name: 'Dana Reed', rsvp: 'Yes', plusOne: '+2', kids: 2 },
      { id: 'g2', name: 'Lee Park', rsvp: 'Yes' },
      { id: 'g3', name: 'Ray Cole', rsvp: 'No', kids: 3 },
    ],
  };
  await page.addInitScript((e) => localStorage.setItem('ngw-hostv2-custom-event', JSON.stringify(e)), local);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('?rsvp=' + CODE);
  await expect(page.getByText('6 of us were there — thank you for celebrating.')).toBeVisible();
});
