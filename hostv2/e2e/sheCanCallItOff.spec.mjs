// Calling a plan off and putting it back (audit batch 4, words approved 1/1/2027).
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';

const EV = {
  id: 'cust-off', name: 'Maya’s birthday', type: 'Birthday', createdAt: '2026-11-01', date: '2027-06-12',
  startTime: '15:00', startTimeSource: 'host', venue: 'Cheesman Park', guestMode: 'list', invitesSentAt: '2026-12-01T00:00:00Z',
  guests: [{ id: 'g1', name: 'Ana', phone: '303-555-0101', rsvp: 'Yes' }], totalBudget: 900, budget: [], timeline: [],
  vendors: [{ id: 'v1', name: 'Bay Catering', category: 'Catering', status: 'Booked', cost: 400, phone: '303-555-0102' }],
};
const seed = (page) => page.addInitScript((e) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, EV);
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const openPlans = async (page) => { await page.locator('[data-tt-title]').first().click(); await expect(page.locator('#sheet-title')).toHaveText('Your plans'); };

for (const [look, url] of [['default', '?elegant=1'], ['depth', '?elegant=1&neu=1']]) {
  test(`call it off and put it back, ${look}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seed(page); await page.goto(url); await settled(page);
    await page.keyboard.press('Escape');
    await openPlans(page);
    await page.getByRole('button', { name: 'This party is off…' }).click();
    await expect(page.locator('#sheet-title')).toHaveText('Call off “Maya’s birthday”?');
    await expect(page.getByText('Nothing is deleted. Anyone who opens your links will see it’s off. Reminders stop, except for money you owe vendors or are due back.')).toBeVisible();
    await page.getByLabel('Add a few words for guests (optional)').fill('We’ll find another day.');
    await page.getByRole('button', { name: 'Call it off' }).click();
    const off = page.locator('[data-plan-off]');
    await expect(off).toContainText('This party is off.');
    await expect(off).toContainText('Your plan is still here.');
    await expect(page.getByText('“Maya’s birthday” is off. Your guests haven’t been told yet.').first()).toBeVisible();
    await expect(page.locator('[data-pp-prog]')).toHaveCount(0);
    await expect(page.locator('[data-tt-head]')).not.toContainText(/\bdays?\b/i);
    await expect(off.getByRole('button', { name: 'Tell your guests' })).toBeVisible();
    await expect(off.getByRole('button', { name: 'Cancel your vendors' })).toBeVisible();
    expect((await stored(page)).calledOff.words).toBe('We’ll find another day.');

    await openPlans(page);
    await expect(page.locator('.sl-item.is-cur')).not.toContainText(/\d+ days/);
    await expect(page.getByRole('button', { name: 'This party is off…' })).toHaveCount(0);
    await page.keyboard.press('Escape');

    await off.getByRole('button', { name: 'Tell your guests' }).click();
    await expect(page.getByText('Your guests haven’t been told it’s off.').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Text 1 guest, one at a time' })).toBeVisible();
    await page.goto(url); await settled(page); await page.keyboard.press('Escape');

    await off.getByRole('button', { name: 'Cancel your vendors' }).click();
    await expect(page.locator('textarea').first()).toHaveValue(/cancel/i);
    await page.goto(url); await settled(page); await page.keyboard.press('Escape');

    await off.getByRole('button', { name: 'It’s back on' }).click();
    await expect(page.locator('#sheet-title')).toHaveText('Put “Maya’s birthday” back on?');
    await expect(page.getByText('Your links will show the plan again, and reminders restart. Anyone you told it was off needs to hear from you.')).toBeVisible();
    await page.getByRole('button', { name: 'Put it back on' }).click();
    await expect(page.getByText('“Maya’s birthday” is back on.').first()).toBeVisible();
    await expect(page.locator('[data-plan-off]')).toHaveCount(0);
    expect((await stored(page)).calledOff || null).toBeNull();
  });
}

test('a vendor told it was off can be told it is back on', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page); await page.goto('?elegant=1'); await settled(page);
  await page.keyboard.press('Escape');
  await openPlans(page);
  await page.getByRole('button', { name: 'This party is off…' }).click();
  await page.getByRole('button', { name: 'Call it off' }).click();
  await page.locator('[data-plan-off]').getByRole('button', { name: 'Cancel your vendors' }).click();
  await page.getByRole('button', { name: 'Mark it sent' }).click();
  await expect.poll(async () => (await stored(page)).vendors[0].toldOff).toBe(true);
  await page.goto('?elegant=1'); await settled(page); await page.keyboard.press('Escape');
  await page.locator('[data-plan-off]').getByRole('button', { name: 'It’s back on' }).click();
  await page.getByRole('button', { name: 'Put it back on' }).click();
  await page.goto('?elegant=1&parts=new'); await settled(page);
  await openSectionByName(page, 'People you’re hiring', { settle: 900 });
  await page.locator('[data-parts-kit="vendors"] [data-row="vendor-v1"]').click();
  await page.locator('.sheet .vcard.open [data-vwrite]').click();
  await expect(page.locator('textarea').first()).toHaveValue(/is back on for Saturday, June 12\. Are you still free, and is the price the same\? Please write back so I know\./);
  await expect(page.locator('[data-vendor-moment] option:checked')).toHaveText('It’s back on');
});

// ── Batch 4 review, 1/1/2027: off on its day, off the day before, off and past; every width, both looks ──
const seedOff = (page, date) => page.addInitScript((e) => {
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, { ...EV, date, itinerary: [{ day: 1, time: '17:00', title: 'Cake by the pavilion' }], calledOff: { at: '2027-01-01T00:00:00Z', words: '' } });
const WIDTHS = [[390, 844], [834, 1194], [1194, 834], [1440, 900]];
// No countdown, no late work, no basics, nothing of the day itself or of the morning after.
const STILL_LIVE = /\b\d+ days?\b|\bTomorrow\b|\bToday · starts|starts soon|Before guests arrive|\b\d+ late\b|\bResolve\b|basics set|How many came|thank[- ]you|starts \d|Nothing due today|days to go|is the day/i;
for (const [when, offset] of [['on its day', 0], ['the day before', 1], ['162 days out', 162], ['after its day', -3]]) {
  for (const [look, url] of [['default', '?elegant=1'], ['depth', '?elegant=1&neu=1']]) {
    for (const [width, height] of WIDTHS) {
      test(`off ${when}, ${look}, ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await seedOff(page, dateIn(offset)); await page.goto(url);
        // Not settled(): the off plan's screen is shorter than its "the app has started" floor.
        await expect(page.locator('[data-plan-off]').first()).toBeVisible();
        await expect(page.locator('.splash')).toHaveCount(0);   // the screen she sees, not the cover over it
        const body = () => page.locator('body').innerText();
        expect(await body()).not.toMatch(STILL_LIVE);           // before Escape: the opening screen itself
        await page.keyboard.press('Escape');
        await expect(page.locator('[data-plan-off]').first()).toContainText('This party is off.');
        if (offset >= 0) {                                         // The Day has no day to run
          const more = page.getByRole('button', { name: 'Show places' });
          if (await more.isVisible()) await more.click();
          await page.getByRole('button', { name: 'The Day', exact: true }).first().click();
          await expect(page.locator('[data-plan-off]').first()).toContainText('This party is off.');
          expect(await body()).not.toMatch(STILL_LIVE);
        } else {                                                   // it lands on the plan; After, if she goes there, keeps the money
          await expect(page.locator('[data-after-off]')).toHaveCount(0);
          const places = page.getByRole('button', { name: 'Show places' });
          if (await places.isVisible()) await places.click();
          await page.getByRole('button', { name: 'After', exact: true }).first().click();
          await expect(page.locator('[data-after-off]')).toContainText('This party is off.');
          await expect(page.locator('[data-after-off]')).toContainText(/\$/);
          if (width < 600) {                                      // the phone's floating keys sit above the head, never over it
            const key = await page.getByRole('button', { name: 'Search' }).first().boundingBox();
            await expect.poll(async () => (await page.locator('[data-after-off] [data-tt-head]').boundingBox()).y).toBeGreaterThanOrEqual(key.y + key.height);
          }
        }
        expect(await body()).not.toMatch(STILL_LIVE);
        await expect(page.getByText('What’s counted').filter({ visible: true })).toHaveCount(0);
        // The calendar, opened by the door she has at this width. No door, no calendar, or a view that will not open: this fails.
        if (look === 'depth' && width >= 1000) {                    // Next step, then the calendar rail's own button (drawn wide only)
          const places = page.getByRole('button', { name: 'Show places' });
          if (await places.isVisible()) await places.click();
          await page.getByRole('button', { name: 'Next step', exact: true }).first().click();
          await page.getByRole('button', { name: 'Open the calendar' }).click();
        } else if (look === 'depth' && width >= 600) {             // the tall iPad's depth look: Your plan, then its Calendar row
          const places = page.getByRole('button', { name: 'Show places' });
          if (await places.isVisible()) await places.click();
          await page.getByRole('button', { name: 'Your plan', exact: true }).first().click();
          await page.getByRole('button', { name: /^Calendar/ }).filter({ visible: true }).first().click();
        } else await openSectionByName(page, 'Calendar');
        await expect(page.locator('#sheet-title')).toHaveText('Calendar');
        const sheet = page.locator('[data-calendar]');
        await expect(sheet).toBeVisible();
        const noRun = async () => {
          expect(await sheet.innerText()).not.toMatch(STILL_LIVE);   // the calendar itself, not the page under it
          await expect(page.locator('[data-today-group="run"], [data-cal-program]')).toHaveCount(0);
          await expect(sheet).not.toContainText(/The run|Cake by the pavilion/);
        };
        const month = sheet.locator('[data-cal-month]');
        if (look === 'default') {                                   // Today, Week and Month are each a key
          for (const view of ['Today', 'Week', 'Month']) {
            await sheet.getByRole('group', { name: 'Calendar view' }).getByRole('button', { name: view, exact: true }).click();
            await expect(sheet.locator(view === 'Today' ? '[data-cal-today]' : view === 'Week' ? '[data-cal-week]' : '[data-cal-month]')).toBeVisible();
            await noRun();
          }
        } else if (width < 1000) {                                  // the depth look's phone and tall iPad: today, then the month
          await expect(sheet.locator('[data-cal-today]')).toBeVisible();
          await noRun();
          await sheet.getByRole('button', { name: 'Show the month' }).click();
          await expect(month).toBeVisible();
          await noRun();
        } else {                                                    // wide depth: the month is always there
          await expect(month).toBeVisible();
          await noRun();
        }
        const theDay = sheet.locator(`[data-cal-month] [data-date="${dateIn(offset)}"]`);   // its own day, where the month shows it
        if (await theDay.count()) { await theDay.click(); await noRun(); }
      });
    }
  }
}

// W8: what we heard shows the end she gave, and only hers (batch 4 review, 1/1/2027).
for (const [words, line] of [['3 to 7pm', 'Ends at 7:00 PM'], ['at 3pm, photo booth until 6', null]]) {
  test(`creation, “${words}”`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('?elegant=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill(`Birthday June 12 2027, 40 people, ${words}`);
    await expect(page.locator('[data-heard-row="date"] .heard-v')).toContainText('Jun 12');
    await expect(page.locator('[data-create-end]')).toHaveCount(line ? 1 : 0);
    if (line) await expect(page.locator('[data-create-end]')).toHaveText(line);
  });
}
