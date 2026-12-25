// ─── A TICKED SHOP STEP IS DONE ONLY WHILE ITS LINES ARE BOUGHT (owner report, 12/25/2026) ───────────────
// A brunch timeline showed "Shop the groceries and drinks on your list" green, "Done · Mon, Dec 28", while the shopping page said
// "21 left". Here a brunch is made the way a host makes one, the shop step is ticked in storage with nothing bought (the state the
// report describes), and the checklist is read in the depth look: the row must not be a record ("Done ·"), and the stored tick must
// be left exactly as it was. With the shell's read of its event (withDerivedDone in HostShellV2) removed, this goes red.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

const TEXT = 'brunch for 10 on a Saturday';
const savedEvent = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));

test('a shop step ticked with nothing bought is open on the checklist, and the stored tick is untouched', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-13T12:00:00'));
  await page.addInitScript(() => { sessionStorage.setItem('ngw-neu-calm-seen', '1'); });
  await page.goto('./?neu=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder(/crab feast/i).first().fill(TEXT);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
  const ev = await savedEvent(page);
  const shop = ev.timeline.find((t) => /^pbt-.*-t_shop$/.test(t.id));
  expect(shop, 'the brunch has its shop step').toBeTruthy();
  expect(Object.values(ev.foodGot || {}).filter(Boolean).length, 'nothing is bought').toBe(0);

  // The report: the step is ticked in storage, the list is not.
  await page.evaluate((id) => {
    const all = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
    const e = all[all.length - 1];
    e.timeline = e.timeline.map((t) => (t.id === id ? { ...t, done: true } : t));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(all));
  }, shop.id);
  await page.reload();
  await settled(page);

  await page.locator('[data-shell-place="plan"], [data-shell-tab="plan"]').first().click({ timeout: 8000 });
  await page.getByRole('button', { name: /^Your checklist/ }).first().click({ timeout: 8000 });
  await page.waitForTimeout(1200);
  const phases = page.locator('[data-neu-ck-phase]');
  const row = page.locator('[data-step-row="' + shop.id + '"]');
  for (let i = 0; i < await phases.count() && !(await row.count()); i++) { if ((await phases.nth(i).getAttribute('aria-expanded')) !== 'true') await phases.nth(i).click(); }
  await expect(row, 'the shop step is listed').toHaveCount(1);
  await expect(row, 'it is not a "Done ·" record').not.toHaveAttribute('data-step-record', '');
  await expect(row).not.toContainText(/Done/);
  await expect(row.locator('.neu-light'), 'and its light is not the green done light').not.toHaveClass(/is-done/);

  // Reading is not writing: the host's stored tick is exactly what it was.
  const after = await savedEvent(page);
  expect(after.timeline.find((t) => t.id === shop.id).done, 'the stored tick is untouched').toBe(true);
  expect(after.timeline.some((t) => t._tickKept), 'no read marker is saved').toBe(false);
});
