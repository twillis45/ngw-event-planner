// ─── VENUE, THE BOARDS: VN2 The address, VN3 The space, VN4 all set (?neu=1) ───────────────────────────────────────
// A home the host has confirmed, taken through the three steps the boards draw: the town ("Which town?", a Town, state
// field, one lit "Add the town"), the space ("Check the space." with the parking / path / step-free line), and all set
// (the steps as rows, then "The place notes": parking and house rules from the plan). Each board counts "N of 3": the
// kind of place is answered by the two keys, so a home's path is where, the address, the space. Measured at 390 and
// 1440: controls 44px, text 4.5:1, nothing covered, no sideways scroll. Made-up plan. Red-proofed once: with the kick count, the notes and the town field each put back, all three tests failed.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const BASE = { type: 'Cookout', name: 'Test Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Our place', venueKind: 'home', venueConfirmed: true, guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const TOWN = { venueCity: 'Bethesda', venueState: 'MD', venueAddress: '12 Elm St, Bethesda, MD' };
const SET = { ...TOWN, indoorOutdoor: 'indoor', parkingNotes: 'Street both sides; driveway for the elders', houseRules: 'Music down by 9' };
const KIT = '[data-parts-kit="venue"]';
// textContent, not innerText: on the rail stage the line is left off (visibility:hidden) where the two panes cover it (neuScreenName.js seatProg), and innerText of it reads "" there.
// The line must still SHOW wherever the rail has not left it off: its "N of 3" has a box and is not visibility:hidden unless data-sn-kick-off is set (so reading textContent loses no visibility check).
const kicker = async (page) => {
  const k = page.locator(KIT + ' [data-vn-kick]').first();
  const shown = await k.evaluate((e) => { const n = e.querySelector('.neu-dt-kick-n'); const r = n.getBoundingClientRect(); return e.hasAttribute('data-sn-kick-off') || (r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(n).visibility !== 'hidden'); });
  expect(shown, 'the "N of 3" line shows, unless the rail left it off (data-sn-kick-off)').toBe(true);
  return (await k.evaluate((e) => e.textContent)).replace(/\s+/g, ' ').trim();
};
const measure = async (page) => { await tapTargets(page, KIT); await inkAndLight(page, KIT); await noSideScroll(page); };

test('VN2 the address: Which town?, the Town, state field, one lit key "Add the town", 1 of 3', async ({ page }) => {
  await bootNeu(page, { ...BASE, id: 'e2e-vn2' }, { section: 'Venue' });
  const ask = page.locator(KIT + ' [data-vn-ask]').first();
  await expect(ask.getByText('The address', { exact: true })).toBeVisible();
  await expect(ask.getByText('Which town?')).toBeVisible();
  await expect(ask.getByText('Prices, weather and the rain plan read from it.')).toBeVisible();
  await expect(ask.getByPlaceholder('Town, state')).toBeVisible();
  const key = ask.getByRole('button', { name: 'Add the town', exact: true });
  await expect(key).toBeVisible();
  expect(await kicker(page)).toMatch(/The address\s*1 of 3/);
  await measure(page);
  // typing a town and pressing the key answers it: the page moves to the space, 2 of 3
  await ask.getByPlaceholder('Town, state').fill('Bethesda, MD');
  await key.click();
  await expect(page.locator(KIT + ' [data-vn-ask]').getByText('Check the space.')).toBeVisible();
  expect(await kicker(page)).toMatch(/The space and access\s*2 of 3/);
});

test('VN3 the space: Check the space. with the parking / path / step-free line, one lit key, 2 of 3', async ({ page }) => {
  await bootNeu(page, { ...BASE, ...TOWN, id: 'e2e-vn3' }, { section: 'Venue' });
  const ask = page.locator(KIT + ' [data-vn-ask]').first();
  await expect(ask.getByText('The space and access', { exact: true })).toBeVisible();
  await expect(ask.getByText('Check the space.')).toBeVisible();
  // No elders on this plan, so none are named (W19, owner/wave3/WORDING.md, approved 12/31/2026).
  await expect(ask.getByText('Parking, the path to the yard, the step-free way in.', { exact: true })).toBeVisible();
  await expect(ask.getByRole('button', { name: 'Check the space', exact: true })).toBeVisible();
  expect(await kicker(page)).toMatch(/The space and access\s*2 of 3/);
  // the board draws the ask and nothing under it: no second list of the same checks
  await expect(page.locator(KIT + ' .neu-vn-psh')).toHaveCount(0);
  await measure(page);
});

test('VN4 all set: the three steps as rows, then the place notes, 3 of 3', async ({ page }) => {
  await bootNeu(page, { ...BASE, ...SET, id: 'e2e-vn4' }, { section: 'Venue' });
  const kit = page.locator(KIT).first();
  expect(await kicker(page)).toMatch(/all set\s*3 of 3/i);
  // the rows are status only (12/18/2026): the kind, and what reads from the address; the name and the street are said once, in the hero
  await expect(kit.locator('[data-dt-row="where"] small')).toHaveText('A private home');
  await expect(kit.getByText('Our place', { exact: true })).toHaveCount(1);
  await expect(kit.getByText('Weather and prices read from it')).toBeVisible();
  // A finished page says only what she answered, and "not checked" for the way in she never did (W19, approved 12/31/2026).
  await expect(kit.getByText('Parking, Step-free way in: not checked.', { exact: true })).toBeVisible();
  await expect(kit.getByText('The place notes', { exact: true })).toBeVisible();
  const notes = kit.locator('[data-vn-notes]');
  await expect(notes.getByText('Parking', { exact: true })).toBeVisible();
  await expect(notes.getByText('Street both sides; driveway for the elders')).toBeVisible();
  await expect(notes.getByText('House rules', { exact: true })).toBeVisible();
  await expect(notes.getByText('Music down by 9')).toBeVisible();
  await measure(page);
});
