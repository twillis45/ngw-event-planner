// ─── ON A DESKTOP, A PANEL HOLDS ITS OWN PARTS (desktop walk, batch 2, 12/29/2026) ───
// Six faults, one rule: beside the sidebar, what belongs to a panel is drawn inside it, on the sidebar's lines. Measured on the boot sample
// (made-up people, nothing sent) from 1024x768 (the iPad on its side draws the same sidebar) to 3440x1440, dark and light. A card's words and the
// closing editor are checked on a phone and an upright iPad too (review 12/30/2026: phone and iPad come first). SELF-PINNED (playwright.config.mjs).
import { test, expect, settled, openSectionByName, toFoodSheet, sheetSettled, openMoneySheet } from './fixtures.mjs';

const DARK = [[1024, 768], [1180, 820], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]].map((s) => [s, 'dark']);
const SIZES = [...DARK, [[1180, 820], 'light'], [[2560, 1440], 'light']];
const UPRIGHT = [[390, 844], [834, 1194]];

const boot = async (page, [width, height], theme = 'dark') => {
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date('2026-12-29T10:00:00'));
  await page.goto(`?neu=1&theme=${theme}`); await settled(page);
  await page.getByRole('button', { name: 'Explore a sample first' }).click();
  await page.waitForTimeout(2500); await settled(page);   // the sample is built, then its calm entry
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.waitForTimeout(1500);
  if (width >= 1024) await expect(page.locator('.stagewrap[data-shell="side"][data-rail="1"]'), 'premise: the sidebar stage').toHaveCount(1);
};
const open = async (page, name) => { await openSectionByName(page, name); await page.waitForTimeout(1500); };
const box = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width }; });
// how far `inner` stands inside `outer`, the smallest of the four sides (negative = outside)
const room = (outer, inner) => Math.min(inner.left - outer.left, inner.top - outer.top, outer.right - inner.right, outer.bottom - inner.bottom);
const token = (page, name) => page.locator('.stagewrap').evaluate((e, n) => parseFloat(getComputedStyle(e).getPropertyValue(n)), name);

// The old money sheet (the records that disagree, the budget editor): a row on the desktop's part page; on a phone, the page's ⋯.
const toMoneySheet = async (page) => {
  if (page.viewportSize().width < 600) await openMoneySheet(page);
  else await page.getByRole('button', { name: /^Your budget/ }).last().click();
};

// A card that is only words (the next payment, the records that disagree) keeps them off its edge.
const cardsKeepTheirWords = async (page) => {
  await open(page, 'Your money');
  const check = async (card, what) => {
    await expect(card).toBeVisible();
    const gap = await token(page, '--neu-sp-gapTight');
    const outer = await box(card);
    for (const kid of await card.locator(':scope > *').all()) expect(room(outer, await box(kid)), what).toBeGreaterThanOrEqual(gap);
  };
  await check(page.locator('.gk-card[data-engine-step="owed"]'), 'the next payment’s words are inside its card');
  await toMoneySheet(page);
  await check(page.locator('.sheet-body .card[role="note"]'), 'the payment records are inside their card');
};

// Saved with "Plan with": the folded editor closes, and focus lands on the fold that reopens it (not on nothing).
const planWithClosesTheEditor = async (page) => {
  await page.locator('[data-neu-budget-dial] .neu-bd-size').nth(1).click();
  await page.locator('[data-neu-budget-dial] .neu-bd-save').click();
  await expect(page.locator('[data-neu-budget-dial]'), 'saved: the editor closes').toHaveCount(0);
  await expect(page.locator('[data-budget-fold]'), 'focus is on the fold').toBeFocused();
};
const openEditor = async (page) => {
  await open(page, 'Your money');
  await toMoneySheet(page);
  await page.locator('[data-budget-fold]').click();
  await expect(page.locator('[data-neu-budget-dial]')).toBeVisible();
  await page.waitForTimeout(800);
};
const openList = async (page) => { await open(page, /Food & supplies/); await toFoodSheet(page); await sheetSettled(page); };
// Where the total is against the box behind the list.
const totalAndPlate = (page) => page.locator('[data-shop-bar]').evaluate((bar) => {
  const foot = bar.closest('.ftotal'); const sheet = foot.parentElement; const body = sheet.querySelector(':scope > .sheet-body');
  // the raised box behind the list: the body's own, or the sheet's plate drawn under body and foot
  let plate = body.getBoundingClientRect();
  if (getComputedStyle(body).boxShadow === 'none') {
    const c = getComputedStyle(sheet, '::before'); const s = sheet.getBoundingClientRect();
    plate = { left: s.left + parseFloat(c.left), top: s.top + parseFloat(c.top), right: s.right - parseFloat(c.right), bottom: s.bottom - parseFloat(c.bottom) };
  }
  const r = (x) => ({ left: x.left, top: x.top, right: x.right, bottom: x.bottom });
  return { plate: r(plate), foot: r(foot.getBoundingClientRect()), stage: sheet.closest('.stagewrap').getBoundingClientRect().height, window: innerHeight };
});
const firstRow = (page) => page.locator('.frow.food-row:not(.skipped) .f-body').first();

