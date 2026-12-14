// ─── THE RAIL SAYS WHICH ONE IS SELECTED (?neu=1; owner, 12/14/2026) ─────────────────────────────────────────────────────────
// In every layout that draws the side rail (desktop, iPad landscape), the selected row (Next step, Your plan, The Day, After) and the
// selected plan tile (Money, Date, ...) were the same ink on the same plate as their neighbors: the row's fill measured 1.04:1 against
// the rail and its text 2.19:1 against an unselected row's, and the tile was identical to every other tile but for a weight. The fix
// gives the selected state a non-color cue (a bar on the row's left edge, a ring on the tile) in the one accent, and a tint behind it.
//
// HOW A RATIO IS COMPUTED (so it can be checked). Every color below is a PAINTED pixel: a viewport screenshot at device scale 1,
// read with pngjs at a point named in the code, so a shadow, a ring, a tint or a rim is already composited by the browser. A
// "text" color is the element's computed color, measured against the painted pixel behind it. The rail's own ground is its computed
// opaque background. A ratio is WCAG relative luminance, (lighter + .05) / (darker + .05).
//   row  : indicator = the pixel in the middle of the 4px bar (left edge, mid height); fill = a pixel at the right end, clear of the label.
//   tile : indicator = the pixel in the middle of the ring's left edge (mid height);  fill = a pixel 10px in, clear of the glyph and label.
//   each unselected sibling is sampled at the SAME offsets, so the comparison is bar-to-whatever-sits-there.
// Non-text indicator >= 3:1 (WCAG 1.4.11) against the rail, the selected fill and every unselected sibling; text >= 4.5:1 on its own fill.
// Dark and light, 1440x900 (mouse), 1180x820 and 820x1180 (touch). 820x1180 draws no rail: it is asserted untouched, and rotated through.
// Numbers are printed as "RAILSEL {json}" for the audit; shots go to review-artifacts/rail-select/ (RAIL_PHASE=before|after, default after).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn, openSectionByName, turnTo } from './fixtures.mjs';
import { PNG, ratio, rgbOf } from './a11yKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });

const PHASE = process.env.RAIL_PHASE || 'after';
const SHOTS = new URL('../review-artifacts/rail-select/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const TRIP = { id: 'c-rail-sel', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };

const boot = async (browser, vp, touch, theme) => {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: touch });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, TRIP);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  return { ctx, page };
};

const ROW = '.srail .srail-place';
const TILE = '.srail .srail-g:has(.srail-prog) > .srail-row';

// every visible row/tile of a kind, with what it paints; the page is photographed once, after reading, at rest.
const read = async (page, sel) => {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(350);
  const items = await page.evaluate((s) => {
    const cue = (e) => { const p = getComputedStyle(e, '::before'); return { content: p.content, width: parseFloat(p.width) || 0, bg: p.backgroundColor, bw: parseFloat(p.borderTopWidth) || 0, bs: p.borderTopStyle, bc: p.borderTopColor, pos: p.position }; };
    const rail = document.querySelector('.srail');
    return {
      railBg: rail ? getComputedStyle(rail).backgroundColor : null,
      list: [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).map((e) => {
        const cs = getComputedStyle(e), r = e.getBoundingClientRect(), k = e.querySelector('.neu-yp-key');
        return { label: (e.getAttribute('data-shell-place') || e.getAttribute('data-side-section') || e.getAttribute('data-yp-part') || '').slice(0, 24),
          on: e.classList.contains('on') && e.getAttribute('aria-current') === 'page', color: k ? getComputedStyle(k).color : cs.color, weight: k ? getComputedStyle(k).fontWeight : cs.fontWeight,
          outlineW: cs.outlineStyle === 'none' ? 0 : parseFloat(cs.outlineWidth) || 0, cue: cue(e), l: r.left, t: r.top, w: r.width, h: r.height };
      }),
    };
  }, sel);
  const png = PNG.sync.read(await page.screenshot());
  return { ...items, png };
};
const px = (png, x, y) => { const i = (Math.round(y) * png.width + Math.round(x)) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };
const at = (png, it, kind) => ({
  mark: kind === 'row' ? px(png, it.l + 2, it.t + it.h / 2) : px(png, it.l + 1, it.t + it.h / 2),
  fill: kind === 'row' ? px(png, it.l + it.w - 14, it.t + it.h / 2) : px(png, it.l + 10, it.t + it.h / 2),
});
const solid = (c) => /^rgb\(/.test(c) || /, 1\)$/.test(c);

