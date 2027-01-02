// "Lock 20 in" closes "Confirm 20 guests" (owner bug, 12/27/2026, Android phone, depth light: the tap did nothing to see). A finger on the key: the
// call leaves the open list, the receipt says so, and its Undo brings the call back. The lib sweep over every playbook is
// src/lib/__tests__/aLockedCountClosesItsCall.test.js. Its own viewports, 390x844 and 412x870.
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';
import { atRest, dateIn, settled, sheetSettled } from './fixtures.mjs';

const BASE = previewUrl(Number(process.env.PW_BASE_PORT || 5233));
const ev = { id: 'ev-lock', name: 'Mom’s birthday', type: 'Birthday', date: dateIn(90), guestMode: 'count', guestEstimate: 20, guestCountSource: 'host' };

// One open step on Next step, the other asks set aside.
const seedStep = (page, { type, days, step, label, steps, snoozed, extra }) => {
  const away = dateIn(days);
  return page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-theme', 'light');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, {
    id: 'ev-hero', name: 'The party', type, date: away, startTime: '15:00', startTimeSource: 'host', venue: 'My house', venueKind: 'home', city: 'Baltimore',
    totalBudget: 3000, guestMode: 'count', guestCount: 20, guestEstimate: 20, guestCountSource: 'host', createdAt: dateIn(-200),
    allergiesNoted: true,
    ...extra,
    // hs-allergy: every plan that serves food has this step (J5, owner/wave3/WORDING.md, approved 12/31/2026); done here, or it leads.
    timeline: ['hs-allergy', ...steps].map((id) => ({ id: `pbt-ev-hero-${id}`, task: id === step ? label : id, when: 'T-3d', done: id !== step })),
    snoozed: Object.fromEntries(snoozed.map((id) => [id, away])),
  });
};

