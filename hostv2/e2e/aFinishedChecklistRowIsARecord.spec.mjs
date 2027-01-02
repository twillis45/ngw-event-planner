// ─── A CHECKED-OFF CHECKLIST ROW IS A RECORD, NOT A DOOR THAT DOES NOTHING (dead-ends audit F3, 12/14/2026) ────────
// With every step done, the depth look's step rows were buttons that did nothing when pressed (the card of a finished step has nothing to
// act on, and beside the list it closes at once). They are plain rows now: no button, no pointer. The default look's finished month opens the
// whole checklist instead (round 2, item 6). A row that can still be acted on stays a button. The 25 "Check it off only" steps are not touched (owner call).
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const EV = JSON.parse(readFileSync(new URL('./deadControlsCouples.json', import.meta.url), 'utf8'));
// "Share the photos" joined every plan with guests after this seed was saved (W23, owner/wave3/WORDING.md, approved 12/31/2026), so every step done includes it.
const PHOTOS = { id: `pbt-${EV.id}-hs-after-photos`, task: 'Share the photos: One link for everyone.', leadDays: 3, done: true };
const allDone = { ...EV, timeline: [...EV.timeline.map((t) => ({ ...t, done: true })), PHOTOS] };
const oneOpen = { ...EV, timeline: EV.timeline.map((t, i) => ({ ...t, done: i !== 0 })) };

const boot = async (page, plan, look) => {
  await page.clock.setFixedTime(new Date('2027-04-20T10:00:00'));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
  }, plan);
  await page.goto('?elegant=1&theme=dark' + look);
  await settled(page);
  // With a sidebar the door is its rail row; on a phone it is the row on Your plan.
  if (await page.locator('.srail-row:not([data-shell-plan])', { hasText: 'Your checklist' }).count()) await openSectionByName(page, 'Your checklist', { settle: 1200 });
  else {
    await page.locator('[data-shell-place="plan"], [data-shell-tab="plan"]').first().click({ timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: /^Your checklist/ }).first().click({ timeout: 8000 });
    await page.waitForTimeout(1200);
  }
};
// Wherever the checklist page is drawn (a kit page on a phone, a sheet beside the sidebar on a laptop).
const kit = (page) => page.locator('body');

test('default look, every step done: a done month row opens the whole checklist, and it stays open', async ({ page }) => {
  // Round 2, item 6 (12/15/2026): a finished month used to be a plain row with nowhere to go. The host who taps it wants to see what was finished,
  // and the whole list (with "Show the list") is the one place that says so. So the row is a button with that destination, not a record.
  await boot(page, allDone, '');
  const rows = await kit(page).locator('.row.step.s-done').evaluateAll((els) => els.map((e) => ({ tag: e.tagName, t: e.textContent.trim().slice(0, 30) })));
  expect(rows.length, 'the done months are listed').toBeGreaterThan(2);
  for (const r of rows) expect(r.tag, r.t + ' is a button').toBe('BUTTON');
  await kit(page).locator('.row.step.s-done').first().click();
  await page.waitForTimeout(1200);
  const sheet = page.locator('.sheet[role="dialog"]').last();
  await expect(sheet, 'the whole checklist is up').toContainText('Show the list');
  await page.waitForTimeout(1000);
  await expect(sheet, 'and still up a second later (it does not close itself)').toBeVisible();
});

test('depth look, every step done: the open phase lists its steps as records, not buttons', async ({ page }) => {
  await boot(page, allDone, '&neu=1');
  const phase = kit(page).locator('[data-neu-ck-phase]').first();
  if ((await phase.getAttribute('aria-expanded')) !== 'true') await phase.click();
  const steps = await kit(page).locator('[data-step-row]').evaluateAll((els) => els.map((e) => ({ tag: e.tagName, cursor: getComputedStyle(e).cursor, t: e.textContent.trim().slice(0, 30) })));
  expect(steps.length, 'the phase lists its steps').toBeGreaterThan(2);
  for (const r of steps) { expect(r.tag, r.t + ' is not a button').not.toBe('BUTTON'); expect(r.cursor, r.t + ' shows no pointer').not.toBe('pointer'); }
});

test('depth look, one step open: the open step is still a button, the done ones are records', async ({ page }) => {
  await boot(page, oneOpen, '&neu=1');
  // The phases are an accordion: open them until the one holding the open step shows (its done steps are in view with it).
  const phases = kit(page).locator('[data-neu-ck-phase]');
  for (let i = 0; i < await phases.count() && !(await kit(page).locator('button[data-step-row]').count()); i++) { if ((await phases.nth(i).getAttribute('aria-expanded')) !== 'true') await phases.nth(i).click(); }
  const rows = await kit(page).locator('[data-step-row]').evaluateAll((els) => els.map((e) => ({ tag: e.tagName, record: e.hasAttribute('data-step-record'), t: e.textContent.trim().slice(0, 30) })));
  expect(rows.filter((r) => r.tag === 'BUTTON').length, 'the open step is still a button').toBeGreaterThan(0);
  // The records: each done step is a plain row marked as a record. With the plain-row branch removed they are unmarked buttons: this goes red.
  const records = rows.filter((r) => r.record);
  expect(records.length, 'the done steps are listed as records').toBeGreaterThan(0);
  for (const r of records) expect(r.tag, r.t + ' is not a button').not.toBe('BUTTON');
  expect(await kit(page).locator('button[data-step-record]').count(), 'no record is a button').toBe(0);
  expect(rows.filter((r) => r.tag !== 'BUTTON').length, 'every row that is not a button is a record').toBe(records.length);
  expect(rows.filter((r) => r.tag === 'BUTTON' && !r.record).length, 'every button row is an open step, none is a done one').toBe(rows.filter((r) => r.tag === 'BUTTON').length);
});
