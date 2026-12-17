// ─── THE IPAD SHELL'S KEYS, AND EVERY FEATURE KEPT (owner, 11/29/2026) ────────
// Shell S2/S3 (?shell=new on a tablet). UX_13 §4, owner: "Keep them." The keys
// never fire while she types in a field, and are shown once, quietly, at the
// foot of the pane (never on a phone):
//   ↑ ↓ the previous or next row · Enter opens it · / Find · Esc leaves the
//   field, closes the menu, or goes back · N, Y, M, X on Guests.
// Then every iPad feature of today's rail, bar and board, where the new shell
// keeps it ("Don't miss any current functionality"). Made-up plan.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EV = {
  id: 'cust-ipad-k', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(18),
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(8), totalBudget: 900, vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' }, { id: 'g1', name: 'Bo Reed', phone: '555-0101' }],
};

const boot = async (page, { w = 1194, h = 834, q = '?elegant=1&shell=new', ev = EV } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(q);
  await settled(page);
};
const side = (page) => page.locator('[data-shell-side]');
const place = (page, id) => side(page).locator(`[data-shell-place="${id}"]`);
const palette = (page) => page.locator('.palette-input');

test('/ opens Find, and never while she types in a field', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('/');
  await expect(palette(page)).toBeFocused();
  // Typing "/" in the palette's own field types it; it does not reopen anything.
  await page.keyboard.type('a/b');
  await expect(palette(page)).toHaveValue('a/b');
  await page.keyboard.press('Escape');
  await expect(palette(page)).toHaveCount(0);
});

