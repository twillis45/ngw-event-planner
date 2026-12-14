// ─── FLIGHTS "GETTING HERE", COMPARE (canvas FD1, FD4, FD5, FD8, FD9) on a desktop and an iPad ───
// Written FIRST and watched fail on the cards build (12/13/2026). The four leader properties, measured:
//   1. a fare is a ROW; 2. the sort tabs carry the answer; 3. filters are quiet (none on Compare); 4. one short action with the price beside it,
//   and the detail in a panel (right side on a desktop and an iPad held wide, a bottom sheet on an iPad held upright).
// ASSUMPTIONS the build marks in code (owner may overturn): the panel PREVIEWS the focused row's effect on Your money (default = first row of the
// current sort; moves on a row tap or focus and on a tab change) and holds no commit button; "Use this one" is on each row; the chosen row shows a
// "Chosen" tag and its button reads "Undo"; one fare drops the one-row change list and the Lowest total chip.
import { test, expect } from '@playwright/test';
import { boot, saved, stage, geometry, KEPT4, withOptions, DESKTOP, IPAD_P, IPAD_L } from './flightsBuildKit.mjs';
// Playwright's loader reads a typeless .js as CommonJS, so the REAL ranking source is copied to a generated .mjs (not a re-implementation) and imported from there.
import fs from 'fs';
const GEN = new URL('./.gen-flightRanking.mjs', import.meta.url);
fs.writeFileSync(GEN, fs.readFileSync(new URL('../../src/lib/flightRanking.js', import.meta.url)));
const { rankKept, minutesText } = await import(GEN.href);

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const CONFIGS = [['desktop 1440x900', DESKTOP, 'side'], ['iPad portrait 820x1180', IPAD_P, 'sheet'], ['iPad landscape 1180x820', IPAD_L, 'side']];
const money = (n) => '$' + Number(n).toLocaleString('en-US');
const rowsOf = (fl) => fl.locator('[data-fare-row]');
const names = async (fl) => rowsOf(fl).evaluateAll((els) => els.map((e) => e.querySelector('.neu-fl-air').textContent.trim()));
// what a tab says about the first fare in its order, from the real ranker
const expectedAnswer = (opts, mode) => { const i = rankKept(opts, mode).ordered[0].index; const o = opts[i];
  const t = o.durationMin + o.back.durationMin; const s = (o.stops || 0) + (o.back.stops || 0);
  return money(o.total) + ' · ' + (mode === 'stops' ? (s === 0 ? 'Nonstop' : s + (s === 1 ? ' stop' : ' stops')) : minutesText(t)); };

