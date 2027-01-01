// ─── THE SHELL'S LISTS WEAR THE WAVE 1 FRAME (owner, 12/1/2026) ──────────────
// The plan switcher, Search (⌘K), All sections and the ☰ menu move onto the
// shared frame: the screen title at 28/800, section headings at 20/700, and the
// flat panels Your plan already uses. Approved renders:
// https://claude.ai/artifact/JzxnFWZS9CzmmTnh1VdAZS. The owner's four answers
// ("go with recommendations"): Search lists places before plans and Enter on an
// empty field opens a place; ↑ ↓ walk the results; the ☰ menu drops its stage
// row in ?shell=new (the sidebar's four places are on screen); and the titles
// read "Your plans", "All sections" and "Menu", with "in 11 days" for "in 11d".
// Both shells, at the phone and the iPad. Made-up plans; no real names.
import { test, expect, settled, dateIn, partSurface, partTitle } from './fixtures.mjs';

const base = { guests: [], budget: [], vendors: [], timeline: [], createdAt: '2026-11-01' };
const PLANS = [
  { ...base, id: 'cust-sl1', name: 'Thanksgiving at ours', type: 'Thanksgiving Hosting', date: dateIn(-6), venueKind: 'home', venue: 'Home', guestEstimate: 14 },
  { ...base, id: 'cust-sl2', name: 'Maya’s 30th', type: 'Birthday Party', date: dateIn(11), venue: 'The Loft on 5th', guestEstimate: 40 },
  { ...base, id: 'cust-sl3', name: 'Holiday open house', type: 'Holiday Party', date: dateIn(23), venueKind: 'home', venue: 'Home', guestEstimate: 30 },
  { ...base, id: 'cust-sl4', name: 'Team retreat', type: 'Team Retreat', date: null, guestEstimate: 18 },
  { ...base, id: 'cust-sl5', name: 'Graduation cookout', type: 'Graduation Party', date: dateIn(178), venueKind: 'home', venue: 'Backyard', guestEstimate: 50 },
  { ...base, id: 'cust-sl6', name: 'Book club dinner', type: 'Dinner Party', date: dateIn(4), venueKind: 'home', venue: 'Home', guestEstimate: 8 },
];

const boot = async (page, { w = 390, h = 844, shell = false } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((plans) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(plans)); localStorage.setItem('ngw-hostv2-last-event', 'cust-sl2');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLANS);
  // shell: false is the old shell, ?shell=old (the default until 12/1/2026,
  // kept one release more); true is the new one, named, as it was written.
  await page.goto('?elegant=1' + (shell ? '&shell=new' : '&shell=old'));
  await settled(page);
};
const font = (l) => l.evaluate((e) => { const c = getComputedStyle(e); return `${parseFloat(c.fontSize)}/${c.fontWeight}`; });
// Closing a sheet pops the history entry it pushed (HostShellV2's overlay
// Back). Wait for that to land before opening Search, as a person's pause would;
// a Back that lands after ⌘K closes Search (seen under four parallel workers).
const backSettled = (page) => page.waitForFunction(() => !(window.history.state && window.history.state.ngwOverlay));
const openPlans = async (page) => {
  const side = page.locator('[data-shell-plan]');
  if (await side.count() && await side.first().isVisible()) await side.first().click();
  else await page.locator('[data-tt-title]').first().click();
  await expect(partTitle(page)).toHaveText('Your plans', { timeout: 8000 });
};

