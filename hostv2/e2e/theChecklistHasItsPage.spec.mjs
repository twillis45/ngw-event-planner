// ─── WAVE 2 GROUP C1: YOUR CHECKLIST HAS ITS PAGE ────────────────────────────
// (Wave 2 spec §5, C1; owner approved the renders 12/1/2026: "Yes".) Behind
// ?parts=new, Your checklist opens as a part page: the headline count, the old
// sheet's own sentence under it, and Start to finish standing open, where the
// steps ARE the phases (February / Through Feb 28 …), the lit one the first
// with steps left (owner, 12/1/2026: "I thought we wanted to use start to
// finish for host workflows": one list, the same Start to finish as every
// part page, never a second copy). The bottom button checks off the step up
// next. From 1024 beside the sidebar that step docks beside the list, alone and
// titled with its name; below 1024 a phase opens the old sheet over the page at
// its step. Without the flag the old sheet opens, unchanged. Made-up plans only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const STEPS = [
  { id: 's1', task: 'Pick the cake flavor', leadDays: -30, done: true },
  { id: 's2', task: 'Choose the playlist (dinner sets, then the dancing) and send it to whoever runs the music', leadDays: -30 },
  { id: 's3', task: 'Print the place cards', leadDays: -12 },
  { id: 's4', task: 'Charge the speaker', leadDays: -3 },
  { id: 's5', task: 'Set out the guest book', leadDays: 0 },
  { id: 's6', task: 'Mail the thank-you cards', leadDays: 3 },
];
const BASE = {
  createdAt: '2026-11-20', date: dateIn(40), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], vendors: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  id: 'gc-list', name: 'Dana’s send-off', type: 'Other',
};
const PLANS = { some: { ...BASE, timeline: STEPS }, none: { ...BASE, id: 'gc-none', type: 'Retirement Party', timeline: [] } };
const DOOR = 'Your checklist';
const SPLIT = 1024;