test.describe.configure({ timeout: 120_000 });

for (const size of UPRIGHT) {
  const at = size.join('x');
  test(`a card of words keeps them off its edge, ${at}`, async ({ page }) => { await boot(page, size); await cardsKeepTheirWords(page); });
  test(`Plan with closes the budget editor, ${at}`, async ({ page }) => { await boot(page, size); await openEditor(page); await planWithClosesTheEditor(page); });
}

// An item opened from the list (batch2-eggs): beside the list, the pane covers none of it, the box behind it included, moving or not.
for (const motion of ['reduce', 'no-preference']) test(`with an item open at 1180x820, the list and its total end before the item panel, motion ${motion}`, async ({ page }) => {
  await boot(page, [1180, 820]); await page.emulateMedia({ colorScheme: 'dark', reducedMotion: motion }); await openList(page); await firstRow(page).click();
  const pane = page.locator('.fopen.fo-pane'); await expect(pane).toBeVisible(); await sheetSettled(page);
  const left = (await box(pane)).left; const m = await totalAndPlate(page);
  expect(m.plate.right, 'the box behind the list').toBeLessThanOrEqual(left);
  expect(m.foot.right, 'the total').toBeLessThanOrEqual(left);
  expect((await box(page.locator('.sheet > .sheet-body'))).right, 'the list').toBeLessThanOrEqual(left);
  expect(room(m.plate, m.foot), 'the total is inside the panel').toBeGreaterThanOrEqual(0);
  expect(left, 'the pane stands beside the sidebar, not on it').toBeGreaterThanOrEqual((await box(page.locator('.srail'))).right);
});

for (const [size, theme] of SIZES) {
  const at = `${size.join('x')} ${theme}`;

  test(`the shopping total is inside the list's panel, ${at}`, async ({ page }) => {
    await boot(page, size, theme); await openList(page);
    const m = await totalAndPlate(page);
    expect(m.stage, 'the stage is the window: nothing shows under it').toBeCloseTo(m.window, 0);
    expect(room(m.plate, m.foot), 'the total is inside the panel').toBeGreaterThanOrEqual(0);
    expect(m.foot.left - m.plate.left, 'the total spans the panel, the same room on both sides').toBeCloseTo(m.plate.right - m.foot.right, 0);

    if (size[0] < 1280) return;   // there the pane, above
    await firstRow(page).click();   // from 1280 up an item is a sheet of its own: no pane beside the list, and the total stays in its panel
    await expect(page.locator('[data-shop-item-sheet]')).toBeVisible(); await expect(page.locator('.fopen.fo-pane')).toHaveCount(0);
    await page.locator('[data-shop-item-sheet] .sheet-done').click(); await expect(page.locator('[data-shop-item-sheet]')).toHaveCount(0);
    await sheetSettled(page);
    const after = await totalAndPlate(page);
    expect(room(after.plate, after.foot), 'still inside after an item closes').toBeGreaterThanOrEqual(0);
  });

  test(`the budget editor keeps Done and its title, and Plan with closes it, ${at}`, async ({ page }) => {
    await boot(page, size, theme); await openEditor(page);
    const dial = page.locator('[data-neu-budget-dial]');
    const plate = await box(page.locator('.sheet > .sheet-body'));
    const done = page.locator('.sheet-body .panel').filter({ has: dial }).getByRole('button', { name: 'Done', exact: true });
    expect(room(plate, await box(done)), 'Done is whole inside the panel').toBeGreaterThanOrEqual(0);
    expect(room(plate, await box(dial.locator('.neu-bd-h'))), 'the title is whole inside the panel').toBeGreaterThanOrEqual(0);
    expect(await page.locator('.sheet-body > .panel').filter({ has: dial }).evaluate((e) => getComputedStyle(e).backgroundColor), 'no panel paints over the plate’s edge').toBe('rgba(0, 0, 0, 0)');

    await planWithClosesTheEditor(page);
    const toast = page.locator('.sheet-line .toast.on');
    await expect(toast).toContainText('Budget set to');
    const max = await toast.evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue('--toast-max')));
    expect((await box(toast)).width, 'the receipt is no wider than a receipt').toBeLessThanOrEqual(max);
  });

  for (const motion of ['reduce', 'no-preference']) test(`Log a payment stands on the panel's own box, clear of the sidebar, ${at}, motion ${motion}`, async ({ page }) => {
    await boot(page, size, theme); await page.emulateMedia({ colorScheme: theme, reducedMotion: motion }); await open(page, 'Your money');
    await page.locator('[data-row="pay"]').first().click();
    const pay = page.locator('.paid-entry'); await expect(pay).toBeVisible(); await sheetSettled(page);
    const p = await box(pay); const rail = await box(page.locator('.srail')); const plate = await box(page.locator('.sheet > .sheet-body'));
    expect(p.top, 'the sidebar’s top line').toBeCloseTo(rail.top, 0);
    expect(p.bottom, 'the sidebar’s foot').toBeCloseTo(rail.bottom, 0);
    expect(p.left, 'the panel’s own left edge').toBeCloseTo(plate.left, 0);
    expect(p.right, 'the panel’s own right edge').toBeCloseTo(plate.right, 0);
    expect(p.left - rail.right, 'a gutter beside the sidebar').toBeGreaterThanOrEqual(await token(page, '--neu-sp-gapWide'));
  });

  test(`a card of words keeps them off its edge, ${at}`, async ({ page }) => { await boot(page, size, theme); await cardsKeepTheirWords(page); });
}

