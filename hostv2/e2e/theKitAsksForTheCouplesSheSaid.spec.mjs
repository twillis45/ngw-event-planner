// ─── THE COUPLES SHE SAID REACH THE KIT'S ADD BOX ───────────────────────────
// Found 11/28/2026 auditing the kit as the default Guests door: a host who said
// "8 couples" was told, where she types names in the old Guests sheet, to put
// each pair on one line so the pairing sizes the bedrooms. The kit's add box
// said nothing. One rule now (lib/guestRows couplesHint), read by both; this is
// theCouplesSheSaidReachTheList for the kit. Made-up names only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = {
  id: 'gk-couples', name: 'Reunion weekend', type: 'Family Reunion', createdAt: '2026-11-20',
  date: dateIn(40), guestMode: 'list', guestEstimate: 16, guestCount: 16, guestCountSource: 'host',
  guestPairs: 8, plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(20),
  vendors: [], budget: [], timeline: [], guests: [],
};

const boot = async (page, ev, w = 390, h = 844) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await expect(kit).toBeVisible();
  return kit;
};

for (const [w, h] of [[390, 844], [1194, 834]])
test(`a stated pairing reaches the kit's add box — ${w}x${h}`, async ({ page }) => {
  const kit = await boot(page, EV, w, h);
  await expect(kit.locator('#addname')).toBeVisible();
  const hint = kit.locator('[data-couples-hint]');
  await expect(hint).toHaveText(/^You said 8 couples\. Type each pair on one line/);
  await expect(hint).toContainText('Denise & Ray');
  await expect(hint).toContainText('sharing a room');
});

test('quiet once the list records a pairing', async ({ page }) => {
  const kit = await boot(page, { ...EV, guests: [{ id: 'g1', name: 'Denise', coupleId: 'cp-1' }, { id: 'g2', name: 'Ray', coupleId: 'cp-1' }] });
  await kit.getByRole('button', { name: 'Add names' }).click();
  await expect(page.locator('.gk-sheet #addname')).toBeVisible();
  await expect(page.locator('[data-couples-hint]')).toHaveCount(0);
});

test('no stated pairing, no hint', async ({ page }) => {
  const { guestPairs, ...noPairs } = EV;
  const kit = await boot(page, { ...noPairs, id: 'gk-nopairs' });
  await expect(kit.locator('#addname')).toBeVisible();
  await expect(kit.locator('[data-couples-hint]')).toHaveCount(0);
});