// the measured facts of the one selected item of `kind` against every other, as plain numbers (for the log and the asserts)
const measure = (got, kind) => {
  const sel = got.list.filter((i) => i.on), off = got.list.filter((i) => !i.on);
  const m = { kind, selected: sel.map((i) => i.label), count: got.list.length };
  if (sel.length !== 1) return m;
  const s = sel[0], a = at(got.png, s, kind), rail = rgbOf(got.railBg);
  m.cueContent = s.cue.content; m.cueWidth = kind === 'row' ? s.cue.width : s.cue.bw; m.cueSolid = kind === 'row' ? solid(s.cue.bg) : s.cue.bs === 'solid' && solid(s.cue.bc);
  m.markVsRail = +ratio(a.mark, rail).toFixed(2);
  m.markVsFill = +ratio(a.mark, a.fill).toFixed(2);
  m.markVsSiblingsMin = +Math.min(...off.map((o) => ratio(a.mark, at(got.png, o, kind).mark))).toFixed(2);
  m.fillVsRail = +ratio(a.fill, rail).toFixed(2);
  m.fillVsSiblingsMin = +Math.min(...off.map((o) => ratio(a.fill, at(got.png, o, kind).fill))).toFixed(2);
  m.textVsFill = +ratio(rgbOf(s.color), a.fill).toFixed(2);
  m.textVsSibling = +ratio(rgbOf(s.color), rgbOf(off[0].color)).toFixed(2);
  m.weight = s.weight; m.siblingWeight = off[0].weight;
  return m;
};

// every check runs (expect.soft) so one run lists everything that is wrong, not only the first
const expectClear = (m, who) => {
  const none = /^(none|normal)$/.test(m.cueContent || 'none'), min = m.kind === 'row' ? 3 : 2;
  const checks = [
    ['exactly one selected', m.selected.length === 1],
    ['a drawn cue, not color alone (content ' + m.cueContent + ')', !none],
    ['the cue has a shape, at least ' + min + 'px (is ' + m.cueWidth + ')', m.cueWidth >= min],
    ['the cue is opaque', m.cueSolid === true],
    ['indicator vs the rail >= 3 (is ' + m.markVsRail + ')', m.markVsRail >= 3],
    ['indicator vs its own fill >= 3 (is ' + m.markVsFill + ')', m.markVsFill >= 3],
    ['indicator vs every unselected sibling >= 3 (is ' + m.markVsSiblingsMin + ')', m.markVsSiblingsMin >= 3],
    ['the selected fill is visibly not a sibling\'s, >= 1.15 (is ' + m.fillVsSiblingsMin + ')', m.fillVsSiblingsMin >= 1.15],
    ['selected text on its own fill >= 4.5 (is ' + m.textVsFill + ')', m.textVsFill >= 4.5],
  ];
  expect.soft(checks.filter((c) => !c[1]).map((c) => c[0]), who + ' ' + JSON.stringify(m)).toEqual([]);
};

