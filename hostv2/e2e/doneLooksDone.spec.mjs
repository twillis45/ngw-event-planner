// ─── DONE LOOKS DONE (owner notes 12/5/2026, checked on live; batch A) ──────
// D1  A Start to finish fold whose count is complete ("2 of 2 done") reads done
//     the way every done step row does: the ✓ mark in the done color, s-done.
// D3  Checking off the step a card shows moves on to the step up next, at 390
//     and beside the list at 1194 (it stayed on "✓ 1 done" at 1194).
// D4  The table count "our estimate" can be kept as hers in one tap ("Use 5"),
//     which completes the Tables step on Who sits where and on Space.
// NEW The sidebar's and Your plan's count names its unit: sections, each with
//     its Done/Open tag, not the ledger's plan parts.
// Made-up plans only (@example.com); every request that is not a GET is aborted.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { openGear } from './spaceSheetFixture.mjs';

const EV = {
  id: 'dl-1', name: 'Dana’s send-off', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(5), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(2), budget: [],
  timeline: [
    { id: 't1', task: 'Confirm the cake pickup time', leadDays: -3, week: '', done: false, owner: '', category: '' },
    { id: 't2', task: 'Charge the speaker', leadDays: 0, week: '', done: false, owner: '', category: '' },
    { id: 't3', task: 'Send thank-you notes', leadDays: 3, week: '', done: false, owner: '', category: '' },
  ],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes' }],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
};
const PHONE = [390, 844];
const IPAD = [1194, 834];

const boot = async (page, [w, h], ev = EV) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
  await page.waitForTimeout(600);
};
const kit = (page, part) => page.locator(`[data-parts-kit="${part}"]`);

for (const size of [PHONE, IPAD]) {
  const at = size[0];

  test(`D1 at ${at}: a complete Start to finish fold reads done like a done step`, async ({ page }) => {
    // Every call settled: the host picked each one (the board's own lock, foodChoices).
    await boot(page, size, { ...EV, id: 'dl-d1-' + at, dietaryNoted: true, allergiesNoted: true,
      // The Birthday playbook asks two more calls since 12/10/2026 (4f0afca69: "Who is the party for?" and, for an adult, "Surprise or announced?"),
      // so a plan with every call settled answers them too.
      foodChoices: { headcount: 'Confirmed', cake: 'Bakery cake', theme: 'Garden party', food_style: 'Buffet', alcohol: 'Beer and wine',
        age_band: 'An adult milestone (30, 40, 50, 60)', surprise: 'Not a surprise' } });
    await openSectionByName(page, 'Calls to make', { settle: 700 });
    const k = kit(page, 'calls');
    // PREMISE: the reported state, "All settled" over "2 of 2 done".
    await expect(k.locator('[data-part-hero]')).toContainText('All settled');
    const fold = k.locator('[data-path-fold] > button');
    await expect(fold).toContainText(/(\d+) of \1 settled/);   // a call is settled, not done (W15 Calls wording, CHECKS-batch9 "Settled")
    // The fold row is a done row: the ✓ mark, the done state.
    await expect(fold.locator('.mark')).toHaveText('✓');
    await expect(fold).toHaveAttribute('data-state', 'done');
    // …in the same colors as a done step inside it.
    await fold.click();
    const step = k.locator('[data-path] .step.s-done').first();
    await expect(step).toBeVisible();
    const look = (loc) => loc.evaluate((el) => ({ mark: getComputedStyle(el.querySelector('.mark')).color, nm: getComputedStyle(el.querySelector('.nm')).color }));
    expect(await look(fold)).toEqual(await look(step));
  });

  test(`D3 at ${at}: checking off the step moves on to the step up next`, async ({ page }) => {
    await boot(page, size, { ...EV, id: 'dl-d3-' + at });
    await openSectionByName(page, 'checklist', { settle: 900 });
    const upNextName = async () => {
      // Beside the list (1194) the docked card names its step; on one column, the page's Up next card.
      const card = page.locator('.sheet [data-up-next] .ck-next-name');
      if (await card.count()) return (await card.first().innerText()).trim();
      return (await kit(page, 'checklist').locator('[data-up-next] .gk-q').innerText()).trim();
    };
    const first = await upNextName();
    // PREMISE: a step is up next. Which one is the checklist's own order, not this test's: since 12/10/2026 the Birthday playbook's early
    // steps (4f0afca69) are due before the fixture's cake pickup, so the old premise named a step that is no longer first.
    expect(first.length, 'a step is up next').toBeGreaterThan(3);
    // PROOF: the step we checked is no longer up next (the poll below), and it is not what the card shows now.
    // The Check it off that belongs to the Up next step: the docked card's key beside the list, the page's one bottom key on a column.
    // (A row's own data-step-checkoff button would check a different step.)
    const check = page.getByRole('button', { name: 'Check it off', exact: true }).and(page.locator(':not([data-step-checkoff])'));
    // Beside the list the Up next card's key is its own action (not always a check-off); then the first row's check-off is the step in play.
    const own = (await check.count()) ? check : page.getByRole('button', { name: 'Check it off', exact: true });
    await own.first().click();
    await page.waitForTimeout(900);
    await expect.poll(upNextName, { timeout: 4000 }).not.toBe(first);
    // Nothing is left showing only the done fold where the step was.
    await expect(page.locator('.sheet [data-done-fold]:visible')).toHaveCount(0);
  });

  test(`D4 at ${at}: the table estimate can be kept as hers in one tap`, async ({ page }) => {
    await boot(page, size, { ...EV, id: 'dl-d4-' + at });
    await openSectionByName(page, 'Who sits where', { settle: 700 });
    const k = kit(page, 'seating');
    const n = (await k.locator('[data-table-count]').innerText()).trim();
    // PREMISE: the count is ours, not hers.
    await expect(k.locator('[data-table-basis]')).not.toContainText('Your number');
    const use = k.getByRole('button', { name: 'Use ' + n, exact: true });
    await expect(use).toBeVisible();
    const box = await use.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    await use.click();
    await expect(k.locator('[data-table-basis]')).toContainText('Your number');
    await expect(k.locator('[data-table-count]')).toHaveText(n);
    await expect(use).toHaveCount(0);
    // The Tables step is done on both pages that show it.
    if (!(await k.locator('[data-path]').count())) await k.locator('[data-path-fold] > button').click();
    await expect(k.locator('[data-step="tables"]')).toHaveAttribute('data-state', 'done');
    // UPDATED 12/28/2026 (owner approved): Gear has no step path; it shows the kept count on its "Tables and seats" row.
    // Removed: the second "Tables done" mark; it was a step on the removed path (owner approved 12/29 EST).
    const gear = await openGear(page);
    await expect(gear.locator('[data-gear-tables] .val')).toContainText(n + (n === '1' ? ' table' : ' tables') + ' · your number');
  });
}

test('NEW at 1194 and 390: the one count names its unit', async ({ page }) => {
  await boot(page, IPAD, { ...EV, id: 'dl-n-1' });
  const side = page.locator('[data-side-prog]');
  await expect(side).toHaveText(/^(All \d+ set|\d+ of \d+ basics set)$/);   // changed 1/1/2027: CHECKS-batch9.md decision 4, one count per screen (the plan's parts)
  await page.setViewportSize({ width: PHONE[0], height: PHONE[1] });
  await page.waitForTimeout(500);
  await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  await expect(page.locator('[data-yp-prog]')).toContainText(/(All \d+ set|\d+ of \d+ basics set)/);
});
