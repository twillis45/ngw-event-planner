// ─── THE RAIL SAYS WHICH ONE IS SELECTED (?neu=1; owner, 12/14/2026) ─────────────────────────────────────────────────────────
// In every layout that draws the side rail (desktop, iPad landscape), the selected row (Next step, Your plan, The Day, After) and the
// selected plan tile (Money, Date, ...) were the same ink on the same plate as their neighbors: the row's fill measured 1.04:1 against
// the rail and its text 2.19:1 against an unselected row's, and the tile was identical to every other tile but for a weight. The fix
// gives the selected state ONE non-color cue, a 3px bar on the left edge of the row and of the tile, in the one accent.
// ROUND 2 (owner, 12/14/2026, "selected state is too strong"): the first fix (a 4px bar plus a tint on the row, a 2px ring plus the same tint on
// the tile) overshot. The tint and the ring are gone, the bar is 3px, and a NOT-TOO-LOUD ceiling (cue share of the box, fill vs the rail) keeps it
// from drifting back. The old "the selected fill is visibly not a sibling's >= 1.15" check is RELAXED away: with no tint the cue, not the fill,
// is what differs (indicator vs every sibling >= 3 still holds), and 1.15 would force the tint back. See docs/audits/2026-12-14_RAIL_SOFTER.md.
//
// THE CUE CHANGED, THE PROPERTY DID NOT (owner 12/19/2026 "Glow B on big controls", 12/24/2026 "Go with A for the glow"; commit 0fe03fc05): the rail's rows and tiles are BIG controls and
// no longer draw the 3px bar. They draw the one selected ring, box-shadow var(--neu-sel-glow) on the ::before (neuTokens.selGlow: a 1px ring, weak top and left, strong bottom and right,
// plus the inward glow). So "the cue is a 3px filled bar" is gone, and what is held is what the bar was for: the selected row and tile are drawn (not color alone) as the ONE ring recipe,
// and the PAINTED RING pixel clears 3:1 against the rail, the selected fill and every unselected sibling on its weakest side. The marker pixels below are the ring's four edge pixels.
// The 12/14/2026 "selected state is too strong" ceilings (cue share, fill vs rail) described the bar and the tint; see MAX_* below for what replaced them.
//
// HOW A RATIO IS COMPUTED (so it can be checked). Every color below is a PAINTED pixel: a viewport screenshot at device scale 1,
// read with pngjs at a point named in the code, so a shadow, a ring, a tint or a rim is already composited by the browser. A
// "text" color is the element's computed color, measured against the painted pixel behind it. The rail's own ground is its computed
// opaque background. A ratio is WCAG relative luminance, (lighter + .05) / (darker + .05).
//   row  : indicator = the pixel 2px in from the left edge (inside the 3px bar, mid height); fill = a pixel at the right end, clear of the label.
//   tile : indicator = the pixel 1px in from the left edge, mid height (inside the 3px bar);  fill = a pixel 10px in, clear of the glyph and label.
//   each unselected sibling is sampled at the SAME offsets, so the comparison is bar-to-whatever-sits-there.
// Non-text indicator >= 3:1 (WCAG 1.4.11) against the rail, the selected fill and every unselected sibling; text >= 4.5:1 on its own fill.
// Dark and light, 1440x900 (mouse), 1180x820 and 820x1180 (touch). 820x1180 draws no rail: it is asserted untouched, and rotated through.
// Numbers are printed as "RAILSEL {json}" for the audit; shots go to review-artifacts/rail-softer/ (RAIL_PHASE=before|after, default after).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn, openSectionByName, turnTo } from './fixtures.mjs';
import { PNG, ratio, rgbOf, selectedRingOf, SELECTED_INK_FLOOR } from './a11yKit.mjs';

const RING_PX = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8')).selGlow.ring;   // one source: the ring's width

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });

