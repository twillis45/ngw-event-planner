// ─── THE SHELL: FOUR TABS ON THE PHONE (owner, 11/29/2026) ───────────────────
// "I approve the renders for now" (UX_12, hostv2's shell and home). Behind
// ?shell=new until each piece passes, then the default. On the phone the bar
// becomes four places: Next step (the one question), Your plan (every part,
// search, and the board below the fold), The Day, After. Create moves to
// "+ New plan" in the plan switcher; All sections and Search move into Your plan.
// Nothing the old bar did is lost; the last test is the old bar, unchanged.
// Made-up plan.
import { test, expect, settled, dateIn, openEventsSheet, partTitle, openPartMore, unfoldYourPlanMore } from './fixtures.mjs';

const EV = {
  id: 'cust-shell', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(18),
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(8), totalBudget: 900, vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g1', name: 'Bo Reed' }],
};

const boot = async (page, q = '?elegant=1&shell=new') => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(q);
  await settled(page);
};
const tabs = (page) => page.locator('[data-shell-tabs]');
const tab = (page, name) => tabs(page).getByRole('button', { name, exact: true });

test('the phone bar is four places, and none of them is an action', async ({ page }) => {
  await boot(page);
  await expect(tabs(page)).toBeVisible();
  await expect(tabs(page).getByRole('button')).toHaveText(['Next step', 'Your plan', 'The Day', 'After']);
  await expect(page.locator('[data-tt-bar]')).toHaveCount(0);
  await expect(tab(page, 'Next step')).toHaveAttribute('aria-current', 'page');
});

test('Next step is the one question; the rest of the board is not on it', async ({ page }) => {
  await boot(page);
  await expect(page.locator('.ask').first()).toBeVisible();
  await expect(page.locator('[data-who-confirmed]')).toBeHidden();
  await expect(page.locator('[data-your-plan]')).toBeHidden();
});

test('Your plan: search, every section, and the board below the fold', async ({ page }) => {
  await boot(page);
  await tab(page, 'Your plan').click();
  await expect(tab(page, 'Your plan')).toHaveAttribute('aria-current', 'page');
  const yp = page.locator('[data-your-plan]');
  await expect(yp.getByRole('heading', { name: 'Your plan' })).toBeVisible();
  await expect(page.locator('.ask').first()).toBeHidden();
  await expect(page.locator('[data-who-confirmed]')).toBeVisible();
  // Every section the rail lists is a row here (the old grid button's job).
  for (const name of ['Guests & invite', 'Food, drinks & supplies', 'Your money', 'Your checklist']) {
    await expect(yp.locator('[data-yp-section]', { hasText: name })).toBeVisible();
  }
  // Search (the old bar's magnifier) is the round button at the top right
  // (owner, 12/4/2026), and it opens the same palette.
  await expect(yp.getByRole('button', { name: /Search your plan/ })).toHaveCount(0);
  await page.locator('[data-phone-search]').click();
  await expect(page.getByRole('dialog').or(page.locator('.palette')).first()).toBeVisible();
});

// FEELING STUCK? ON THE PHONE (livecheck, 12/1/2026): from 1194 it is a row in
// the side list, and All sections' index carries it beside Ask, but the phone's
// four tabs had no way in. Your plan is every door, so it is a row there too,
// right after Ask, the way the index places it.
test('Your plan has Feeling stuck?, right after Ask, and it opens', async ({ page }) => {
  await boot(page);
  await tab(page, 'Your plan').click();
  await unfoldYourPlanMore(page);   // Feeling stuck? is in the phone's folded More group
  const yp = page.locator('[data-your-plan]');
  const stuck = yp.locator('[data-yp-section="help"]');
  await expect(stuck).toBeVisible();
  await expect(stuck).toContainText('Feeling stuck?');
  const order = await yp.locator('[data-yp-section]').evaluateAll((rs) => rs.map((r) => r.dataset.ypSection));
  expect(order).toContain('ask');
  expect(order[order.indexOf('ask') + 1]).toBe('help');
  const box = await stuck.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  await stuck.click();
  await expect(page.locator('#sheet-title')).toHaveText('Feeling stuck?');
});