for (const shell of [false, true]) {
  const tag = shell ? '?shell=new' : '?shell=old';

  test(`the plan switcher: her plans and the samples as panels, the open one says so (${tag})`, async ({ page }) => {
    await boot(page, { shell });
    await openPlans(page);
    const sheet = partSurface(page);
    expect(await font(partTitle(page))).toBe('28/800');
    const heads = sheet.locator('.sl-gt');
    await expect(heads.first()).toHaveText('Yours');
    await expect(heads.last()).toHaveText('Samples');
    expect(await font(heads.first())).toBe('20/700');
    await expect(sheet.locator('.sl-cap').first()).toHaveText('On this device');
    // Flat panels, the Your plan look: the card fill, no border, no shadow.
    const panel = sheet.locator('.sl-panel').first();
    const look = await panel.evaluate((e) => { const c = getComputedStyle(e); return [c.borderTopWidth, c.boxShadow, c.borderTopLeftRadius]; });
    expect(look).toEqual(['0px', 'none', '12px']);
    // Her six plans in the first panel, the open one marked in words.
    await expect(panel.locator('.frow')).toHaveCount(6);
    const open = panel.locator('.sl-item.is-cur .frow');
    await expect(open).toContainText('Maya’s 30th');
    await expect(open).toContainText('Open now');
    // When, in words.
    await expect(panel.locator('.frow', { hasText: 'Holiday open house' })).toContainText('in 23 days');
    await expect(panel.locator('.frow', { hasText: 'Thanksgiving at ours' })).toContainText('6 days ago');
    await expect(panel.locator('.frow', { hasText: 'Team retreat' })).toContainText('No date yet');
    await expect(sheet).not.toContainText(/\bin \d+d\b|\d+d ago/);
    // Its actions as one quiet line: Rename on the open plan, Run it again on a past one.
    await expect(panel.locator('.sl-item.is-cur [data-rename-open]')).toBeVisible();
    await expect(panel.locator('.sl-item', { hasText: 'Thanksgiving at ours' }).locator('.runagain')).toBeVisible();
    // Delete still takes two steps and names the plan.
    await panel.locator('.sl-item', { hasText: 'Team retreat' }).getByRole('button', { name: 'Delete Team retreat' }).click();
    await expect(sheet.locator('.frow-confirm')).toContainText('Delete “Team retreat” for good?');
    await sheet.getByRole('button', { name: 'Keep it' }).click();
    await expect(sheet.locator('.frow-confirm')).toHaveCount(0);
    // Every action is a 44px target.
    for (const b of await panel.locator('.sl-acts button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
    // + New plan sits right under her plans, before the samples (?shell=new only).
    const order = await sheet.evaluate((s) => [...s.querySelectorAll('.sl-panel, .sl-gt')].map((e) => e.matches('.sl-gt') ? e.textContent : e.querySelector('[data-new-plan]') ? 'new' : e.dataset.plans));
    expect(order).toEqual(shell ? ['Yours', 'yours', 'new', 'Samples', 'samples'] : ['Yours', 'yours', 'Samples', 'samples']);
    // Tapping a plan opens it.
    await panel.locator('.frow', { hasText: 'Holiday open house' }).click();
    await expect(page.locator('.sheet')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('ngw-hostv2-last-event'))).toBe('cust-sl3');
  });

  for (const [w, h] of [[390, 844], [1194, 834]]) {
    test(`Search: places first, ↑ ↓ and Enter, in the frame (${tag}, ${w})`, async ({ page }) => {
      await boot(page, { w, h, shell });
      await page.keyboard.press('Control+k');
      const pal = page.locator('.palette');
      await expect(pal).toBeVisible();
      await expect(pal.locator('.palette-head strong')).toHaveText('Search');
      expect(await font(pal.locator('.palette-head strong'))).toBe('28/800');
      await expect(pal.locator('.palette-group')).toHaveText(['Places in this plan', 'Plans']);
      expect(await font(pal.locator('.palette-group').first())).toBe('20/700');
      // No Event / Go chips: the headings say it.
      await expect(pal.locator('.palette-kind')).toHaveCount(0);
      // The first row is a place and it is highlighted; Enter would open it.
      const rows = pal.locator('.palette-row');
      await expect(rows.first()).toHaveAttribute('aria-selected', 'true');
      await expect(pal.locator('[data-palette-group="places"] .palette-row').first()).toHaveAttribute('aria-selected', 'true');
      await expect(pal.locator('[data-palette-group="plans"] .palette-row', { hasText: 'Maya’s 30th' })).toHaveCount(1);
      // ↑ from the first wraps to the last; ↓ comes back.
      const n = await rows.count();
      await page.keyboard.press('ArrowUp');
      await expect(rows.nth(n - 1)).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('ArrowDown');
      await expect(rows.first()).toHaveAttribute('aria-selected', 'true');
      // Typing resets the highlight to the first match; ↓ then Enter opens the second.
      await page.keyboard.type('money');
      await expect(rows.first()).toContainText('Your money');
      await expect(rows.first()).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Escape');
      await expect(pal).toHaveCount(0);
      await backSettled(page);
      // Enter on an empty field opens a place, not a plan.
      await page.keyboard.press('Control+k');
      await expect(pal.locator('.palette-input')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(pal).toHaveCount(0);
      expect(await page.evaluate(() => localStorage.getItem('ngw-hostv2-last-event'))).toBe('cust-sl2');
      await expect(partTitle(page)).toHaveText('Ask No Guesswork', { timeout: 8000 });
      // Its question field has focus, so Done closes it.
      await page.locator('.sheet .sheet-done').click();
      await expect(page.locator('.sheet')).toHaveCount(0);
      await backSettled(page);
      // Down to Your money, then Enter.
      await page.keyboard.press('Control+k');
      await expect(pal.locator('.palette-input')).toBeFocused();
      await page.keyboard.type('your money');
      await page.keyboard.press('Enter');
      await expect(partTitle(page)).toHaveText('Your money', { timeout: 8000 });
      // Your money is a part page (the default since 12/1/2026): its close is
      // its Back, where a sheet's is Done. Neither may be left open.
      await page.locator('.sheet .sheet-done, [data-parts-kit] .backbtn').first().click();
      await expect(page.locator('.sheet, [data-parts-kit]')).toHaveCount(0);
      await backSettled(page);
      // Done closes it.
      await page.keyboard.press('Control+k');
      await expect(pal.locator('.palette-input')).toBeFocused();
      await pal.getByRole('button', { name: 'Done' }).click();
      await expect(pal).toHaveCount(0);
      await backSettled(page);
      // The phone's is a sheet from the bottom with a grabber; the iPad's a centered panel.
      await page.keyboard.press('Control+k');
      await pal.evaluate((e) => Promise.all(e.getAnimations({ subtree: true }).map((a) => a.finished)));
      const box = await pal.boundingBox();
      if (w < 700) {
        await expect(pal.locator('.palette-grab')).toBeVisible();
        expect(Math.round(box.y + box.height)).toBe(h);
        expect(Math.round(box.width)).toBe(w);
      } else {
        await expect(pal.locator('.palette-grab')).toBeHidden();
        expect(Math.round(box.width)).toBe(640);
        expect(Math.abs((box.x + box.width / 2) - w / 2)).toBeLessThan(2);
      }
    });
  }

  test(`the ☰ menu: titled Menu, flat rows in one column (${tag})`, async ({ page }) => {
    await boot(page, { w: 1920, h: 1080, shell });
    // ?shell=new: the sidebar is the menu at every width, so no ☰ and no Menu sheet (owner 12/28/2026, "Sidebar only").
    if (shell) { await expect(page.locator('[data-shell-side]')).toBeVisible(); await expect(page.locator('[aria-label="Menu"]')).toHaveCount(0); return; }
    await page.locator('[aria-label="Menu"]').first().click();
    await expect(partTitle(page)).toHaveText('Menu', { timeout: 8000 });
    const sheet = partSurface(page);
    await expect(sheet.locator('.navseg-b')).toHaveCount(4);
    await expect(sheet.locator('.navseg-b.on')).toContainText('Plan');
    for (const b of await sheet.locator('.navseg-b').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
    const rows = sheet.locator('.navrow');
    await expect(rows.first()).toContainText('Your plans');
    // One column, the sheets' one measure (820), not rows stretched across a 1920 screen.
    for (const r of await rows.all()) expect((await r.boundingBox()).width).toBeLessThanOrEqual(820);
    const panel = sheet.locator('.sl-panel').last();
    expect(await panel.evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe('0px');
    await rows.first().click();
    await expect(partTitle(page)).toHaveText('Your plans', { timeout: 8000 });
  });
}

// "All sections" is the old shell's pill button (?shell=old); on the new shell
// every section is a row on Your plan: theShellHasFourTabs :47, :64 and
// theNewShellKeepsEveryFeature :141.
test('All sections: the title is the button’s name, the tiles are flat panels', async ({ page }) => {
  await boot(page);   // shell: false, ?shell=old
  await page.getByRole('button', { name: 'All sections' }).click();
  await expect(partTitle(page)).toHaveText('All sections', { timeout: 8000 });
  const sheet = partSurface(page);
  // One line at 390.
  const t = await partTitle(page).boundingBox();
  expect(t.height).toBeLessThan(40);
  const tile = sheet.locator('.tt-tile').first();
  const look = await tile.evaluate((e) => { const c = getComputedStyle(e); return [c.borderTopWidth, c.boxShadow, c.borderTopLeftRadius]; });
  expect(look).toEqual(['0px', 'none', '12px']);
  expect(await font(sheet.locator('.tt-index-g > .shelf-label').first())).toBe('20/700');
  // Every door is still there and opens its section.
  await sheet.locator('[data-door]', { hasText: 'Your checklist' }).click();
  await expect(partTitle(page)).toHaveText('Your checklist', { timeout: 8000 });
});
