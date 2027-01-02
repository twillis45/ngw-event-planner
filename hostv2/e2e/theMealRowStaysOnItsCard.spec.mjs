// ─── THE MEAL ROW STAYS ON ITS CARD (review of the approved wording, 1/2/2027) ──
// A restaurant meal with no price is a row in the full Your money sheet. On a phone "Add the price per person when you have it."
// ran past the row and squeezed the title to a word a line. The sentence wraps under the title.
import { test, expect, settled, openSectionByName, sheetSettled, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'meal-row', name: 'Rosa’s 40th', type: 'Birthday', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 5000,
  venue: 'Juniper Table', venueKind: 'venue', venueType: 'restaurant', venueConfirmed: true, foodChoices: {} };

const boot = async (page, look) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto(look);
  await settled(page);
};
const MEAL_LINE = 'fa-catering';
const mealLineIsInView = async (page) => {
  await sheetSettled(page);
  const line = page.locator('[data-food-open="' + MEAL_LINE + '"]');
  await expect(line).toBeInViewport();
  // Its amount is a head count, so no portion meter runs on it ("About 1.05 guests … a guest").
  await expect(line.locator('[data-ni-meter], [data-ni-meter-none]')).toHaveCount(0);
  await expect(line).not.toContainText(/guests[^.]*a guest/);
};
// The parts page (the default since 12/1/2026) has its own copy of the row; it lands the same way.
for (const [name, look] of [['flat', '?elegant=1'], ['depth', '?elegant=1&neu=1']]) {
  test(`the parts page's meal row lands on the meal at 390, ${name} look`, async ({ page }) => {
    await boot(page, look);
    await openSectionByName(page, 'Your money', { settle: 700 });
    await page.locator('[data-parts-kit="money"] [data-row="meal"]').click();
    await mealLineIsInView(page);
  });
}

for (const [name, look] of [['flat', '?elegant=1&parts=old'], ['depth', '?elegant=1&neu=1&parts=old']]) {
  test(`the meal row's words stay inside it at 390, ${name} look`, async ({ page }) => {
    await boot(page, look);
    await openSectionByName(page, 'Your money', { settle: 700 });
    const row = page.locator('.sheet [data-row="meal"]');
    await row.scrollIntoViewIfNeeded();
    const got = await row.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const [title, sub] = el.querySelector('.line').children;
      const t = title.getBoundingClientRect(), s = sub.getBoundingClientRect();
      return { past: Math.round(Math.max(s.right - box.right, t.right - box.right, el.scrollWidth - el.clientWidth)), under: s.top >= t.bottom - 1, title: Math.round(t.width), row: Math.round(box.width) };
    });
    if (process.env.SHOT) await row.screenshot({ path: `${process.env.SHOT}/meal-${name}.png` });
    expect(got.past, JSON.stringify(got)).toBeLessThanOrEqual(0);
    expect(got.under, JSON.stringify(got)).toBe(true);
    expect(got.title, JSON.stringify(got)).toBeGreaterThan(got.row / 2);
    // Its tap lands on the meal itself: that line is on screen, opened (owner, 1/1/2027; review of 1/2/2027).
    await row.click();
    await expect(page.getByText('This screen stopped working.')).toHaveCount(0);
    await mealLineIsInView(page);
  });
}