// EVERY DOOR IN THE 1194 SIDE LIST IS REACHABLE AT 390 (live check of f0346e0b,
// 12/1/2026): Date & time had no row on any tab and, since #396, no header date
// button either. Read the side list at 1194, then find each door at 390 on
// Your plan. Her plan and the sample both.
for (const [who, qs] of [['her plan', ''], ['the sample', ''], ['the sample', '&parts=new']]) {
  test(`every door in the 1194 side list is on the phone's Your plan (${who}${qs})`, async ({ page }) => {
    if (who === 'her plan') await boot(page, '?elegant=1&shell=new' + qs);
    else {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.addInitScript(() => {
        if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      });
      await page.goto('?elegant=1&shell=new' + qs);
      await settled(page);
    }
    await page.setViewportSize({ width: 1194, height: 834 });
    const side = page.locator('[data-shell-side]');
    await expect(side).toBeVisible();
    const doors = await side.locator('[data-yp-part], [data-side-section], .srail-row[aria-label="Feeling stuck?"]').evaluateAll((rs) =>
      rs.map((r) => (r.dataset.ypPart ? 'part:' + r.dataset.ypPart : r.dataset.sideSection ? 'section:' + r.dataset.sideSection : 'section:help')));
    expect(doors.length).toBeGreaterThan(10);
    await page.setViewportSize({ width: 390, height: 844 });
    await tab(page, 'Your plan').click();
    await unfoldYourPlanMore(page);   // the extras are in the phone's folded More group
    const yp = page.locator('[data-your-plan]');
    const have = await yp.locator('[data-yp-part], [data-yp-section]').evaluateAll((rs) =>
      rs.map((r) => (r.dataset.ypPart ? 'part:' + r.dataset.ypPart : 'section:' + r.dataset.ypSection)));
    expect(doors.filter((d) => !have.includes(d))).toEqual([]);
  });
}

test('Your plan has Date & time, and it opens', async ({ page }) => {
  await boot(page);
  await tab(page, 'Your plan').click();
  const row = page.locator('[data-your-plan] [data-yp-part="datetime"], [data-your-plan] [data-yp-section="date"]').first();
  await expect(row).toBeVisible();
  await expect(row).toContainText('Date & time');
  await row.click();
  // The row opens the Date part page since the flip (#417); the sheet is its ⋯.
  await openPartMore(page, 'date', 'Everything on one page');
  await expect(page.locator('#sheet-title')).toHaveText('Date & time');
});

test('a section row opens that section', async ({ page }) => {
  await boot(page);
  await tab(page, 'Your plan').click();
  await page.locator('[data-your-plan] [data-yp-section]', { hasText: 'Your money' }).click();
  await expect(partTitle(page)).toHaveText('Your money');
});

test('The Day and After are their own tabs', async ({ page }) => {
  await boot(page);
  await tab(page, 'The Day').click();
  await expect(tab(page, 'The Day')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.ask')).toHaveCount(0);
  await tab(page, 'After').click();
  await expect(tab(page, 'After')).toHaveAttribute('aria-current', 'page');
  await tab(page, 'Next step').click();
  await expect(page.locator('.ask').first()).toBeVisible();
});

test('Create is "+ New plan" in the plan switcher', async ({ page }) => {
  await boot(page);
  await openEventsSheet(page);
  await page.getByRole('button', { name: '+ New plan' }).click();
  await expect(partTitle(page)).toHaveCount(0);
  await expect(page.getByPlaceholder(/crab feast/i).first()).toBeVisible();
});

// THE DEFAULT FLIPPED (owner, 12/1/2026): the new shell is the default and the
// old one stays reachable with ?shell=old for one release. The control that
// said "without the switch, the old bar" is now two: ?shell=old still gives the
// old bar unchanged, and no switch at all gives the four tabs.
test('NEGATIVE CONTROL: with ?shell=old, the old bar is unchanged', async ({ page }) => {
  await boot(page, '?elegant=1&shell=old');
  await expect(tabs(page)).toHaveCount(0);
  await expect(page.locator('[data-tt-bar]')).toBeVisible();
  await expect(page.locator('[data-tt-bar]').getByRole('button', { name: 'Create' })).toBeVisible();
});

test('without any switch, the phone has the four tabs and not the old bar', async ({ page }) => {
  await boot(page, '?elegant=1');
  await expect(tabs(page)).toBeVisible();
  await expect(tabs(page).getByRole('button')).toHaveText(['Next step', 'Your plan', 'The Day', 'After']);
  await expect(page.locator('[data-tt-bar]')).toHaveCount(0);
});
