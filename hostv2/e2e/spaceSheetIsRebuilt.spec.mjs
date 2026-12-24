// ─── THE SPACE, SEATS & HELPERS SHEET IS REBUILT, NOT RESKINNED (owner, 12/15/2026: "i believe this is a reskin") ──────────────
// Canvas SS1 / BX-space-D; docs/audits/2026-12-15_SPACE_REBUILD.md. "Reskin" is made a measured property here, not an opinion:
//   structure   one hero that states the status and the one next action; every place item is ONE row control, 44px, with a visible
//               state word and a name that is not a sentence; seating is a result line that agrees with its stepper; helpers
//               are people rows with an honest empty state;
//   hierarchy   the hero's font-size is at least 1.6x the next text tier, and the main column under the hero uses at most 3
//               font sizes and 2 weights, read from computed styles;
//   behavior    Done returns focus, Escape closes, no sideways scroll, no clipped text, tab order is reading order.
// Five viewports (a small phone, a phone, an iPad held both ways, a desktop) in the depth look dark and light and in the default
// look. Every existing capability is asserted again below (indoors/outside, destination, dates, a place row's field, the table
// count and its reload, what to bring, a helper added and confirmed). Rotation keeps state. Made-up Brunch only.
// RED-PROOF: run against the build before the rebuild, every structural and hierarchy assertion fails (see the audit's table).
// UPDATED 12/18/2026 (the sheet is now "People and things": a Waiting on list over a Set up area). Each assertion that assumed the first rebuild's place block
// is changed and marked "UPDATED" below: the hero states the open count (not "N of N set"), there is no place block or Next key, the helper form is shut until
// asked, the place rows and Indoors/Destination live under About the place, and Dates is not on this sheet. Hierarchy, targets, no-sideways-scroll and focus are unchanged.
import { test, expect, settled, sheetSettled, turnTo } from './fixtures.mjs';
import { bootSpace, openSpaceSheet, stored } from './spaceSheetFixture.mjs';

const VPS = [
  ['320x568', { width: 320, height: 568 }], ['phone 390x844', { width: 390, height: 844 }], ['iPad portrait 820x1180', { width: 820, height: 1180 }],
  ['iPad landscape 1180x820', { width: 1180, height: 820 }], ['desktop 1440x900', { width: 1440, height: 900 }],
];
const LOOKS = [['depth dark', 'neu=1', 'dark'], ['depth light', 'neu=1', 'light'], ['default look', '', 'dark']];