const boot = async (page, [w, h, shell], ev, flag = true) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  // The flip (12/1/2026): no flag is the new view, so the old-view rows name
  // ?parts=old / ?shell=old, kept for one release (see fixtures.mjs).
  await page.goto((flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old') + (shell ? '&shell=new' : '&shell=old'));
  await settled(page);
};
// Three columns from 1024 (owner, 11/30/2026), in either shell.
const threeCols = (page) => page.viewportSize().width >= SPLIT;

for (const vp of [[390, 844], [834, 1194], [1024, 768], [1194, 834], [390, 844, true], [1194, 834, true], [1440, 900], [1920, 1080]]) {
  const at = vp[0] + (vp[2] ? ' new shell' : '');

  test(`${at}: with ?parts=old the checklist is the old sheet, unchanged`, async ({ page }) => {
    await boot(page, vp, PLANS.some, false);
    await openSectionByName(page, DOOR, { settle: 600 });
    await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
    await expect(page.locator('#sheet-title')).toHaveText(DOOR);
  });

  test(`${at}: the checklist page: the count, the old sheet's sentence, and Start to finish is the phases`, async ({ page }) => {
    await boot(page, vp, PLANS.some);
    await openSectionByName(page, DOOR, { settle: 900 });
    const kit = page.locator('[data-parts-kit="checklist"]');
    await expect(kit).toBeVisible();
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('1 of 6');
    await expect(kit.locator('[data-part-guide]')).toHaveText('5 still open — check things off and your plan keeps up.');
    // One list: Start to finish stands open, with no fold row and no second list.
    await expect(kit.locator('[data-path-fold]')).toHaveCount(0);
    await expect(kit.locator('[data-path]')).toBeVisible();
    await expect(kit.locator('h2.psh', { hasText: 'Start to finish' })).toHaveCount(1);
    await expect(kit.locator('[data-part-rows="phases"]')).toHaveCount(0);
    const steps = kit.locator('[data-step]');
    const n = await steps.count();
    expect(n).toBeGreaterThanOrEqual(4);
    // The last three phases, in order, each its name with its dates under it.
    await expect(steps.nth(n - 3)).toHaveAttribute('data-step', 'week');
    await expect(steps.nth(n - 3).locator('.nm')).toHaveText(/^The last week.+–/);
    await expect(steps.nth(n - 2).locator('.nm')).toHaveText(/^On the day[A-Z][a-z]{2}, /);
    await expect(steps.nth(n - 1).locator('.nm')).toHaveText('After the party');
    await expect(steps.nth(n - 1).locator('.val')).toHaveText('1 left');
    // A month reads as its name with its last day under it, never "By the end of".
    await expect(kit.locator('[data-path]')).not.toContainText('By the end of');
    for (let i = 0; i < n - 3; i++) await expect(steps.nth(i).locator('.nm small')).toHaveText(/^(Through [A-Z][a-z]{2} \d+|[A-Z][a-z]{2} \d+–\d+)$/);
    // The lit step is the first with steps left; nothing wraps a phase's name.
    await expect(kit.locator('[data-step][data-state="now"]')).toHaveCount(1);
    await expect(steps.first()).toHaveAttribute('data-state', 'now');
    const tall = await kit.locator('[data-step] .nm').evaluateAll((els) => els.map((e) => e.firstChild && e.firstChild.nodeType === 3 ? (() => { const r = document.createRange(); r.selectNodeContents(e.firstChild); return r.getClientRects().length; })() : 1));
    expect(Math.max(...tall), 'a phase name is one line').toBe(1);
  });

  // ONE ACTION PER SCREEN (live check of #393, 12/1/2026): with the step up
  // next docked beside the list (from 1024), its card owns "Check it off" and
  // the page shows no second one; below that, the page's bottom button does.
  test(`${at}: the bottom button checks off the step up next`, async ({ page }) => {
    await boot(page, vp, PLANS.some);
    await openSectionByName(page, DOOR, { settle: 900 });
    const kit = page.locator('[data-parts-kit="checklist"]');
    if (threeCols(page)) {
      await expect(page.locator('.sheet[role="dialog"]')).toBeVisible();
      await expect(kit.locator('[data-part-action]')).toHaveCount(0);
      // The card's own "Check it off" (its lit button, or its row's when it has another).
      const card = page.locator('.sheet[role="dialog"]').last().getByRole('button', { name: 'Check it off', exact: true });
      await expect(card).toHaveCount(1);
      await card.click();
    } else {
      await expect(kit.locator('[data-part-action]')).toHaveText('Check it off');
      await kit.locator('[data-part-action]').click();
    }
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('2 of 6');
  });

  test(`${at}: a phase opens its step on the old sheet (beside the list from 1024, over it below)`, async ({ page }) => {
    await boot(page, vp, PLANS.some);
    await openSectionByName(page, DOOR, { settle: 900 });
    const kit = page.locator('[data-parts-kit="checklist"]');
    await expect(kit).toBeVisible();
    const sheet = page.locator('.sheet[role="dialog"]').last();
    if (threeCols(page)) {
      // The step up next is docked beside the list on arrival, alone, titled with its name.
      await expect(sheet).toBeVisible();
      // Titled with the step's short name, the bold part the sheet shows, at
      // section size on one line (owner, 12/1/2026: "Yes"); its details stay in the card.
      const title = page.locator('#sheet-title');
      await expect(title).toHaveText('Choose the playlist');
      const t = await title.evaluate((el) => { const cs = getComputedStyle(el); const lh = parseFloat(cs.lineHeight); const r = document.createRange(); r.selectNodeContents(el); const lines = new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size; return { size: cs.fontSize, weight: cs.fontWeight, lines, lh }; });
      expect(t.size).toBe('20px');
      expect(t.weight).toBe('700');
      expect(t.lines, 'the title is one line').toBeLessThanOrEqual(1);
      await expect(sheet.locator('[data-up-next]')).toContainText('dinner sets, then the dancing');
      // The one step, as the old sheet's Up next card, and no other row.
      await expect(sheet.locator('[data-up-next]')).toHaveCount(1);
      await expect(sheet.locator('[data-step-row]')).toHaveCount(0);
      await expect(page.locator('.sheet-scrim')).toBeHidden();
      await kit.locator('[data-step="week"]').click();
      await expect(page.locator('#sheet-title')).toHaveText('Charge the speaker');
    } else {
      await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
      await kit.locator('[data-step="week"]').click();
      await expect(page.locator('#sheet-title')).toHaveText(DOOR);
      await expect(kit).toHaveAttribute('data-under', '');
      await expect(sheet.locator('.rowfocus')).toContainText('Charge the speaker');
      await page.keyboard.press('Escape');
      await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
      await expect(kit).toBeVisible();
    }
  });

  test(`${at}: More opens every step on one page`, async ({ page }) => {
    await boot(page, vp, PLANS.some);
    await openSectionByName(page, DOOR, { settle: 900 });
    const kit = page.locator('[data-parts-kit="checklist"]');
    await kit.getByRole('button', { name: 'More' }).click();
    // Steps no longer needed is offered only when there are some.
    await expect(page.locator('[data-more] [data-row="retired"]')).toHaveCount(0);
    await page.locator('[data-more] [data-row="all"]').click();
    await expect(page.locator('#sheet-title')).toHaveText(DOOR);
    // The whole sheet: its own hero and sentence, and the step up next.
    const all = page.locator('.sheet[role="dialog"]').last();
    await expect(all).toContainText('5 still open — check things off and your plan keeps up.');
    await expect(all.locator('[data-up-next]')).toContainText('Choose the playlist');
  });

  test(`${at}: no steps yet: the button drafts the checklist from the playbook`, async ({ page }) => {
    await boot(page, vp, PLANS.none);
    await openSectionByName(page, DOOR, { settle: 900 });
    const kit = page.locator('[data-parts-kit="checklist"]');
    // The sheet's own words, from one source (lib/sectionHeadlines tasksEmptyHeadline).
    await expect(kit.locator('[data-part-hero] .lbl')).toHaveText('Checked off');
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('No checklist yet');
    await expect(kit.locator('[data-part-action]')).toHaveText('Draft my checklist from the playbook');
    await kit.locator('[data-part-action]').click();
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText(/^0 of \d+$/);
    await expect(kit.locator('[data-step]').first()).toBeVisible();
  });
}
