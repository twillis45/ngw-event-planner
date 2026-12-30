// ─── "1 LATE" CAN BE FINISHED (owner report 12/29/2026) ──────────────────────
// The Calendar said "1 late" over a row with no tick and no link; the count opened today ("Nothing due that day") and "Catch up"
// opened the checklist, which does not hold a suggested send. Now the count lands on the oldest late row, every late row is ticked
// or opened where it is shown, and the details send is "Marked sent by you" with Undo.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const DETAILS = 'Send: the day’s details';
// Made-up plan two days out minus one: the only dated work before today is the day's details.
const EV = {
  id: 'e2e-one-late', name: 'Sunday supper', type: 'Dinner', date: dateIn(1), startTime: '16:00',
  createdAt: new Date(Date.parse(dateIn(-30) + 'T12:00:00')).toISOString(),
  venue: 'Vida’s', venueCity: 'Baltimore', venueState: 'MD', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host',
  guests: [], vendors: [], budget: [], timeline: [{ id: 'done-1', task: 'Pick the date', leadDays: -30, done: true }],
};
const boot = async (page, size, ev = EV) => {
  await page.setViewportSize(size);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?neu=1');
  await settled(page);
};
const cal = (page) => page.locator('[data-calendar]');
const lateList = (page) => cal(page).locator('[data-cal-late]');
const detailsRow = (page) => lateList(page).locator('.cal-item', { hasText: DETAILS });
const lateTotal = async (page) => {
  if (!(await lateList(page).count())) return 0;
  return Number((await lateList(page).locator('.cal-group-label').innerText()).match(/^Late · (\d+)$/)[1]);
};

for (const size of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`"N late" lands on the oldest late row, and the details row is finished there (${size.width})`, async ({ page }) => {
    await boot(page, size);
    await openSectionByName(page, 'Calendar');
    await settled(page);
    const key = cal(page).locator('[data-neu-rail-late]');
    const n = Number((await key.innerText()).match(/^(\d+) late$/)[1]);
    expect(n, 'the details send is the only late row').toBe(1);
    await key.click();
    await expect(lateList(page).locator('.cal-item').first().locator('button.cal-open'), 'focus on the oldest late row').toBeFocused();
    const corner = await page.locator('.cal-open[data-landed]').evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
    expect(corner, 'the landing ring is rounded').toBeGreaterThan(0);
    await expect(lateList(page).locator('.cal-item')).toHaveCount(n);
    // none is text only, and no "Catch up" stands in for a way to finish it
    await expect(lateList(page).locator('.cal-item:has([data-cal-check]), .cal-item:has(button.cal-open)')).toHaveCount(n);
    await expect(cal(page)).not.toContainText(/Catch up|Past due|Overdue/);
    await detailsRow(page).locator('[data-cal-check]').click();
    await expect(page.getByText('Marked sent by you.').first()).toBeVisible();
    await expect(detailsRow(page)).toHaveCount(0);
    expect(await lateTotal(page), 'nothing is late now').toBe(n - 1);
    await expect(key).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(detailsRow(page)).toHaveCount(1);
    expect(await lateTotal(page), 'Undo puts it back').toBe(n);
  });

  test(`the details row opens the draft it is sent from (${size.width})`, async ({ page }) => {
    await boot(page, size);
    await openSectionByName(page, 'Calendar');
    await settled(page);
    await cal(page).locator('[data-neu-rail-late]').click();
    await detailsRow(page).locator('button.cal-open').click();
    await expect(page.getByRole('dialog', { name: /The guest brief/ })).toBeVisible({ timeout: 10000 });
  });
}

test('the "N late" beside Next step opens the Calendar on the late row (1440)', async ({ page }) => {
  await boot(page, { width: 1440, height: 900 });
  const key = page.locator('[data-vp-rail] [data-neu-rail-late]');
  await key.click();
  await expect(lateList(page).locator('.cal-item').first().locator('button.cal-open')).toBeFocused();
});