for (const viewport of [{ width: 390, height: 844 }, { width: 412, height: 870 }]) {
  test.describe(`${viewport.width}px phone`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });
    test('the lock settles the call, and Undo reopens it', async ({ page }) => {
      await page.addInitScript((e) => {
        if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
        localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-theme', 'light');
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
        localStorage.setItem('ngw-welcomed', '1');
        localStorage.setItem('ngw-v2-welcomed', '1');
      }, ev);
      await page.goto(`${BASE}?neu=1`);
      await page.getByRole('button', { name: 'Open the plan' }).tap();
      await settled(page);
      await page.getByRole('button', { name: 'Your plan', exact: true }).tap();
      await expect(page.getByRole('heading', { level: 2, name: 'Your plan' })).toBeVisible();
      await atRest(page);
      await page.getByRole('button', { name: /^Calls to make Open choices/ }).tap();
      await page.getByRole('button', { name: /^Confirm 20 guests/ }).tap();
      await page.getByRole('button', { name: 'Make the call' }).tap();
      await sheetSettled(page);

      const lock = page.getByRole('button', { name: 'Lock 20 in' });
      const star = page.getByText(/^\d+ to settle$/).last();
      const open = async () => Number((await star.innerText()).match(/\d+/)[0]);
      const before = await open();
      await lock.scrollIntoViewIfNeeded();
      await lock.tap();   // a real finger: Playwright refuses it if anything covers the key

      await expect(page.locator('div.toast')).toContainText('20 locked in');
      await expect(lock).toHaveCount(0);
      await expect.poll(open).toBe(before - 1);
      await page.locator('div.toast').getByRole('button', { name: 'Undo' }).tap();
      await expect.poll(open).toBe(before);
      // ONE SETTLED ROW SAYS THE COUNT, and the number can still be changed there.
      await lock.tap();
      await expect.poll(open).toBe(before - 1);
      const row = page.getByRole('button', { name: /^20 guests/ });
      await expect(row).toHaveCount(1);
      await expect(page.getByLabel('Exact guest count')).toBeVisible();
      await expect(lock).toHaveCount(0);
      await atRest(page);
      await page.screenshot({ path: test.info().outputPath('settled-row.png') });
    });

    // THE STEP CARD KEEPS ITS LIT KEY ON A LOCKED PLAN (owner, 12/24/2026: an input ask on Next step has one lit key). Bachelor Party's
    // step also collects each share, so the lock leaves it open (owner, 12/26/2026).
    test('a count step on a locked plan still has its key', async ({ page }) => {
      await seedStep(page, { type: 'Bachelor Party', days: 4, step: 't_collect', label: 'Lock headcount; collect each person’s share',
        // hs-size-tables: 20 guests ask for more tables than the plan lists (J1, owner/wave3/WORDING.md, approved 12/31/2026); done here.
        steps: ['hs-size-tables', 't_groomcheck', 't_split', 't_book', 't_rides', 't_buddy', 't_collect', 't_nonperish_shop', 't_fresh_shop', 't_prep_protein', 't_setup', 't_reset'],
        snoozed: ['bundle:decisions', 'surface:vendor-unbooked:vendor-unbooked:Transport (party bus / van / pre-booked rideshare)', 'food', 'phase:shopping'], extra: { guestCountLocked: true } });
      await page.goto(`${BASE}?neu=1`);
      await page.getByRole('button', { name: 'Open the plan' }).tap();
      await settled(page);
      await expect(page.getByLabel('Exact guest count')).toBeVisible();
      const lock = page.getByRole('button', { name: 'Lock 20 in' });
      await expect(lock).toBeVisible();
      await atRest(page);
      await page.screenshot({ path: test.info().outputPath('step-locked.png') });
      // A GUEST LIST RELEASES THE LOCK, from the card's own link too, or nobody would be nudged.
      const stored = () => page.evaluate(() => { const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]; return [e.guestMode, e.guestCountLocked]; });
      await page.getByRole('button', { name: /Start a guest list/ }).tap();
      await expect.poll(stored).toEqual(['list', false]);
      await page.reload();
      await settled(page);
      await lock.tap();
      await expect(page.getByText(/^20 locked in/)).toBeVisible();   // Next step says its receipt on the page, not in a toast
      await expect(page.getByLabel('Exact guest count')).toHaveCount(0);
    });

    // A STEP THAT ONLY ASKS FOR THE COUNT IS TICKED BY THE LOCK (owner, 12/26/2026), so it is not listed as late right under "20 locked in".
    test('the lock ticks the step that only asks for the count', async ({ page }) => {
      await seedStep(page, { type: 'Low Country Boil', days: 2, step: 't_count', label: 'Lock the count',
        steps: ['t_invite', 't_gear', 't_count', 't_nonperish', 't_shrimp', 't_prep', 't_heat', 't_boil', 't_cool'],
        snoozed: ['bundle:decisions', 'food', 'phase:rain', 'phase:shopping'], extra: {} });
      await page.goto(`${BASE}?neu=1`);
      await page.getByRole('button', { name: 'Open the plan' }).tap();
      await settled(page);
      await expect(page.getByText(/Lock the count/).first()).toBeVisible();
      await page.getByRole('button', { name: 'Lock 20 in' }).tap();
      await expect(page.getByText(/^20 locked in/)).toBeVisible();
      await expect(page.getByText(/Lock the count/)).toHaveCount(0);
      await atRest(page);
      await page.screenshot({ path: test.info().outputPath('ticked.png') });
    });

    // AND IT OPENS ON THE LOCK: Crab Feast's opened the crab order, under a key saying "Lock headcount" that locked nothing.
    test('the Crab Feast count step has the lock, and the lock ticks it', async ({ page }) => {
      await seedStep(page, { type: 'Crab Feast', days: 2, step: 't_count', label: 'Lock headcount',
        steps: ['t_source', 't_invite', 't_reserve', 't_pickup', 't_count', 't_shop', 't_prep', 't_corn', 't_steam', 't_setup', 't_dump', 't_clean'],
        snoozed: ['bundle:decisions', 'food', 'phase:rain', 'phase:shopping'], extra: {} });
      await page.goto(`${BASE}?neu=1`);
      await page.getByRole('button', { name: 'Open the plan' }).tap();
      await settled(page);
      const lock = page.getByRole('button', { name: 'Lock 20 in' });
      await expect(lock).toBeVisible();
      await atRest(page);
      await page.screenshot({ path: test.info().outputPath('crab.png') });
      await lock.tap();
      await expect(page.getByText(/^20 locked in/)).toBeVisible();
      await expect(page.getByText(/Lock headcount/)).toHaveCount(0);
    });
  });
}

// ON A WIDE SCREEN THE CALL STAYS BESIDE THE LIST once it is locked: the pane was blank and the settled call counted nowhere.
for (const viewport of [{ width: 1440, height: 900 }, { width: 1194, height: 834 }]) {
  test.describe(`${viewport.width}px wide`, () => {
    test.use({ viewport });
    test('the lock leaves the call in the pane and Settled goes up by one', async ({ page }) => {
      await page.addInitScript((e) => {
        localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
        localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-theme', 'light');
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
        localStorage.setItem('ngw-welcomed', '1');
        localStorage.setItem('ngw-v2-welcomed', '1');
      }, ev);
      await page.goto(`${BASE}?neu=1`);
      await page.getByRole('button', { name: 'Open the plan' }).click();
      await settled(page);
      await page.getByRole('button', { name: /^Calls( to make)?/ }).first().click();
      await page.getByRole('button', { name: /^Confirm 20 guests/ }).first().click();
      const make = page.getByRole('button', { name: 'Make the call' });
      if (await make.count()) await make.first().click();
      await sheetSettled(page);
      const tally = async () => (await page.locator('body').innerText()).match(/Settled\s+(\d+) of (\d+)/i)?.slice(1).map(Number);
      const before = await tally();
      expect(before).toBeTruthy();
      await page.getByRole('button', { name: 'Lock 20 in' }).click();
      await expect(page.getByText(/^20 locked in/).first()).toBeVisible();   // beside the list the receipt is not the phone's toast
      await expect(page.getByLabel('Exact guest count')).toBeVisible();
      await expect.poll(async () => (await tally())?.[0]).toBe(before[0] + 1);
      await atRest(page);
      await page.screenshot({ path: test.info().outputPath('beside.png') });
    });
  });
}
