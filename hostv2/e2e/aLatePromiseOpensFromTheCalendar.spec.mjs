// ─── A LATE PROMISE ON THE CALENDAR OPENS ON ITSELF AND CAN BE MARKED ───────
// Owner, 12/26/2026, iPad, depth look, the retirement sample: the Calendar's
// Past due listed "Tasting(s) complete" and nothing could mark it.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

// Past due: the month view's list, or the Today view's Late group on an upright iPad.
const LATE = '[data-cal-late], [data-today-group="late"]';
const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-retirement-party');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?neu=1');
  await settled(page);
  // The idle face stands in front on a first load only.
  const open = page.getByRole('button', { name: 'Open the plan' });
  if (await open.count()) await open.click();
  await settled(page);
};
const openCalendar = async (page) => {
  await openSectionByName(page, 'Calendar');
  const cal = page.locator('[data-calendar]');
  await expect(cal).toBeVisible();
  const fold = cal.locator('[data-cal-late-fold]');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) === 'false') await fold.click();
  return cal;
};

for (const [w, h] of [[1180, 820], [820, 1180]])
test(`past due: the row opens the vendor card on that item, and Mark done clears it — ${w}x${h}`, async ({ page }) => {
  await boot(page, w, h);
  let cal = await openCalendar(page);
  const name = 'Hearthstone Catering Co.: Tasting(s) complete';
  await cal.locator(LATE).getByRole('button', { name }).click();
  // The landed anchor IS the asked item: first on its card, on screen.
  const item = page.locator('[id="v-promises-ev-x-retirement-party-v2"][data-promise="tastings_complete"]');
  await expect(item).toHaveCount(1);
  await expect(item).toBeInViewport();
  await item.getByRole('button', { name: 'Mark done' }).click();
  await expect(page.locator('[id="v-promises-ev-x-retirement-party-v2"]')).not.toHaveAttribute('data-promise', 'tastings_complete');
  await boot(page, w, h);
  cal = await openCalendar(page);
  await expect(cal.locator(LATE).getByText(name)).toHaveCount(0);
  await expect(cal.locator(LATE).getByText('ClearTone AV Rentals: Tasting(s) complete')).toHaveCount(1);
});
