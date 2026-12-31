import { test, expect, settled, dateIn, openSectionByName, openWhatsCounted, goToStage, openPartMore } from './fixtures.mjs';

// THE OLD GUESTS SHEET (G2c-2c, 11/28/2026): this spec drives the old Guests
// sheet. The shared kit is now the default Guests door (its own specs cover the
// same features); ?guests=old keeps the old sheet for one release, and this
// spec with it, until the old sheet retires.
test.use({ guestsOld: true });

const base = (over = {}) => ({ id: 'c5-event', type: 'Birthday', name: 'Core journeys', date: dateIn(80), guestMode: 'count', guestCount: 40, guestCountSource: 'host', totalBudget: 5000, venue: 'Community Hall', venueKind: 'venue', venueCity: 'Baltimore', venueState: 'MD', startTime: '17:00', startTimeSource: 'derived', startTimeBasis: 'rule-of-thumb', guests: [], vendors: [], budget: [], timeline: [], ...over });
const boot = async (page, ev) => {
  await page.addInitScript((e) => {
    if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0]);
// On a wide screen a tapped row may open a side pane first (its button opens the
// editor) or go straight to the editor. Wait for whichever appears, instead of
// deciding from the rail at the instant of the tap: WebKit desktop went straight
// to the editor and the old check waited 30 s for a pane that never came
// (#185 CI, 11/19/2026).
const throughPane = async (page, target) => {
  const cta = page.locator('.cpane-cta');
  await cta.or(target).first().waitFor({ state: 'visible' });
  if (await cta.isVisible()) await cta.click();
};

// "Then, in order", the row she sees. On the new shell (the default since
// 12/1/2026) it is the list pane beside Next step's question where the sidebar
// is up, and on Your plan on a phone or an upright iPad (Next step shows the
// question alone): step there when no row is on this screen.
const thenRow = async (page, rx) => {
  const row = () => page.locator('.then-fold .ef-row:visible').filter({ hasText: rx }).first();
  if (!(await row().count()) && (await page.locator('[data-shell-tabs], [data-shell-place]').count())) {
    await goToStage(page, 'Your plan');
    await settled(page);
  }
  return row();
};

test('a Then start-time row opens a real time editor', async ({ page }, testInfo) => {
  await boot(page, base());
  const row = await thenRow(page, /start time/i);
  await expect(row).toBeVisible();
  await row.click();
  await throughPane(page, page.getByRole('dialog', { name: 'Date & time' }));
  await expect(page.getByRole('dialog', { name: 'Date & time' })).toBeVisible();
  // The full sheet has the start field and the optional end field (owner 12/29/2026, "Approve the gap fixes").
  const sheet = page.getByRole('dialog', { name: 'Date & time' });
  await expect(sheet.locator('input[type="time"][aria-label="What time guests arrive"]')).toBeVisible();
  await expect(sheet.locator('input[type="time"]')).toHaveCount(2);
  await expect(sheet.getByLabel('When it ends')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('then-date-editor.png'), fullPage: true });
});

test('a Then accessibility question focuses its own answer and persists the answer', async ({ page }, testInfo) => {
  await boot(page, base({ accessNeeds: [{ kind: 'step-free', phrase: 'she uses a walker', source: 'host-said' }] }));
  const row = await thenRow(page, /step-free/i);
  await expect(row).toBeVisible();
  await row.click();
  const answer = page.locator('#place-question-venue-step-free');
  await throughPane(page, answer.getByRole('button', { name: 'Yes', exact: true }));
  await expect(answer.getByRole('button', { name: 'Yes', exact: true })).toBeFocused();
  await expect(answer.getByRole('button', { name: 'Yes', exact: true })).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath('then-place-answer.png'), fullPage: true });
  await answer.getByRole('button', { name: 'Yes', exact: true }).click();
  expect((await saved(page)).venueStepFree).toBe(true);
});

test('one Yes produces one confirmed, while the planning headcount remains 40', async ({ page }) => {
  await boot(page, base({ guests: [{ id: 'carol', name: 'Aunt Carol', rsvp: '' }] }));
  await openSectionByName(page, 'Guests');
  await page.locator('.grow > button[aria-expanded]').first().click();
  await page.getByRole('radio', { name: 'Yes', exact: true }).click();
  // The toast and the screen-reader live region (#neu-ax-live, 1a6d40a81, 12/12/2026) both carry the
  // sentence, so the sentence alone matches twice (and on the desktop the part page prints it too, not as a toast). The line the host sees is the one that is not the live region.
  await expect(page.getByText(/Aunt Carol → Yes — 1 confirmed/).and(page.locator(':not(.neu-ax-live)'))).toBeVisible();
  expect((await saved(page)).guestCount).toBe(40);
});

test('the phone directory can change an already-set venue using the existing editor', async ({ page }) => {
  await boot(page, base());
  await openSectionByName(page, 'Venue');
  // Venue is a part page (the default since 12/1/2026); the existing editor is
  // its ⋯ "Change the place" (no-op on ?parts=old).
  await openPartMore(page, 'venue', 'Change the place');
  const sheet = page.getByRole('dialog', { name: 'Venue', exact: true });
  await sheet.locator('input[data-venue-field]').fill('New Community Center');
  await sheet.getByRole('button', { name: 'Save', exact: true }).first().click();
  expect((await saved(page)).venue).toBe('New Community Center');
});

test('the horizon does not tell a destination host to wait past a real lodging deadline', async ({ page }, testInfo) => {
  const deadline = dateIn(10);
  await boot(page, base({ date: dateIn(240), isDestination: true, guestMode: 'roster', guests: [{ id: 'carol', name: 'Aunt Carol', rsvp: 'Yes', travel: { lodging: { status: 'not_started' } } }], lodging: { hotelName: 'Group Hotel', deadline } }));
  const text = await page.locator('body').innerText();
  expect(text).not.toMatch(/the rest can wait till/i);
  const label = new Date(deadline + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  // On a phone the progress is one line since owner ruling 3 (11/23/2026); the
  // dated-work line sits behind its door, What's counted.
  if (await page.locator('[data-pp-prog]').count()) await openWhatsCounted(page);
  // On the new shell beside the sidebar (the default since 12/1/2026) the line
  // she reads is the list pane's progress line; the board's own copy above the
  // question is hidden there. The one on screen must say it.
  await expect(page.getByText(new RegExp('next dated work: ' + label, 'i')).filter({ visible: true }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('plan-horizon.png'), fullPage: true });
});
