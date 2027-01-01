// ─── THE DAY, THE ROOM AND THE SEATS HAVE THEIR PAGES (Wave 2 group B; spec
// frozen 11/30/2026, §4 B1–B3; owner approved the renders 12/1/2026,
// https://claude.ai/artifact/DTaGN5tNc7883Z4n3Q7DpQ) ─────────────────────────
// Behind ?parts=new, Date & time, Space & seats and Who sits where
// open as part pages: one headline, one sentence, the content, the path folded
// (its own column from 1440), and one button for the lit step. Without the
// flag the old sheets open unchanged. What a page doesn't hold opens the old
// sheet one tap down, and its Back returns to the page.
//   · Date & time asks the day, then the time, from the sheet's own editor;
//     our proposed time is not "done" until she says it's right.
//   · Space links to Venue for the place and to Who sits where for tables
//     (one owner per fact) and leads with what to bring.
//   · Who sits where owns the table count: its − / + is on the page.
// Phone 390×844, iPad 1194×834 and 1440×900. Made-up plans only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const g = (id, name, extra) => ({ id, name, email: id + '@example.com', rsvp: 'Yes', ...extra });
const BASE = {
  type: 'Birthday Party', createdAt: dateIn(-5), guestMode: 'list', guestCountSource: 'host',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), vendors: [], budget: [],
  venue: 'Lakeside Pavilion', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
};
const GUESTS = [
  g('g1', 'Rosa Lane', { group: 'Family', meal: 'Vegetarian' }), g('g2', 'Ben Lane', { group: 'Family' }),
  g('g3', 'Ada Park', { group: 'Work', needs: 'wheelchair' }), g('g4', 'Cal Ruiz', { group: 'Work' }),
  g('g5', 'Dee Moss', { group: 'Book club' }), g('g6', 'Eli Fox', { group: 'Book club' }),
];
const PLANS = {
  noDate: { ...BASE, id: 'pb-nodate', name: 'Rosa’s 40th', guests: [g('g1', 'Rosa Lane')], timeline: [] },
  ourTime: { ...BASE, id: 'pb-ourtime', name: 'Rosa’s 40th', date: dateIn(20), startTime: '18:00', startTimeSource: 'derived',
    startTimeWhy: 'Evening parties usually start around 6.', guests: [g('g1', 'Rosa Lane')], timeline: [] },
  room: { ...BASE, id: 'pb-room', name: 'Rosa’s 40th', date: dateIn(20), startTime: '18:00', indoorOutdoor: 'outdoor', guests: GUESTS,
    timeline: [{ id: 't1', task: 'Bring the folding chairs', owner: 'Aunt Rose' }],
    borrowed: [{ id: 'b1', what: 'Coffee urn', from: 'Aunt Rose' }, { id: 'b2', what: 'Card table', from: 'Cal Ruiz', returned: true }] },
};

