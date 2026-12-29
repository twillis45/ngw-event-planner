// ─── THE CANONICAL OWNERSHIP VIEW CAN BE ACTED ON ───────────────────────────
//
// The ownership board found `helperConfirmed` had NO WRITER in hostv2 — it
// existed only in the frozen CRA, and only for food — so the Helpers panel
// showed a permanent "not confirmed" chip that no control in the shipping app
// could ever clear. Giving it a writer on the checklist row fixed half of that
// and left this surface inert, which just moved the dead end: this panel is
// where a host READS who owes what, and it was the one place they could not
// act on it.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

const boot = async (page) => {
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'test-two-days');
  });
  await page.goto('?elegant=1');
  await settled(page);
};

// The helpers panel is the Helpers screen (owner approved 12/28/2026).
const openHelpers = async (page) => {
  await openSectionByName(page, 'Helpers');
  await settled(page);
};

// Give someone a job, so the panel has something to show. Assigning is the
// app's own path into this state and exercises it end to end.
const assignSomething = async (page) => {
  await openSectionByName(page, 'Your checklist');
  await settled(page);
  const draft = page.getByRole('button', { name: /Draft my checklist/i });
  if (await draft.count()) { await draft.click(); await settled(page); }
  const assign = page.locator('.assign-btn').first();
  if (!(await assign.count())) return null;
  await assign.click();
  await settled(page);
  const opt = page.locator('.assign-opt').first();
  const who = (await opt.locator('.assign-who').innerText()).trim();
  await opt.click();
  await settled(page);
  return who;
};

// UPDATED 12/28/2026 (owner approved): a helper is a row on Helpers; opening it gives the switch Not confirmed / Confirmed, which writes
// helperConfirmed through the same writer. A confirmed helper stands in the Confirmed group, and the switch takes it back.
const personRow = (page, list, who) => page.locator('[data-hp-list="' + list + '"] [data-hp-person]').filter({ hasText: who }).first();
const openPerson = async (page, list, who) => {
  const row = personRow(page, list, who);
  await expect(row, 'the helpers screen shows no ' + list + ' row for them').toBeVisible();
  if (!(await page.locator('[data-hp-detail]').count()) || page.viewportSize().width >= 601) await row.click();
  await expect(page.locator('[data-hp-detail]')).toBeVisible();
};
// Confirming the last one finishes Helpers, so she moves on (owner 12/5/2026: a finished section goes to the next).
const movedOnAndBack = async (page) => {
  await expect(page.getByText('Helpers is done.').first()).toBeVisible();
  await openHelpers(page);
};
const confirm = async (page, who) => {
  await openPerson(page, 'waiting', who);
  await page.locator('[data-hp-set="yes"]').click();
  await settled(page);
  await movedOnAndBack(page);
};

test('a helper row can be confirmed from the panel that shows it', async ({ page }) => {
  await boot(page);
  const who = await assignSomething(page);
  if (!who) test.skip(true, 'no assignable people on this event');

  await openHelpers(page);

  // PREMISE: they start unconfirmed. Without this the toggle assertion could pass on a row that was already confirmed and never moved.
  await openPerson(page, 'waiting', who);
  await expect(page.locator('[data-hp-set="no"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-hp-set="yes"]')).toHaveText('Confirmed');
  // the control says what it does and about whom
  await expect(page.locator('[data-hp-detail] [role="group"]')).toHaveAttribute('aria-label', new RegExp('^Has ' + who.split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' confirmed\\?$', 'i'));

  await page.locator('[data-hp-set="yes"]').click();
  await settled(page);
  await movedOnAndBack(page);
  await expect(page.locator('[data-hp-list="confirmed"] [data-hp-person]')).toHaveCount(1);
});

test('and unconfirmed again — a promise can be withdrawn', async ({ page }) => {
  // Confirmed is a promise, not a fact. A host who learns otherwise must be
  // able to put it back, or the panel starts lying the moment plans change.
  await boot(page);
  const who = await assignSomething(page);
  if (!who) test.skip(true, 'no assignable people');
  await openHelpers(page);

  await confirm(page, who);
  await expect(page.locator('[data-hp-list="confirmed"] [data-hp-person]')).toHaveCount(1);

  await page.locator('[data-hp-set="no"]').click();
  await settled(page);
  await expect(personRow(page, 'waiting', who)).toBeVisible();
  await expect(page.locator('[data-hp-set="no"]')).toHaveAttribute('aria-pressed', 'true');
});

test('the confirmation survives a reload — it is event state', async ({ page }) => {
  await boot(page);
  const who = await assignSomething(page);
  if (!who) test.skip(true, 'no assignable people');
  await openHelpers(page);
  await confirm(page, who);

  await page.reload();
  await settled(page);
  await openHelpers(page);
  await expect(page.locator('[data-hp-list="confirmed"] [data-hp-person]')).toHaveCount(1);
});