// hover and keyboard focus on an UNSELECTED sibling must not look selected; the selected one is not focused, so it carries no ring
const hoverAndFocus = async (page, sel, kind, selected, who) => {
  const sib = page.locator(sel).filter({ visible: true }).and(page.locator(':not(.on)')).first();
  await sib.scrollIntoViewIfNeeded();
  await sib.hover();
  await page.waitForTimeout(350);
  const hov = await page.evaluate(([s, k]) => { const e = [...document.querySelectorAll(s)].find((x) => x.matches(':hover')); if (!e) return null; const p = getComputedStyle(e, '::before'); return { content: p.content, outline: getComputedStyle(e).outlineStyle }; }, [sel, kind]);
  expect.soft(hov, who + ' hover found a hovered ' + kind).not.toBeNull();
  if (!hov) return;
  expect.soft(hov.content, who + ' a hovered ' + kind + ' draws no selected cue').toMatch(/^(none|normal)$/);
  await page.mouse.move(0, 0);
  await page.keyboard.press('Shift');
  await sib.focus();
  await page.waitForTimeout(250);
  const foc = await sib.evaluate((e) => { const cs = getComputedStyle(e), p = getComputedStyle(e, '::before'); return { content: p.content, outlineW: cs.outlineStyle === 'none' ? 0 : parseFloat(cs.outlineWidth), outlineOffset: parseFloat(cs.outlineOffset) }; });
  expect.soft(foc.outlineW, who + ' a keyboard-focused ' + kind + ' has its own ring').toBeGreaterThanOrEqual(2);
  expect.soft(foc.content, who + ' focus is not the selected cue').toMatch(/^(none|normal)$/);
  const selNow = await page.locator(sel).filter({ visible: true }).and(page.locator('.on')).first().evaluate((e) => { const cs = getComputedStyle(e); return { outlineW: cs.outlineStyle === 'none' ? 0 : parseFloat(cs.outlineWidth), content: getComputedStyle(e, '::before').content }; });
  expect.soft(selNow.outlineW, who + ' the selected ' + kind + ' (not focused) carries no focus ring').toBe(0);
  expect.soft(selNow.content, who + ' the selected ' + kind + ' keeps its cue while another is focused').not.toMatch(/^(none|normal)$/);
  // and focus on the selected one adds the ring without losing the cue (they are different shapes)
  await page.locator(sel).filter({ visible: true }).and(page.locator('.on')).first().focus();
  await page.waitForTimeout(250);
  const both = await page.locator(sel).filter({ visible: true }).and(page.locator('.on')).first().evaluate((e) => ({ outlineW: getComputedStyle(e).outlineStyle === 'none' ? 0 : parseFloat(getComputedStyle(e).outlineWidth), content: getComputedStyle(e, '::before').content }));
  expect.soft(both.outlineW, who + ' focused and selected: the ring').toBeGreaterThanOrEqual(2);
  expect.soft(both.content, who + ' focused and selected: the cue stays').not.toMatch(/^(none|normal)$/);
  await sib.evaluate((e) => e.blur()); await page.evaluate(() => document.activeElement && document.activeElement.blur());
  void selected;
};

const VPS = [['desktop-1440x900', { width: 1440, height: 900 }, false], ['ipad-landscape-1180x820', { width: 1180, height: 820 }, true]];
for (const [tag, vp, touch] of VPS) {
  for (const theme of ['dark', 'light']) {
    test(`the selected rail row and plan tile are clear at ${tag}, ${theme}`, async ({ browser }) => {
      const { ctx, page } = await boot(browser, vp, touch, theme);
      const who = `[${tag} ${theme}]`;
      const log = (state, m) => console.log('RAILSEL ' + JSON.stringify({ phase: PHASE, tag, theme, state, ...m }));
      expect(await page.locator('.srail').isVisible(), who + ' the rail is drawn').toBe(true);

      // 1. Next step (the first place) is where the plan opens
      let got = await read(page, ROW);
      let m = measure(got, 'row'); log('next-step-row', m);
      await page.screenshot({ path: `${SHOTS}${PHASE}-${tag}-${theme}-next.png` });
      expect(m.selected, who + ' Next step is the selected place').toEqual(['next']);
      expectClear(m, who + ' next-step row');
      expect((await read(page, TILE)).list.filter((i) => i.on).length, who + ' no tile is selected while a place is').toBe(0);

      // 2. Your plan (a tap on iPad, a click on the desktop)
      const plan = page.locator('[data-shell-place="plan"]').first();
      if (touch) await plan.tap(); else await plan.click();
      await page.waitForTimeout(700);
      got = await read(page, ROW); m = measure(got, 'row'); log('your-plan-row', m);
      await page.screenshot({ path: `${SHOTS}${PHASE}-${tag}-${theme}-plan.png` });
      await page.locator(ROW).first().screenshot({ path: `${SHOTS}${PHASE}-${tag}-${theme}-rows.png` }).catch(() => {});
      expect(m.selected, who + ' Your plan is the selected place').toEqual(['plan']);
      expectClear(m, who + ' your-plan row');
      await hoverAndFocus(page, ROW, 'row', 'plan', who + ' row');

      // 3. a part open (Money): the tile is selected, no place is. (Your plan hides the tiles, the keys live on its board, so go back to Next step first.)
      if (touch) await page.locator('[data-shell-place="next"]').first().tap(); else await page.locator('[data-shell-place="next"]').first().click();
      await page.waitForTimeout(500);
      await openSectionByName(page, 'Money'); await page.waitForTimeout(800);
      const rows = await read(page, ROW);
      expect(rows.list.filter((i) => i.on).length, who + ' with Money open no place is selected').toBe(0);
      got = await read(page, TILE); m = measure(got, 'tile'); log('money-tile', m);
      await page.screenshot({ path: `${SHOTS}${PHASE}-${tag}-${theme}-money.png` });
      await page.locator('.srail').first().screenshot({ path: `${SHOTS}${PHASE}-${tag}-${theme}-tiles.png` }).catch(() => {});
      expect(m.selected, who + ' Money (data-side-section budget) is the one selected tile').toEqual(['budget']);
      expectClear(m, who + ' money tile');
      await hoverAndFocus(page, TILE, 'tile', 'money', who + ' tile');
      await ctx.close();
    });
  }
}

