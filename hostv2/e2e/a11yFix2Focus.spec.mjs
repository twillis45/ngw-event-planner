// ─── FOCUS NEVER DROPS TO THE BODY, AND WHAT IS SAID IS ANNOUNCED (?neu=1; reviewer 12/12/2026, fix 2, defects 3 and 7) ─────────────────
// Six places left the keyboard on the body when the control it was on went away: "Sent it?" Yes, "Sent it?" Not yet, "Change the count",
// Enter in the count field, the recap publish, and "A different amount" on the desktop Next step. In each, focus goes to the control that
// remains or to the next one, and "Mark all" and its Undo are unchanged (theDepthLookReadsAloud). Then: the page header comes before the
// dock in the tab order, and "Sent it?" is said through the one live region. Made-up plans only (@example.com).
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { boot, planOf, guestsOf, SHOTS2 } from './a11yKit.mjs';

const where = (page) => page.evaluate(() => {
  const a = document.activeElement;
  if (!a || a === document.body) return 'BODY';
  return a.tagName + '.' + String(a.className).split(' ')[0] + '[' + (a.getAttribute('aria-label') || a.getAttribute('data-neu-ax-focus') != null && 'ax-focus' || (a.textContent || '').trim().slice(0, 20)) + ']';
});
const phone = { width: 390, height: 844 };
const NOW = () => ({ date: dateIn(-2) });
const toThanks = async (page) => {
  await boot(page);
  await page.getByLabel('Number who came').fill('12');
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.shell-line')).toBeHidden({ timeout: 12_000 });
};
// the send run, armed and returned to (the same trick afterClicks uses): Sent it? is up
const askSentIt = async (page) => {
  await toThanks(page);
  await page.locator('[data-thanks-open]').click();
  const run = page.locator('[data-thanks-run]');
  await expect(run).toBeVisible();
  await page.evaluate(() => { document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="sms:"], a[href^="mailto:"]'); if (a) e.preventDefault(); }, true); });
  await run.getByRole('button', { name: 'Copy', exact: true }).click();
  await page.evaluate(async () => {
    const set = (v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => v === 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); };
    set('hidden'); await new Promise((r) => setTimeout(r, 50)); set('visible'); window.dispatchEvent(new Event('focus'));
  });
  await expect(run.getByText('Sent it?')).toBeVisible();
  return run;
};

test('Sent it? Yes: focus moves on to the next guest’s note, not the body', async ({ page }) => {
  const run = await askSentIt(page);
  await run.getByRole('button', { name: 'Yes', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(run.getByText('Sent it?')).toHaveCount(0);
  await page.waitForTimeout(200);
  const w = await where(page);
  console.log('SENT IT YES focus: ' + w);
  expect(w, 'focus after Yes').not.toBe('BODY');
  expect(await page.evaluate(() => !!document.activeElement.closest('[data-thanks-run]')), 'and it is still in the thank-you run').toBe(true);
});

test('Sent it? Not yet: focus goes to the Mark thanked key that remains', async ({ page }) => {
  const run = await askSentIt(page);
  await run.getByRole('button', { name: 'Not yet' }).focus();
  await page.keyboard.press('Enter');
  await expect(run.getByText('Sent it?')).toHaveCount(0);
  await page.waitForTimeout(200);
  const w = await where(page);
  console.log('SENT IT NOT YET focus: ' + w);
  expect(w, 'focus after Not yet').not.toBe('BODY');
  expect(await page.evaluate(() => document.activeElement.hasAttribute('data-thanks-mark')), 'it is Mark thanked').toBe(true);
});

const ONLY_COUNT = () => planOf({ ...NOW(), id: 'e2e-a11y2-count', guests: guestsOf(12).map((g) => ({ ...g, thankYouSent: true })), recapNote: 'What a night.', lessons: 'Ice.' });

test('Change the count: focus goes into the count field it opens', async ({ page }) => {
  await boot(page, { plan: ONLY_COUNT() });
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('.toast').first()).toBeHidden({ timeout: 15_000 });
  await page.locator('[data-step-row="turnout"]').click();
  await expect(page.locator('[data-turnout-change]')).toBeVisible();
  await page.locator('[data-turnout-change]').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Number who came')).toBeVisible();
  await page.waitForTimeout(200);
  const w = await where(page);
  console.log('CHANGE THE COUNT focus: ' + w);
  expect(w, 'focus after Change the count').not.toBe('BODY');
  expect(await page.evaluate(() => document.activeElement.classList.contains('neu-af-count')), 'it is the count field').toBe(true);
});

test('Enter in the count field: focus stays on the page, first time and when correcting', async ({ page }) => {
  await boot(page);
  const field = page.getByLabel('Number who came');
  await field.fill('11');
  await field.press('Enter');
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(200);
  const first = await where(page);
  console.log('ENTER IN COUNT (first) focus: ' + first);
  expect(first, 'focus after the first Enter').not.toBe('BODY');
  expect(await page.evaluate(() => !!document.activeElement.closest('[data-after-neu]')), 'in the After page').toBe(true);
});

test('Enter in the count field while correcting: focus stays on the page', async ({ page }) => {
  await boot(page, { plan: ONLY_COUNT() });
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('.toast').first()).toBeHidden({ timeout: 15_000 });
  await page.locator('[data-step-row="turnout"]').click();
  await page.locator('[data-turnout-change]').click();
  const field = page.getByLabel('Number who came');
  await field.fill('9');
  await field.press('Enter');
  await expect(page.locator('.neu-af-hero')).toContainText('9 came.');
  await page.waitForTimeout(200);
  const w = await where(page);
  console.log('ENTER IN COUNT (correcting) focus: ' + w);
  expect(w, 'focus after Enter while correcting').not.toBe('BODY');
  expect(await page.evaluate(() => !!document.activeElement.closest('[data-after-neu]')), 'in the After page').toBe(true);
});

