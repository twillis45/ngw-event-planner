// ─── THE DEPTH LOOK READS ALOUD AND WORKS BY KEYBOARD (?neu=1; independent reviewer, 12/12/2026) ────────────────────────────────
// What a screen reader and a keyboard meet, measured in a real browser (no screen reader is driven here: the live region is checked as
// the DOM a reader listens to): the one persistent live region, the toast's Undo one Tab from the control just used with focus kept,
// a long guest list as one tab stop, a held Return marking one Day step, titles and headings, the calm entry's reach at small and zoomed
// sizes, the dock and the sideways scroll. Made-up plan only (@example.com).
import { test, expect, goToStage } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';
import { SHOTS, boot, planOf, guestsOf } from './a11yKit.mjs';

const toThanks = async (page, opts) => {
  await boot(page, opts);
  await page.getByLabel('Number who came').fill('12');
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.shell-line')).toBeHidden({ timeout: 12_000 });
};
const focusIs = (page) => page.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? 'BODY' : (a.getAttribute('data-thanks-all') != null ? 'MARK-ALL' : a.classList.contains('toast-undo') ? 'UNDO' : a.className.toString().split(' ')[0] + ':' + (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 24)); });

test('the live region is in the page, empty, before anything is said, and a toast is a change in it', async ({ page }) => {
  await boot(page);
  const live = page.locator('#neu-ax-live');
  await expect(live).toHaveCount(1);
  expect(await live.getAttribute('role')).toBe('status');
  expect(await live.getAttribute('aria-live')).toBe('polite');
  await expect(live, 'empty before anything is said').toHaveText('');
  const handle = await live.elementHandle();
  await page.getByLabel('Number who came').fill('12');
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.shell-line')).toBeHidden({ timeout: 12_000 });
  await page.locator('.neu-af-token').first().click();
  await expect(live).toHaveText('Marked Guest Number0 thanked.');
  expect(await handle.evaluate((el) => el === document.getElementById('neu-ax-live')), 'the same node, not a new one created with its text').toBe(true);
  // the visual toast is still drawn, and does not also speak
  const toast = page.locator('.toast.on');
  await expect(toast).toContainText('Marked Guest Number0 thanked.');
  expect(await toast.getAttribute('aria-live')).toBe('off');
});

// Marking the whole list finishes the thank-yous, so the page moves on to the recap (afterInTheDepthLook pins that) and the key leaves
// with the step. Focus must go with the host: to the new step, not to the top of the page, with the Undo one Tab away.
test('Mark all by keyboard: focus never falls to the page, and the Undo is one Tab away', async ({ page }) => {
  await toThanks(page);
  const all = page.locator('[data-thanks-all]');
  await all.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.toast.on .toast-undo')).toBeVisible();
  await expect(page.locator('[data-after-neu][data-after-step="recap"]')).toBeVisible();
  const after = await focusIs(page);
  console.log('MARK ALL focus after Enter: ' + after);
  expect(after, 'focus is somewhere on the page, not on the body').not.toBe('BODY');
  expect(await page.evaluate(() => !!document.activeElement.closest('[data-after-neu]')), 'and it is in the After page').toBe(true);
  await page.keyboard.press('Tab');
  const next = await focusIs(page);
  console.log('MARK ALL one Tab: ' + next);
  expect(next, 'one Tab reaches the Undo').toBe('UNDO');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible();   // the list is unmarked
  await expect(page.locator('[data-handoff-ghost]')).toHaveCount(0);
  await expect(page.locator('[data-thanks-all]')).toHaveText('Mark all 12 thanked');
  const back = await focusIs(page);
  console.log('MARK ALL focus after Undo: ' + back);
  expect(back, 'after Undo focus is still on the page, not the body').not.toBe('BODY');
});