// THE ROWS ARE MEASURED AGAIN WHEN THE COUNT APPEARS (review 12/30/2026): today's row grows by the "N late" key. Tick the details
// (0 late), turn to Months and back (the rows are measured at 0 late), then Undo (1 late) with the rail open.
for (const size of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`0 late to 1 late with the rail open: the rows do not overlap (${size.width})`, async ({ page }) => {
    await boot(page, size);
    await openSectionByName(page, 'Calendar');
    await settled(page);
    await cal(page).locator('[data-neu-rail-late]').click();
    await detailsRow(page).locator('[data-cal-check]').click();
    await expect(cal(page).locator('[data-neu-rail-late]')).toHaveCount(0);
    await cal(page).locator('[data-neu-rail-zoom]').click();
    await cal(page).locator('[data-neu-rail-zoom]').click();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(cal(page).locator('[data-neu-rail-late]')).toHaveCount(1);
    // the rail's own rule: each row at least 12px under the one above
    await expect.poll(() => cal(page).locator('[data-neu-rail-b]').evaluateAll((rows) => {
      const r = rows.map((x) => x.getBoundingClientRect()).sort((a, b) => a.top - b.top);
      return Math.min(...r.slice(1).map((b, i) => Math.round(b.top - r[i].bottom)));
    }), { message: 'the smallest gap between two rows' }).toBeGreaterThanOrEqual(11);
  });
}

// NO LATE CALENDAR ROW, A LATE ASK (review 12/30/2026): a plan made today holds no late step, but booking the key vendors is past its lead.
// The count is that ask, and the tap lands on it, not on a checklist that does not hold it.
const ASK_EV = { ...EV, id: 'e2e-late-ask', type: 'Wedding', date: dateIn(10), createdAt: dateIn(0), venue: 'Vida', venueConfirmed: true, guestEstimate: 60, totalBudget: 5000, timeline: [] };
for (const [name, key] of [['the rail beside Next step', '[data-vp-rail] [data-neu-rail-late]'], ["Today's session", '[data-dn-tile="session"] button.neu-ref']]) {
  test(`no late Calendar row and a late ask: ${name} opens that ask (1440)`, async ({ page }) => {
    await boot(page, { width: 1440, height: 900 }, ASK_EV);
    await expect(page.locator(key)).toContainText(/\d+ late/);
    await page.locator(key).click();
    await expect(page.getByRole('dialog', { name: 'People you’re hiring' })).toBeVisible({ timeout: 8000 });
    await expect(page.getByRole('dialog', { name: 'Your checklist' })).toHaveCount(0);
  });
}

// THE IDLE LINE NAMES THE ASK (review round 2, 12/30/2026): it said "N late, in your checklist." over an ask the checklist does not hold.
// The line can be hidden by CSS at some sizes, so its text is read, not its visibility.
const TWO_ASKS_EV = { ...ASK_EV, id: 'e2e-two-asks', venueCity: 'Baltimore', venueState: 'MD', timeline: [{ id: 'done-1', task: 'Pick the date', leadDays: -90, done: true }] };
for (const [name, ev, line] of [['one late ask', ASK_EV, /^1 late: 5 key vendors are still not booked\.$/], ['two late asks', TWO_ASKS_EV, /^2 late\. First: [^.]+[^.?]\??\.?$/]]) {
  test(`the idle line on Next step names the late ask: ${name} (1440)`, async ({ page }) => {
    await boot(page, { width: 1440, height: 900 }, ev);
    const idle = page.locator('[data-shell-empty]');
    await expect(idle).toHaveText(line);
    await expect(idle).not.toContainText('checklist');
  });
}

// THE DOOR OPENS WITHOUT AN ERROR SCREEN (review 12/30/2026: the landing called a setter of another component and the app fell over).
test('opening Calendar from "N late" shows the late list and no error screen (1440)', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  await boot(page, { width: 1440, height: 900 });
  await page.locator('[data-vp-rail] [data-neu-rail-late]').click();
  await expect(lateList(page).or(page.locator('[data-app-failed]')).first()).toBeVisible();
  await expect(page.locator('[data-app-failed]'), 'no error screen').toHaveCount(0);
  await expect(lateList(page).locator('.cal-item')).toHaveCount(1);
  expect(errors, 'no page error').toEqual([]);
});
