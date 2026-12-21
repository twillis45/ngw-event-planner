// ─── THE HIRING PAGE SAYS HOW MANY CONFLICTS, AND ONLY WHEN THERE ARE ANY
// (coordinator ruling, 12/2/2026) ──────────────────────────────────────────────
// "N things between vendors need a look" was on the vendor cards only (⋯
// "Everyone, card by card"), so a host on the People you're hiring part page
// never learned of them. The page now has one row, "Between your vendors ·
// 2 conflicts", read from the board's own ledger (surfaceRegistry raiseCounts,
// 'vendor-conflicts'), so the page and the board can't disagree. At 0 there is
// no row, never "0 conflicts". The row opens the cards, where the conflicts are.
import { test, expect, settled, sheetSettled, openSectionByName, dateIn } from './fixtures.mjs';

// Its own event, not Wanda's: the Wanda sample's two signed contracts now carry a file (d820a0c20), which cleared the only two
// conflicts it had. A signed contract with no file on record is a conflict the board raises (vendor-conflicts), so two of them raise conflicts.
const CONFLICTED = {
  id: 'conflict-ev', name: 'Maya’s 40th Birthday', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venue: 'The Ironwood Room',
  guestMode: 'count', guestEstimate: 14, guestCountSource: 'host', guests: [],
  vendors: [
    { id: 'v-cat', name: 'Harvest Table Catering', category: 'Catering', status: 'Confirmed', cost: 2400, contractSigned: true },
    { id: 'v-dj', name: 'Marcus Kane DJ', category: 'DJ', status: 'Confirmed', cost: 550, contractSigned: true },
  ],
  budget: [], timeline: [],
};
const seedConflicted = (page) => page.addInitScript((e) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
  localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
  localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, CONFLICTED);

test('the hiring page names the conflicts, and the cards it opens say the same number', async ({ page }) => {
  await seedConflicted(page);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'People you’re hiring', { settle: 800 });
  const row = page.locator('[data-parts-kit="vendors"] [data-part-rows="conflicts"] .row');
  await expect(row).toHaveCount(1);
  await expect(row.locator('.nm')).toHaveText('Between your vendors');
  await expect(row.locator('.val')).toHaveText(/^\d+ conflicts?$/);
  const n = Number((await row.locator('.val').innerText()).match(/\d+/)[0]);
  expect(n).toBeGreaterThan(0);
  await row.click();
  await sheetSettled(page);
  await expect(page.locator('.sheet .conflictbar')).toContainText(`${n} thing${n === 1 ? '' : 's'} between vendors`);
});

test('with no conflicts the hiring page has no conflicts row', async ({ page }) => {
  const EVENT = {
    id: 'noconflict-ev', name: 'Maya’s 40th Birthday', type: 'Birthday', createdAt: '2026-11-01',
    date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venue: 'The Ironwood Room',
    guestMode: 'count', guestEstimate: 14, guestCountSource: 'host', guests: [],
    vendors: [{ id: 'v-cat', name: 'Harvest Table Catering', category: 'Catering', status: 'Considering', cost: 2400 }],
    budget: [], timeline: [],
  };
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'People you’re hiring', { settle: 800 });
  await expect(page.locator('[data-parts-kit="vendors"] [data-part-rows="vendors"]')).toHaveCount(1);
  await expect(page.locator('[data-part-rows="conflicts"]')).toHaveCount(0);
  await expect(page.locator('[data-parts-kit="vendors"]')).not.toContainText(/0 conflicts/);
});