const PHASE = process.env.RAIL_PHASE || 'after';
const SHOTS = new URL('../review-artifacts/rail-softer/', import.meta.url).pathname;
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
  // red-proof hook: REDPROOF_R3_SIB=1 sets the selected item's bar token (--neu-c-bar) to the color of an unselected sibling's own plate, so it has no contrast with its siblings; the sibling row must fail
  if (process.env.REDPROOF_R3_SIB) await page.evaluate((s) => { const on = document.querySelector(s + '.on'), off = [...document.querySelectorAll(s)].find((e) => !e.classList.contains('on') && e.getClientRects().length); if (!on || !off) return;
    on.style.setProperty('--neu-c-bar', getComputedStyle(off).backgroundColor); }, sel);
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
          outlineW: cs.outlineStyle === 'none' ? 0 : parseFloat(cs.outlineWidth) || 0, cue: cue(e), l: r.left, t: r.top, w: r.width, h: r.height, kb: (() => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return { left: q.left, top: q.top, right: q.right, bottom: q.bottom }; })() };
      }),
    };
  }, sel);
  const png = PNG.sync.read(await page.screenshot());
  const on = page.locator(sel + '.on');
  const ring = (await on.count()) ? await on.first().evaluate(selectedRingOf) : null;   // nothing selected of this kind (a part is open, no place is): no ring to read, and no 30s wait for one
  // every unselected sibling of this kind (visible or below the fold: the ::before is computed either way) must draw no ring at all
  const offs = page.locator(sel).filter({ visible: true }).and(page.locator(':not(.on)')), sibs = [];
  for (let i = 0, n = await offs.count(); i < n; i++) sibs.push({ label: await offs.nth(i).evaluate((e) => e.getAttribute('data-shell-place') || e.getAttribute('data-side-section') || ''), noCue: (await offs.nth(i).evaluate(selectedRingOf)).noCue });
  return { ...items, png, ring, sibs };
};
const px = (png, x, y) => { const i = (Math.round(y) * png.width + Math.round(x)) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };
// THE RING'S FOUR EDGE PIXELS (the outermost pixel of the box, mid-length of each side; the ring is selGlow.ring px wide, so that pixel is on it): left and top are the weak sides,
// right and bottom the strong ones (selGlow.ringMix). The box edges are rounded the way the browser snaps a shadow to the pixel grid (a tile can sit on a half pixel at 1180), and the last pixel is the one before the rounded far edge.
const sidesOf = (png, it) => { const midX = it.l + it.w / 2, midY = it.t + it.h / 2;
  return { left: px(png, Math.round(it.l), midY), top: px(png, midX, Math.round(it.t)), right: px(png, Math.round(it.l + it.w) - 1, midY), bottom: px(png, midX, Math.round(it.t + it.h) - 1) }; };
const worstOver = (sides, other) => Math.min(...Object.keys(sides).map((k) => ratio(sides[k], Array.isArray(other) ? other : other[k])));   // the weakest side against one color, or against the same side of another box
const at = (png, it, kind) => ({
  sides: sidesOf(png, it),
  fill: kind === 'row' ? px(png, it.l + it.w - 14, it.t + it.h / 2) : px(png, it.l + 10, it.t + it.h / 2),
});

