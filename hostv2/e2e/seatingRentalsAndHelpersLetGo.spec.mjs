// SEATING NOT NEEDED, A HELPER COVERS IT, SKIP A RENTAL (owner live checks D6,
// D7 and D8; renders approved 12/5/2026; D7 ruled the same day: covered only
// once the helper confirms).
//   D6  Who sits where offers "Seating not needed"; choosing it marks seating
//       done (hero "Not needed", the sidebar's Done), with Undo, and "Plan who
//       sits where after all" brings the tables back.
//   D7  "Tables · Maria is bringing 2 · Not confirmed" until Maria confirms on
//       Who's helping; then "Covered", and the line leaves "still to get".
//   D8  "Skip folding chairs" sits in gray at the foot of the opened line; the
//       skipped line stays listed in gray on the sheet and the part page, out
//       of the total, and a tap brings it back.
// At 390 and 1194. Made-up names; every request that is not a GET is aborted.
import { test, expect, settled, sheetSettled, openSectionByName, quietDateIn } from './fixtures.mjs';

const names = ['Avery Lane', 'Riley Stone', 'Morgan Vale', 'Jordan Pike', 'Casey Moore', 'Quinn Hart', 'Drew Fox', 'Sam Reed', 'Taylor Bloom', 'Jamie Cole', 'Robin Shaw', 'Parker Wells', 'Reese Gray', 'Hayden Brooks', 'Sky Rivers', 'Emery Dale', 'Rowan Pratt', 'Blair North'];
const PLAN = {
  id: 'let-go', name: 'Backyard cookout', type: 'Get-Together', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'list', guestCount: 18, guestCountSource: 'host', venueKind: 'home',
  guests: names.map((name, i) => ({ id: 'g' + i, name, rsvp: 'Yes', email: 'guest' + i + '@example.com' })),
  budget: [], timeline: [], vendors: [],
};

const boot = async (page, [w, h], extra = {}, theme = null) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (th) localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [{ ...PLAN, ...extra }, theme]);
  await page.goto('?elegant=1');
  await settled(page);
};
const said = (page) => page.locator('.toast, [data-parts-kit] [data-done]').last();
const sideState = (page, k) => page.locator(`[data-side-section="${k}"] [data-yp-state]`).first();

