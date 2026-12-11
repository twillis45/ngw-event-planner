import { test, expect } from './fixtures.mjs';

// ─── THE HEARD EDITOR OPENS ABOVE THE PINNED BUTTON (owner review, 12/10/2026) ─
// On What I heard, "Put my plan together" is pinned to the foot of the screen
// (`.create-submitbar`, sticky), 120 to 137px tall. Tapping a row (Date, Town,
// Staying over) opens its editor in place; on a short phone the editor opened
// BEHIND the button and nothing scrolled it into view (360x640: editor 451 to 532,
// button from 447). The editor now scrolls itself clear of the bar (CreatePage
// revealAboveBar; its scroll margin is the bar's own height), and the last line
// of the screen can always scroll fully above the bar.
// THE MEASURE, not a look: the editor's box and the bar's box, in the viewport.
// Its own viewports: 390x844 and 360x640. Page clock pinned.
const TEXT = 'Couples trip to Lisbon for me and my wife';
const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.clock.setFixedTime(new Date('2026-12-10T12:00:00'));
  await page.goto('./?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder(/crab feast/i).first().fill(TEXT);
  await expect(page.locator('.create-submitbar')).toBeVisible();
  await page.waitForTimeout(500);
};
const box = (page, sel) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });

for (const vp of [[390, 844], [360, 640]]) {
  test(`${vp.join('x')}: an opened row's editor sits fully above the pinned button`, async ({ page }) => {
    await boot(page, vp);
    for (const row of ['Date', 'Town', 'Staying over']) {
      await page.getByRole('button', { name: new RegExp(`^${row}`) }).first().click();
      await expect(page.locator('.heard-editor')).toHaveCount(1);
      // the scroll that brings it into view settles
      await page.waitForTimeout(600);
      const ed = await box(page, '.heard-editor');
      const bar = await box(page, '.create-submitbar');
      expect(ed.top, `${row} editor starts on screen`).toBeGreaterThanOrEqual(0);
      expect(ed.bottom, `${row} editor ends above the pinned button (${ed.bottom} vs ${bar.top})`).toBeLessThanOrEqual(bar.top + 1);
    }
  });

  test(`${vp.join('x')}: the last line scrolls fully above the pinned button`, async ({ page }) => {
    await boot(page, vp);
    const r = await page.evaluate(() => {
      const bar = document.querySelector('.create-submitbar');
      let sc = bar; while (sc && sc !== document.body && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement;
      sc = sc || document.scrollingElement;
      sc.scrollTop = sc.scrollHeight;
      const stage = document.querySelector('.create-stage');
      const content = [...stage.children].filter((k) => k !== bar && k.getBoundingClientRect().height > 0);
      const last = content[content.length - 1].getBoundingClientRect();
      return { lastBottom: last.bottom, barTop: bar.getBoundingClientRect().top };
    });
    expect(r.lastBottom).toBeLessThanOrEqual(r.barTop + 1);
  });
}
