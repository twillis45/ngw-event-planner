// ─── A TICK OPENS THE RECORD IT CANNOT STAND IN FOR (owner, 12/28/2026) ──────
// B4: ticking a count step opens the lock and switches nothing; on a guest list the lock says what locking changes. B5: an old tick
// with nothing recorded reads open. B6: ticking "Collect food allergies" with no answer opens the answer. Engine rules:
// src/lib/__tests__/aTickOpensItsMissingRecord.test.js. Made-up plans.
import { test, expect, settled, openSectionByName, openAllPhases, dateIn } from './fixtures.mjs';

const CRAB = 'Lock headcount; figure the crabs';
const plan = (id, over, step = { key: 't_count', task: CRAB }, done = false) => ({
  id, name: 'Feast at ours', type: 'Crab Feast', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(), date: dateIn(7),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [{ id: `pbt-${id}-${step.key}`, task: step.task, leadDays: -7, done }], ...over,
});
const LIST = { guestMode: 'list', guests: [{ id: 'a', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'b', name: 'Bo Reed' }] };
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);

const boot = async (page, ev, w, h, door) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, door);
};
const lock = (page) => page.getByRole('dialog', { name: 'Lock the count' });
// The app drafts the playbook's other steps beside the seeded one, so the step under test is found by its words and its id.
const row = (e, key) => e.timeline.find((t) => String(t.id).endsWith('-' + key));
const untouched = async (page, mode) => {
  const e = await saved(page);
  expect([e.guestMode, e.guestCountLocked === true, row(e, 't_count').done === true]).toEqual([mode, false, false]);
};
const circle = (page, words) => page.locator(`[data-step-check][aria-label*="${words}"]`).first();
const tickInChecklist = async (page, words) => {
  await openAllPhases(page);
  await circle(page, words).click();
};

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`a guest list: "Mark done" on the calendar opens the lock, which says what locking changes — ${w}x${h}`, async ({ page }) => {
    await boot(page, plan('cust-tick-cal', LIST), w, h, 'Calendar');
    await page.locator('[data-calendar]').getByRole('button', { name: /^Lock headcount/ }).first().click();
    await page.getByRole('dialog', { name: /^Lock headcount/ }).getByRole('button', { name: 'Mark done' }).click();
    await expect(lock(page)).toBeVisible();
    await expect(lock(page).locator('[data-lock-changes]')).toBeVisible();
    await untouched(page, 'list');
    await lock(page).locator('[data-lock="yes"]').click();
    await expect.poll(async () => (await saved(page)).guestCountLocked).toBe(true);
  });

  test(`a headcount plan: the checklist circle opens the lock, with no line about a guest list — ${w}x${h}`, async ({ page }) => {
    await boot(page, plan('cust-tick-list', {}), w, h, /checklist/i);
    await tickInChecklist(page, 'Lock headcount');
    await expect(lock(page).locator('[data-lock-options] [data-lock]').first()).toBeVisible();
    await expect(lock(page).locator('[data-lock-changes]')).toHaveCount(0);
    await untouched(page, 'count');
  });
}

test('an old tick with nothing recorded reads open again, and is kept in the saved plan', async ({ page }) => {
  await boot(page, plan('cust-tick-old', {}, undefined, true), 390, 844, /checklist/i);
  await openAllPhases(page);
  await expect(circle(page, 'Lock headcount')).toHaveAttribute('aria-label', /^(Check off|Confirm) /);
  expect(row(await saved(page), 't_count').done).toBe(true);
});

test('Thanksgiving: ticking "Collect food allergies" with no answer opens the answer and records nothing', async ({ page }) => {
  await boot(page, plan('cust-tick-allergy', { type: 'Thanksgiving Hosting' },
    { key: 't_dietary', task: 'Collect food allergies and decide the fix for each' }), 390, 844, /checklist/i);
  await tickInChecklist(page, 'Collect food allergies');
  const nobody = page.getByRole('button', { name: /^Nobody has an allergy/ }).first();
  await expect(nobody).toBeVisible();   // the Allergies call, where the answer is given
  const e = await saved(page);
  expect([e.allergiesNoted === true, row(e, 't_dietary').done === true]).toEqual([false, false]);
  await nobody.click();
  await expect.poll(async () => (await saved(page)).allergiesNoted).toBe(true);
});