test('↑ and ↓ walk the sidebar\'s rows, and Enter opens the one she is on', async ({ page }) => {
  await boot(page);
  await place(page, 'next').focus();
  await page.keyboard.press('ArrowDown');
  await expect(place(page, 'plan')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(place(page, 'day')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(place(page, 'plan')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(place(page, 'plan')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('[data-your-plan]')).toBeVisible();
  // From nowhere in particular, ↓ starts at the selected place.
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('ArrowDown');
  await expect(side(page).locator('[data-shell-row]:focus')).toHaveCount(1);
});

test('the keys do nothing while she types in a field', async ({ page }) => {
  await boot(page, { ev: { ...EV, guests: [] } });
  await side(page).locator('[data-side-section="guests"]').click();
  const add = page.locator('#addname');
  await expect(add).toBeVisible();
  await add.click();
  await page.keyboard.type('n/');
  await expect(add).toHaveValue('n/');
  await expect(palette(page)).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(add).toBeFocused();
});

test('Guests keeps N in the new shell', async ({ page }) => {
  // A list with no names yet has its add field on the page.
  await boot(page, { ev: { ...EV, guests: [] } });
  await side(page).locator('[data-side-section="guests"]').click();
  await expect(page.locator('#addname')).toBeVisible();
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('n');
  await expect(page.locator('#addname')).toBeFocused();
});

test('Guests keeps Y, M and X on the guest she is on, in the new shell', async ({ page }) => {
  // The split view opens on a guest, and the keys reply for them.
  await boot(page);
  await side(page).locator('[data-side-section="guests"]').click();
  await expect(page.locator('[data-guest][aria-selected="true"]')).toHaveCount(1);
  const id = await page.locator('[data-guest][aria-selected="true"]').getAttribute('data-guest');
  const rsvp = () => page.evaluate((gid) => {
    const ev = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0];
    return (ev.guests.find((g) => g.id === gid) || {}).rsvp;
  }, id);
  for (const [k, v] of [['m', 'Maybe'], ['x', 'No'], ['y', 'Yes']]) {
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press(k);
    await expect.poll(rsvp).toBe(v);
  }
});

test('Escape goes back from a section to the place she was on', async ({ page }) => {
  await boot(page);
  await side(page).locator('[data-side-section="budget"]').click();
  await expect(side(page).locator('[data-side-section="budget"]')).toHaveAttribute('aria-current', 'page');
  await page.locator('body').click({ position: { x: 1150, y: 20 } }).catch(() => {});
  await page.keyboard.press('Escape');
  await expect(page.locator('.hero .ask')).toBeVisible();
  await expect(place(page, 'next')).toHaveAttribute('aria-current', 'page');
});

test('the keys are shown once, quietly, at the foot of the pane, and never on a phone', async ({ page }) => {
  await boot(page);
  const keys = page.locator('[data-shell-keys]');
  await expect(keys).toHaveCount(1);
  await expect(keys).toContainText('/');
  await expect(keys).toContainText('Esc');
  const fs = await keys.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(fs).toBeGreaterThanOrEqual(11);
  await boot(page, { w: 390, h: 844 });
  await expect(page.locator('[data-shell-keys]')).toHaveCount(0);
});

test('portrait: Escape closes the menu, and the keys still work with it shut', async ({ page }) => {
  await boot(page, { w: 834, h: 1194 });
  await page.locator('[data-shell-menu]').click();
  await expect(side(page)).toBeInViewport();
  await page.keyboard.press('ArrowDown');
  await expect(side(page).locator('[data-shell-row]:focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(side(page)).not.toBeInViewport();
  await page.keyboard.press('/');
  await expect(palette(page)).toBeFocused();
});

test('every feature of today\'s rail stays: Icons only, Feeling stuck? and the pass of the plan', async ({ page }) => {
  await boot(page);
  // Icons only narrows the sidebar and Widen brings it back, as on today's rail.
  await side(page).getByRole('button', { name: 'Icons only' }).click();
  await expect(page.locator('.stagewrap')).toHaveAttribute('data-railmin', '1');
  expect((await side(page).boundingBox()).width).toBeLessThan(100);
  await side(page).getByRole('button', { name: 'Widen the menu' }).click();
  await expect(page.locator('.stagewrap')).toHaveAttribute('data-railmin', '0');
  // Feeling stuck? opens its help.
  await side(page).getByRole('button', { name: 'Feeling stuck?' }).click();
  await expect(page.locator('.sheet')).toBeVisible();
});

test('The sidebar\'s Your plan header goes to Your plan, and What\'s counted opens from the progress line there', async ({ page }) => {
  await boot(page);
  // The header navigates like every other sidebar entry (owner 12/17/2026); it no longer toggles the panel.
  await side(page).locator('[data-side-prog]').click();
  await expect(page.locator('.board[data-shell-view="plan"]')).toBeVisible();
  await expect(page.locator('#whats-counted')).not.toHaveClass(/open/);
  await page.locator('[data-yp-prog]').click();
  await expect(page.locator('#whats-counted')).toHaveClass(/open/);
  await expect(page.locator('#whats-counted')).toBeInViewport();
  await page.locator('[data-wc-bar]').click();
  await expect(page.locator('#whats-counted')).not.toHaveClass(/open/);
  await page.locator('[data-yp-prog]').click();
  await expect(page.locator('[data-your-plan] #whats-counted')).toBeVisible();
});

test('Your plan keeps Where you stand, the order, the risks and Who\'s confirmed', async ({ page }) => {
  await boot(page);
  await place(page, 'plan').click();
  await expect(page.locator('.bento')).toBeVisible();
  await expect(page.locator('.bento')).toContainText('14');
  await expect(page.locator('.bento')).toContainText('$900');
  await expect(page.locator('[data-who-confirmed]')).toBeVisible();
  // The parts are listed once, in the sidebar beside it (one door each), and
  // its labels are sentence case.
  await expect(page.locator('[data-your-plan] [data-yp-section]').first()).toBeHidden();
  await expect(side(page).locator('[data-side-section]').first()).toBeVisible();
  const caps = await page.locator('.board *:visible').evaluateAll((es) => es.filter((e) => getComputedStyle(e).textTransform === 'uppercase' && e.textContent.trim()).map((e) => e.textContent.trim()));
  expect(caps).toEqual([]);
});

test('the privacy note is a row in the page on an iPad too, over no control', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1194, height: 834 });
  await page.route(/posthog\.com/, (r) => r.fulfill({ status: 200, body: '{}' }));
  await page.route(/^http:\/\/ngw\.test(:\d+)?\//,
    async (r) => r.fulfill({ response: await r.fetch({ url: r.request().url().replace('ngw.test', '127.0.0.1') }) }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(baseURL.replace('127.0.0.1', 'ngw.test') + '?elegant=1&shell=new');
  await settled(page);
  const row = page.locator('[data-privacy-row]');
  await expect(row).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-toast-dim]')).toHaveCount(0);
  expect(await row.evaluate((r) => !!r.closest('.app'))).toBe(true);
  await row.getByRole('button', { name: 'Dismiss' }).click();
  await expect(row).toHaveCount(0);
});
