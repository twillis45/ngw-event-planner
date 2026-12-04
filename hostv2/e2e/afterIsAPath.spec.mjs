// ─── AFTER IS A PATH (Wave 3, frozen spec 12/1/2026, §4b; behind ?parts=new) ──
// After reads the way the plan parts do: one headline and one sentence, the
// money as rows (a row group, not a step: Q3), the page's own blocks, then the
// path folded to "Start to finish", and one bottom button for the lit step.
// The steps run thank-yous, the recap, how many came, then the lesson, and the
// lesson is never lit while another step is open (Q4). Without the flag After
// is the stage it was. Made-up plans only (@example.com, 555 numbers); "Mark
// thanked" is a record and nothing is sent.
import { test, expect, settled, goToStage, dateIn } from './fixtures.mjs';

const plan = (over) => ({
  id: 'e2e-after-path', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01',
  date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', totalBudget: 1200,
  guests: [
    { id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '555-0101' },
    { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' },
    { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' },
  ],
  vendors: [], budget: [{ id: 'b1', category: 'Food', amount: 300, paid: true }], timeline: [],
  ...(over || {}),
});

const boot = async (page, ev, flag = true) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  // The flip makes new the default (#417), so "without the flag" names the old path.
  await page.goto(flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old');
  await settled(page);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const after = (page) => page.locator('[data-part="after"]');
const button = (page) => page.locator('[data-after-page] [data-part-action]');
const steps = async (page) => {
  const fold = after(page).locator('[data-path-fold] button');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  return after(page).locator('[data-path] [data-step]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-step'), e.getAttribute('data-state')]));
};

test('a past plan opens on After as a path, with one button: the thank-yous', async ({ page }) => {
  await boot(page, plan());
  await expect(after(page)).toBeVisible({ timeout: 15_000 });
  await expect(after(page)).toContainText('How it landed.');
  await expect(button(page)).toHaveCount(1);
  await expect(button(page)).toHaveText('Write the thank-yous');
  // The money is rows, not a step (Q3).
  await expect(after(page).locator('[data-part-rows="money"]')).toBeVisible();
  expect(await steps(page)).toEqual([['thanks', 'now'], ['recap', 'later'], ['turnout', 'later'], ['lesson', 'later']]);
  // Nothing else on the page is lit: the old stage's door is a plain button here.
  await expect(after(page).locator('.cta')).toHaveCount(0);
  await button(page).click();
  await expect(page.locator('#sheet-title')).toHaveText('The thank-you run');
});

test('every yes thanked: the recap is next, and the lesson still waits (Q4)', async ({ page }) => {
  await boot(page, plan({ lessons: 'Get three bags of ice per cooler.' }));
  await expect(after(page)).toBeVisible({ timeout: 15_000 });
  for (const id of ['g1', 'g2']) await after(page).locator('[data-gift-row="' + id + '"]').getByRole('button', { name: 'Mark thanked' }).click();
  await expect.poll(async () => (await stored(page)).guests.filter((g) => g.thankYouSent).length).toBe(2);
  await expect(button(page)).toHaveText('Preview what guests see');
  const s = Object.fromEntries(await steps(page));
  expect(s).toEqual({ thanks: 'done', recap: 'now', turnout: 'later', lesson: 'done' });
});

test('the recap is still previewed before it reaches the invite link', async ({ page }) => {
  await boot(page, plan({ guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', thankYouSent: true, email: 'jordan@example.com' }] }));
  await expect(button(page)).toHaveText('Preview what guests see', { timeout: 15_000 });
  // The shell resets the drafts once as the plan loads; fill until the note holds.
  const note = page.getByLabel('A note to everyone');
  await expect(async () => {
    await note.fill('What a night. Thank you all.');
    await page.waitForTimeout(250);
    await expect(note).toHaveValue('What a night. Thank you all.', { timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await button(page).click();
  await expect(page.locator('[data-recap-preview]')).toContainText('nothing is published yet');
  expect((await stored(page)).recapNote || '').toBe('');
  await page.getByRole('button', { name: 'Put it on the invite link' }).click();
  await expect.poll(async () => (await stored(page)).recapNote).toBe('What a night. Thank you all.');
  await expect(button(page)).toHaveText('Record it');
});

test('before the day, After is a preview with no steps until a route asks', async ({ page }) => {
  await boot(page, plan({ date: dateIn(20) }));
  await goToStage(page, 'After');
  await expect(after(page)).toContainText('How it’ll land.');
  await expect(after(page).locator('[data-path-fold]')).toHaveCount(0);
  await expect(button(page)).toHaveCount(0);
});

test('without the flag, After is the stage it was', async ({ page }) => {
  await boot(page, plan(), false);
  await expect(page.locator('[data-gift-log]')).toBeVisible({ timeout: 15_000 });
  await expect(after(page)).toHaveCount(0);
});
