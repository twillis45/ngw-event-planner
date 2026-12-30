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
// UPDATED 12/28/2026 (owner approved: Gear replaces Space & gear). The one sheet is now four homes, and every check moved with its thing:
//   status, rows, targets, hierarchy, reading order, scroll, Done and Escape   the Gear screen;
//   indoors/outside, destination, the place notes, rotation                     Venue > About the place;
//   the table count and its reload                                             Who sits where (reached from Gear's Tables and seats row);
//   a helper added and confirmed                                               Helpers.
// The "25 guests · tables of N · N tables" result line is on Who sits where (data-seat-result), checked with the table count below.
import { test, expect, settled, turnTo } from './fixtures.mjs';
import { bootSpace, openGear, openAboutPlace, openHelpers, addHelper, stored } from './spaceSheetFixture.mjs';

const VPS = [
  ['320x568', { width: 320, height: 568 }], ['phone 390x844', { width: 390, height: 844 }], ['iPad portrait 820x1180', { width: 820, height: 1180 }],
  ['iPad landscape 1180x820', { width: 1180, height: 820 }], ['desktop 1440x900', { width: 1440, height: 900 }],
];
const LOOKS = [['depth dark', 'neu=1', 'dark'], ['depth light', 'neu=1', 'light'], ['default look', '', 'dark']];

// everything the structural checks need, read in one pass from the real page
const read = (view) => view.evaluate((root) => {
  const main = root.querySelector('[data-gear-pane="list"]') ? root : root.querySelector('[data-part="space"]') || root;
  const column = root.querySelector('[data-gear-pane="list"]') || main;
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const hero = column.querySelector('[data-gear-counts]');
  const heroes = root.querySelectorAll('[data-gear-counts]').length;
  const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const texts = [...column.querySelectorAll('*')].filter((el) => vis(el) && own(el) && !(hero && hero.contains(el)) && !el.closest('.sr-only, .hp-paneacts, [data-screen-name]'));
  const sizes = [...new Set(texts.map((el) => parseFloat(getComputedStyle(el).fontSize).toFixed(1)))].sort((a, b) => b - a);
  const weights = [...new Set(texts.map((el) => String(Math.round(parseInt(getComputedStyle(el).fontWeight, 10) / 100) * 100)))];
  const heroText = hero ? [...hero.querySelectorAll('*')].filter((el) => vis(el) && own(el)) : [];
  const heroSize = heroText.length ? Math.max(...heroText.map((el) => parseFloat(getComputedStyle(el).fontSize))) : 0;
  const rowBox = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; };
  const names = [...column.querySelectorAll('.hp-row .nm')].filter(vis).map((el) => (el.firstChild ? el.firstChild.textContent : '').trim());
  const live = (el) => vis(el) && !el.closest('[inert], [data-sib-live]');
  const keys = [...root.querySelectorAll('button, a[href], input, select, textarea')].filter(live)
    .map((el) => ({ who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 36), ...rowBox(el) })).filter((k) => k.h < 44 || k.w < 44);
  const clipped = texts.filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible').map((el) => el.textContent.trim().slice(0, 30));
  const out = [...root.querySelectorAll('*')].filter((el) => { if (!vis(el) || el.closest('.sr-only, [data-sib-live]')) return false; const r = el.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((el) => (el.className || el.tagName) + '').slice(0, 5);
  const foc = [...column.querySelectorAll('button, a[href], input, select, textarea')].filter((el) => live(el) && el.tabIndex >= 0);
  const order = foc.map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), top: Math.round(r.top + scrollY), left: Math.round(r.left) }; });
  return { heroes, heroText: (hero && hero.innerText) || '', heroSize, sizes, weights, names, keys, clipped, out, order,
    nextKey: (root.querySelector('[data-space-next]') || {}).textContent || null,
    pageW: [document.documentElement.scrollWidth, innerWidth] };
});