// A HELPER'S JOBS ON A GUEST ROW (owner 12/30/2026): at most two lines on a desktop, then "…", and opening the name shows them all.
// Below 1280 (phone, iPad) the line stays one line.
const jobLines = (page) => page.locator('[data-helping-line]').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => ({
  lines: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight === 'normal' ? getComputedStyle(e).fontSize * 1.2 : getComputedStyle(e).lineHeight)),
  more: e.scrollHeight > e.clientHeight + 1,
})));

for (const [size, theme] of SIZES.filter(([[w]]) => w >= 1280)) {
  test(`a helper's jobs stop at two lines and the name opens them all, ${size.join('x')} ${theme}`, async ({ page }) => {
    await boot(page, size, theme); await open(page, 'Guests');
    const line = page.locator('[data-helping-line]').first(); await expect(line).toBeVisible();
    const rows = await jobLines(page);
    expect(Math.max(...rows.map((r) => r.lines)), 'lines on the longest row').toBe(2);
    expect(rows.some((r) => r.more), 'premise: one row has more jobs than two lines hold').toBe(true);
    const all = (await line.textContent()).replace(/^(Helping|Bringing) · /, '');
    await line.click();
    const said = page.getByText('Helping with: ' + all, { exact: true });
    await expect(said, 'the opened name says every job').toBeVisible();
    expect(await said.evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1), 'and none of it is cut').toBe(true);
  });
}

for (const size of [[390, 844], [1180, 820]]) {
  test(`below a desktop a helper's jobs stay on one line, ${size.join('x')}`, async ({ page }) => {
    await boot(page, size); await open(page, 'Guests');
    await expect(page.locator('[data-helping-line]').first()).toBeAttached();
    for (const r of await jobLines(page)) expect(r.lines).toBe(1);
  });
}

// A RECEIPT OVER THE SHOPPING LIST is on top of the box behind the list, not painted under it (review round 2, 12/30/2026).
// elementFromPoint in the middle of its words. The box takes no taps (pointer-events none), so it is made to take them for this one question:
// without that the question skips it and passes while it paints over the words.
const wordsOnTop = (page) => page.locator('.sheet-line .toast.on').evaluate((t) => {
  const words = [...t.childNodes].flatMap((n) => { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); const out = n.nodeType === 3 ? [n] : []; while (w.nextNode()) out.push(w.currentNode); return out; })
    .find((n) => n.textContent.trim() && !n.parentElement.closest('button'));
  const g = document.createRange(); g.selectNodeContents(words); const r = g.getClientRects()[0];
  const sheet = [...document.styleSheets].find((x) => { try { return x.cssRules.length; } catch { return false; } });
  const at = sheet.insertRule('.stagewrap .sheet::before, .sheet-line .toast { pointer-events: auto !important; }', sheet.cssRules.length);
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  sheet.deleteRule(at);
  return { onTop: t.contains(hit), words: words.textContent.trim(), over: t.contains(hit) ? '' : hit?.className || hit?.tagName };
});
const tickFirst = async (page) => {
  await page.locator('.frow.food-row:not(.skipped):not(.got) .fcheck-hit').first().click();
  await expect(page.locator('.sheet-line .toast.on')).toBeVisible(); await page.waitForTimeout(600);
};
for (const [size, item] of [[[1024, 768], false], [[1180, 820], false], [[1180, 820], true], [[1440, 900], false]]) {
  test(`a receipt over the shopping list is on top, ${size.join('x')}${item ? ', item open' : ''}`, async ({ page }, info) => {
    await boot(page, size); await openList(page);
    if (item) { await page.locator('.frow.food-row:not(.skipped) .f-body').nth(1).click(); await expect(page.locator('.fopen.fo-pane')).toBeVisible(); await sheetSettled(page); }
    await tickFirst(page);
    await page.screenshot({ path: info.outputPath(`receipt-${size[0]}${item ? '-item' : ''}.png`) });
    expect(await wordsOnTop(page)).toMatchObject({ onTop: true });
  });
}
