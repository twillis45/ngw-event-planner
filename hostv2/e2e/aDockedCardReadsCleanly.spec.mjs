// ─── THE DOCKED CARD READS CLEANLY (live check of #381, 11/30/2026) ─────────
// With ?parts=new at 1440, the sample "Test — Dinner (tomorrow, vendors)" and
// People you're hiring open, the live check found:
//   1. the lit button "Open vendors → Fired Up BBQ" sat against "‹ Your plan"
//      and read as an internal label, not the act;
//   2. a dead band inside the docked card (the vendor card's desktop two
//      columns, its face column short beside the docked detail);
//   3. the lead card opened mid-card, not at its header;
//   4. the list and middle columns dimmed, and
//   5. the privacy note shown twice: in three columns the shell drew its own
//      toast (with its dim) while the page drew the same line.
// 1024, 1440 and 1920 (three columns from 1024). Made-up plans only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const VENDORS = 'People you’re hiring';
const sample = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(() => {
    localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1&parts=new');
  await settled(page);
  await openSectionByName(page, VENDORS, { settle: 900 });
  await expect(page.locator('[data-parts-kit="vendors"][data-beside]')).toBeVisible();
  await expect(page.locator('.sheet[role="dialog"]')).toBeVisible();
};

for (const [w, h] of [[1024, 768], [1440, 900], [1920, 1080]]) {
  test(`${w}: the lit button says the act, by name, and clears the back link`, async ({ page }) => {
    await sample(page, w, h);
    const act = page.locator('[data-parts-kit] [data-part-action]');
    await expect(act).toBeVisible();
    await expect(act).not.toHaveText(/→|Open vendors/);
    await expect(act).toHaveText(/Fired Up BBQ/);
    const m = await page.evaluate(() => {
      const b = document.querySelector('[data-parts-kit] .backbtn').getBoundingClientRect();
      const a = document.querySelector('[data-parts-kit] [data-part-action]').getBoundingClientRect();
      return { gap: Math.round(a.left - b.right), below: a.top >= b.bottom };
    });
    expect(m.below || m.gap >= 8, `button ${m.gap}px from the back link`).toBe(true);
  });

  test(`${w}: the docked vendor card is one column, no band inside it`, async ({ page }) => {
    await sample(page, w, h);
    const card = page.locator('.sheet[role="dialog"] .vcard.open').first();
    await expect(card).toBeVisible();
    expect(await card.evaluate((el) => getComputedStyle(el).display)).not.toBe('grid');
  });

  test(`${w}: the lead card opens at its header`, async ({ page }) => {
    await sample(page, w, h);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => [...document.querySelectorAll('.sheet[role="dialog"] .sheet-body')].pop().scrollTop)).toBeLessThanOrEqual(4);
  });
}

// 4 and 5: in three columns the page owns the message line, as it does alone.
const PLAN = {
  id: 'dc-calls', name: 'Dana’s send-off', type: 'Retirement Party', createdAt: '2026-11-20', date: dateIn(40), guestCount: 40,
  guestCountSource: 'host', guestMode: 'list', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }], venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true, vendors: [],
};
for (const [w, h] of [[1024, 768], [1440, 900], [1920, 1080]]) {
  test(`${w}: a saved line shows once, in the page, and nothing dims`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, PLAN);
    await page.goto('?elegant=1&parts=new');
    await settled(page);
    await openSectionByName(page, 'Calls to make', { settle: 900 });
    await expect(page.locator('[data-parts-kit="calls"][data-beside]')).toBeVisible();
    await page.locator('[data-parts-kit] [data-part-action]').click();
    await expect(page.locator('[data-parts-kit] [data-done]')).toBeVisible();
    await expect(page.locator('.toast.on')).toHaveCount(0);
    await expect(page.locator('[data-toast-dim]')).toHaveCount(0);
  });
}