test('Publishing an edited recap from a reopened step: focus stays on the page', async ({ page }) => {
  await boot(page, { plan: ONLY_COUNT() });
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('.toast').first()).toBeHidden({ timeout: 15_000 });
  await page.locator('[data-step-row="recap"]').click();
  await page.locator('#v2-recap-note').fill('Mine, edited.');
  await page.locator('[data-recap-publish]').focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].recapNote || ''))).toBe('Mine, edited.');
  await page.waitForTimeout(300);
  const w = await where(page);
  console.log('RECAP PUBLISH (reopened) focus: ' + w);
  expect(w, 'focus after publishing').not.toBe('BODY');
  expect(await page.evaluate(() => !!document.activeElement.closest('[data-after-neu], .toast')), 'on the page or its Undo').toBe(true);
});

test('Publishing the recap by keyboard: focus stays on the page', async ({ page }) => {
  await boot(page, { plan: planOf({ ...NOW(), id: 'e2e-a11y2-recap', guests: guestsOf(12).map((g) => ({ ...g, thankYouSent: true })) }) });
  await page.getByLabel('Number who came').fill('12');
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('[data-after-neu][data-after-step="recap"]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(600);
  await page.locator('[data-recap-publish]').focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].recapNote || ''))).not.toBe('');
  await page.waitForTimeout(300);
  const w = await where(page);
  console.log('RECAP PUBLISH focus: ' + w);
  expect(w, 'focus after publishing').not.toBe('BODY');
  expect(await page.evaluate(() => !!document.activeElement.closest('[data-after-neu], .toast')), 'on the page or its Undo').toBe(true);
});

test('A different amount on the desktop Next step: focus goes into the screen it opens', async ({ page }) => {
  const plan = { id: 'e2e-a11y2-budget', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4), startTime: '15:00', startTimeSource: 'host',
    venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
    guests: guestsOf(12), vendors: [], budget: [], timeline: [] };
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
  await page.waitForTimeout(800);
  const other = page.locator('.optrow', { hasText: 'A different amount' }).first();
  await expect(other).toBeVisible({ timeout: 15_000 });
  await other.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('[data-budget-plan]')).toHaveCount(0, { timeout: 10_000 });
  await page.waitForTimeout(400);
  const w = await where(page);
  console.log('A DIFFERENT AMOUNT focus: ' + w);
  await page.screenshot({ path: SHOTS2 + 'focus-different-amount.png' });
  expect(w, 'focus after A different amount').not.toBe('BODY');
});

