// ─── A STEP THE PLAN HANDLED READS DONE, ONE PREDICATE (12/6/2026) ───────────
//
// Found fixing #502. The checklist's count and its "All N done" fold read
// checklistProgress, which counts a step the plan already handled as done
// ("your plan did this"). On a PARTLY finished list the same step was drawn as
// an open row, unchecked: the count said done while the row looked open.
// Owner rule 11/24/2026, FINISHED WORK COLLAPSES; one source for done.
//
// A fake trip with two steps: the trip details (the plan handled it) and one
// open step of her own. The handled row is drawn checked on the done shelf
// with its "your plan did this" note, the count reads "1 of 2", the hero says
// one step is still open, and nothing folds to "All 2 done". Fake data only;
// every request that is not a GET is aborted.
import { test, expect, settled, sheetSettled, openSectionByName, openPartMore, partSurface } from './fixtures.mjs';
import { tripEvent, STEP } from './tripDetailsFixture.mjs';

const ID = 'e2e-handled-reads-done';
const OPEN_STEP = 'Book the bowling lanes';
// The trip details went out by text (the send ledger), so the plan handled that
// step; she never ticked it. No date yet, so the playbook adds no steps of its
// own (an empty derivation leaves her list untouched) and the list is exactly
// these two.
const ev = () => {
  const e = tripEvent(ID, { date: '', endDate: '',
    sendLedger: { 'The trip details': { status: 'handed_off', channel: 'sms', at: new Date(Date.now() - 864e5).toISOString() } } });
  return { ...e, timeline: [...e.timeline, { id: 'own-1', task: OPEN_STEP, week: '', done: false, owner: '', category: 'planning' }] };
};

const boot = async (page, size) => {
  await page.setViewportSize(size);
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', 'light');
  }, ev());
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, /checklist/i);
  await openPartMore(page, 'checklist', 'Every step on one page');
  await sheetSettled(page);
  return partSurface(page);
};

for (const [name, size] of [['390', { width: 390, height: 844 }], ['1194', { width: 1194, height: 834 }]]) {
  test(`${name}: the step the plan handled is drawn done, the count reads 1 of 2, nothing folds`, async ({ page }) => {
    const sheet = await boot(page, size);
    // The plan still holds exactly the two steps (premise).
    const live = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].timeline.filter((t) => t && !t.retired).length);
    expect(live).toBe(2);
    // The count.
    await expect(sheet).toContainText('1 of 2');
    await expect(sheet).toContainText('1 still open · 1 already handled by your plan');
    // Nothing folds to "All 2 done": one step is open.
    await expect(sheet.locator('[data-done-all]')).toHaveCount(0);
    await expect(sheet.locator('[data-step-row]', { hasText: OPEN_STEP }).or(sheet.locator('[data-up-next]', { hasText: OPEN_STEP })).first()).toBeVisible();
    // The handled step is not an open row.
    await expect(sheet.locator('[data-step-row]', { hasText: STEP.slice(0, 30) })).toHaveCount(0);
    // It sits on the done shelf, checked, with its note.
    const fold = sheet.locator('[data-done-fold]', { hasText: /1 done/ });
    await expect(fold).toBeVisible();
    await fold.click();
    const row = sheet.locator('.frow.got', { hasText: STEP.slice(0, 30) });
    await expect(row).toBeVisible();
    await expect(row).toContainText('your plan did this');
  });
}