for (const [vpName, vp] of VPS) for (const [lookName, look, theme] of LOOKS) {
  test('the sheet is rebuilt: structure, hierarchy and behavior at ' + vpName + ', ' + lookName, async ({ page }) => {
    test.setTimeout(90_000);
    await bootSpace(page, { vp, theme, look });
    const view = await openGear(page);
    const m = await read(view);

    await test.step('ONE hero states the status', async () => {
      expect.soft(m.heroes, 'one hero').toBe(1);
      expect.soft(m.heroText).toMatch(/covered of \d+|Covered, of \d+/i);
      expect.soft(m.heroText).toMatch(/Still to get/i);
      expect.soft(m.nextKey, 'no "Next:" key').toBe(null);
    });
    await test.step('no row is named by a sentence', async () => {
      for (const n of m.names) expect.soft(n.length, 'row name "' + n.slice(0, 40) + '…" is a sentence').toBeLessThanOrEqual(60);
      expect.soft(m.names.length, 'rows carry names').toBeGreaterThanOrEqual(3);
    });
    await test.step('every key is at least 44px', async () => { expect.soft(m.keys, 'keys under 44px').toEqual([]); });
    await test.step('the guest count and the table count are stated', async () => {
      await expect(view.locator('[data-bring-source]')).toContainText('Sized for 25 guests');
      await expect(view.locator('[data-gear-tables] .val')).toHaveText(/^\d+ tables? · (your number|our estimate)$/);
    });
    await test.step('hierarchy: the hero leads and the column uses 3 sizes and 2 weights', async () => {
      const next = Math.max(...m.sizes.map(Number));
      expect.soft(m.heroSize / next, 'hero ' + m.heroSize + 'px over next tier ' + next + 'px').toBeGreaterThanOrEqual(1.6);
      expect.soft(m.sizes.length, 'font sizes under the hero: ' + m.sizes.join(', ')).toBeLessThanOrEqual(3);
      expect.soft(m.weights.length, 'font weights under the hero: ' + m.weights.join(', ')).toBeLessThanOrEqual(2);
    });
    await test.step('no sideways scroll, nothing outside the screen, no clipped text', async () => {
      expect.soft(m.pageW[0], 'page scrollWidth').toBeLessThanOrEqual(m.pageW[1] + 1);
      expect.soft(m.out, 'boxes past the screen edge').toEqual([]);
      expect.soft(m.clipped, 'clipped text').toEqual([]);
    });
    await test.step('tab order is reading order', async () => {
      const o = m.order;
      // Within one column a later key never starts higher; a step into a column further right may.
      for (let i = 1; i < o.length; i++) if (o[i].left - o[i - 1].left < 100) expect.soft(o[i].top, o[i - 1].who + ' then ' + o[i].who).toBeGreaterThanOrEqual(o[i - 1].top - 2);
      await view.locator('button.hp-row[data-gear]').first().focus();
      const first = await page.evaluate(() => (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').trim().slice(0, 24));
      await page.keyboard.press('Tab');
      const second = await page.evaluate(() => (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').trim().slice(0, 24));
      const i0 = o.findIndex((x) => x.who === first);
      expect.soft(i0, 'the focused first key is in the column').toBeGreaterThanOrEqual(0);
      if (i0 >= 0 && o[i0 + 1]) expect.soft(second, 'Tab goes to the next key down the page').toBe(o[i0 + 1].who);
    });
    await test.step('Escape closes, Done returns focus', async () => {
      // the one sheet Gear has at every width: Add something borrowed
      const plus = view.locator('[data-borrowed-add]');
      await plus.click();
      await expect(page.locator('[data-borrowed-form]')).toBeVisible();
      await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-borrowed-form]')).toHaveCount(0);
      await plus.click();
      await page.locator('.gk-sheet').getByRole('button', { name: /^Done$/ }).click();
      await expect(page.locator('[data-borrowed-form]')).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => document.activeElement === document.body), { timeout: 3000, message: 'focus must not be left on the body' }).toBe(false);
      await expect(plus, 'focus returns to the key that opened the sheet, not just anywhere').toBeFocused();
    });
  });
}

// ─── every capability the old sheet had still works (depth dark, desktop) ────────────────────────────────────────────────────
const DESK = { width: 1440, height: 900 };
test.describe('every existing capability', () => {
  test('the place notes are one row control each, 44px, with a state word', async ({ page }) => {
    await bootSpace(page, { vp: DESK });
    const sheet = await openAboutPlace(page);
    const rows = sheet.locator('[data-place-row]');
    expect(await rows.count(), 'place note rows').toBeGreaterThanOrEqual(1);
    for (const r of await rows.all()) {
      const ctl = r.locator(':scope > button.nsp-row');
      await expect(ctl, 'the whole row is the door').toHaveCount(1);
      expect((await ctl.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await expect(r.locator('.nsp-state')).toHaveText(/^(Set|Open)$/);
      expect(((await r.locator('.nsp-name').innerText()) || '').length).toBeLessThanOrEqual(60);
    }
  });

  test('indoors, outside and both; a second tap clears; the choice is stored', async ({ page }) => {
    await bootSpace(page, { vp: DESK });
    const sheet = await openAboutPlace(page);
    for (const [v, saved] of [['indoor', 'indoor'], ['outdoor', 'outdoor'], ['both', 'both']]) {
      await sheet.locator('[data-indoor-outdoor="' + v + '"]').click();
      await expect.poll(async () => (await stored(page)).indoorOutdoor).toBe(saved);
      await expect(sheet.locator('[data-indoor-outdoor="' + v + '"]')).toHaveAttribute('aria-pressed', 'true');
    }
    await sheet.locator('[data-indoor-outdoor="both"]').click();
    await expect.poll(async () => (await stored(page)).indoorOutdoor ?? null).toBe(null);
  });

  test('destination toggles on and off', async ({ page }) => {
    await bootSpace(page, { vp: DESK });
    const sheet = await openAboutPlace(page);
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
    await bootSpace(page, { vp: DESK });
    const sheet = await openAboutPlace(page);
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
    await bootSpace(page, { vp: DESK });
    const openSeats = async () => {
      const view = await openGear(page);
      await view.locator('[data-gear-tables] button').click();
      await page.locator('[data-table-count]').waitFor();
      await page.waitForTimeout(600);
    };
    await openSeats();
    const count = page.locator('[data-table-count]');
    const n0 = Number(await count.innerText());
    const result = page.locator('[data-seat-result]');
    await expect(result).toHaveText(/^25 guests · (tables of \d+|about \d+ a table) · \d+ tables? · (your number|our estimate)$/);
    await page.getByRole('button', { name: 'One table more' }).click();
    await expect.poll(async () => (await stored(page)).tables).toBe(n0 + 1);
    await expect(count, 'the count shown agrees with the stepper').toHaveText(String(n0 + 1));
    await page.reload(); await settled(page);
    await openSeats();
    await expect(count).toHaveText(String(n0 + 1));
    await expect(result).toContainText('· ' + (n0 + 1) + ' tables');
    // down to one: the key does not go dead in silence
    for (let i = 0; i < n0; i++) await page.getByRole('button', { name: 'One table fewer' }).click();
    await expect(count).toHaveText('1');
    await expect(result).toContainText('· 1 table');
    await expect(page.getByRole('button', { name: 'One table fewer' })).toBeDisabled();
    await expect(page.locator('[data-why-off]').first()).toContainText('One table is the fewest');
  });

  test('what to bring still opens an item and counts what you have', async ({ page }) => {
    await bootSpace(page, { vp: DESK });
    const view = await openGear(page);
    const rows = view.locator('[data-gear-list="toget"] button[data-gear]');
    await expect(rows.first()).toBeVisible();
    const have = view.locator('[data-gear-detail] input[type="number"]');
    for (let i = 0; i < await rows.count(); i++) { await rows.nth(i).click(); if (await have.count()) break; }
    await have.fill('1');
    await expect.poll(async () => Object.values((await stored(page)).capacityHave || {}).includes(1)).toBe(true);
  });

  test('a helper is added, shown as a person row not confirmed, confirmed with one key, and then Confirmed', async ({ page }) => {
    await bootSpace(page, { vp: DESK });
    const view = await openHelpers(page);
    await expect(view.locator('[data-hp-person]')).toHaveCount(0);
    await expect(view.locator('[data-helper-form]'), 'the add form is shut until asked').toHaveCount(0);
    await expect(view.locator('[data-hp-add]')).toBeVisible();
    await addHelper(page, 'Aunt Rose', 'Runs the welcome table');
    await expect.poll(async () => ((await stored(page)).timeline || []).some((t) => t.owner === 'Aunt Rose')).toBe(true);
    const row = view.locator('[data-hp-list="waiting"] [data-hp-person]').first();
    await expect(row).toContainText('Aunt Rose');
    await expect(row).toContainText('Runs the welcome table');
    expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await row.click();
    await view.locator('[data-hp-set="yes"]').click();
    // Confirming the last one finishes Helpers, so she moves on (owner 12/5/2026: a finished section goes to the next); back to Helpers for the checks.
    await expect(page.getByText('Helpers is done.').first()).toBeVisible();
    await openHelpers(page);
    await expect(view.locator('[data-hp-list="waiting"] [data-hp-person]')).toHaveCount(0);
    await expect(view.locator('[data-hp-list="confirmed"] [data-hp-person]')).toHaveCount(1);
  });
});

// ─── rotation keeps state: an open field, what was typed in it, focus and the sheet itself ────────────────────────────────────
test('turning an iPad keeps the open field, its draft, focus and the sheet', async ({ page }) => {
  await bootSpace(page, { vp: { width: 820, height: 1180 } });
  const sheet = await openAboutPlace(page);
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