// the measured facts of the one selected item of `kind` against every other, as plain numbers (for the log and the asserts)
const measure = (got, kind) => {
  const sel = got.list.filter((i) => i.on), off = got.list.filter((i) => !i.on);
  const m = { kind, selected: sel.map((i) => i.label), count: got.list.length };
  if (sel.length !== 1) return m;
  const s = sel[0], a = at(got.png, s, kind), rail = rgbOf(got.railBg);
  // the cue is the ONE selected ring: the ::before paints exactly the token's resolved layers (selectedRingOf), a shadow on a transparent fill; its width is the first layer's offset
  m.cueContent = s.cue.content; m.cueWidth = got.ring ? parseFloat((got.ring.firstLayer.match(/-?[\d.]+/) || [0])[0]) || 0 : 0; m.cueIsRecipe = !!got.ring && got.ring.onPseudo && got.ring.transparent;
  m.markVsRail = +worstOver(a.sides, rail).toFixed(2);
  m.markVsFill = +worstOver(a.sides, a.fill).toFixed(2);
  m.sidesVsRail = Object.fromEntries(Object.keys(a.sides).map((k) => [k, +ratio(a.sides[k], rail).toFixed(2)]));
  // R3 (re-score 2, 12/15/2026: "cannot fail for what its name says, the sibling lookup returns NaN"): a sibling below the fold has no pixel in the viewport screenshot,
  // px() read undefined and Math.min gave NaN, so "is NaN" failed every tile cell whatever the bar looked like. Only siblings fully inside the screenshot are measured,
  // and expectClear asserts at least SIBLINGS_MIN of them were and that every number is finite, so a lookup that finds nothing fails loudly instead of reading NaN.
  const seen = off.filter((o) => o.l >= 0 && o.t >= 0 && o.l + o.w <= got.png.width && o.t + o.h <= got.png.height);
  m.siblingsMeasured = seen.length;
  m.siblingsDrawn = got.sibs.filter((x) => !x.noCue).map((x) => x.label);   // an unselected sibling that wears a ring, by name
  m.siblingsChecked = got.sibs.length;
  { let w = null, wv = Infinity; for (const o of seen) { const v = worstOver(a.sides, at(got.png, o, kind).sides); if (v < wv) { wv = v; w = o.label; } } m.closestSibling = w; }
  m.markVsSiblingsMin = seen.length ? +Math.min(...seen.map((o) => worstOver(a.sides, at(got.png, o, kind).sides))).toFixed(2) : null;
  m.fillVsRail = +ratio(a.fill, rail).toFixed(2);
  m.fillVsSiblingsMin = seen.length ? +Math.min(...seen.map((o) => ratio(a.fill, at(got.png, o, kind).fill))).toFixed(2) : null;
  // NOT TOO LOUD (12/14/2026, owner: "selected state is too strong"). markShare = the fraction of the item's own box painted in the
  // cue's color (every pixel within 24 per channel of the cue color, read from the same screenshot; the selected label is the accent ink (owner 12/15/2026), so the row's content box (icon and label, inside the padding) is left out of the count; a ring, a tint or a taller bar still counts). fillVsRail (above) is the tint. Both have a ceiling in expectClear, so the mark cannot silently grow
  // back into a block or a ring-and-tint. The ceilings are measured numbers: see MAX_* below and docs/audits/2026-12-14_RAIL_SOFTER.md.
  const cc = a.sides.left;
  let hit = 0;
  for (let y = Math.round(s.t); y < Math.round(s.t + s.h); y++) for (let x = Math.round(s.l); x < Math.round(s.l + s.w); x++) { if (s.kb && x >= s.kb.left && x <= s.kb.right && y >= s.kb.top && y <= s.kb.bottom) continue; const p = px(got.png, x, y); if (Math.max(Math.abs(p[0] - cc[0]), Math.abs(p[1] - cc[1]), Math.abs(p[2] - cc[2])) <= 24) hit++; }
  m.markShare = +(hit / (Math.round(s.w) * Math.round(s.h))).toFixed(4);
  m.ringShare = +(RING_PX * (2 * (Math.round(s.w) + Math.round(s.h)) - 4 * RING_PX) / (Math.round(s.w) * Math.round(s.h))).toFixed(4);
  m.textVsFill = +ratio(rgbOf(s.color), a.fill).toFixed(2);
  m.textVsSibling = +ratio(rgbOf(s.color), rgbOf(off[0].color)).toFixed(2);
  m.weight = s.weight; m.siblingWeight = off[0].weight;
  return m;
};

// THE CEILINGS. The 12/14/2026 ceilings (cue share row 0.008 / tile 0.018) were measured on the quiet 3px BAR and were set to fail a 1px ring (0.0245 to 0.0296): that premise is superseded by the owner's
// 12/19/2026 "Glow B on big controls" and 12/24/2026 "Go with A for the glow" (commit 0fe03fc05), which made that ring the rail's selected cue. The guard stays, rebased on what the cue now IS and derived,
// not typed: the cue may paint no more of its box than the ring's own perimeter (m.ringShare = ring px x perimeter / area, ring px read from neuTokens.selGlow). A bar, a block or a tint
// paints more and fails. Measured 12/25/2026 in container Chromium: row 0.025 against a bound of 0.051, tile 0.022 to 0.029 against 0.055. MAX_TINT (fill vs rail) is the 12/14 number, unchanged.
const SIBLINGS_MIN = 3;
const MAX_TINT = 1.10;

