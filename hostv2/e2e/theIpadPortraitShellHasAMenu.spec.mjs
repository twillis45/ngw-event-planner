// ─── THE IPAD SHELL, PORTRAIT: ONE PANE AND A MENU BUTTON (owner, 11/29/2026) ──
// Shell S3 (UX_12 "hostv2's shell and home"; UX_13 §1, which wins on tablets).
// Behind ?shell=new. From 768 to 1023 held upright there is one pane at a
// time. The pane's bar carries a menu button on its left, the place's name and
// the pane's one action on its right. The menu slides the same sidebar in over
// the page: the plan, search, the four places and the parts. The docked bar is
// gone. Approved renders: https://claude.ai/artifact/2txZ675EydzRP4v2jFH7Ey.
// The last test is the negative control: without the switch the bar is today's.
// Made-up plan; no real names, addresses or numbers.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EV = {
  id: 'cust-ipad-p', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(18),
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(8), totalBudget: 900, vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' }, { id: 'g1', name: 'Bo Reed', phone: '555-0101' }],
};

const boot = async (page, { w = 834, h = 1194, q = '?elegant=1&shell=new' } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(q);
  await settled(page);
};
const bar = (page) => page.locator('[data-shell-panebar="pane"]');
const menu = (page) => page.locator('[data-shell-menu]');
const side = (page) => page.locator('[data-shell-side]');
const place = (page, id) => side(page).locator(`[data-shell-place="${id}"]`);
const box = (l) => l.boundingBox();

test('one pane: the bar has the menu button, the place\'s name and the action; no docked bar', async ({ page }) => {
  await boot(page);
  await expect(bar(page)).toBeVisible();
  await expect(page.locator('[data-tt-bar]')).toHaveCount(0);
  await expect(page.locator('[data-shell-tabs]')).toHaveCount(0);
  // The sidebar is not on screen until the menu opens it.
  await expect(side(page)).not.toBeInViewport();
  await expect(bar(page)).toContainText('Next step');
  const m = await box(menu(page)); const b = await box(bar(page));
  expect(m.width).toBeGreaterThanOrEqual(44); expect(m.height).toBeGreaterThanOrEqual(44);
  expect(m.x - b.x).toBeLessThan(40);
  // The one action, at the right of the bar, at the top of the pane.
  const go = bar(page).locator('[data-pick-go]');
  await expect(go).toHaveText(/^Go with /);
  await expect(bar(page).locator('.cta')).toHaveCount(1);
  const g = await box(go);
  expect(b.x + b.width - (g.x + g.width)).toBeLessThanOrEqual(40);
  expect(g.y).toBeLessThan(120);
  expect(g.height).toBeGreaterThanOrEqual(44);
  // The question is on the pane; the rest of the board is on Your plan.
  await expect(page.locator('.hero .ask')).toBeVisible();
  await expect(page.locator('[data-who-confirmed]')).toBeHidden();
  await expect(page.locator('.bento')).toBeHidden();
  // The board starts below the bar: the bar covers nothing.
  const app = await box(page.locator('.app'));
  expect(app.y).toBeGreaterThanOrEqual(b.y + b.height - 1);
});

test('the menu slides the sidebar in with the four places, and choosing one closes it', async ({ page }) => {
  await boot(page);
  await menu(page).click();
  await expect(side(page)).toBeInViewport();
  await expect(side(page).locator('[data-shell-place]')).toHaveText(['Next step', 'Your plan', 'The Day', 'After']);
  await expect(menu(page)).toHaveAttribute('aria-expanded', 'true');
  await place(page, 'plan').click();
  await expect(side(page)).not.toBeInViewport();
  await expect(bar(page)).toContainText('Your plan');
  await expect(page.locator('[data-your-plan]')).toBeVisible();
  await expect(page.locator('[data-who-confirmed]')).toBeVisible();
  await expect(page.locator('.hero .ask')).toBeHidden();
  // Where you stand lives on Your plan, not on the question's pane.
  await expect(page.locator('.bento')).toBeVisible();
  await expect(page.locator('.bento')).toContainText('$900');
  for (const [id, label] of [['day', 'The Day'], ['after', 'After'], ['next', 'Next step']]) {
    await menu(page).click();
    await place(page, id).click();
    await expect(bar(page)).toContainText(label);
  }
  await expect(page.locator('.hero .ask')).toBeVisible();
});