// everything the structural checks need, read in one pass from the real page
const read = (sheet) => sheet.evaluate((root) => {
  if (!root.querySelector('[data-space-sheet]')) return { main: false };
  const main = root.querySelector('.sheet-body') || root;
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const hero = main.querySelector('[data-space-hero]');
  const heroes = main.querySelectorAll('[data-space-hero]').length;
  const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const texts = [...main.querySelectorAll('*')].filter((el) => vis(el) && own(el) && !(hero && hero.contains(el)) && !el.closest('.sheet-head, .sheet-grabber'));
  const sizes = [...new Set(texts.map((el) => parseFloat(getComputedStyle(el).fontSize).toFixed(1)))].sort((a, b) => b - a);
  const weights = [...new Set(texts.map((el) => String(Math.round(parseInt(getComputedStyle(el).fontWeight, 10) / 100) * 100)))];
  const heroText = hero ? [...hero.querySelectorAll('*')].filter((el) => vis(el) && own(el)) : [];
  const heroSize = heroText.length ? Math.max(...heroText.map((el) => parseFloat(getComputedStyle(el).fontSize))) : 0;
  const rowBox = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; };
  const placeRows = [...main.querySelectorAll('[data-place-row]')].map((item) => {
    const ctl = item.querySelector(':scope > button.nsp-row, :scope > .nsp-row');
    return { key: item.getAttribute('data-place-row'), ctl: !!ctl, isButton: !!ctl && ctl.tagName === 'BUTTON', box: ctl ? rowBox(ctl) : null,
      state: (item.querySelector('.nsp-state') || {}).textContent || '', name: (item.querySelector('.nsp-name') || {}).textContent || '' };
  });
  const names = [...main.querySelectorAll('.nsp-name')].filter(vis).map((el) => el.textContent.trim());
  const keys = [...main.querySelectorAll('button, a[href], input, select, textarea')].filter((el) => vis(el) && !el.closest('[inert]'))
    .map((el) => ({ who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 36), ...rowBox(el) })).filter((k) => k.h < 44 || k.w < 44);
  const clipped = texts.filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible').map((el) => el.textContent.trim().slice(0, 30));
  const out = [...main.querySelectorAll('*')].filter((el) => { if (!vis(el)) return false; const r = el.getBoundingClientRect(); const s = root.getBoundingClientRect(); return r.width && (r.right > s.right + 1 || r.left < s.left - 1); }).map((el) => (el.className || el.tagName) + '').slice(0, 5);
  const foc = [...main.querySelectorAll('button, a[href], input, select, textarea')].filter((el) => vis(el) && !el.closest('[inert]') && el.tabIndex >= 0);
  const order = foc.map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), top: Math.round(r.top + root.scrollTop), left: Math.round(r.left) }; });
  const seat = main.querySelector('[data-seat-result]');
  return { main: true, heroes, heroText: (hero && hero.innerText) || '', heroSize, sizes, weights, placeRows, names, keys, clipped, out, order,
    seatText: seat ? seat.textContent.trim() : null, helpersEmpty: !!main.querySelector('[data-helpers-empty]'), addForm: !!main.querySelector('[data-helper-form]'),
    nextKey: (main.querySelector('[data-space-next]') || {}).textContent || null,
    sheetW: [root.scrollWidth, root.clientWidth], pageW: [document.documentElement.scrollWidth, innerWidth] };
});

