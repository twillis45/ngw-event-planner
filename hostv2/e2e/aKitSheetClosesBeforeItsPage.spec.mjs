// ─── ESCAPE AND BACK CLOSE THE KIT'S SHEET, NOT THE GUESTS KIT ──────────────
// Seen live 11/28/2026 on 006820cb (#330): on the kit's "Import a list" sheet,
// Escape and the phone's Back closed the whole Guests kit and landed on the
// plan. "Close" means back one level (Nielsen H3, stage-4 gate): a sheet over a
// kit page closes first, and only the next Escape or Back leaves the page. The
// kit's sheets (More, Import a list, a guest on a phone) are its own, so the
// shell's Escape and Back must close them before the page. Made-up names.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = {
  id: 'gk-esc', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20',
  date: dateIn(20), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10),
  vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
};

const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await expect(kit).toBeVisible();
  return kit;
};
const openImport = async (kit) => {
  await kit.getByRole('button', { name: 'More' }).click();
  await kit.locator('[data-import]').click();
  await expect(kit.locator('[data-import-sheet]')).toBeVisible();
};

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`Escape closes Import a list, then the next Escape leaves Guests — ${w}x${h}`, async ({ page }) => {
    const kit = await boot(page, w, h);
    await openImport(kit);
    await page.keyboard.press('Escape');
    await expect(kit.locator('[data-import-sheet]')).toHaveCount(0);
    await expect(kit).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-guests-kit]')).toHaveCount(0);
  });

  test(`Back closes Import a list and keeps Guests open — ${w}x${h}`, async ({ page }) => {
    const kit = await boot(page, w, h);
    await openImport(kit);
    await page.goBack();
    await expect(kit.locator('[data-import-sheet]')).toHaveCount(0);
    await expect(kit).toBeVisible();
    await page.goBack();                                      // the next Back still leaves Guests
    await expect(page.locator('[data-guests-kit]')).toHaveCount(0);
  });
}

test('Escape on More closes More and keeps Guests open — 390x844', async ({ page }) => {
  const kit = await boot(page, 390, 844);
  await kit.getByRole('button', { name: 'More' }).click();
  await expect(kit.locator('[data-more]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(kit.locator('[data-more]')).toHaveCount(0);
  await expect(kit).toBeVisible();
});

test('Back on a guest closes the guest and keeps Guests open — 390x844', async ({ page }) => {
  const kit = await boot(page, 390, 844);
  await kit.locator('[data-group="pending"]').click();
  await kit.locator('[data-guest="g0"]').click();
  const sheet = kit.locator('.gk-sheet[aria-label="Rosa Lane"]');
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).toHaveCount(0);
  await expect(kit).toBeVisible();
});
