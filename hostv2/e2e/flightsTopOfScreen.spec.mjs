// ─── THE TOP OF COMPARE AND DRAFTS, MEASURED (boards FD1-FD11, owner 12/14/2026: "fold only on flights") ───
// Written FIRST and watched fail on the unfixed code (12/14/2026). The independent boards-vs-built report found the first fare 273px lower than the board drew it
// (423px of stack against 150px), Drafts held at 780px against 1048, an expired row 249px against 104, and "What choosing changes" 62px a row against 36.
// Every number below is read from the page (getBoundingClientRect, getComputedStyle), never from a screenshot. Desktop project, its own viewports:
// 1440x900, 1180x820 and 820x1180 (the two iPads with touch) and the 390x844 phone, which this change must not move.
// The counter hero is the shell's: it is shared by every part page. It folds to one line ONLY on the flights stages that list fares as rows (compare,
// expired, pasted), from 720px up; Your checklist, Where you're going and the Bookings page's own find stage are measured here and must not change.
import { test, expect } from '@playwright/test';
import { openSectionByName } from './fixtures.mjs';
import { boot, pasteDrafts, rows, saved, geometry, smallControls, KEPT4, NOCOUNT, TRIP, withOptions, DESKTOP, IPAD_P, IPAD_L, PHONE } from './flightsBuildKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

const SIZES = [['1440x900', DESKTOP, false], ['1180x820 iPad landscape', IPAD_L, true], ['820x1180 iPad portrait', IPAD_P, true], ['390x844 phone', PHONE, false]];
const WIDE = (v) => v.w >= 720;
// Beside the sidebar (1024px and up here) a part page draws no Back and no title row: the sidebar is the way out and names the part, and the ⋯ menu rides
// the plates' first line (owner 12/18/2026). Without the sidebar (the upright iPad, the phone) Back and the name stand above the plate (owner 12/25/2026, option A).
const RAIL = (v) => v.w >= 1024;
const EXPIRED = { ...KEPT4[0], expiresAt: '2020-01-01T00:00:00Z' };
const SCREENS = {
  Compare: { open: (page, v) => boot(page, { ...v, trip: withOptions(KEPT4) }), first: '[data-fare-row]' },
  Drafts: { open: async (page, v) => { const fl = await boot(page, v); await pasteDrafts(page, fl); return fl; }, first: '[data-paste-draft]' },
};

// the header, the counter and the first fare, as laid out right now
const read = (page, firstSel) => page.evaluate((firstSel) => {
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; };
  const q = (s) => document.querySelector(s); const hero = q('.parthero'); const steps = q('[data-neu-fl-steps]');
  const first = q(firstSel); const back = q('main.view > .navbar .backbtn'); const more = q('main.view .pageacts button');
  const cs = (e) => (e ? getComputedStyle(e) : null);
  return { hero: box(hero), lbl: box(hero && hero.querySelector('.lbl')), fig: box(hero && hero.querySelector('.fig')), heroDir: cs(hero).flexDirection, figFont: cs(hero.querySelector('.fig')).fontSize,
    steps: box(steps), stepsPos: cs(steps).position, stepsInRow: !!steps.closest('.ltrow'), pill: box(steps.querySelector('.neu-fl-back')), stepN: box(steps.querySelector('.neu-fl-step-n')), back: box(back), more: box(more),
    first: box(first), scrollW: document.documentElement.scrollWidth, innerW: innerWidth, innerH: innerHeight };
}, firstSel);
const centerY = (b) => b.y + b.h / 2;

