// ─── YOUR PLAN IS A COLUMN AND A PANEL BESIDE IT (owner, 12/2/2026) ────────────
//
// Under ?shell=new, Your plan was one column ~1,070 wide: Where you stand ran the
// width of the screen and pushed Who's confirmed halfway down. Approved instead
// ("Yes, render it", then "go with recommended"), the same shape as Next step:
//   from 1280 wide  the plan's work in one column (760 max), Where you stand in a
//                   320 panel beside it, top-aligned with the title. The part
//                   chips are not in the panel: the sidebar beside it lists every
//                   part with its state (UX_11 rule 8).
//   under 1280      unchanged: one column, the chips in Where you stand.
// The sample plan is the shipped test-day-before-vendors.
import { test, expect, settled } from './fixtures.mjs';

const boot = async (page, { w, h, shell = true }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto(shell ? '?elegant=1&shell=new' : '?elegant=1');
  await settled(page);
  if (shell) {
    await page.getByRole('button', { name: 'Your plan', exact: true }).first().click();
    await settled(page);
  }
};

const BOARD = '.board[data-shell-view="plan"]';
const box = (page, sel) => page.locator(sel).first().boundingBox();
const shownCount = (page, sel) => page.locator(sel).evaluateAll((els) => els.filter((e) => e.checkVisibility()).length);

for (const [w, h] of [[1440, 900], [1920, 1080]]) {
  test(`${w}: Where you stand sits beside the column, top-aligned, without the part chips`, async ({ page }) => {
    await boot(page, { w, h });
    const head = await box(page, `${BOARD} .yp-head`);
    const who = await box(page, `${BOARD} .who-confirmed`);
    const panel = await box(page, `${BOARD} .bento`);
    expect(head.width, 'the column is 760 at most').toBeLessThanOrEqual(760);
    expect(Math.round(panel.width)).toBe(320);
    expect(panel.x, 'the panel is to the right of the column').toBeGreaterThanOrEqual(head.x + head.width);
    expect(panel.x - (head.x + head.width), 'beside it, not across the screen').toBeLessThan(80);
    expect(Math.abs(panel.y - head.y), 'top-aligned with the title').toBeLessThanOrEqual(24);
    // Who's confirmed comes straight under the title, not under Where you stand.
    expect(who.y).toBeLessThan(head.y + head.height + 40);
    expect(who.x).toBeCloseTo(head.x, 0);
    // The panel keeps the count, Guests and Budget; the chips stay in the sidebar.
    await expect(page.locator(`${BOARD} .bento .tile-b`)).toBeVisible();
    await expect(page.locator(`${BOARD} .bento .tile-c`)).toBeVisible();
    expect(await shownCount(page, `${BOARD} .bento .part-chips`)).toBe(0);
    // Its title is a section heading, the size of Who's confirmed's (owner: it "blends in").
    const size = (sel) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(await size(`${BOARD} .bento .tile-a > .t-label`), 'the section size, 20').toBe(20);
    // Every part is still one tap away, from the sidebar's list.
    await expect(page.getByText('Food, drinks & supplies', { exact: true }).first()).toBeVisible();
  });
}

test('1194: under 1280 the layout is unchanged, chips and all', async ({ page }) => {
  await boot(page, { w: 1194, h: 834 });
  const head = await box(page, `${BOARD} .yp-head`);
  const panel = await box(page, `${BOARD} .bento`);
  expect(panel.y, 'under the title').toBeGreaterThanOrEqual(head.y + head.height - 1);
  expect(Math.abs(panel.x - head.x), 'in the one column').toBeLessThanOrEqual(1);
  expect(await shownCount(page, `${BOARD} .bento .part-chips`)).toBe(1);
});

// NEGATIVE CONTROL: the default shell has no Your plan view and is unchanged.
test('default shell, 1440: no plan view, the board keeps its own Where you stand', async ({ page }) => {
  await boot(page, { w: 1440, h: 900, shell: false });
  expect(await page.locator(BOARD).count()).toBe(0);
  expect(await shownCount(page, '.bento .part-chips'), 'the default board keeps its chips').toBe(1);
});