for (const [tag, v, panelKind] of CONFIGS) {
  test.describe(tag, () => {
    test('a fare is a full-width row, the first is in the first screen, the price is the largest type, the action is one short line with the price beside it', async ({ page }) => {
      const fl = await boot(page, { ...v, trip: withOptions(KEPT4) });
      await expect(fl).toHaveAttribute('data-flights-stage', 'compare'); await expect(rowsOf(fl)).toHaveCount(4);
      const g = await Promise.all([0, 1, 2, 3].map((i) => geometry(rowsOf(fl).nth(i))));
      for (let i = 1; i < 4; i++) { expect(Math.abs(g[i].x - g[0].x), 'stacked, not a grid').toBeLessThan(2); expect(g[i].y).toBeGreaterThan(g[i - 1].y + g[i - 1].h - 2); }
      const list = await geometry(fl.locator('[data-fare-row]').first().locator('xpath=..'));
      expect(g[0].w, 'a row spans its list').toBeGreaterThan(list.w * 0.98);
      expect(g[0].y + g[0].h, 'first fare inside the first screen').toBeLessThanOrEqual(v.h); expect(g[0].h, 'a row, not a tall card (the phone card is over 300)').toBeLessThan(150);
      // the coordinator's measure (12/13/2026): the built Compare showed 2 of 4 prices on an 820px-high screen. Here: 3 of 4 where the screen is 820 high (the shell's own header takes about 310px), all 4 from 900 up
      for (let i = 0; i < (v.h >= 900 || v.h === 1180 ? 4 : 3); i++) for (const sel of ['[data-row-price]', '[data-row-action]']) { const b = await geometry(rowsOf(fl).nth(i).locator(sel).first()); expect(b.y + b.h, `row ${i + 1} ${sel} inside the ${v.h}px screen`).toBeLessThanOrEqual(v.h); expect(b.x + b.w, `row ${i + 1} ${sel} inside the ${v.w}px width`).toBeLessThanOrEqual(v.w); }
      const big = await fl.evaluate((root) => { let best = { fs: 0, t: '' }; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let x = w.nextNode(); x; x = w.nextNode()) { const e = x.parentElement; const t = x.textContent.trim(); if (!t || !e.getClientRects().length) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs > best.fs) best = { fs, t }; } return best; });
      expect(big.t, 'largest type is a price (' + big.fs + 'px)').toMatch(/^\$[\d,.]+$/);
      for (let i = 0; i < 4; i++) {
        const row = rowsOf(fl).nth(i); const act = row.locator('[data-row-action]'); const price = row.locator('[data-row-price]').first();
        const a = await geometry(act); const p = await geometry(price); const r = g[i];
        expect(a.h, 'one line').toBeLessThanOrEqual(60); expect((await act.innerText()).trim().split(/\s+/).length).toBeLessThanOrEqual(3);
        expect(await act.innerText()).not.toMatch(/Flights becomes/);                                                     // the effect lives in the panel, not on the button
        expect(p.x + p.w, 'the price sits beside the action').toBeLessThanOrEqual(a.x + 2); expect(a.y).toBeGreaterThanOrEqual(r.y - 1); expect(a.y + a.h).toBeLessThanOrEqual(r.y + r.h + 1);
        expect(Math.abs(p.y + p.h / 2 - (a.y + a.h / 2)), 'price and action share the row').toBeLessThan(r.h / 2);
      }
    });

    test('the sort tabs carry the answer, equal to flightRanking, and a tab only re-orders', async ({ page }) => {
      const fl = await boot(page, { ...v, trip: withOptions(KEPT4) });
      const tabs = fl.locator('[data-compare-sort] [data-compare-sort-key]'); await expect(tabs).toHaveCount(4);
      const before = [...await names(fl)].sort();
      for (const k of ['suggested', 'cheapest', 'fastest', 'stops']) await expect(fl.locator(`[data-compare-sort-key="${k}"] [data-tab-answer]`)).toHaveText(expectedAnswer(KEPT4, k));
      for (const k of ['suggested', 'cheapest', 'fastest', 'stops']) {
        await fl.locator(`[data-compare-sort-key="${k}"]`).click();
        await expect(fl.locator(`[data-compare-sort-key="${k}"]`)).toHaveAttribute('aria-pressed', 'true');
        expect(await names(fl), 'row order equals rankKept for ' + k).toEqual(rankKept(KEPT4, k).ordered.map((x) => KEPT4[x.index].airline));
        expect([...await names(fl)].sort(), 'a tab is view-only').toEqual(before);
        expect((await saved(page)).flights.options.map((o) => o.total)).toEqual(KEPT4.map((o) => o.total));
      }
    });

    test('the panel previews the FIRST row of the current sort for every tab, moves on a row tap or focus, returns on a tab change, and holds no commit button', async ({ page }) => {
      const fl = await boot(page, { ...v, trip: withOptions(KEPT4) });
      const panel = fl.locator('[data-flights-panel]'); await expect(panel).toBeVisible();
      const check = async (why) => {
        const first = rowsOf(fl).first(); const air = (await first.locator('.neu-fl-air').innerText()).trim();
        await expect(rowsOf(fl).first(), why).toHaveAttribute('data-focused', ''); await expect(fl.locator('[data-fare-row][data-focused]')).toHaveCount(1);
        await expect(panel.locator('[data-panel-airline]'), why).toHaveText(air);
        const price = (await first.locator('[data-row-price]').first().innerText()).split('\n')[0].replace(/[$,]/g, '');
        await expect(panel.locator('[data-panel-total]'), why).toHaveText(money(Number(price) * 2));            // 2 travelers
      };
      await check('default');
      for (const k of ['cheapest', 'fastest', 'stops', 'suggested']) { await fl.locator(`[data-compare-sort-key="${k}"]`).click(); await check('tab ' + k); }
      // tap the third row: the panel follows it
      await rowsOf(fl).nth(2).locator('.neu-fl-air').click();
      await expect(rowsOf(fl).nth(2)).toHaveAttribute('data-focused', ''); const air3 = (await rowsOf(fl).nth(2).locator('.neu-fl-air').innerText()).trim();
      await expect(panel.locator('[data-panel-airline]')).toHaveText(air3);
      // keyboard focus on another row's action moves it too
      await rowsOf(fl).nth(1).locator('[data-row-action]').focus();
      await expect(rowsOf(fl).nth(1)).toHaveAttribute('data-focused', '');
      await fl.locator('[data-compare-sort-key="fastest"]').click(); await check('tab change moves it back');
      // side panel: it only previews, no commit button; the bottom sheet (portrait) carries ONE commit for the focused fare, in the thumb zone (coordinator item 2)
      expect(await panel.locator('button:visible').count(), panelKind === 'side' ? 'the side panel holds no commit button' : 'the sheet holds exactly one commit').toBe(panelKind === 'side' ? 0 : 1);
      await expect(panel).toContainText('Flights'); await expect(panel).toContainText('per person × 2 travelers');
      // the panel's place: beside the list when the screen is wide, a sheet along the bottom when held upright
      const pg = await geometry(panel); const lg = await geometry(rowsOf(fl).first());
      if (panelKind === 'side') expect(pg.x, 'panel beside the rows').toBeGreaterThanOrEqual(lg.x + lg.w - 2);
      else {
        const chg = fl.locator('[data-flights-changes]:visible'); /* the change list sits between rows and sheet and is content, not a void */ const rowsBottom = (await geometry((await chg.count()) ? chg.last() : rowsOf(fl).last())); const act = await geometry(panel.locator('button:visible'));
        expect(pg.y + pg.h, 'the sheet is on screen').toBeLessThanOrEqual(v.h + 1); expect(pg.w).toBeGreaterThan(v.w * 0.8);
        expect(pg.y - (rowsBottom.y + rowsBottom.h), 'no void between the rows and the sheet').toBeLessThan(110);
        expect(act.y + act.h / 2, 'the commit is in the lower 60% of the screen (thumb zone)').toBeGreaterThanOrEqual(v.h * 0.4);
        await expect(panel.locator('button:visible')).toHaveText('Use this one');
        const name = (await rowsOf(fl).first().locator('.neu-fl-air').innerText()).trim();
        await panel.locator('button:visible').click(); await expect(fl).toHaveAttribute('data-flights-stage', 'choose');
        expect((await saved(page)).flights.options.find((o) => o.status === 'chosen').airline, 'the sheet commits the focused fare').toBe(name);
      }
    });

    test('Use this one is one step; the chosen row says Chosen with an Undo button, one control per outcome', async ({ page }) => {
      const fl = await boot(page, { ...v, trip: withOptions(KEPT4) });
      await rowsOf(fl).nth(1).locator('[data-row-action]').click();
      await expect(fl).toHaveAttribute('data-flights-stage', 'choose');
      expect((await saved(page)).flights.options.filter((o) => o.status === 'chosen')).toHaveLength(1);
      await fl.getByRole('button', { name: /^Undo/ }).click();                                              // the Choose view's own "back to comparing"
      await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
      await expect(fl.locator('[data-chosen-tag]'), 'exactly one Chosen tag').toHaveCount(1); await expect(fl.locator('[data-chosen-tag]')).toHaveText('Chosen');
      const chosenRow = fl.locator('[data-fare-row][data-chosen]'); await expect(chosenRow).toHaveCount(1);
      const btn = chosenRow.locator('[data-row-action]'); await expect(btn).toHaveText('Undo'); await expect(btn).toHaveAttribute('aria-label', /^Undo choosing /);
      await expect(fl.getByRole('button', { name: 'Chosen' }), 'no toggle labeled Chosen').toHaveCount(0);
      for (const other of await fl.locator('[data-fare-row]:not([data-chosen]) [data-row-action]').all()) await expect(other).toHaveText('Use this one');
      await btn.click();
      expect((await saved(page)).flights.options.filter((o) => o.status === 'chosen')).toHaveLength(0);
      await expect(fl.locator('[data-chosen-tag]')).toHaveCount(0);
      await expect(rowsOf(fl).nth(1).locator('[data-row-action]')).toHaveText('Use this one');
    });

    test('one fare: no Lowest total chip, no one-row change list, no tabs, and the panel names the fare', async ({ page }) => {
      const fl = await boot(page, { ...v, trip: withOptions([KEPT4[0]]) });
      await expect(rowsOf(fl)).toHaveCount(1);
      await expect(fl.locator('.neu-fl-chip', { hasText: 'Lowest total' })).toHaveCount(0);
      await expect(fl.locator('[data-flights-changes]')).toHaveCount(0); await expect(fl.locator('[data-compare-sort]')).toHaveCount(0);
      await expect(fl.locator('[data-flights-panel] [data-panel-airline]')).toHaveText('Delta');
      await expect(fl.locator('[data-flights-panel] [data-panel-total]')).toHaveText('$1,366');
    });

    test('two or more fares: one Lowest total chip on the cheapest and the change list names every fare; an airline tile sits on the row and the panel, even for a typed airline with no logo', async ({ page }) => {
      const trip = withOptions([KEPT4[0], KEPT4[1], { airline: 'Spirit', total: 600 }]);
      const fl = await boot(page, { ...v, trip });
      await expect(fl.locator('.neu-fl-chip', { hasText: 'Lowest total' })).toHaveCount(1);
      await expect(rowsOf(fl).filter({ hasText: 'Lowest total' }).locator('.neu-fl-air')).toHaveText('Spirit');
      await expect(fl.locator('[data-flights-changes] .neu-fl-change')).toHaveCount(3);
      for (const row of await rowsOf(fl).all()) { const tile = row.locator('.neu-fl-mark').first(); await expect(tile).toBeVisible(); expect((await tile.innerText()).trim().length + (await tile.locator('img').count())).toBeGreaterThan(0); }
      const sp = fl.locator('[data-fare-row]', { hasText: 'Spirit' }); await sp.locator('.neu-fl-air').click();
      const tile = fl.locator('[data-flights-panel] .neu-fl-mark').first(); await expect(tile).toBeVisible(); expect((await tile.innerText()).trim().length).toBeGreaterThan(0);
    });

    test('an expired fare is still a row, says why, and can be removed', async ({ page }) => {
      const old = { ...KEPT4[0], expiresAt: '2020-01-01T00:00:00Z' };
      const fl = await boot(page, { ...v, trip: withOptions([old, KEPT4[1]]) });
      const row = fl.locator('[data-fare-row][data-expired]'); await expect(row).toHaveCount(1); await expect(row).toContainText('Price changed or expired, search again.');
      const rg = await geometry(row); const list = await geometry(rowsOf(fl).nth(1)); expect(rg.w).toBeGreaterThan(list.w * 0.98);
      await row.getByRole('button', { name: 'Remove Delta' }).click(); await expect(rowsOf(fl)).toHaveCount(1);
    });

    test('an expired fare row keeps its controls apart and readable, and a live fare price is still on screen', async ({ page }) => {
      const old = { ...KEPT4[0], expiresAt: '2020-01-01T00:00:00Z' };
      const fl = await boot(page, { ...v, trip: withOptions([old, KEPT4[1], KEPT4[2]]) });
      const row = fl.locator('[data-fare-row][data-expired]'); await expect(row).toHaveCount(1);
      const m = await row.evaluate((el, side) => {
        const bs = [...el.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => ({ t: (b.getAttribute('aria-label') || b.textContent).trim(), r: b.getBoundingClientRect(), clipped: b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 }));
        const hit = []; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i].r, b = bs[j].r; if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) hit.push(bs[i].t + ' x ' + bs[j].t); }
        // beside the rows (1024px and up) the typed-total field lives in the panel, so the row stays short (12/14/2026, F34); under 1024px it is still in the row
        const inp = side ? document.querySelector('[data-flights-panel] input') : el.querySelector('input'); return { hit, clipped: bs.filter((b) => b.clipped).map((b) => b.t), h: el.getBoundingClientRect().height, small: bs.filter((b) => b.r.width < 44 || b.r.height < 44).map((b) => b.t + ' ' + Math.round(b.r.width) + 'x' + Math.round(b.r.height)), inputOk: !!inp && inp.getBoundingClientRect().width >= 120 };
      }, panelKind === 'side');
      expect(m.hit, 'buttons that overlap each other').toEqual([]); expect(m.clipped, 'buttons whose text is cut off').toEqual([]); expect(m.small, 'buttons under 44px').toEqual([]);
      expect(m.inputOk, 'the retype field is wide enough to type in').toBe(true); expect(m.h, "expired row height").toBeLessThanOrEqual(300);
      const live = await geometry(fl.locator('[data-fare-row]:not([data-expired]) [data-row-price]').first()); expect(live.y + live.h, 'a live fare price is inside the first screen').toBeLessThanOrEqual(v.h);
    });
  });
}
