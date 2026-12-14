// ─── THE PHONE IS THE FLAGSHIP AND DOES NOT CHANGE (390x844): Compare and Drafts stay cards with their own chips and their own one-at-a-time Keep ───
// Written alongside the desktop/iPad redesign and passing on the cards build BEFORE it (12/13/2026): a guard, not a failing-first spec.
// It fails the moment the rows, the tab answers, the panel, the checkboxes or the Keep bar leak into the phone.
import { test, expect } from '@playwright/test';
import { boot, pasteDrafts, rows, saved, geometry, KEPT4, REAL, withOptions, PHONE } from './flightsBuildKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

test('phone drafts: cards with a Keep this one each, the chip row, the inline Filters panel; no checkboxes, no bar, no tab answers, no Kept rows', async ({ page }) => {
  const fl = await boot(page, PHONE); await pasteDrafts(page, fl);
  await expect(rows(fl)).toHaveCount(10);
  const g = await geometry(rows(fl).first()); expect(g.w, 'a card fills the column').toBeGreaterThan(300); expect(g.h, 'a card is tall: it is not a row').toBeGreaterThan(150);
  expect(await rows(fl).first().getByRole('button', { name: /^Keep this one/ }).isVisible()).toBe(true);
  await expect(fl.locator('input[type="checkbox"]:visible')).toHaveCount(0); await expect(fl.locator('[data-keep-bar]:visible')).toHaveCount(0);
  await expect(fl.locator('[data-tab-answer]:visible')).toHaveCount(0);
  await expect(fl.locator('[data-filter-stops="0"]')).toBeVisible();                                   // the stops chip row sits above the fares
  await fl.locator('[data-filters-toggle]').click(); await expect(fl.locator('[data-filters-panel]')).toBeVisible();
  expect(await fl.locator('[data-filters-panel]').getAttribute('role'), 'inline on the phone, not a dialog').toBeNull();
  await expect(fl.locator('[data-filters-panel] [data-filter-stops]')).toHaveCount(0);
  // Keep this one still keeps ONE and goes to Compare, and removes it from the list
  await fl.locator('[data-filters-toggle]').click();
  await rows(fl).first().getByRole('button', { name: /^Keep this one/ }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'compare'); expect((await saved(page)).flights.options).toHaveLength(1);
  await fl.locator('[data-back-to-drafts]').click(); await expect(rows(fl).locator(':scope:visible')).toHaveCount(9);
});

test('phone compare: cards with "Use this one · Flights becomes", plain chips, no panel, no change list; the chosen button still reads Chosen', async ({ page }) => {
  const fl = await boot(page, { ...PHONE, trip: withOptions(KEPT4) });
  const g = await geometry(fl.locator('[data-fare-row]').first()); expect(g.h).toBeGreaterThan(200); expect(g.w).toBeGreaterThan(300);
  await expect(fl.getByRole('button', { name: /^Use this one · Flights becomes \$1,366/ })).toBeVisible();
  await expect(fl.locator('[data-flights-panel]:visible')).toHaveCount(0); await expect(fl.locator('[data-flights-changes]')).toBeHidden();
  await expect(fl.locator('[data-compare-sort-key]')).toHaveCount(4); await expect(fl.locator('[data-tab-answer]:visible')).toHaveCount(0);
  await fl.getByRole('button', { name: /^Use this one · Flights becomes \$1,366/ }).click(); await expect(fl).toHaveAttribute('data-flights-stage', 'choose');
  await fl.getByRole('button', { name: /^Undo/ }).click();
  await expect(fl.getByRole('button', { name: 'Chosen' })).toHaveCount(1); await expect(fl.locator('[data-chosen-tag]:visible')).toHaveCount(0);
});