for (const [vpName, vp] of VPS) for (const [lookName, look, theme] of LOOKS) {
  test('the sheet is rebuilt: structure, hierarchy and behavior at ' + vpName + ', ' + lookName, async ({ page }) => {
    await bootSpace(page, { vp, theme, look });
    const sheet = await openSpaceSheet(page);
    const m = await read(sheet);
    await test.step('the rebuilt sheet is the one on screen', async () => { expect(m.main, 'no [data-space-sheet]: the old sheet is still what renders').toBe(true); });
    if (!m.main) return;

    await test.step('ONE hero states the status and the one next action', async () => {
      expect.soft(m.heroes, 'one hero').toBe(1);
      expect.soft(m.heroText).toMatch(/\d+ open|Nothing waiting/);   // UPDATED: was /\d+ of \d+ set|Not started/
      expect.soft(m.nextKey, 'no "Next:" key: Waiting on rows carry their own keys').toBe(null);   // UPDATED: was the one Next key
    });
    await test.step('every waiting item is one row with its own key at 44px; the place notes under About the place are one row control each', async () => {   // UPDATED: was the place block's rows
      await sheet.locator('[data-about-toggle]').click();
      const about = await read(sheet);
      expect.soft(about.placeRows.length, 'place note rows').toBeGreaterThanOrEqual(1);
      for (const r of about.placeRows) {
        expect.soft(r.ctl, r.key + ' is one row').toBe(true);
        expect.soft(r.box && r.box.h, r.key + ' row height').toBeGreaterThanOrEqual(44);
        expect.soft(r.state, r.key + ' shows its state').toMatch(/^(Set|Open)$/);
        expect.soft(r.isButton, r.key + ' is a button, the whole row is the door').toBe(true);
      }
      await sheet.locator('[data-about-toggle]').click();
    });
    await test.step('no row is named by a sentence', async () => {
      for (const n of m.names) expect.soft(n.length, 'row name "' + n.slice(0, 40) + '…" is a sentence').toBeLessThanOrEqual(60);
      expect.soft(m.names.length, 'rows carry names').toBeGreaterThanOrEqual(3);   // UPDATED: was > 4 with the place block
    });
    await test.step('every key is at least 44px', async () => { expect.soft(m.keys, 'keys under 44px').toEqual([]); });
    await test.step('the seating result shows guests, table size and table count and agrees with the stepper', async () => {
      expect.soft(m.seatText).toMatch(/^25 guests · (tables of \d+|about \d+ a table) · \d+ tables?$/);
      const n0 = Number((m.seatText.match(/· (\d+) tables?$/) || [])[1]);
      await sheet.getByRole('button', { name: 'One more table' }).click();
      await expect.poll(async () => (await read(sheet)).seatText).toMatch(new RegExp('· ' + (n0 + 1) + ' tables$'));
      expect.soft((await stored(page)).tables, 'the stepper wrote the count').toBe(n0 + 1);
      await sheet.getByRole('button', { name: 'One fewer table' }).click();
      await expect.poll(async () => (await read(sheet)).seatText).toMatch(new RegExp('· ' + n0 + ' tables?$'));
    });
    await test.step('helpers: no one is waiting, and the way to add one is a row, its form shut until asked', async () => {   // UPDATED: was the empty state with the form open
      expect.soft(m.helpersEmpty, 'no per-helper empty paragraph').toBe(false);
      expect.soft(m.addForm, 'the add form is shut until Add who’s helping is tapped').toBe(false);
      await expect(sheet.locator('[data-helper-add]')).toBeVisible();
    });
    await test.step('hierarchy: the hero leads and the column uses 3 sizes and 2 weights', async () => {
      const next = Math.max(...m.sizes.map(Number));
      expect.soft(m.heroSize / next, 'hero ' + m.heroSize + 'px over next tier ' + next + 'px').toBeGreaterThanOrEqual(1.6);
      expect.soft(m.sizes.length, 'font sizes under the hero: ' + m.sizes.join(', ')).toBeLessThanOrEqual(3);
      expect.soft(m.weights.length, 'font weights under the hero: ' + m.weights.join(', ')).toBeLessThanOrEqual(2);
    });
    await test.step('no sideways scroll, nothing outside the sheet, no clipped text', async () => {
      expect.soft(m.sheetW[0], 'sheet scrollWidth').toBeLessThanOrEqual(m.sheetW[1] + 1);
      expect.soft(m.pageW[0], 'page scrollWidth').toBeLessThanOrEqual(m.pageW[1] + 1);
      expect.soft(m.out, 'boxes past the sheet edge').toEqual([]);
      expect.soft(m.clipped, 'clipped text').toEqual([]);
    });
    await test.step('tab order is reading order', async () => {
      const o = m.order;
      // UPDATED 12/18/2026: from 700 wide the sheet has two columns (Waiting on, then Set up); reading order is down the left, then down the right, so a step into the right column may start higher.
      for (let i = 1; i < o.length; i++) if (o[i].left - o[i - 1].left < 100) expect.soft(o[i].top, o[i - 1].who + ' then ' + o[i].who).toBeGreaterThanOrEqual(o[i - 1].top - 2);
      await sheet.evaluate((root) => { const f = root.querySelector('[data-wait-row] button, [data-helper-add]'); if (f) f.focus(); });   // UPDATED: was the Next key
      const first = await page.evaluate(() => (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').trim().slice(0, 24));
      await page.keyboard.press('Tab');
      const second = await page.evaluate(() => (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').trim().slice(0, 24));
      const i0 = o.findIndex((x) => x.who === first);
      expect.soft(i0, 'the focused first key is in the column').toBeGreaterThanOrEqual(0);
      if (i0 >= 0 && o[i0 + 1]) expect.soft(second, 'Tab goes to the next key down the page').toBe(o[i0 + 1].who);
    });
    await test.step('Escape closes, Done returns focus', async () => {
      await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
      await page.keyboard.press('Escape');
      await expect(page.locator('.sheet')).toHaveCount(0);
      await openSpaceSheet(page);
      await page.locator('.sheet').last().getByRole('button', { name: /^Done$/ }).click();
      await expect(page.locator('.sheet')).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => document.activeElement === document.body), { timeout: 3000, message: 'focus must not be left on the body' }).toBe(false);
      // and it is the key that opened the sheet: the board's What to bring door from 1100px, else the part page's ⋯ (the menu row that opened it is gone)
      expect.soft(await page.evaluate(() => {
        const want = document.querySelector('[data-bx-bring]') || [...document.querySelectorAll('[data-parts-kit="space"] button')].find((b) => b.getAttribute('aria-label') === 'More');
        return !!want && document.activeElement === want;
      }), 'focus returns to the key that opened the sheet, not just anywhere').toBe(true);
      const where = await page.evaluate(() => { const a = document.activeElement; return { tag: a && a.tagName, shown: !!a && a.getClientRects().length > 0 }; });
      expect.soft(where.shown, 'focus lands on something visible').toBe(true);
    });
  });
}

// ─── every capability the old sheet had still works (depth dark, desktop) ────────────────────────────────────────────────────
test.describe('every existing capability', () => {
  test('indoors, outside and both; a second tap clears; the choice is stored', async ({ page }) => {
    await bootSpace(page, { vp: { width: 1440, height: 900 } });
    const sheet = await openSpaceSheet(page);
    await sheet.locator('[data-about-toggle]').click();   // UPDATED: Indoors or outside is under About the place
    for (const [v, saved] of [['indoor', 'indoor'], ['outdoor', 'outdoor'], ['both', 'both']]) {
      await sheet.locator('[data-indoor-outdoor="' + v + '"]').click();
      await expect.poll(async () => (await stored(page)).indoorOutdoor).toBe(saved);
      await expect(sheet.locator('[data-indoor-outdoor="' + v + '"]')).toHaveAttribute('aria-pressed', 'true');
    }
    await sheet.locator('[data-indoor-outdoor="both"]').click();
    await expect.poll(async () => (await stored(page)).indoorOutdoor ?? null).toBe(null);
  });

  test('destination toggles on and off', async ({ page }) => {
    await bootSpace(page, { vp: { width: 1440, height: 900 } });
    const sheet = await openSpaceSheet(page);
    await sheet.locator('[data-about-toggle]').click();   // UPDATED: Destination event is under About the place
    const sw = sheet.locator('[data-space-destination]');
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    await sw.click();
    await expect.poll(async () => (await stored(page)).isDestination).toBe(true);
    await expect(sw).toHaveAttribute('aria-checked', 'true');
    await sw.click();
    await expect.poll(async () => !!(await stored(page)).isDestination).toBe(false);
  });

  // REMOVED 12/18/2026: "Dates opens Date & time". The Dates row is not on this sheet any more (its home is Date & time).

  test('a place row opens its field, saves it, and the row turns Set', async ({ page }) => {
    await bootSpace(page, { vp: { width: 1440, height: 900 } });
    const sheet = await openSpaceSheet(page);
    await sheet.locator('[data-about-toggle]').click();   // UPDATED: the place notes are under About the place
    const row = sheet.locator('[data-place-row="parking"]');
    await expect(row.locator('.nsp-state')).toHaveText('Open');
    await row.locator('button.nsp-row').click();
    await row.getByLabel('Parking & access', { exact: true }).fill('Street parking, and the lot behind the church');
    await row.getByRole('button', { name: 'Save' }).click();
    await expect.poll(async () => (await stored(page)).parkingNotes).toBe('Street parking, and the lot behind the church');
    await expect(sheet.locator('[data-place-row="parking"] .nsp-state')).toHaveText('Set');
    // and it clears again
    await sheet.locator('[data-place-row="parking"] button.nsp-row').click();
    await sheet.getByRole('button', { name: 'Clear' }).click();
    await expect.poll(async () => (await stored(page)).parkingNotes).toBe('');
  });

  test('+ and - change the table count and it persists after a reload; at one table - says why', async ({ page }) => {
    test.setTimeout(90_000);
    await bootSpace(page, { vp: { width: 1440, height: 900 } });
    let sheet = await openSpaceSheet(page);
    const n0 = Number(((await sheet.locator('[data-seat-result]').innerText()).match(/· (\d+) tables?$/) || [])[1]);
    await sheet.getByRole('button', { name: 'One more table' }).click();
    await expect.poll(async () => (await stored(page)).tables).toBe(n0 + 1);
    await page.reload(); await settled(page);
    sheet = await openSpaceSheet(page);
    await expect(sheet.locator('[data-seat-result]')).toContainText('· ' + (n0 + 1) + ' tables');
    // down to one: the key does not go dead in silence
    for (let i = 0; i < n0; i++) await sheet.getByRole('button', { name: 'One fewer table' }).click();
    await expect(sheet.locator('[data-seat-result]')).toContainText('· 1 table');
    await expect(sheet.getByRole('button', { name: 'One fewer table' })).toHaveAttribute('aria-disabled', 'true');
    await sheet.getByRole('button', { name: 'One fewer table' }).click({ force: true });   // aria-disabled, not disabled: a tap is answered
    await expect(page.locator('.toast').last()).toContainText('One table is the fewest');
  });

  test('what to bring still opens an item and counts what you have', async ({ page }) => {
    await bootSpace(page, { vp: { width: 1440, height: 900 } });
    const sheet = await openSpaceSheet(page);
    const first = sheet.locator('[data-space-bring] .fstat').first();
    await expect(first).toBeVisible();
    await first.click();
    const have = sheet.locator('[data-space-bring] input[type="number"]').first();
    await have.fill('1');
    await expect.poll(async () => Object.values((await stored(page)).capacityHave || {}).includes(1)).toBe(true);
  });

  test('a helper is added, shown as a person row in Waiting on, confirmed with one key, and then Done', async ({ page }) => {   // UPDATED: was the Who's helping section
    await bootSpace(page, { vp: { width: 1440, height: 900 } });
    const sheet = await openSpaceSheet(page);
    await expect(sheet.locator('[data-wait-row="helper"]')).toHaveCount(0);
    await sheet.locator('[data-helper-add]').click();
    await sheet.getByLabel('Helper name').fill('Aunt Rose');
    await sheet.getByLabel('What this helper is covering').fill('Runs the welcome table');
    await sheet.getByRole('button', { name: 'Add this helper' }).click();
    await expect.poll(async () => ((await stored(page)).timeline || []).some((t) => t.owner === 'Aunt Rose')).toBe(true);
    const row = sheet.locator('[data-wait-row="helper"]').first();
    await expect(row).toContainText('Aunt Rose');
    await expect(row).toContainText('Runs the welcome table');
    expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await row.locator('button.nsp-key').click();
    await expect(sheet.locator('[data-wait-row="helper"]')).toHaveCount(0);
    await expect(sheet.locator('[data-wait-done]')).toContainText('1 confirmed');
  });
});

// ─── rotation keeps state: an open field, what was typed in it, focus and the sheet itself ────────────────────────────────────
test('turning an iPad keeps the open field, its draft, focus and the sheet', async ({ page }) => {
  await bootSpace(page, { vp: { width: 820, height: 1180 } });
  const sheet = await openSpaceSheet(page);
  await sheet.locator('[data-about-toggle]').click();   // UPDATED: the place notes are under About the place
  const row = sheet.locator('[data-place-row="parking"]');
  await row.locator('button.nsp-row').click();
  const field = row.getByLabel('Parking & access', { exact: true });
  await field.fill('Behind the fence');
  await field.focus();
  await turnTo(page, { width: 1180, height: 820 });
  await expect(page.locator('.sheet')).toHaveCount(1);
  await expect(page.locator('[data-place-row="parking"]').getByLabel('Parking & access', { exact: true })).toHaveValue('Behind the fence');
  expect(await page.evaluate(() => document.activeElement.getAttribute('aria-label'))).toBe('Parking & access');
  await turnTo(page, { width: 820, height: 1180 });
  await expect(page.locator('[data-place-row="parking"]').getByLabel('Parking & access', { exact: true })).toHaveValue('Behind the fence');
  expect((await stored(page)).parkingNotes || '', 'rotation saved nothing the host did not save').toBe('');
});