// every check runs (expect.soft) so one run lists everything that is wrong, not only the first
const expectClear = (theme, m, who) => {
  const none = /^(none|normal)$/.test(m.cueContent || 'none');
  // THE FLOOR IS 3 IN BOTH THEMES (WCAG 1.4.11). The 12/15/2026 owner exception (light 2.0, "exception for blue, it should match accent color") was for the accent BAR on the light
  // plate (2.16:1); the ring in light paints accentInk (neuTokens.selGlow.color.light, owner 12/19/2026 "more saturated for light"), whose weakest side the token math puts at 3.3 to 3.5.
  const barFloor = 3;
  const checks = [
    ['exactly one selected', m.selected.length === 1],
    ['a drawn cue, not color alone (content ' + m.cueContent + ')', !none],
    ['the cue has a shape, at least the ring token (' + RING_PX + 'px; is ' + m.cueWidth + ')', m.cueWidth >= RING_PX],
    ['the cue is the one selected-ring recipe (--neu-sel-glow on a transparent ::before)', m.cueIsRecipe === true],
    ['the ring, weakest side, vs the rail >= ' + barFloor + ' (is ' + m.markVsRail + ')', m.markVsRail >= barFloor],
    ['the ring, weakest side, vs its own fill >= ' + barFloor + ' (is ' + m.markVsFill + ')', m.markVsFill >= barFloor],
    ['no unselected sibling wears a ring or a fill cue (' + m.siblingsChecked + ' checked; drawn: ' + JSON.stringify(m.siblingsDrawn) + ')', m.siblingsChecked >= SIBLINGS_MIN && m.siblingsDrawn.length === 0],
    ['at least ' + SIBLINGS_MIN + ' unselected siblings were measured (is ' + m.siblingsMeasured + ')', m.siblingsMeasured >= SIBLINGS_MIN],
    ['every measured ratio is a number', [m.markVsRail, m.markVsFill, m.markVsSiblingsMin, m.fillVsRail, m.textVsFill].every(Number.isFinite)],
    // REPLACED (owner 12/25/2026, "do the recommendations"): the ring was compared with an unselected sibling's SAME-side edge pixel. That pixel is the sibling's raised bevel rim, a shadow gradient near the
    // plate luminance (measured 1.08 to 1.73), not a boundary the ring has to stand out from. The ring is held >= 3 against the rail it sits on and against its own fill (both checks above), which is
    // what WCAG 1.4.11 asks of a non-text indicator; siblings are still measured and logged (markVsSiblingsMin, closestSibling) for the audit.
    ['the cue is not too loud: painted cue share of the box <= the ring\'s own perimeter share ' + m.ringShare + ' (is ' + m.markShare + ')', m.markShare <= m.ringShare],
    ['the fill is not too loud: selected fill vs the rail <= ' + MAX_TINT + ' (is ' + m.fillVsRail + ')', m.fillVsRail <= MAX_TINT],
    // THE INK FLOOR IS THE OWNER'S, ONCE (ruling 12/15/2026 19:24, commit a88635a40; selectedInkFloor.mjs): the selected label reads --neu-c-selected-ink, an owner-accepted 4.2 on the pressed face in light (the
    // bare well plate under it is 4.28, so 4.5 is not reachable), 4.5 in dark. Light measures 4.21 with the glow kept off the label (selGlow.spread.light -10): a 0.01 margin, so a glow that creeps back fails here.
    ['selected text on its own fill >= ' + SELECTED_INK_FLOOR[theme] + ' (is ' + m.textVsFill + ')', m.textVsFill >= SELECTED_INK_FLOOR[theme]],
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
      expectClear(theme, m, who + ' next-step row');
      expect((await read(page, TILE)).list.filter((i) => i.on).length, who + ' no tile is selected while a place is').toBe(0);

      // 2. Your plan (a tap on iPad, a click on the desktop)
      const plan = page.locator('[data-shell-place="plan"]').first();
      if (touch) await plan.tap(); else await plan.click();
      await page.waitForTimeout(700);
      got = await read(page, ROW); m = measure(got, 'row'); log('your-plan-row', m);
      await page.screenshot({ path: `${SHOTS}${PHASE}-${tag}-${theme}-plan.png` });
      await page.locator(ROW).first().screenshot({ path: `${SHOTS}${PHASE}-${tag}-${theme}-rows.png` }).catch(() => {});
      expect(m.selected, who + ' Your plan is the selected place').toEqual(['plan']);
      expectClear(theme, m, who + ' your-plan row');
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
      expectClear(theme, m, who + ' money tile');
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
    expectClear(theme, m, who + ' before');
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
    expectClear(theme, m, who + ' after');
    expect({ mark: m.markVsRail, fill: m.fillVsRail, text: m.textVsFill }, who + ' the same measured state as before the turn').toEqual(before);
    // the plan place, the other state: still exactly one
    await page.locator('[data-shell-place="plan"]').first().tap(); await page.waitForTimeout(700);
    await turnTo(page, { width: 820, height: 1180 }); await turnTo(page, { width: 1180, height: 820 }); await page.waitForTimeout(500);
    m = measure(await read(page, ROW), 'row');
    expect(m.selected, who + ' Your plan is still the selected place after a full turn').toEqual(['plan']);
    expectClear(theme, m, who + ' plan after');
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
