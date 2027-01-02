// The age groups' − and + stand in one column each, each row's words sit level with its keys, rows do not touch, and the question
// does not touch what is above it (1/2/2027). Its own viewports, 390x844 and 1440x900.
import { test, expect, dateIn, settled, openSectionByName } from './fixtures.mjs';

const EV = { id: 'ev-ages', name: 'Cookout', type: 'The Cookout', date: dateIn(30), guestMode: 'count', guestEstimate: 20, guestCount: 20,
  guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10), venue: 'Home', venueKind: 'home', budget: [], vendors: [], guests: [], timeline: [] };

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`${viewport.width}px: every − and every + line up`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript((e) => {
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
      localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1');
      localStorage.setItem('ngw-v2-welcomed', '1');
    }, EV);
    await page.goto('?elegant=1');
    await settled(page);
    await openSectionByName(page, 'Guests & invite', { settle: 700 });
    // the ages question waits until the page's other questions are answered or put off
    const ask = page.getByRole('button', { name: 'Any ages to plan for?' }).first();
    for (let i = 0; i < 6 && !(await ask.isVisible()); i++) {
      await page.getByRole('button', { name: 'Decide later' }).first().click();
      await page.waitForTimeout(500);
    }
    await page.getByRole('button', { name: 'Any ages to plan for?' }).first().click();
    const ages = page.locator('[data-age-groups]').first();
    const m = await ages.evaluate((root) => {
      const box = (el) => el.getBoundingClientRect();
      const mid = (r) => r.top + r.height / 2;
      const groups = [...root.querySelectorAll('[role="group"]')];
      const off = groups.flatMap((g) => { const k = mid(box(g.querySelector('button'))); return [...g.querySelectorAll('span')].map((x) => Math.abs(mid(box(x)) - k)); });
      const gaps = groups.slice(1).map((g, i) => box(g).top - box(groups[i]).bottom);
      const ask = box(root.querySelector('button[aria-expanded]'));
      // the nearest thing drawn above the question, in its own column
      const above = [...document.querySelectorAll('button, h1, h2, h3, p, [role="group"]')].filter((el) => !root.contains(el))
        .map(box).filter((r) => r.height > 0 && r.bottom <= ask.top + 1 && r.right > ask.left && r.left < ask.right).map((r) => ask.top - r.bottom);
      return { off: Math.round(Math.max(...off)), gap: Math.round(Math.min(...gaps)), above: Math.round(Math.min(...above)) };
    });
    expect.soft(m.off, 'words level with their keys').toBeLessThanOrEqual(2);
    expect.soft(m.gap, 'rows apart').toBeGreaterThanOrEqual(6);
    expect.soft(m.above, 'the question stands apart').toBeGreaterThanOrEqual(8);
    for (const which of ['Fewer', 'More']) {
      const keys = ages.getByRole('button', { name: new RegExp(`^${which}: `) });
      await expect(keys).toHaveCount(4);
      const lefts = await keys.evaluateAll((els) => els.map((b) => Math.round(b.getBoundingClientRect().left)));
      expect.soft([which, Math.max(...lefts) - Math.min(...lefts)], lefts.join(' ')).toEqual([which, 0]);
    }
    await ages.getByRole('button', { name: 'More: Elders' }).scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(500);
    await page.screenshot({ path: test.info().outputPath('ages.png') });
  });
}