const boot = async (page, [w, h], ev, flag = true) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  // The flip (12/1/2026): no flag is the part pages, so the old-sheet rows
  // name ?parts=old, kept for one release (see fixtures.mjs).
  await page.goto(flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old');
  await settled(page);
};
const kitOf = (page, part) => page.locator(`[data-parts-kit="${part}"]`);
// Date & time's doors: the board's "Date & time" chip, or Space's Dates row.
const openDate = async (page) => {
  const chip = page.locator('button.chip', { hasText: /^Date & time$/ }).first();
  if (await chip.isVisible().catch(() => false)) await chip.click();
  else if (await page.locator('[data-shell-tabs]').count() && !(await page.locator('.srail-row').count())) {
    // the phone: Date & time is a part row on Your plan, not a section row, so the section door does not find it
    // UPDATED 12/31/2026 (owner approved 12/28: Gear and Helpers replace the Space page): a finished Date & time now goes on to
    // the Venue page, which covers the tabs, so she closes it first.
    const back = page.getByRole('dialog').getByRole('button', { name: /^Back to / });
    if (await back.isVisible().catch(() => false)) { await back.click(); await page.waitForTimeout(700); }
    await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
    await page.locator('[data-your-plan] :is([data-yp-section], [data-yp-part])', { hasText: 'Date & time' }).first().click();
    await page.waitForTimeout(700);
  } else {
    // UPDATED 12/28/2026 (owner approved): Gear has no Dates row; Date & time is its own door.
    await openSectionByName(page, 'Date & time', { settle: 700 });
  }
  await expect(kitOf(page, 'date')).toBeVisible();
  return kitOf(page, 'date');
};
const openPart = async (page, door, part) => {
  await openSectionByName(page, door, { settle: 700 });
  await expect(kitOf(page, part)).toBeVisible();
  return kitOf(page, part);
};
const ensurePath = async (kit) => {
  if (await kit.locator('[data-path-aside]').count()) { await expect(kit.locator('[data-path]')).toBeVisible(); return; }
  const fold = kit.locator('[data-path-fold] button');
  if ((await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await expect(kit.locator('[data-path]')).toBeVisible();
};
// One lit step, and the bottom button is there for it. The engine leads when
// it has a step on this page (lib/partPath), so `step` is checked only when the
// engine has nothing here.
const oneLit = async (kit, step) => {
  await ensurePath(kit);
  await expect(kit.locator('[data-step][data-state="now"]')).toHaveCount(1);
  await expect(kit.locator('[data-part-action]')).toBeVisible();
  if (step && (await kit.locator('[data-part-action]').getAttribute('data-part-action')) !== 'engine') await expect(kit.locator(`[data-step="${step}"]`)).toHaveAttribute('data-state', 'now');
};
// The old sheet is up over the page, which waits under it; Escape returns to it.
const oldSheetThenBack = async (page, part, title) => {
  await expect(kitOf(page, part)).toHaveAttribute('data-under', '');
  await expect(page.locator('#sheet-title')).toHaveText(title);
  await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
  await page.keyboard.press('Escape');
  await expect(kitOf(page, part)).toBeVisible();
  await expect(kitOf(page, part)).not.toHaveAttribute('data-under', '');
};

for (const vp of [[390, 844], [1194, 834], [1440, 900]]) {
  const at = String(vp[0]);

  test(`${at}: with ?parts=old Space and Who sits where open their old sheets`, async ({ page }) => {
    await boot(page, vp, PLANS.room, false);
    // UPDATED 12/28/2026 (owner approved): Gear has no old sheet; it is its own screen on the old path too.
    await openSectionByName(page, 'Gear', { settle: 600 });
    await expect(page.locator('[data-view="space"]')).toBeVisible();
    await openSectionByName(page, 'Who sits where', { settle: 600 });
    await expect(page.locator('#sheet-title')).toHaveText('Who sits where');
    await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
    await page.keyboard.press('Escape');
  });

  test(`${at}: Date & time asks the day, then the time, one at a time`, async ({ page }) => {
    await boot(page, vp, PLANS.noDate);
    const kit = await openDate(page);
    await expect(kit.locator('[data-question="day"]')).toBeVisible();
    await expect(kit.getByRole('heading', { name: 'When is it?' })).toBeVisible();
    // One ask: no time field while the day is being asked.
    await expect(kit.locator('[data-question] input[type="time"]')).toHaveCount(0);
    await kit.locator('input[aria-label="Event date"]').fill(dateIn(30));
    await kit.getByRole('button', { name: 'Move everything to this date' }).click();
    await expect(kit.locator('[data-question="time"]')).toBeVisible();
    await expect(kit.locator('[data-question] input[aria-label="Event date"]')).toHaveCount(0);
    await expect(kit.locator('[data-question] input[type="time"]')).toBeVisible();
  });

  test(`${at}: our time is not done until she says it's right`, async ({ page }) => {
    await boot(page, vp, PLANS.ourTime);
    const kit = await openDate(page);
    await expect(kit.locator('[data-part-hero]')).toBeVisible();
    await ensurePath(kit);
    await expect(kit.locator('[data-step="day"]')).toHaveAttribute('data-state', 'done');
    await expect(kit.locator('[data-step="time"]')).toHaveAttribute('data-state', 'now');
    await expect(kit.locator('[data-step="time"] .val')).toHaveText('6:00 PM · our pick');
    await expect(kit.getByText('We set this one, not you.')).toBeVisible();
    // The sheet's own "that's right", held by the page.
    await kit.locator('[data-date-editor="all"]').getByRole('button', { name: /^Yes, / }).click();
    // That finished Date & time, so she goes on to the next open section with
    // one line (a finished section goes to the next, owner 12/5/2026); back on
    // the page, the time reads done.
    await expect(page.locator('[data-parts-kit]:not([data-under]) [data-done]')).toContainText(/Date( & time)? is done\./);
    await openDate(page);
    await ensurePath(kit);
    await expect(kit.locator('[data-step="time"]')).toHaveAttribute('data-state', 'done');
    await expect(kit.locator('[data-step="time"] .val')).toHaveText('6:00 PM');
  });

  // UPDATED 12/28/2026 (owner approved: Gear and Helpers replace the Space page).
  // Removed: the Space page's step path and its Venue link; HELPERS.md removes "Start to finish" and the links (owner approved 12/29 EST).
  test(`${at}: Gear leads with what is still to get and opens its items and the borrowed things`, async ({ page }) => {
    await boot(page, vp, PLANS.room);
    await openSectionByName(page, 'Gear', { settle: 700 });
    const view = page.locator('[data-view="space"]');
    await expect(view.locator('[data-gear-stat="toget"]')).toContainText('Still to get');
    await expect(view.locator('[data-gear-stat="toget"] b')).toHaveText(/^\d+$/);
    await expect(view.locator('[data-bring-source]')).toContainText('Sized for 6 guests');
    await expect(page.locator('[data-gear-next]'), 'one lit key').toHaveCount(1);
    const done = async () => { const d = page.locator('.gk-sheet').getByRole('button', { name: 'Done', exact: true }); if (await d.count()) await d.click(); };
    await view.locator('[data-gear-list="toget"] button[data-gear]').first().click();
    await expect(page.locator('[data-gear-detail]')).toBeVisible();
    await done();
    const borrowed = view.locator('[data-gear-list="borrowed"] [data-gear]');
    await expect(borrowed).toHaveCount(2);
    await expect(borrowed.filter({ hasText: 'Not back' })).toHaveCount(1);
    await borrowed.filter({ hasText: 'Not back' }).click();
    await expect(page.locator('[data-gear-loan="b1"]')).toBeVisible();
  });

  test(`${at}: a helper confirmed on Helpers shows there as Confirmed`, async ({ page }) => {
    await boot(page, vp, PLANS.room);
    await openSectionByName(page, 'Helpers', { settle: 700 });
    const view = page.locator('[data-view="helpers"]');
    await expect(view.locator('[data-hp-list="waiting"] [data-hp-person]')).toHaveCount(1);
    await view.locator('[data-hp-list="waiting"] [data-hp-person]').click();
    await page.locator('[data-hp-set="yes"]').click();
    // Confirming the last one finishes Helpers, so she moves on (owner 12/5/2026: a finished section goes to the next); back to Helpers for the checks.
    await expect(page.getByText('Helpers is done.').first()).toBeVisible();
    await openSectionByName(page, 'Helpers', { settle: 700 });
    await expect(view.locator('[data-hp-list="confirmed"] [data-hp-person]')).toHaveCount(1);
    await expect(view.locator('[data-hp-list="waiting"] [data-hp-person]')).toHaveCount(0);
  });

  test(`${at}: Who sits where owns the tables and seats people`, async ({ page }) => {
    await boot(page, vp, PLANS.room);
    const kit = await openPart(page, 'Who sits where', 'seating');
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('0 of 6');
    await expect(kit.locator('[data-seat-access]')).toContainText('Ada Park');
    await oneLit(kit, 'seated');
    // The count is this page's: + writes it, and the step says it's hers.
    const n = Number(await kit.locator('[data-table-count]').textContent());
    await kit.getByRole('button', { name: 'One table more' }).click();
    await expect(kit.locator('[data-table-count]')).toHaveText(String(n + 1));
    await expect(kit.locator('[data-step="tables"] .val')).toHaveText(/ · your number$/);
    // Spread everyone (from ⋯): the room fills in place.
    await kit.getByRole('button', { name: 'More', exact: true }).click();
    await page.locator('[data-more="seating"] [data-row="spread"]').click();
    // Everyone seated finishes Who sits where: she goes on to the next open
    // section with one line (owner 12/5/2026), and the room is full when she
    // comes back.
    await expect(page.locator('[data-parts-kit]:not([data-under]) [data-done]')).toContainText('Who sits where is done.');
    await openPart(page, 'Who sits where', 'seating');
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('6 of 6');
    await ensurePath(kit);
    await expect(kit.locator('[data-step="seated"]')).toHaveAttribute('data-state', 'done');
    // A table opens the old sheet one tap down.
    await kit.locator('[data-part-rows="tables"] [data-row]').first().click();
    await oldSheetThenBack(page, 'seating', 'Who sits where');
  });
}