// the iPad turned: 1180x820 has the rail, 820x1180 does not (the dock), and the selection is the same plan state when it comes back
for (const theme of ['dark', 'light']) {
  test(`turning the iPad keeps the selection, and the upright layout draws no rail, ${theme}`, async ({ browser }) => {
    const { ctx, page } = await boot(browser, { width: 1180, height: 820 }, true, theme);
    const who = `[rotation ${theme}]`;
    await openSectionByName(page, 'Money'); await page.waitForTimeout(800);
    let m = measure(await read(page, TILE), 'tile');
    expect(m.selected, who + ' Money selected before the turn').toEqual(['budget']);
    expectClear(m, who + ' before');
    const before = { mark: m.markVsRail, fill: m.fillVsRail, text: m.textVsFill };

    await turnTo(page, { width: 820, height: 1180 });
    await page.waitForTimeout(500);
    const upright = await page.evaluate(() => {
      const rail = document.querySelector('.srail'); const r = rail && rail.getBoundingClientRect();
      const onScreen = !!rail && getComputedStyle(rail).visibility !== 'hidden' && r.width > 0 && r.right > 0 && r.left < innerWidth;
      return { onScreen, railPlaceOn: document.querySelectorAll('.srail .srail-place.on:not([hidden])').length, dock: document.querySelectorAll('[data-shell-tab]').length, overflowX: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    console.log('RAILSEL ' + JSON.stringify({ phase: PHASE, tag: 'ipad-portrait-820x1180', theme, state: 'upright', ...upright }));
    expect(upright.onScreen, who + ' 820x1180 draws no side rail').toBe(false);
    expect(upright.overflowX, who + ' no sideways scroll after the turn').toBe(false);
    await expect(page.locator('.sheet, [data-parts-kit]:not([data-under]), [data-guests-kit]').last(), who + ' the open part survives the turn').toBeVisible();
    await page.screenshot({ path: `${SHOTS}${PHASE}-ipad-portrait-820x1180-${theme}-money.png` });

    await turnTo(page, { width: 1180, height: 820 });
    await page.waitForTimeout(600);
    m = measure(await read(page, TILE), 'tile');
    expect(m.selected, who + ' Money is still the selected tile after turning back').toEqual(['budget']);
    expectClear(m, who + ' after');
    expect({ mark: m.markVsRail, fill: m.fillVsRail, text: m.textVsFill }, who + ' the same measured state as before the turn').toEqual(before);
    // the plan place, the other state: still exactly one
    await page.locator('[data-shell-place="plan"]').first().tap(); await page.waitForTimeout(700);
    await turnTo(page, { width: 820, height: 1180 }); await turnTo(page, { width: 1180, height: 820 }); await page.waitForTimeout(500);
    m = measure(await read(page, ROW), 'row');
    expect(m.selected, who + ' Your plan is still the selected place after a full turn').toEqual(['plan']);
    expectClear(m, who + ' plan after');
    await ctx.close();
  });
}

// the phone is the flagship and is not touched: no rail, and its own shots (390x844, the plan tab and a part open) for the old-vs-new pixel compare
for (const theme of ['dark', 'light']) {
  test(`the phone draws no rail and keeps its own shots, ${theme}`, async ({ browser }) => {
    const { ctx, page } = await boot(browser, { width: 390, height: 844 }, true, theme);
    expect(await page.locator('.srail').isVisible().catch(() => false), 'no side rail on a phone').toBe(false);
    await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); await page.waitForTimeout(900);
    await page.mouse.move(0, 0); await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOTS}phone-${PHASE}-${theme}-plan.png` });
    await openSectionByName(page, 'Money'); await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SHOTS}phone-${PHASE}-${theme}-money.png` });
    await ctx.close();
  });
}