for (const vp of [[390, 844], [1194, 834]]) {
  test.describe(`${vp[0]}`, () => {
    test('D6: "Seating not needed" marks seating done, with Undo, and comes back', async ({ page }) => {
      await boot(page, vp, { type: 'Friendsgiving', name: 'Friendsgiving at our place' });
      await openSectionByName(page, 'Who sits where', { settle: 700 });
      const kit = page.locator('[data-parts-kit="seating"]');
      const offer = kit.locator('[data-part-rows="seat-skip"] [data-row="seat-skip"]');
      await expect(offer).toContainText('Seating not needed');
      await expect(offer).toContainText('Guests fill a plate and sit where there’s room');
      await expect(kit.locator('[data-seat-tables]')).toHaveCount(1);
      if (vp[0] >= 1024) await expect(sideState(page, 'seating')).not.toHaveAttribute('data-yp-state', 'done');

      await offer.click();
      await expect(said(page)).toContainText('Seating not needed. Guests sit where they like.');
      await expect(kit).toContainText('Not needed');
      await expect(kit.locator('[data-seat-tables]')).toHaveCount(0);
      await expect(kit.locator('[data-row="seat-plan"]')).toContainText('Plan who sits where after all');
      if (vp[0] >= 1024) await expect(sideState(page, 'seating')).toHaveAttribute('data-yp-state', 'done');
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].seatingNotNeeded);
      expect(saved).toBe(true);

      // Undo puts the plan back
      await said(page).getByRole('button', { name: 'Undo' }).click();
      await expect(kit.locator('[data-seat-tables]')).toHaveCount(1);
      await expect(offer).toBeVisible();

      // …and so does "Plan who sits where after all"
      await offer.click();
      await kit.locator('[data-row="seat-plan"]').click();
      await expect(said(page)).toContainText('Seating is back on your plan.');
      await expect(kit.locator('[data-seat-tables]')).toHaveCount(1);
    });

    test('D7: a helper\'s line reads "Not confirmed" until she confirms, then "Covered"', async ({ page }) => {
      await boot(page, vp, { capacityHelpers: { tables: 'Maria' } });
      await openSectionByName(page, 'Space, seats & helpers', { settle: 700 });
      const kit = page.locator('[data-parts-kit="space"]');
      const row = kit.locator('[data-part-rows="bring"] [data-row="bring-tables"]');
      await expect(row).toContainText('Tables');
      await expect(row).toContainText('Maria is bringing 2');
      await expect(row.locator('.val')).toHaveText('Not confirmed');
      await expect(row.locator('.val')).not.toHaveClass(/\bok\b/);
      const before = Number((await kit.textContent()).match(/(\d+) still to get/)[1]);

      // Confirm on Who's helping (the sheet's own chip), then back.
      await kit.locator('[data-part-rows="helpers"] [data-row="helper-0"]').click();
      await sheetSettled(page);
      await page.getByRole('button', { name: 'Mark that Maria confirmed tables' }).click();
      await page.keyboard.press('Escape');
      await expect(row.locator('.val')).toHaveText('Covered');
      await expect(row.locator('.val')).toHaveClass(/\bok\b/);
      await expect(kit).toContainText((before - 1) + ' still to get');
    });

    test('D8: skip a rental from its opened line; it stays in gray and comes back', async ({ page }) => {
      await boot(page, vp);
      await openSectionByName(page, 'Space, seats & helpers', { settle: 700 });
      const kit = page.locator('[data-parts-kit="space"]');
      const bring = kit.locator('[data-part-rows="bring"]');
      const chairs = bring.locator('[data-row]', { hasText: /chairs/i }).first();
      const key = (await chairs.getAttribute('data-row')).replace(/^bring-/, '');
      const before = Number((await kit.textContent()).match(/(\d+) still to get/)[1]);

      await chairs.click();
      await sheetSettled(page);
      const sheet = page.locator('.sheet[role="dialog"]').last();
      const skip = sheet.locator('[data-cap-skip] button');
      await expect(skip).toHaveText('Skip folding chairs');
      await expect(skip).toHaveClass(/fo-skipb/);
      await skip.click();
      await expect(said(page)).toContainText('Folding chairs skipped and out of the total.');
      // still on the sheet, in gray, with a tap back
      const gray = sheet.locator(`[data-cap-skipped="${key}"]`);
      await expect(gray).toContainText('Not in your total · tap to bring it back');
      await expect(gray).toContainText('Skipped');
      await page.keyboard.press('Escape');

      const row = bring.locator(`[data-row="bring-${key}"]`);
      await expect(row).toContainText('Not in your total · tap to bring it back');
      await expect(row.locator('.val')).toHaveText('Skipped');
      await expect(kit).toContainText((before - 1) + ' still to get');
      expect(await page.evaluate((k) => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].capacitySkip[k], key)).toBe(true);

      await row.click();
      await expect(said(page)).toContainText('Folding chairs is back on your list.');
      await expect(row).toContainText('Need');
      await expect(row.locator('.val')).not.toHaveText('Skipped');
      await expect(kit).toContainText(before + ' still to get');
    });

    test('D8: the sheet\'s gray row brings it back too', async ({ page }) => {
      await boot(page, vp, { capacitySkip: { 'folding chairs': true } });
      await openSectionByName(page, 'Space, seats & helpers', { settle: 700 });
      const kit = page.locator('[data-parts-kit="space"]');
      await kit.locator('[data-bring-source] [data-how]').click();
      await sheetSettled(page);
      const sheet = page.locator('.sheet[role="dialog"]').last();
      const gray = sheet.locator('[data-cap-skipped="folding chairs"]');
      await expect(gray).toContainText('Skipped');
      await gray.click();
      await expect(said(page)).toContainText('Folding chairs is back on your list.');
      await expect(sheet.locator('[data-cap-skipped]')).toHaveCount(0);
    });
  });
}

// "COVERED" IS GREEN ON BOTH ROWS (owner, 12/6/2026). What to bring's line and
// Who's helping's row say the same fact, so they wear the same done look: the
// kit's one `.val.ok` style, the --ok token. Every "Covered" on the Space part
// page is measured against that token, in light and dark.
for (const [w, h] of [[390, 844], [1194, 834]]) {
  for (const theme of ['light', 'dark']) {
    test(`${w} ${theme}: every "Covered" on Space wears the one green`, async ({ page }) => {
      await boot(page, [w, h], { capacityHelpers: { tables: 'Maria' }, helperConfirmed: { tables: true } }, theme);
      await openSectionByName(page, 'Space, seats & helpers', { settle: 700 });
      const kit = page.locator('[data-parts-kit="space"]');
      // PREMISE: both rows say it.
      await expect(kit.locator('[data-part-rows="bring"] [data-row="bring-tables"] .val')).toHaveText('Covered');
      await expect(kit.locator('[data-part-rows="helpers"] [data-row="helper-0"] .val')).toHaveText('Covered');
      const { ok, covered } = await kit.evaluate((el) => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--ok)';
        el.appendChild(probe);
        const okColor = getComputedStyle(probe).color;
        probe.remove();
        const vals = [...el.querySelectorAll('.val')].filter((v) => v.textContent.trim() === 'Covered');
        return { ok: okColor, covered: vals.map((v) => getComputedStyle(v).color) };
      });
      expect(covered.length).toBeGreaterThanOrEqual(2);
      expect(covered).toEqual(covered.map(() => ok));
    });
  }
}
