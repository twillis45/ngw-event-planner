// The faults the 12/29/2026 browser check found, measured where the host reads them: a refusal is on top of everything
// (not on the page behind a sheet's cover), and Who sits where states a size on a wide screen before anyone is named.
import { test, expect, openSectionByName } from './fixtures.mjs';
import { bootSpace, openGear, openHelpers, stored, PLAN } from './spaceSheetFixture.mjs';

const VPS = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
// true when the middle of the line, and both its ends, belong to the line itself: nothing is painted over it
const uncovered = (loc) => loc.evaluate((el) => {
  el.scrollIntoView({ block: 'nearest' });
  const r = el.getBoundingClientRect();
  return r.width > 0 && [r.left + 4, r.left + r.width / 2, r.right - 4].every((x) => { const hit = document.elementFromPoint(x, r.top + r.height / 2); return hit === el || el.contains(hit); });
});

for (const vp of VPS) for (const theme of ['light', 'dark']) {
  test(`empty "Add it" answers in the sheet, uncovered · ${vp.width} ${theme}`, async ({ page }) => {
    await bootSpace(page, { vp, theme });
    await openGear(page);
    await page.locator('[data-borrowed-add]').click();
    await page.locator('[data-borrowed-add-save]').click();
    const why = page.locator('[data-borrowed-form] [data-add-why]');
    await expect(why).toHaveText('What was borrowed? Add it first.');
    await page.waitForTimeout(500);
    expect(await uncovered(why)).toBe(true);
  });

  test(`a game already on the list answers beside the field, uncovered · ${vp.width} ${theme}`, async ({ page }) => {
    await bootSpace(page, { vp, theme, plan: PLAN({ id: 'e2e-gn', type: 'Game Night', name: 'Game night', gameLineup: [{ id: 'gm1', name: 'Codenames' }] }) });
    const gear = await openGear(page);
    await gear.locator('[data-gear]', { hasText: /game library/i }).first().click();
    const box = page.getByLabel('Add a game you have');
    await box.fill('codenames');
    await box.press('Enter');
    const why = page.locator('[data-add-why]');
    await expect(why).toHaveText('That one’s already on your games.');
    await page.waitForTimeout(500);
    expect(await uncovered(why)).toBe(true);
  });

  test(`Who sits where states a size before anyone is named · ${vp.width} ${theme}`, async ({ page }) => {
    await bootSpace(page, { vp, theme });
    await openSectionByName(page, /Who sits where/);
    await expect(page.locator('[data-seat-result]').first()).toHaveText('25 guests · tables of 8 · 4 tables · our estimate');
    await expect(page.locator('[data-seat-result]').first()).toBeVisible();
  });
}

// ─── Opus review of 12/28/2026: faults 2 to 6 ────────────────────────────────────────────────────────────────────────
const LOOKS = [['depth', 'neu=1'], ['default', 'neu=0']];

// 2. One tap on a − or + key sets the count; it is not the host finishing the page, so the host stays on it.
for (const [look, q] of LOOKS) for (const vp of [{ width: 390, height: 844 }, { width: 820, height: 1180 }, { width: 1440, height: 900 }]) {
  test(`nobody confirmed: "One table more" keeps the host on Who sits where · ${vp.width} ${look}`, async ({ page }) => {
    await bootSpace(page, { vp, look: q });
    await openSectionByName(page, /Who sits where/);
    const count = page.locator('[data-table-count]');
    await expect(count).toHaveText('4');
    await page.getByRole('button', { name: 'One table more' }).click();
    await expect.poll(async () => (await stored(page)).tables).toBe(5);
    await page.waitForTimeout(900);
    await expect(count).toBeVisible();
    await expect(count).toHaveText('5');
    await page.getByRole('button', { name: 'One table more' }).click();
    await expect(count).toHaveText('6');
  });
}

