// ─── A KEYBOARD IS NOT A TURN, AND A PINNED KEY IS NOT A LID (owner, 12/25/2026) ─
// Two faults seen on iOS 27.3 simulators:
//   · iPad held upright: the keyboard left less height than width, "portrait"
//     read false, and the whole app redrew as the sideways layout (the address
//     box showed one letter);
//   · Create on an iPhone: the pinned "Put my plan together" bar, with its
//     notes, covered the box being typed in.
// Stand-in keyboard (keyboardKit.mjs); neither is a device.
import { test, expect, settled } from './fixtures.mjs';
import { open, VP } from './zzHeroHonestyKit.mjs';
import { frames, keyboard, keyboardAway, seen, PLAN, NO_PLACE } from './keyboardKit.mjs';

const TODAY = '2026-12-14';

const TABLETS = [[{ name: '834x1210 touch', w: 834, h: 1210, touch: true }, 788], [VP.IP, 760], [{ name: '1024x1366 touch', w: 1024, h: 1366, touch: true }, 940]];
test('upright tablets: the keyboard does not turn the page sideways', async ({ browser }) => {
  test.setTimeout(120_000);
  for (const [vp, visible] of TABLETS) await test.step(`${vp.name} → ${visible}`, async () => {
    const { ctx, page } = await open(browser, { vp, ev: PLAN(NO_PLACE), today: TODAY, skipCalm: true });
    try {
      await page.waitForTimeout(500);
      const shape = () => page.evaluate(() => { const s = document.querySelector('.stagewrap'); return `${s.dataset.shell} tall=${s.dataset.tall} rail=${s.dataset.rail}`; });
      const field = page.locator('input[data-venue-field]').filter({ visible: true }).first();
      await field.scrollIntoViewIfNeeded();
      const before = await shape();
      const width = (await field.boundingBox()).width;
      await field.focus();
      await keyboard(page, vp, 'resize', visible);
      expect(visible, 'premise: wider than tall now').toBeLessThan(vp.w);
      expect(await shape(), 'the layout with the keyboard up').toBe(before);
      expect((await field.boundingBox()).width, 'the address box keeps its width').toBeCloseTo(width, 0);
      expect(await seen(field, visible), 'the address box').toBe('');
      await keyboardAway(page, vp, 'resize');
      expect(await shape(), 'keyboard closed').toBe(before);
      // A real turn with the field focused is still read: the width changed.
      await field.focus();
      await keyboard(page, vp, 'resize', visible);
      await page.setViewportSize({ width: vp.h, height: vp.w });
      await frames(page);
      await expect.poll(() => page.evaluate(() => document.querySelector('.stagewrap').dataset.tall), { message: 'turned sideways' }).toBe('0');
    } finally { await ctx.close(); }
  });
});

const SENTENCES = {
  short: 'brunch',
  long: "Mom's 80th birthday in Santa Fe, 30 people, June 20 to June 24, she uses a walker and the altitude worries me, barbecue and a cake",
};
// The Create page on a touch screen of this size, and its sentence box.
const openCreate = async (browser, w, h) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto('./?elegant=1&neu=1&noanalytics=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await settled(page);
  return { ctx, page, field: page.locator('#smart-text-input') };
};
const PHONES = [[402, 874, 475], [390, 844, 420], [360, 640, 340]];
test('create on a phone: the box being typed in and the key are both in sight, keyboard up', async ({ browser }) => {
  test.setTimeout(150_000);
  for (const [w, h, visible] of PHONES) for (const mode of ['resize', 'overlay']) for (const sentence of Object.values(SENTENCES)) await test.step(`${w}x${h} → ${visible} ${mode}: ${sentence}`, async () => {
      const { ctx, page, field } = await openCreate(browser, w, h);
      try {
        await field.focus();
        await keyboard(page, { w, h }, mode, visible);
        await field.fill(sentence.slice(0, -1));
        await field.press('End');
        await field.pressSequentially(sentence.slice(-1));   // the last key is really typed (the input event)
        await frames(page);
        const key = page.getByRole('button', { name: 'Put my plan together' });
        await expect(key).toBeVisible();
        expect(await seen(field, visible), `the box being typed in: ${sentence}`).toBe('');
        // The long sentence on the shortest screen may leave no room for both: the box wins.
        if (!(sentence === SENTENCES.long && h === 640)) expect(await seen(key, visible), `the key: ${sentence}`).toBe('');
      } finally { await ctx.close(); }
  });
});