for (const [tag, v, touch] of SIZES) {
  test.describe(tag, () => {
    test.use({ hasTouch: touch });
    for (const [name, s] of Object.entries(SCREENS)) {
      test.describe(name, () => {
        test('no sideways scroll, and every target is 44px', async ({ page }) => {
          const fl = await s.open(page, v); const m = await read(page, s.first);
          expect(m.scrollW, 'no horizontal overflow').toBeLessThanOrEqual(m.innerW + 1);
          expect(await fl.evaluate((root) => [...root.querySelectorAll('*')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.neu-fl-chiprow')).map((e) => e.className).slice(0, 5)), 'nothing past the right edge (the phone\'s scrolling chip row aside)').toEqual([]);
          expect(await smallControls(page, 'main.view'), 'controls under 44px on the page, the header too').toEqual([]);
        });

        if (WIDE(v)) {
          test('the first fare starts in the upper part of the screen (330px at most at 1440x900)', async ({ page }) => {
            await s.open(page, v); const m = await read(page, s.first);
            expect(m.first.y, 'first fare top, measured from the page').toBeLessThanOrEqual(v.h === 1180 ? 0.31 * v.h : 330);   // 330px on the 900 and 820 high screens; under a third of the screen on the 1180 high one
          });

          test('the counter folds to ONE line (label and figure share a row), and its words are the shell\'s own', async ({ page }) => {
            await s.open(page, v); const m = await read(page, s.first);
            expect(m.hero.h, 'the counter is one line tall').toBeLessThanOrEqual(32);
            expect(m.lbl.y < m.fig.b && m.fig.y < m.lbl.b, 'label and figure sit on the same row').toBe(true);
            expect(m.lbl.r, 'label then figure, left to right').toBeLessThanOrEqual(m.fig.x + 1);
            expect(await page.locator('.parthero').innerText()).toMatch(/Booked so far\s+0 of 2/);
          });

          test('Back, the step pill with its dots, and the menu share ONE row; no empty band under it', async ({ page }) => {   // the title is the known-red id; beside the sidebar there is no Back (below)
            await s.open(page, v); const m = await read(page, s.first);
            expect(m.stepsInRow, 'the step row is lifted into the menu\'s row, ahead of the menu').toBe(true);
            if (RAIL(v)) {
              await expect(page.locator('main.view > .navbar'), 'owner 12/18/2026: beside the sidebar the fare screen draws no Back').toBeHidden();
              expect(Math.abs(centerY(m.more) - centerY(m.steps)), 'the step row and the menu are centered on one line').toBeLessThanOrEqual(4);
            } else {
              expect(Math.abs(centerY(m.steps) - centerY(m.back)), 'the step row and Back are centered on one line').toBeLessThanOrEqual(4);
              expect(Math.abs(centerY(m.more) - centerY(m.back)), 'the menu is on that line too').toBeLessThanOrEqual(4);
              expect(m.pill.x, 'the step pill starts after Back').toBeGreaterThanOrEqual(m.back.r);
            }
            await expect(page.locator('main.view > .ltrow > .lt'), 'owner 12/27/2026: the fare screens hide "Bookings"').toBeHidden();
            await expect(page.locator('.neu-fl-step-n'), 'and keep the step count').toHaveText(name === 'Compare' ? '3 of 5' : '2 of 5'); await expect(page.locator('.neu-fl-step-n')).toBeVisible();
            expect(m.stepN.r, 'the step count ends before the menu').toBeLessThanOrEqual(m.more.x);
            const pad = await page.evaluate((upright) => parseFloat(getComputedStyle(document.querySelector(upright ? 'main.view' : '.partpage')).paddingTop), v.h === 1180);   // held upright the column's plate is the screen's scroller (owner 12/25/2026, option A), so the plate's inset is its padding, not the page's
            expect(m.hero.y - Math.max(RAIL(v) ? 0 : m.back.b, m.steps.b, m.more.b) - pad, 'the band between that row and the counter').toBeLessThanOrEqual(20);
          });
        } else {
          test('the phone is the shell\'s own header: the counter is two lines, the step row is in the page, nothing folded', async ({ page }) => {
            await s.open(page, v); const m = await read(page, s.first);
            expect(m.heroDir).toBe('column'); expect(m.figFont).toBe('44px'); expect(Math.round(m.hero.h)).toBe(66);
            expect(m.stepsPos).toBe('static'); expect(m.stepsInRow).toBe(false); expect(m.hero.y).toBeGreaterThan(m.more.b - 1);
          });
        }
      });
    }

    if (WIDE(v)) {
      test('Compare: the source line is a footnote under the list, not above the tabs', async ({ page }) => {
        const fl = await SCREENS.Compare.open(page, v);
        const src = await geometry(fl.locator('[data-flights-sourceline]')); const last = await geometry(fl.locator('[data-fare-row]').last());
        expect(src.y, 'source line below the last fare').toBeGreaterThanOrEqual(last.y + last.h - 1);
        await expect(fl.locator('[data-flights-sourceline]')).toContainText('Fares from Duffel');
      });
    } else {
      test('Compare on the phone: the source line stays above the list', async ({ page }) => {
        const fl = await SCREENS.Compare.open(page, v);
        const src = await geometry(fl.locator('[data-flights-sourceline]')); const first = await geometry(fl.locator('[data-fare-row]').first());
        expect(src.y + src.h, 'source line above the first fare').toBeLessThanOrEqual(first.y + 1);
      });
    }

    if (WIDE(v)) {
      test('F32: the Drafts column is as wide as Compare\'s', async ({ page }) => {
        const c = await SCREENS.Compare.open(page, v); const cw = (await geometry(c)).w;
        const d = await SCREENS.Drafts.open(await page.context().newPage(), v); const dw = (await geometry(d)).w;
        expect(Math.abs(dw - cw), 'Drafts ' + Math.round(dw) + 'px against Compare ' + Math.round(cw) + 'px').toBeLessThanOrEqual(1);
        if (v.w === 1440) expect(dw, 'not held to the 780px reading width').toBeGreaterThan(1000);
        const row = await geometry(rows(d).first()); expect(row.w, 'rows fill the column').toBeGreaterThan(dw * 0.95);
      });
    }
  });
}

// the counter and the header of every other part page are the shell's: the fold is for fare lists only (owner 12/14/2026: "fold only on flights")
const FIG = { 1440: { checklist: '52px', venue: '30px' }, 1180: { checklist: '52px', venue: '30px' }, 820: { checklist: '44px', venue: '30px' }, 390: { checklist: '44px', venue: '30px' } };
const heroOf = (page) => page.evaluate(() => {
  const h = document.querySelector('.parthero'); const f = h.querySelector('.fig') || h; const l = h.querySelector('.lbl'); const view = document.querySelector('main.view');
  const lt = document.querySelector('main.view > .ltrow'); const nb = document.querySelector('main.view > .navbar'); const lr = lt && lt.getBoundingClientRect();
  return { view: view.dataset.view, dir: getComputedStyle(h).flexDirection, fig: getComputedStyle(f).fontSize, h: Math.round(h.getBoundingClientRect().height),
    stacked: !l || l.getBoundingClientRect().bottom <= f.getBoundingClientRect().top + 1,   // label above figure: not folded to one line
    back: !!nb && getComputedStyle(nb).display !== 'none', rowH: lr ? Math.round(lr.height) : 0, rowAbovePlate: !!lr && lr.bottom <= view.getBoundingClientRect().top + 1 };
});
// what was ruled for the top of a part page, by whether the sidebar is beside it
const expectShellHeader = async (page, v, view, fig, why) => {
  const m = await heroOf(page);
  expect(m, why + ': the shell\'s counter, not folded').toMatchObject({ view, dir: 'column', fig, stacked: true });
  if (RAIL(v)) expect(m, why + ': beside the sidebar, no Back and no header row taking room above the plates (owner 12/18/2026)').toMatchObject({ back: false, rowH: 0 });
  else {
    expect(m, why + ': without the sidebar, Back and the name stand above the plate (owner 12/25/2026)').toMatchObject({ back: true, rowAbovePlate: true });
    expect(m.rowH, why + ': the name\'s row is a tap row').toBeGreaterThanOrEqual(44);
  }
  return m;
};
for (const [tag, v, touch] of SIZES) {
  test.describe('not flights, ' + tag, () => {
    test.use({ hasTouch: touch });
    test('the Bookings page before it is on a fare list, Your checklist and Where you\'re going keep the shell\'s counter and header, measured', async ({ page }) => {
      await boot(page, { ...v, trip: { ...TRIP, flights: {} } });
      await expectShellHeader(page, v, 'vendors', FIG[v.w].checklist, 'Bookings, flights at its find stage');
      await openSectionByName(page, /Your checklist/); await page.waitForTimeout(500);
      await expectShellHeader(page, v, 'checklist', FIG[v.w].checklist, 'Your checklist');
      await openSectionByName(page, /Where you.re going/); await page.waitForTimeout(500);
      await expectShellHeader(page, v, 'venue', FIG[v.w].venue, 'Where you\'re going');
    });
    if (WIDE(v)) {
      test('leaving a fare list for another section gives that section its own header back', async ({ page }) => {
        const trip = withOptions(KEPT4);
        await boot(page, { ...v, trip });
        expect((await heroOf(page)).h, 'folded on Compare').toBeLessThanOrEqual(32);
        await openSectionByName(page, /Your checklist/); await page.waitForTimeout(500);
        const after = await expectShellHeader(page, v, 'checklist', FIG[v.w].checklist, 'Your checklist after a fare list');
        const other = await page.context().newPage();
        await boot(other, { ...v, trip, section: /Your checklist/ }); await other.waitForTimeout(500);
        expect(after, 'the same page as one opened without ever being on a fare list').toEqual(await heroOf(other));
      });
    }
  });
}

// F34: an expired fare is one short row beside the panel, and the typed total lives in the panel
for (const [tag, v] of [['1440x900', DESKTOP], ['1180x820 iPad landscape', IPAD_L]]) {
  test.describe('F34 expired fare, ' + tag, () => {
    test.use({ hasTouch: v.w === 1180 });
    test('the row is 120px or less, holds no field, and the panel has the field that types the total', async ({ page }) => {
      const fl = await boot(page, { ...v, trip: withOptions([EXPIRED, KEPT4[1], KEPT4[2]]) });
      const row = fl.locator('[data-fare-row][data-expired]'); await expect(row).toHaveCount(1);
      expect((await geometry(row)).h, 'expired row height').toBeLessThanOrEqual(120);
      await expect(row.locator('input')).toHaveCount(0);
      await expect(row.getByRole('button', { name: 'Remove Delta' })).toBeVisible();
      const panel = fl.locator('[data-flights-panel]'); await expect(panel).toContainText('Delta');
      const field = panel.getByLabel('Type a total for this fare'); await expect(field).toBeVisible();
      expect((await geometry(field)).w, 'the field is wide enough to type in').toBeGreaterThanOrEqual(120);
      expect(await smallControls(page, '[data-flights-panel]'), 'panel controls under 44px').toEqual([]);
      await field.fill('700'); await panel.getByRole('button', { name: 'Type a total instead' }).click();
      expect((await saved(page)).flights.options[0], 'the typed total replaced the expired fare').toEqual({ airline: 'Delta', total: 700 });
    });
    test('a row tap moves the panel to the fare, so every expired fare can be retyped', async ({ page }) => {
      const fl = await boot(page, { ...v, trip: withOptions([KEPT4[1], { ...KEPT4[2], expiresAt: '2020-01-01T00:00:00Z' }]) });
      const panel = fl.locator('[data-flights-panel]'); await expect(panel.getByLabel('Type a total for this fare')).toHaveCount(0);
      await fl.locator('[data-fare-row][data-expired] .neu-fl-air').click();
      await expect(panel).toContainText('JetBlue'); await expect(panel.getByLabel('Type a total for this fare')).toBeVisible();
    });
  });
}
test.describe('F34 expired fare under 1024px (the sheet)', () => {
  test.use({ hasTouch: true });
  test('820x1180 keeps the typed-total field in the row, where it was', async ({ page }) => {
    const fl = await boot(page, { ...IPAD_P, trip: withOptions([EXPIRED, KEPT4[1], KEPT4[2]]) });
    await expect(fl.locator('[data-fare-row][data-expired]').getByLabel('Type a total for this fare')).toBeVisible();
    await expect(fl.getByLabel('Type a total for this fare')).toHaveCount(1);
  });
});

// F35: "What choosing changes" beside the rows is tight, and all four rows are inside the screen
test.describe('F35 what choosing changes, 1440x900', () => {
  test('all four rows end inside the 900px screen, each one a short block', async ({ page }) => {
    const fl = await boot(page, { ...DESKTOP, trip: withOptions(KEPT4) });
    const items = fl.locator('[data-flights-changes] .neu-fl-change'); await expect(items).toHaveCount(4);
    const g = []; for (const i of [0, 1, 2, 3]) g.push(await geometry(items.nth(i)));
    g.forEach((r, i) => { expect(r.y + r.h, 'change row ' + (i + 1) + ' bottom').toBeLessThanOrEqual(900); expect(r.h, 'change row ' + (i + 1) + ' height').toBeLessThanOrEqual(48); });
    await expect(fl.locator('[data-flights-changes]')).toContainText('If you choose Delta'); await expect(fl.locator('[data-flights-changes]')).toContainText('$1,366 for two');
    for (const i of [0, 1, 2, 3]) expect(await items.nth(i).locator('.neu-fl-mark').count(), 'every change row keeps its airline tile').toBeGreaterThan(0);
  });
});

test('820x1180: the Bookings page at its find stage draws one plate, the column\'s', async ({ page }) => {
  await boot(page, { ...IPAD_P, trip: TRIP });
  const shadow = (sel) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).boxShadow);
  expect(await shadow('main.view'), 'the scroller is the plate (owner 12/25/2026, option A)').not.toBe('none');
  expect(await shadow('main.view > .partpage'), 'and the page inside it draws no second one').toBe('none');
  await expect(page.locator('main.view > .ltrow > .lt'), '"Find a fare" keeps its title (owner 12/27/2026)').toHaveText('Bookings');
  await expect(page.locator('main.view > .ltrow > .lt')).toBeVisible();
});

// The iPad turns (1180x820 <-> 820x1180, touch): focus, the sort tab, ticked drafts, the traveler pick and a typed total survive, and the top stays tight at both
test.describe('the iPad turns', () => {
  test.use({ hasTouch: true });
  const turn = async (page, v) => { await page.setViewportSize({ width: v.w, height: v.h }); await page.waitForTimeout(450); };
  const tight = async (page, firstSel, why) => { const m = await read(page, firstSel); expect(m.first.y, 'first fare top ' + why).toBeLessThanOrEqual(m.innerH === 1180 ? 366 : 330); expect(m.hero.h, 'one-line counter ' + why).toBeLessThanOrEqual(32); expect(m.scrollW, 'no sideways scroll ' + why).toBeLessThanOrEqual(m.innerW + 1); };
  const checked = (fl) => rows(fl).evaluateAll((els) => els.filter((li) => li.querySelector('input[type="checkbox"]').checked).map((li) => li.innerText.replace(/\s+/g, ' ').slice(0, 50)).sort());
  const focusId = (page) => page.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 40) : ''; });

  test('Drafts: ticks, the sort tab, the traveler pick and focus survive 1180 -> 820 -> 1180 -> 820', async ({ page }) => {
    const fl = await boot(page, { ...IPAD_L }); await pasteDrafts(page, fl, NOCOUNT);
    await fl.locator('[data-paste-travelers] [data-travelers="2"]').tap();
    const price = rows(fl).first().locator('[data-row-price]'); await expect(price).toContainText('listed $556 for 2 travelers');
    await rows(fl).locator('input[type="checkbox"]').nth(0).check(); await rows(fl).locator('input[type="checkbox"]').nth(2).check();
    await fl.locator('[data-draft-sort] [data-sort="fastest"]').tap();
    await fl.locator('[data-draft-sort] [data-sort="cheapest"]').focus();
    const was = await focusId(page); const ticks = await checked(fl); expect(ticks).toHaveLength(2);
    await tight(page, '[data-paste-draft]', 'at 1180x820 before turning');
    for (const v of [IPAD_P, IPAD_L, IPAD_P, IPAD_L]) {
      await turn(page, v);
      expect(await checked(fl), 'ticked drafts at ' + v.w).toEqual(ticks);
      await expect(fl.locator('[data-draft-sort] [data-sort="fastest"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(rows(fl).locator('[data-row-price]').first(), 'the traveler pick still counts at ' + v.w).toContainText('for 2 travelers');   // the sort changed which fare is first
      expect(await focusId(page), 'focus stays on the same control at ' + v.w).toBe(was);
      await tight(page, '[data-paste-draft]', 'at ' + v.w + 'x' + v.h);
    }
  });

  test('Compare with an expired fare: the sort tab, the focused fare, and the typed total with focus in it survive the turn, though the field moves between the panel and the row', async ({ page }) => {
    const fl = await boot(page, { ...IPAD_L, trip: withOptions([EXPIRED, KEPT4[1], KEPT4[2], KEPT4[3]]) });
    await fl.locator('[data-compare-sort-key="fastest"]').tap();
    await fl.locator('[data-fare-row][data-expired] .neu-fl-air').tap();
    const field = fl.getByLabel('Type a total for this fare'); await expect(field).toHaveCount(1); await field.tap(); await page.keyboard.type('650');
    await tight(page, '[data-fare-row]', 'at 1180x820 before turning');
    for (const v of [IPAD_P, IPAD_L, IPAD_P]) {
      await turn(page, v);
      await expect(fl.locator('[data-compare-sort-key="fastest"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(fl.locator('[data-fare-row][data-expired]')).toHaveAttribute('data-focused', '');
      await expect(fl.getByLabel('Type a total for this fare'), 'one field, wherever it lives at ' + v.w).toHaveCount(1);
      await expect(fl.getByLabel('Type a total for this fare')).toHaveValue('650');
      expect(await focusId(page), 'focus is still in the typed total at ' + v.w).toBe('Type a total for this fare');
      await tight(page, '[data-fare-row]', 'at ' + v.w + 'x' + v.h);
    }
    await fl.getByRole('button', { name: 'Type a total instead' }).tap();
    expect((await saved(page)).flights.options[0]).toEqual({ airline: 'Delta', total: 650 });
  });
});

// ─── KEYBOARD ORDER AND THE EXPIRED-ROW CUE (independent score 8.7, 12/14/2026, two "a" items) ───
// 1. Tab must go Back (only without the sidebar, owner 12/18/2026), "Find a fare", then the menu: the order the header is drawn in. The step row used to sit after the menu in the page and was only moved by CSS.
// 2. Every expired fare must say where a total is typed. At 1024px and up the field lives in the side panel, so an expired fare that was not the focused one said nothing.
for (const [tag, v, touch] of [['1440x900', DESKTOP, false], ['1180x820 iPad landscape', IPAD_L, true], ['820x1180 iPad portrait', IPAD_P, true]]) {
  test.describe('keyboard order, ' + tag, () => {
    test.use({ hasTouch: touch });
    for (const [screen, S] of Object.entries(SCREENS)) {
      test(screen + (RAIL(v) ? ': Tab reaches the Find a fare pill, then the menu, left to right, and no Back' : ': Tab reaches Back, the Find a fare pill, then the menu, left to right'), async ({ page }) => {
        await S.open(page, v); await page.waitForTimeout(300);
        await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); }); await page.mouse.click(2, 2).catch(() => {}); await page.evaluate(() => document.activeElement && document.activeElement.blur());   // Tab starts from the top of the page, not from where the paste left off
        const stops = [];
        // RED-PROOF HOOK (run by hand, never set in CI): put the menu ahead of "Find a fare" in the page, and the order assertion below must fail
        if (process.env.FTS_SWAP_HEADER) await page.evaluate(() => { const hs = [...document.querySelectorAll('main.view button, main.view a[href]')].filter((e) => e.getBoundingClientRect().y < 70); const f = hs.find((e) => /Find a fare/.test(e.textContent)), m = hs.find((e) => (e.getAttribute('aria-label') || e.textContent).trim() === 'More'); f.parentNode.insertBefore(m, f); });
        // walk Tab until focus comes back to the first stop (the page wrapped), never a fixed count: the page's own stop count moves as the plan and dock change
        for (let i = 0; i < 120; i++) {
          await page.keyboard.press('Tab');
          const wrapped = await page.evaluate((first) => { const a = document.activeElement; if (!first || !a || a === document.body) return false; const r = a.getBoundingClientRect(); return (a.getAttribute('aria-label') || a.textContent).trim().replace(/\s+/g, ' ').slice(0, 30) === first.who && Math.round(r.x) === first.x && Math.round(r.y) === first.y; }, stops[0] || null);
          if (wrapped) break;
          stops.push(await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const r = a.getBoundingClientRect();
            return { who: (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().replace(/\s+/g, ' ').slice(0, 30), x: Math.round(r.x), y: Math.round(r.y), inMain: !!a.closest('main.view') }; }));
        }
        expect(stops.length, 'the walk ended at a wrap, not at the loop cap').toBeLessThan(120);
        const head = stops.filter((s) => s && s.inMain && s.y < 70);
        expect(head.map((s) => s.who), 'header stops in the order Tab reaches them').toEqual([...(RAIL(v) ? [] : [expect.stringMatching(/^Back to /)]), 'Find a fare', "More"]);   // owner 12/18/2026: no Back beside the sidebar
        const xs = head.map((s) => s.x); expect(xs, 'and left to right on the screen: ' + JSON.stringify(head)).toEqual([...xs].sort((a, b) => a - b));
      });
    }
  });
}
for (const [tag, v] of [['1440x900', DESKTOP], ['1180x820 iPad landscape', IPAD_L]]) {
  test.describe('expired fare cue, ' + tag, () => {
    test.use({ hasTouch: v.w === 1180 });
    test('an expired fare that is not the focused one says where to type a total, and one tap puts the field there', async ({ page }) => {
      const fl = await boot(page, { ...v, trip: withOptions([KEPT4[1], EXPIRED, KEPT4[2]]) });
      const row = fl.locator('[data-fare-row][data-expired]'); await expect(row).toHaveCount(1);
      await expect(row.locator('input'), 'no field in the row').toHaveCount(0);
      await expect(row, 'the row says where a total is typed').toContainText(/type a total in the panel/i);
      expect((await geometry(row)).h, 'the cue does not bring the tall row back').toBeLessThanOrEqual(130);
      await row.locator('.neu-fl-air').click(); await expect(fl.locator('[data-flights-panel]').getByLabel('Type a total for this fare')).toBeVisible();
    });
  });
}
test('820x1180: the field is in the expired row and the row does not point at a panel', async ({ page }) => {
  const fl = await boot(page, { ...IPAD_P, trip: withOptions([KEPT4[1], EXPIRED, KEPT4[2]]) });
  const row = fl.locator('[data-fare-row][data-expired]');
  await expect(row.getByLabel('Type a total for this fare')).toHaveCount(1);
  await expect(row).not.toContainText(/in the panel/i);
});