// ─── DEFECT 7: THE PAGE HEADER COMES BEFORE THE DOCK IN THE TAB ORDER; "SENT IT?" IS SAID ──────────────────────────────────────────
// owner 12/26/2026 ("Approve the quiet iPad version"): upright at 820 there is no dock and no Search key on the page (both are in the side view), so
// what is held there is that the menu button, which opens them, is the first thing tabbed to.
test('After thanks at 820: the menu button comes first in the tab order, and there is no dock', async ({ page }) => {
  await boot(page, { vp: { width: 820, height: 1180 } });
  await page.getByLabel('Number who came').fill('12');
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
  await page.reload(); await page.waitForTimeout(2500);
  await expect(page.locator('[data-shell-tabs]')).toHaveCount(0);
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.hasAttribute('data-shell-menu'))).toBe(true);
});
for (const vp of [phone]) {
  test('After thanks at ' + vp.width + ': Search and the title come before the dock tabs when the page is opened and tabbed', async ({ page }) => {
    await boot(page, { vp });
    await page.getByLabel('Number who came').fill('12');
    await page.locator('[data-turnout-record]').click();
    await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.shell-line')).toBeHidden({ timeout: 12_000 });
    await page.waitForTimeout(600);
    // the host comes back to the page: nothing is focused, and the walk starts at the top of the document
    await page.reload(); await page.waitForTimeout(2500);
    const seq = [];
    // (30, not 10: on the upright iPad After carries its steps plate above the step, so the page has more keys before the dock)
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab');
      seq.push(await page.evaluate(() => { const a = document.activeElement; return a === document.body ? 'BODY' : a.getAttribute('data-shell-tab') ? 'DOCK' : a.hasAttribute('data-phone-search') ? 'SEARCH' : a.classList.contains('tt-title') ? 'TITLE' : 'PAGE'; }));
    }
    console.log('TAB ORDER ' + vp.width + ': ' + seq.join(' > '));
    const first = (k) => seq.indexOf(k);
    expect(first('SEARCH'), 'Search is reached').toBeGreaterThanOrEqual(0);
    expect(first('DOCK'), 'the dock is reached').toBeGreaterThanOrEqual(0);
    expect(first('SEARCH'), 'Search before the first dock tab').toBeLessThan(first('DOCK'));
    expect(first('TITLE'), 'the title before the first dock tab').toBeLessThan(first('DOCK'));
  });
}

test('after the step moves on, one Shift+Tab from where focus lands reaches the page header, not a dock tab', async ({ page }) => {
  await toThanks(page);
  await page.waitForTimeout(300);
  await page.keyboard.press('Shift+Tab');
  const seq = [await page.evaluate(() => { const a = document.activeElement; return a === document.body ? 'BODY' : a.getAttribute('data-shell-tab') ? 'DOCK' : a.hasAttribute('data-phone-search') ? 'SEARCH' : a.classList.contains('tt-title') ? 'TITLE' : 'PAGE'; })];
  console.log('SHIFT+TAB after the step moves on: ' + seq.join(' > '));
  expect(seq[0], 'one Shift+Tab').not.toBe('DOCK');
});

test('"Sent it?" is said through the one live region when it appears', async ({ page }) => {
  await toThanks(page);
  await page.locator('[data-thanks-open]').click();
  const run = page.locator('[data-thanks-run]');
  await expect(run).toBeVisible();
  await page.evaluate(() => { document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="sms:"], a[href^="mailto:"]'); if (a) e.preventDefault(); }, true); });
  const live = page.locator('#neu-ax-live');
  await run.getByRole('button', { name: 'Copy', exact: true }).click();
  await page.waitForTimeout(300);
  await page.evaluate(async () => {
    const set = (v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => v === 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); };
    set('hidden'); await new Promise((r) => setTimeout(r, 50)); set('visible'); window.dispatchEvent(new Event('focus'));
  });
  await expect(run.getByText('Sent it?')).toBeVisible();
  await expect(live, 'the live region says it').toContainText('Sent it?');
  expect(await live.getAttribute('aria-live')).toBe('polite');
});