// ── A TURN WITH THE KEYBOARD OPEN, IN EVERY ORDER ────────────────────────────
// Both ways up have been seen whole first: a width never seen without a keyboard has no height on record (keyboardSight.js).
const SIDES = { up: { w: 834, h: 1210, kb: 788 }, side: { w: 1210, h: 834, kb: 430 } };
const TURNS = [['up', 'side', 'up', 'side'], ['side', 'up', 'side', 'up']];
const shapeOf = (page) => page.evaluate(() => { const s = document.querySelector('.stagewrap'); return `${s.dataset.shell} tall=${s.dataset.tall} rail=${s.dataset.rail}`; });
const venueBox = (page) => page.locator('input[data-venue-field]').filter({ visible: true }).first();
const openAt = (browser, side) => open(browser, { vp: { name: side, w: SIDES[side].w, h: SIDES[side].h, touch: true }, ev: PLAN(NO_PLACE), today: TODAY, skipCalm: true });
test('a turn with the keyboard open, in every order: the page takes the shape of the way it is held', async ({ browser }) => {
  test.setTimeout(150_000);
  // The shape each way up is the full-height page's; the box's width is that of a keyboard opened that way up, the same way,
  // with no turn before it (a short sideways screen whose layout shrinks has its own rules for the box).
  const wanted = {};
  for (const mode of ['resize', 'overlay']) for (const side of Object.keys(SIDES)) {
    const { w, h, kb } = SIDES[side];
    const { ctx, page } = await openAt(browser, side);
    await page.waitForTimeout(500);
    const shape = await shapeOf(page);
    await venueBox(page).focus();
    await keyboard(page, { w, h }, mode, kb);
    wanted[`${mode} ${side}`] = { shape, width: (await venueBox(page).boundingBox()).width };
    await ctx.close();
  }
  for (const mode of ['resize', 'overlay']) for (const order of TURNS) await test.step(`${mode}: ${order.join(' → ')}`, async () => {
    const { ctx, page } = await openAt(browser, order[0]);
    try {
      await page.waitForTimeout(500);
      for (const side of [order[1], order[0]]) { await page.setViewportSize({ width: SIDES[side].w, height: SIDES[side].h }); await frames(page); }
      await venueBox(page).focus();
      for (const [i, side] of order.entries()) {
        const { w, h, kb } = SIDES[side];
        const vp = { w, h };
        if (i) await page.setViewportSize({ width: w, height: mode === 'resize' ? kb : h });
        await keyboard(page, vp, mode, kb);
        const at = `${order.slice(0, i + 1).join(' → ')}`;
        await expect.configure({ soft: true }).poll(() => shapeOf(page), { message: at }).toBe(wanted[`${mode} ${side}`].shape);
        expect.soft(await page.evaluate(() => document.documentElement.hasAttribute('data-kb')), `${at}: the keyboard is still up`).toBe(true);
        expect.soft((await venueBox(page).boundingBox()).width, `${at}: the address box`).toBeCloseTo(wanted[`${mode} ${side}`].width, 0);
      }
    } finally { await ctx.close(); }
  });
});

// ── A SENTENCE TALLER THAN THE ROOM ──────────────────────────────────────────
const TALL = `${SENTENCES.long}. `.repeat(4).trim();
test('create with a very long sentence: the line being typed is in sight and the key never lies over the box', async ({ browser }) => {
  test.setTimeout(150_000);
  for (const [w, h, visible] of [[360, 640, 340], [844, 390, 200], [844, 390, 260], [844, 390, 300]]) for (const mode of ['resize', 'overlay']) for (const sentence of [SENTENCES.long, TALL]) await test.step(`${w}x${h} → ${visible} ${mode}, ${sentence.length} characters`, async () => {
    const { ctx, page, field } = await openCreate(browser, w, h);
    try {
      await field.focus();
      await keyboard(page, { w, h }, mode, visible);
      await field.fill(sentence.slice(0, -3));
      await field.press('End');
      await field.pressSequentially(sentence.slice(-3));
      await frames(page);
      const m = await field.evaluate((el) => {
        const f = el.getBoundingClientRect(); const b = document.querySelector('.create-submitbar').getBoundingClientRect();
        return { top: f.top, bottom: f.bottom, barTop: b.top, barBottom: b.bottom };
      });
      expect.soft(m.bottom, `the box ends in sight (${Math.round(m.top)}..${Math.round(m.bottom)})`).toBeLessThanOrEqual(visible + 0.5);
      expect.soft(Math.min(m.bottom, m.barBottom) - Math.max(m.top, m.barTop), 'the bar over the box, px').toBeLessThanOrEqual(0.5);
    } finally { await ctx.close(); }
  });
});

