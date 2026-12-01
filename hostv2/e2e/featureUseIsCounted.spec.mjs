// ─── FEATURE USE IS COUNTED (owner, 11/16/2026: "add analytics") ────────────
// In the browser, not just in source: opening a section records which one,
// and adding the plan to a calendar records how. Read from the dev tap
// (window.__NGW_TRACK__), since this runs on localhost where PostHog is off.
// Nothing recorded carries a name, an email or a body.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

test('opening the Calendar and adding the plan to a calendar are counted, kind only', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-retirement-party');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calendar');
  await expect(page.locator('[data-calendar]')).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-cal-ics]').click()]);
  expect(dl.suggestedFilename()).toMatch(/\.ics$/);
  const tap = await page.evaluate(() => window.__NGW_TRACK__ || []);
  expect(tap.filter((t) => t.event === 'section_opened' && t.section === 'calendar').length).toBeGreaterThanOrEqual(1);
  expect(tap.filter((t) => t.event === 'calendar_added' && t.how === 'file')).toHaveLength(1);
  for (const t of tap.filter((x) => ['section_opened', 'calendar_added'].includes(x.event))) {
    expect(Object.keys(t).sort().join()).toMatch(/^(event,section|event,how)$/);
  }
});

// WAVE 3 PR 0 (owner, 12/1/2026, Wave 3 spec Q1: "count stage opens"): The Day
// and After are stages, not sheets, so section_opened never saw them and no
// usage could order Wave 4. Opening each stage is counted, kind only.
test('opening The Day and After is counted, kind only', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-retirement-party');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1');
  await settled(page);
  for (const [name, section] of [['The Day', 'stage-day'], ['After', 'stage-after']]) {
    await page.getByRole('button', { name, exact: true }).first().click();
    await page.waitForTimeout(400);
    const tap = await page.evaluate(() => window.__NGW_TRACK__ || []);
    expect(tap.filter((t) => t.event === 'section_opened' && t.section === section), name).toHaveLength(1);
  }
  const tap = await page.evaluate(() => window.__NGW_TRACK__ || []);
  for (const t of tap.filter((x) => x.event === 'section_opened')) expect(Object.keys(t).sort().join()).toBe('event,section');
});