test('200 guests are one tab stop, Mark all is the next, and the arrows walk the tokens', async ({ page }) => {
  await boot(page, { plan: planOf({ guests: guestsOf(200), guestEstimate: 200 }) });
  await page.getByLabel('Number who came').fill('200');
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.shell-line')).toBeHidden({ timeout: 12_000 });
  const tokens = page.locator('.neu-af-token');
  expect(await tokens.count()).toBe(200);
  const stops = await tokens.evaluateAll((els) => els.filter((e) => e.tabIndex >= 0).length);
  console.log('TOKENS tab stops of 200: ' + stops);
  expect(stops, 'tab stops among 200 guest tokens').toBe(1);
  expect(await page.locator('.neu-af-tray').first().getAttribute('role')).toBe('group');
  expect(await page.locator('.neu-af-tray').first().getAttribute('aria-label')).toBeTruthy();
  await page.locator('.neu-af-seg button').last().focus();                // the Gift / Thanked switch, just above the tray
  await page.locator('.neu-af-seg button').first().focus();
  await page.keyboard.press('Tab');
  console.log('TOKENS after Tab 1: ' + await focusIs(page));
  await page.keyboard.press('Tab');
  console.log('TOKENS after Tab 2: ' + await focusIs(page));
  expect(await page.evaluate(() => document.activeElement.classList.contains('neu-af-token')), 'the tray takes one Tab').toBe(true);
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(() => document.activeElement.getAttribute('aria-label'))).toBe('Guest Number1');
  await page.keyboard.press('Tab');
  expect(await focusIs(page), 'the next Tab is Mark all').toBe('MARK-ALL');
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'back into the tray on the token that had the keyboard').toBe('Guest Number1');
  await page.keyboard.press('Enter');
  expect(await page.locator('.neu-af-token').nth(1).getAttribute('aria-pressed')).toBe('true');
  await page.screenshot({ path: SHOTS + 'tray-200.png' });
});

test('a held Return marks one Day step, and says which', async ({ page }) => {
  await bootDay(page, { width: 1440, height: 900 });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await goToStage(page, 'The Day');
  await expect(page.locator('[data-neu-vp-day-h]')).toHaveText('The whole day · 7 of 17 done', { timeout: 15_000 });
  await page.evaluate(() => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
  await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(page.locator('[data-neu-vp-day-h]')).toHaveText('The whole day · 8 of 17 done');
  await page.waitForTimeout(600);
  await expect(page.locator('[data-neu-vp-day-h]'), 'still one step after the key was held').toHaveText('The whole day · 8 of 17 done');
  await expect(page.locator('#neu-ax-live')).toContainText('Marked done: First plates off the grill');
});

// ─── A FAILED SAVE TO THE ACCOUNT IS SAID (offline: the toast said "Marked 5 thanked", the failed sync said nothing) ──────────────────
// The sync record (lib/api/syncState) is seeded the way a failed account write leaves it: a queued upsert and an attempt with an error.
// A plan that is only on this device has no account write, so it says nothing (and the toast is true: it is saved on the device).
const failedSync = (page) => page.addInitScript((id) => {
  localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id, at: new Date().toISOString() }]));
  localStorage.setItem('ngw-hostv2-sync-attempts', JSON.stringify({ [id]: { at: new Date().toISOString(), error: 'Save didn’t reach the cloud' } }));
}, 'e2e-a11y');

test('a failed save to the account says so, quietly, under the thanks', async ({ page }) => {
  await failedSync(page);
  await toThanks(page);
  await page.locator('.neu-af-token').first().click();
  await expect(page.locator('.toast.on')).toContainText('Marked Guest Number0 thanked.');
  const line = page.locator('[data-sync-line]');
  await expect(line).toHaveText('Saved on this device. We couldn’t reach your account, and we’ll try again.');
  await page.screenshot({ path: SHOTS + 'sync-failed.png' });
});

test('a plan only on this device has no failed account save to report', async ({ page }) => {
  await toThanks(page);
  await page.locator('.neu-af-token').first().click();
  await expect(page.locator('.toast.on')).toContainText('Marked Guest Number0 thanked.');
  await page.waitForTimeout(3000);
  await expect(page.locator('[data-sync-line]')).toHaveCount(0);
});