test('create with a very long sentence: typing at its start keeps the typed line in sight', async ({ browser }) => {
  test.setTimeout(150_000);
  for (const [w, h, visible] of [[360, 640, 340], [844, 390, 190]]) for (const mode of ['resize', 'overlay']) await test.step(`${w}x${h} → ${visible} ${mode}`, async () => {
    const { ctx, page, field } = await openCreate(browser, w, h);
    try {
      await field.focus();
      await keyboard(page, { w, h }, mode, visible);
      await field.fill(TALL);
      await frames(page);
      await field.press('Control+Home');
      await field.pressSequentially('Hi ');
      await frames(page);
      await frames(page);   // the box grows, and its observer answers a frame later
      const m = await field.evaluate((el) => {
        const b = el.getBoundingClientRect(); const c = getComputedStyle(el);
        const top = b.top + parseFloat(c.borderTopWidth) + parseFloat(c.paddingTop) - el.scrollTop;
        const line = parseFloat(c.lineHeight);
        const lead = (line - parseFloat(c.fontSize)) / 2;   // blank above and below the letters; the browser scrolls to the caret, not the line box
        return { height: b.height, top: top + lead, bottom: top + line - lead, onTop: document.elementFromPoint(b.left + b.width / 2, top + line / 2) === el };
      });
      expect(m.height, 'premise: the box is taller than the room').toBeGreaterThan(visible);
      expect.soft(m.top, 'the typed letters start in sight').toBeGreaterThanOrEqual(-0.5);
      expect.soft(m.bottom, 'the typed letters end in sight').toBeLessThanOrEqual(visible + 0.5);
      expect.soft(m.onTop, 'nothing lies over the typed line').toBe(true);
    } finally { await ctx.close(); }
  });
});

// ── THE KEYBOARD CLOSES ON A NEW WIDTH ───────────────────────────────────────
// A new width has no height on record, and nothing is borrowed for it: once the keyboard closes, the field still focused,
// the state goes, whether the width changed before or in the SAME event.
const NARROWED = [
  ['split view', { w: 1210, h: 834, kb: 430 }, { w: 600, h: 834, kb: 430 }],
  ['phone turned upright', { w: 844, h: 390, kb: 200 }, { w: 390, h: 664, kb: 364 }],
];
// The new height a little under the old one, or a width near it: still no turn, and still no keyboard.
const SHORTER = [
  ['split view, a little shorter', { w: 1210, h: 834, kb: 430 }, { w: 600, h: 790, kb: 420 }],
  ['split view under browser bars', { w: 1210, h: 760, kb: 356 }, { w: 600, h: 740, kb: 390 }],
  ['a window made small', { w: 1210, h: 834, kb: 430 }, { w: 700, h: 500, kb: 260 }],
  ['a window as wide as the screen was tall', { w: 1210, h: 834, kb: 430 }, { w: 900, h: 790, kb: 420 }],
];
test('a new width with the keyboard up, then the keyboard closes and the field keeps focus: the state goes', async ({ browser }) => {
  test.setTimeout(150_000);
  for (const [name, from, to] of NARROWED) for (const mode of ['resize', 'overlay']) await test.step(`${name}, ${mode}`, async () => {
    const { ctx, page, field } = await openCreate(browser, from.w, from.h);
    const up = () => page.evaluate(() => document.documentElement.hasAttribute('data-kb'));
    try {
      await field.focus();
      await keyboard(page, from, mode, from.kb);
      await page.setViewportSize({ width: to.w, height: mode === 'resize' ? to.kb : to.h });
      await keyboard(page, to, mode, to.kb);
      await keyboardAway(page, to, mode, { keepFocus: true });
      await expect(field).toBeFocused();
      expect.soft(await up(), 'keyboard closed').toBe(false);
      await keyboard(page, to, mode, to.kb);
      expect.soft(await up(), 'and it opens again').toBe(true);
    } finally { await ctx.close(); }
  });
  for (const [name, from, to] of [...NARROWED, ...SHORTER]) for (const mode of ['resize', 'overlay']) await test.step(`${name} and the keyboard closes in one event, ${mode}`, async () => {
    const { ctx, page, field } = await openCreate(browser, from.w, from.h);
    const up = () => page.evaluate(() => document.documentElement.hasAttribute('data-kb'));
    try {
      await field.focus();
      await keyboard(page, from, mode, from.kb);
      expect(await up(), 'premise: the keyboard is up').toBe(true);
      // Over the page, the strip is uncovered without an event of its own: the width's resize carries both.
      if (mode === 'overlay') await page.evaluate(() => { delete window.visualViewport.height; });
      await keyboardAway(page, to, 'resize', { keepFocus: true });
      await expect(field).toBeFocused();
      expect.soft(await up(), 'keyboard closed').toBe(false);
      await keyboard(page, to, mode, to.kb);
      expect.soft(await up(), 'and it opens again').toBe(true);
    } finally { await ctx.close(); }
  });
});