test('the menu closes with Escape, with a tap outside it, and holds the parts and search', async ({ page }) => {
  await boot(page);
  await menu(page).click();
  await expect(side(page)).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(side(page)).not.toBeInViewport();
  await expect(menu(page)).toBeFocused();
  await menu(page).click();
  await page.locator('[data-shell-scrim]').click({ position: { x: 700, y: 600 } });
  await expect(side(page)).not.toBeInViewport();
  // Every section is a part in the menu, and one opens its section.
  await menu(page).click();
  expect(await side(page).locator('[data-side-section]').count()).toBeGreaterThan(6);
  await side(page).locator('[data-side-section="budget"]').click();
  await expect(side(page)).not.toBeInViewport();
  await page.keyboard.press('Escape');
  // Search, and the plan's name with its switcher.
  await menu(page).click();
  await side(page).locator('[data-shell-search]').click();
  await expect(page.locator('.palette-input')).toBeFocused();
  await page.keyboard.press('Escape');
  await menu(page).click();
  await side(page).locator('[data-shell-plan]').click();
  await expect(page.locator('[data-new-plan]')).toBeVisible();
});

test('while closed, the sidebar takes no tap and no focus', async ({ page }) => {
  await boot(page);
  await expect(side(page)).toHaveAttribute('inert', '');
  await menu(page).click();
  await expect(side(page)).not.toHaveAttribute('inert', '');
});

for (const [w, h] of [[820, 1180], [768, 1024]]) {
  test(`at ${w}x${h}: one pane, the menu button, and no sideways scroll`, async ({ page }) => {
    await boot(page, { w, h });
    await expect(bar(page)).toBeVisible();
    await expect(menu(page)).toBeVisible();
    await expect(side(page)).not.toBeInViewport();
    const sx = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth,
      ...[...document.querySelectorAll('.app, .board')].map((e) => e.scrollWidth - e.clientWidth)]);
    for (const d of sx) expect(d).toBeLessThanOrEqual(1);
  });
}

// The board fills its space (the new shell's half of aTallIPadGetsItsOwnBoard,
// 12/2/2026): held upright, the one pane's bar runs edge to edge, the page
// fills the screen under it, and the question sits between equal gutters.
for (const [w, h] of [[834, 1194], [820, 1180], [768, 1024]]) {
  test(`at ${w}x${h}: the one pane fills the screen, the question between equal gutters`, async ({ page }) => {
    await boot(page, { w, h });
    const b = await box(bar(page));
    const app = await box(page.locator('.app').first());
    const hero = await box(page.locator('.hero').first());
    expect(b.x, 'the bar starts at the edge').toBeLessThanOrEqual(1);
    expect(b.x + b.width, 'the bar runs to the other edge').toBeGreaterThanOrEqual(w - 1);
    expect(Math.abs(app.y - (b.y + b.height)), 'the page starts under the bar').toBeLessThanOrEqual(1);
    expect(app.y + app.height, 'the page fills the height').toBeGreaterThanOrEqual(h - 1);
    expect(Math.abs(hero.x - (w - hero.x - hero.width)), `gutters ${Math.round(hero.x)} / ${Math.round(w - hero.x - hero.width)}`).toBeLessThanOrEqual(1);
  });
}

// The flip (12/1/2026): the docked bar is the old view, ?shell=old for one release.
test('negative control: with ?shell=old the 834 portrait keeps its docked bar', async ({ page }) => {
  await boot(page, { q: '?elegant=1&shell=old' });
  await expect(page.locator('[data-tt-bar]')).toBeVisible();
  await expect(page.locator('[data-shell-panebar]')).toHaveCount(0);
  await expect(page.locator('[data-shell-menu]')).toHaveCount(0);
});