// 3. "About the place" is on Venue whatever Venue is still asking (GEAR.md risk 1).
for (const [look, q] of LOOKS) for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Venue still asking what kind of place it is keeps "About the place" · ${vp.width} ${look}`, async ({ page }) => {
    await bootSpace(page, { vp, look: q, plan: PLAN({ venueKind: '', venueConfirmed: false, venue: 'The Hall', venueAddress: '' }) });
    await openSectionByName(page, 'Venue');
    await expect(page.locator(q === 'neu=1' ? '[data-vn-where]:not([data-kind])' : '[data-question="kind"]')).toBeVisible();   // the depth look asks with its keys, none lit
    const about = page.getByRole('button', { name: /About the place/ }).first();
    await expect(about).toBeVisible();
    await about.click();
    await expect(page.locator('.sheet [data-about-place]')).toHaveCount(1);
  });
}

// 4. Every look and width: one large figure heads Gear and Helpers, with its count of the whole in words.
for (const [look, q] of LOOKS) for (const vp of [{ width: 390, height: 844 }, { width: 820, height: 1180 }, { width: 1440, height: 900 }]) {
  if (look === 'depth' && vp.width > 600) continue; // the depth look's wide head is the ring
  for (const [name, open, counts, words] of [['Gear', openGear, '[data-gear-counts]', /^Covered, of \d+$/], ['Helpers', openHelpers, '[data-hp-counts]', /^Confirmed, of \d+$/]]) {
    test(`${name} is headed by one large figure · ${vp.width} ${look}`, async ({ page }) => {
      await bootSpace(page, { vp, look: q, plan: PLAN({ timeline: [{ id: 't1', task: 'Brings the ice', owner: 'Ana Example', done: false, week: 'Day of', leadDays: 0, category: 'event-day' }] }) });
      const view = await open(page);
      const head = view.locator(counts);
      await expect(head.getByText(words)).toBeVisible();
      const figure = head.getByRole('heading', { level: 2 });
      await expect(figure).toBeVisible();
      const sizes = await figure.evaluate((h) => ({ head: parseFloat(getComputedStyle(h).fontSize),
        rest: Math.max(...[...h.closest('[data-view]').querySelectorAll('p, small, span, button, b, h3')].filter((e) => e !== h && e.getClientRects().length && e.textContent.trim().length > 1).map((e) => parseFloat(getComputedStyle(e).fontSize))) }));
      expect(sizes.head).toBeGreaterThan(sizes.rest * 1.5);
    });
  }
}

// 5. Two panes use the shared gap (BxPair's, 28px), not one of their own.
for (const [look, q] of LOOKS) for (const vp of [{ width: 1180, height: 820 }, { width: 1440, height: 900 }]) {
  for (const [name, open] of [['Gear', openGear], ['Helpers', openHelpers]]) {
    test(`${name}'s two panes stand 28px apart · ${vp.width} ${look}`, async ({ page }) => {
      await bootSpace(page, { vp, look: q });
      const view = await open(page);
      const gap = await view.evaluate((v) => { const [a, b] = [...v.querySelectorAll('.hp-panes .neu-bxp')].map((e) => e.getBoundingClientRect()); return Math.round(b.left - a.right); });
      expect(gap).toBe(28);
    });
  }
}

// 6. A phone on its side has the sidebar: no Back, no title over the panes, and nothing on top of the ＋ key.
for (const [name, open, plus] of [['Gear', openGear, '[data-borrowed-add]'], ['Helpers', openHelpers, '[data-hp-add]']]) {
  test(`${name} at 860x430: no Back or title beside the sidebar, the ＋ key is uncovered`, async ({ page }) => {
    await bootSpace(page, { vp: { width: 860, height: 430 } });
    const view = await open(page);
    expect(await view.evaluate((v) => [...v.querySelectorAll(':scope > .navbar, :scope > .ltrow .lt, :scope > h1.lt')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden'; }).map((e) => e.textContent.trim()))).toEqual([]);
    expect(await uncovered(page.locator(plus))).toBe(true);
  });
}
