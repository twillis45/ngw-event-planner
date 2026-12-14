// ─── FLIGHTS "GETTING HERE", DRAFTS (canvas FD2, FD3, FD6, FD10, FD11) on a desktop and an iPad, clicked for real ───
// Written FIRST, against the cards-and-chips build, and watched fail (12/13/2026). What the owner asked for:
//   - a fare is a ROW (not a card in a grid), the first fare inside the first screen, the price the largest type, one short action;
//   - the sort tabs carry the answer (each shows its own best fare), the answers equal flightRanking's;
//   - filters are quiet: one Filters pill and a popover (focus trapped, Esc / Done / click-outside return to the pill, rows inert behind);
//   - from drafts the host can keep MORE THAN ONE fare at once and stays on drafts (checkbox rows, a persistent "Keep N fares" bar, "See kept fares (K)").
// Rulings held by the build and checked here: layover filter inclusive (4h00m passes, 4h01m does not); empty-state wording is the built
// emptyMessage() ("the chosen airlines", no airline names); a fare with no traveler count is "as listed", never a tab answer, and Keep is blocked.
// Real pasted Kayak text (src/lib/__tests__/fixtures): 10 options with "1 adult" on the page, and 3 options with no count.
import { test, expect } from '@playwright/test';
import { boot, pasteDrafts, rows, saved, stage, geometry, REAL, NOCOUNT, DESKTOP, IPAD_P, IPAD_L } from './flightsBuildKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

// the answers rankDrafts gives over those 10 options counted for 1 traveler (computed with src/lib/flightRanking.js on 12/13/2026)
const ANSWERS = { suggested: '$670 · 12h 19m', cheapest: '$534 · 19h 10m', fastest: '$670 · 12h 19m', stops: '$534 · 2 stops' };
const CONFIGS = [['desktop 1440x900', DESKTOP], ['iPad portrait 820x1180', IPAD_P], ['iPad landscape 1180x820', IPAD_L]];

for (const [tag, v] of CONFIGS) {
  test.describe(tag, () => {
    test('a fare is a full-width row; the first fare is in the first screen; the price is the largest type; the action is one short line', async ({ page }) => {
      const fl = await boot(page, v); await pasteDrafts(page, fl);
      const n = await rows(fl).count(); expect(n).toBe(10);
      const first = await geometry(rows(fl).first()); const second = await geometry(rows(fl).nth(1)); const list = await geometry(fl.locator('[data-paste-drafts]'));
      expect(Math.abs(first.x - second.x), 'rows are stacked, not a grid').toBeLessThan(2);
      expect(second.y, 'second row is under the first').toBeGreaterThan(first.y + first.h - 2);
      expect(first.w, 'a row spans the list').toBeGreaterThan(list.w * 0.98);
      expect(first.y + first.h, 'the first fare is inside the first screen').toBeLessThanOrEqual(v.h);
      expect(first.h, 'a row is a row, not a tall card').toBeLessThan(130);
      // the price is the largest type in the cockpit
      const big = await fl.evaluate((root) => { let best = { fs: 0, t: '' }; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let x = w.nextNode(); x; x = w.nextNode()) { const e = x.parentElement; const t = x.textContent.trim(); if (!t || !e.getClientRects().length) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs > best.fs) best = { fs, t }; } return best; });
      expect(big.t, 'largest type is a price, was ' + big.t + ' at ' + big.fs + 'px').toMatch(/^\$[\d,.]+$/);
      // one short action: no row action wraps, none says more than three words
      const labels = await rows(fl).evaluateAll((els) => els.flatMap((li) => [...li.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => ({ t: b.textContent.trim(), h: b.getBoundingClientRect().height }))));
      for (const l of labels) { expect(l.t.split(/\s+/).length, 'action label: ' + l.t).toBeLessThanOrEqual(3); expect(l.h, 'one line: ' + l.t).toBeLessThanOrEqual(60); }
      // the price sits beside the action, not under it
      const price = await geometry(rows(fl).first().locator('[data-row-price]')); expect(price.y).toBeLessThan(first.y + first.h);
    });

    test('the sort tabs carry the answer: each shows its own best fare, equal to flightRanking, and a tab click re-orders without changing a price', async ({ page }) => {
      const fl = await boot(page, v); await pasteDrafts(page, fl);
      const tabs = fl.locator('[data-draft-sort] [data-sort]'); await expect(tabs).toHaveCount(4);
      for (const k of Object.keys(ANSWERS)) await expect(fl.locator(`[data-draft-sort] [data-sort="${k}"] [data-tab-answer]`)).toHaveText(ANSWERS[k]);
      const priceList = async () => (await rows(fl).locator('[data-row-price]').allInnerTexts()).map((t) => t.split('\n')[0]).sort();
      const all = await priceList();
      for (const k of Object.keys(ANSWERS)) {
        await fl.locator(`[data-draft-sort] [data-sort="${k}"]`).click();
        await expect(fl.locator(`[data-draft-sort] [data-sort="${k}"]`)).toHaveAttribute('aria-pressed', 'true');
        const top = (await rows(fl).first().locator('[data-row-price]').innerText()).split('\n')[0];
        expect(ANSWERS[k].startsWith(top), `tab ${k}: answer ${ANSWERS[k]} is the top row ${top}`).toBe(true);
        expect(await priceList(), 'a tab is view-only').toEqual(all);
      }
    });

    test('the filters are quiet: one Filters pill above the first fare, no chips; the popover is a dialog with the stops, airlines and layovers', async ({ page }) => {
      const fl = await boot(page, v); await pasteDrafts(page, fl);
      await expect(fl.locator('[data-filters-toggle]')).toBeVisible();
      await expect(fl.locator('[data-filters-panel]')).toBeHidden();
      await expect(fl.locator('[data-filter-stops]:visible'), 'no filter chips above the first fare').toHaveCount(0);
      const pill = await geometry(fl.locator('[data-filters-toggle]')); const first = await geometry(rows(fl).first());
      expect(pill.y).toBeLessThan(first.y); expect(pill.h).toBeLessThanOrEqual(52);
      // measured inside the cockpit (the shell's own header above it is not ours): from the Drafts heading to the first fare, the notes, the tabs and the one filter row
      const head = await geometry(fl.locator('.neu-fl-head')); expect(first.y - (head.y + head.h), 'little sits between the heading and the first fare').toBeLessThanOrEqual(240);
      await fl.locator('[data-filters-toggle]').click();
      const pop = fl.locator('[data-filters-panel]'); await expect(pop).toBeVisible();
      await expect(pop).toHaveAttribute('role', 'dialog'); await expect(pop).toHaveAttribute('aria-modal', 'true');
      for (const k of ['any', '0', '1', '2+']) await expect(pop.locator(`[data-filter-stops="${k}"]`)).toBeVisible();
      await expect(pop.locator('[data-filter-airline]').first()).toBeVisible();
      await expect(pop.getByRole('button', { name: 'Layovers 4h or less' })).toBeVisible();
      await expect(pop.getByRole('button', { name: 'Done' })).toBeVisible();
    });

    test('the popover traps focus (Tab and Shift+Tab never leave), is inert behind, and Esc, Done and click-outside return to the Filters pill', async ({ page }) => {
      const fl = await boot(page, v); await pasteDrafts(page, fl);
      const pill = fl.locator('[data-filters-toggle]'); const pop = fl.locator('[data-filters-panel]');
      const where = () => page.evaluate(() => { const a = document.activeElement; const p = document.querySelector('[data-filters-panel]'); const pl = document.querySelector('[data-filters-toggle]');
        return { inPop: !!(p && a && p.contains(a)), onPill: a === pl, body: a === document.body, tag: a && a.tagName }; });
      await pill.click(); await expect(pop).toBeVisible();
      expect((await where()).inPop, 'focus moves into the popover when it opens').toBe(true);
      for (const key of ['Tab', 'Shift+Tab']) {
        let out = 0; for (let i = 0; i < 40; i++) { await page.keyboard.press(key); if (!(await where()).inPop) out += 1; }
        expect(out, `40 ${key} presses that left the popover`).toBe(0);
      }
      // the page behind is inert: every row, tab and the pill itself cannot be reached
      const behind = await page.evaluate(() => { const root = document.querySelector('[data-neu-flights]'); const p = document.querySelector('[data-filters-panel]');
        const live = [...root.querySelectorAll('button, input, a[href], select')].filter((e) => !p.contains(e) && e.getClientRects().length && !e.closest('[inert]')); return live.map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24)); });
      expect(behind, 'controls still reachable behind the open popover').toEqual([]);
      // belt and braces: the trap is not what keeps the pill out; the pill refuses focus by itself
      expect(await page.evaluate(() => { const p = document.querySelector('[data-filters-toggle]'); p.focus(); return document.activeElement === p; }), 'the pill takes focus while the popover is open').toBe(false);
      await page.keyboard.press('Escape'); await expect(pop).toBeHidden(); expect((await where()).onPill, 'Esc returns to the pill').toBe(true);
      await pill.click(); await expect(pop).toBeVisible(); await pop.getByRole('button', { name: 'Done' }).click(); await expect(pop).toBeHidden();
      expect((await where()).onPill, 'Done returns to the pill').toBe(true);
      await pill.click(); await expect(pop).toBeVisible();
      await page.mouse.click(v.w - 20, 30);
      await expect(pop).toBeHidden(); expect((await where()).onPill, 'click outside returns to the pill').toBe(true);
    });

    for (const [layover, want] of [['4h 00m', 8], ['4h 01m', 7]]) {
      test(`Layovers 4h or less is inclusive: a ${layover.replace(' ', '')} layover ${want === 8 ? 'stays' : 'is excluded'}`, async ({ page }) => {
        const fl = await boot(page, v); await pasteDrafts(page, fl, REAL.replace('HOU 4h 00m layover', 'HOU ' + layover + ' layover'));
        await fl.locator('[data-filters-toggle]').click(); await fl.locator('[data-filters-panel]').getByRole('button', { name: 'Layovers 4h or less' }).click();
        await fl.locator('[data-filters-panel]').getByRole('button', { name: 'Done' }).click();
        await expect(fl.locator('[data-draft-showing]')).toHaveText(`Showing ${want} of 10 read (layovers of 4h or less).`);
      });
    }

    test('empty result: the built emptyMessage wording (no airline names), Clear filters only while one is active, and it brings every fare back', async ({ page }) => {
      const fl = await boot(page, v); await pasteDrafts(page, fl);
      await expect(fl.locator('[data-filters-clear]'), 'Clear filters is hidden with no filter on').toHaveCount(0);
      await fl.locator('[data-filters-toggle]').click(); const pop = fl.locator('[data-filters-panel]');
      // (Nonstop is switched off here because none of the 10 is nonstop, so the empty result is made from an airline and the lowest price cap instead)
      await pop.locator('[data-filter-airline="Southwest"]').getByRole('button', { name: 'Only' }).click();
      await pop.locator('[data-filter-price]').first().click();
      await pop.getByRole('button', { name: 'Done' }).click();
      const zero = await fl.locator('[data-draft-zero]').innerText();
      expect(zero).toMatch(/^No options with .*the chosen airlines.*\./);
      expect(zero).not.toMatch(/Southwest/);
      await expect(fl.locator('[data-draft-showing]')).toHaveText(/^Showing 0 of 10 read \(.*the chosen airlines.*\)\.$/);
      await expect(rows(fl)).toHaveCount(0);
      await fl.locator('[data-filters-clear]').click();
      await expect(rows(fl)).toHaveCount(10); await expect(fl.locator('[data-filters-clear]')).toHaveCount(0);
    });

    test('keep MORE THAN ONE fare from drafts: tick three, Keep 3 fares, still on drafts, the bar count equals the boxes, See kept fares (3) goes to Compare', async ({ page }) => {
      const fl = await boot(page, v); await pasteDrafts(page, fl);
      const bar = fl.locator('[data-keep-bar]'); await expect(bar).toBeVisible();
      const keep = bar.getByRole('button', { name: /^Keep \d+ fares?$/ });
      await expect(keep).toBeDisabled(); await expect(bar).toContainText('Nothing checked');
      const boxes = rows(fl).locator('input[type="checkbox"]');
      const checked = () => boxes.evaluateAll((els) => els.filter((e) => e.checked).length);
      for (const [i, want] of [[0, 1], [2, 2], [3, 3]]) {
        await boxes.nth(i).check(); expect(await checked()).toBe(want);
        await expect(bar).toContainText(`${want} checked`); await expect(keep).toHaveText(`Keep ${want} fare${want === 1 ? '' : 's'}`);
      }
      await boxes.nth(2).uncheck(); expect(await checked()).toBe(2); await expect(bar).toContainText('2 checked'); await boxes.nth(2).check();
      await keep.click(); await page.waitForTimeout(300);
      expect(await stage(fl), 'keeping several stays on drafts').toBe('pasted');
      const opts = (await saved(page)).flights.options; expect(opts).toHaveLength(3);
      expect(new Set(opts.map((o) => o.offerId)).size).toBe(3);
      await expect(fl.locator('[data-paste-draft][data-kept]')).toHaveCount(3);
      await expect(rows(fl)).toHaveCount(10);                                                  // kept fares are shown, marked Kept
      for (const li of await fl.locator('[data-paste-draft][data-kept]').all()) { await expect(li).toContainText('Kept'); await expect(li.locator('input[type="checkbox"]')).toBeDisabled(); }
      await expect(bar).toContainText('Nothing checked'); await expect(keep).toBeDisabled();
      expect(await checked()).toBe(0);
      const see = bar.getByRole('button', { name: 'See kept fares (3)' }); await expect(see).toBeVisible();
      await see.click(); await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
      await expect(fl.locator('[data-fare-row]')).toHaveCount(3);
    });

    test('no traveler count: every row is "as listed" and blocked, Keep waits for the host to pick 1-6, and the tabs never answer from an as-listed fare', async ({ page }) => {
      const fl = await boot(page, v); await pasteDrafts(page, fl, NOCOUNT);
      await expect(rows(fl)).toHaveCount(3);
      for (const li of await rows(fl).all()) { await expect(li.locator('[data-row-price] small')).toHaveText('as listed'); await expect(li.locator('input[type="checkbox"]')).toBeDisabled(); await expect(li).toContainText('Pick travelers first'); }
      const bar = fl.locator('[data-keep-bar]'); await expect(bar).toContainText('3 fares are blocked'); await expect(bar.getByRole('button', { name: /^Keep/ })).toBeDisabled();
      for (const k of ['suggested', 'cheapest', 'fastest', 'stops']) expect(await fl.locator(`[data-draft-sort] [data-sort="${k}"] [data-tab-answer]`).innerText(), 'tab ' + k).not.toMatch(/\$/);
      const group = fl.locator('[data-paste-travelers]'); await expect(group).toBeVisible();
      const btns = group.locator('[data-travelers]'); await expect(btns).toHaveCount(6);
      for (const b of await btns.all()) { const g = await geometry(b); expect(g.h).toBeGreaterThanOrEqual(44); expect(g.w).toBeGreaterThanOrEqual(44); }
      await group.locator('[data-travelers="2"]').click();
      await expect(rows(fl).first().locator('[data-row-price] small')).toContainText('per person · listed $556 for 2 travelers');
      await expect(rows(fl).first().locator('[data-row-price]')).toContainText('$278');
      await expect(rows(fl).first().locator('input[type="checkbox"]')).toBeEnabled();
      await expect(bar).not.toContainText('blocked');
      for (const k of ['suggested', 'cheapest']) expect(await fl.locator(`[data-draft-sort] [data-sort="${k}"] [data-tab-answer]`).innerText()).toMatch(/^\$\d/);
      await rows(fl).first().locator('input[type="checkbox"]').check(); await bar.getByRole('button', { name: 'Keep 1 fare' }).click();
      const opts = (await saved(page)).flights.options; expect(opts).toHaveLength(1); expect(opts[0].travelers).toBe(2);
    });

    test('a wrong traveler pick can be changed: the control stays after a pick, prices follow the new count, an as-listed fare stays blocked until a count is picked', async ({ page }) => {
      const fl = await boot(page, v); await pasteDrafts(page, fl, NOCOUNT);
      const group = fl.locator('[data-paste-travelers]');
      await expect(rows(fl).first().locator('input[type="checkbox"]')).toBeDisabled();          // the ruling: blocked with no count
      await group.locator('[data-travelers="2"]').click();
      await expect(group, 'the control is still there after a pick').toBeVisible(); await expect(group.locator('[data-travelers]')).toHaveCount(6);
      await expect(group.locator('[data-travelers="2"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(rows(fl).first().locator('[data-row-price]')).toContainText('$278');
      await group.locator('[data-travelers="3"]').click();
      await expect(group.locator('[data-travelers="3"]')).toHaveAttribute('aria-pressed', 'true'); await expect(group.locator('[data-travelers="2"]')).toHaveAttribute('aria-pressed', 'false');
      await expect(rows(fl).first().locator('[data-row-price] small')).toContainText('listed $556 for 3 travelers');
      await expect(rows(fl).first().locator('[data-row-price]')).toContainText('$185.33');
      await expect(rows(fl).first().locator('input[type="checkbox"]')).toBeEnabled();
    });
  });
}

// the same, on the phone layout (390), where the control used to disappear after one pick too
test('phone 390: a wrong traveler pick can be changed (the chips stay after a pick)', async ({ page }) => {
  const fl = await boot(page, { w: 390, h: 844 }); await pasteDrafts(page, fl, NOCOUNT);
  const group = fl.locator('[data-paste-travelers]');
  await group.locator('[data-travelers="2"]').click();
  await expect(group.locator('[data-travelers]')).toHaveCount(6); await expect(group.locator('[data-travelers="2"]')).toHaveAttribute('aria-pressed', 'true');
  await group.locator('[data-travelers="3"]').click();
  await expect(group.locator('[data-travelers="3"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(fl.locator('[data-paste-draft]').first().locator('.neu-fl-price')).toContainText('$185.33');
});
