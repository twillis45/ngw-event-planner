// ─── ON THE DAY, THE STEP HAPPENING NOW IS THE SCREEN (owner 12/30/2026, "Enlarge and fix screen") ─────────────────
// Next step at 1:21 PM showed "Happening now · started 1:15 PM" in a small card, and under it a larger card "Next up at
// 1:15 PM" for the same step: the plan was built when the page loaded and never again as the minutes passed.
// Holds: the plan is re-read as time passes; a step is said once; the count is the cards listed; and the now card is the
// column's width, its step name larger than "It's today.", with "Run the day" its full width and the one lit key.
// Its own viewports, 390x844 to 2560x1440, dark and light. Every check is a relationship read off the page.
import { test, expect, settled, isLitKey, litKeyInPage } from './fixtures.mjs';
import TOK from '../src/neuTokens.json' with { type: 'json' };

const DAY = '2026-12-30';
const NOW_STEP = 'Plate the fruit (berries now)';
const EVENT = { id: 'now-probe', type: 'Birthday', name: 'Now probe', date: DAY, startTime: '13:00', startTimeSource: 'host', venue: 'Home', venueConfirmed: true,
  guestMode: 'count', guestCount: 8, guests: [], budget: [], timeline: [], dietaryNoted: true, allergiesNoted: true, rosEdited: true,
  // Due to arrive at 3:00: the day's alerts speak of it from 90 minutes before, so it appears only if the plan is re-read.
  vendors: [{ id: 'v1', name: 'Test Florist', category: 'Florist', status: 'Booked', arrivalTime: '15:00', email: 'v1@example.com', coiStatus: 'n/a' }],
  ros: [{ id: 'a', time: '12:00', segment: 'Set the table', owner: 'Host' }, { id: 'b', time: '13:15', segment: NOW_STEP, owner: 'Host' },
    { id: 'c', time: '13:45', segment: 'Start the coffee', owner: 'Host' }, { id: 'd', time: '14:30', segment: 'Cake', owner: 'Host' }] };

const VIEWS = [['phone', 390, 844], ['iPad sideways', 1194, 834], ['iPad upright', 834, 1194], ['wide', 2560, 1440]];

// A real checklist step can run about 170 characters.
const LONG_STEP = 'Plate the fruit: wash the berries and pat them dry, slice the melon and pineapple, keep the cut apples in lemon water, and set the platters in the fridge until guests sit';
const boot = async (page, { at = '13:10:00', width = 390, height = 844, theme = 'light', step = NOW_STEP, extra = {} } = {}) => {
  await page.setViewportSize({ width, height });
  await page.clock.install({ time: new Date(DAY + 'T' + at) });
  await page.addInitScript(([e, t]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', t);
  }, [{ ...EVENT, ros: EVENT.ros.map((r) => (r.id === 'b' ? { ...r, segment: step } : r)), ...extra }, theme]);
  await page.goto('?neu=1');
  await settled(page);
  // The day opens on The Day; Next step is one tap away (behind "Show places" on the upright iPad).
  const next = page.locator('button:visible', { hasText: 'Next step' });
  if (!(await next.count())) await page.getByRole('button', { name: /Show places/ }).first().click();
  await next.first().click();
  await expect(page.locator('#card-dayof-cue')).toBeVisible();
  await settled(page);
};
const later = async (page, minutes) => { await page.clock.fastForward(minutes * 60_000); await page.clock.runFor(31_000); };
const board = (page) => page.locator('.board[data-shell-view="next"]');
// The "N left" count beside the list's name, and the cards listed under it (0 and no count when nothing is for today).
const counted = (page) => board(page).evaluate((b) => {
  const when = b.querySelector('#actionsAnchor .when');
  const n = /^(\d+) left$/.exec((when && when.textContent.trim()) || '');
  const cards = [...b.querySelectorAll('.card:not(.hero-card)')].filter((c) => c.getClientRects().length && c.querySelector('h3')).length;
  return { said: n ? Number(n[1]) : 0, cards: n ? cards : 0 };
});

test('the screen is re-read as time passes, and the count is what is listed', async ({ page }) => {
  await boot(page);
  const arrival = board(page).locator('h3', { hasText: 'confirmed arrival' });
  await expect(arrival).toHaveCount(0);
  await later(page, 30);
  await expect(arrival).toBeVisible();
  const m = await counted(page);
  expect(m.said).toBeGreaterThan(0);
  expect(m.cards).toBe(m.said);
});

for (const [label, at, minutes] of [['loaded before it started', '13:10:00', 11], ['opened on its minute', '13:15:00', 0], ['before the next one', '13:21:00', 0]]) {
  test(`the step happening now is said once, ${label}`, async ({ page }) => {
    await boot(page, { at, width: 1194, height: 834 });
    if (minutes) await later(page, minutes);
    await expect(page.locator('#card-dayof-cue')).toContainText('started 1:15 PM');
    await expect(board(page).getByText('Next up at')).toHaveCount(0);
    await expect(board(page).getByText(NOW_STEP)).toHaveCount(1);
    const m = await counted(page);
    expect(m.cards).toBe(m.said);
  });
}

for (const theme of ['light', 'dark']) {
  for (const [label, width, height] of VIEWS) {
    test(`the now card is the screen (${label}, ${theme})`, async ({ page }) => {
      await boot(page, { at: '13:21:00', width, height, theme });
      const m = await board(page).evaluate((b) => {
        const card = b.querySelector('#card-dayof-cue'), cta = card.querySelector('.cta');
        const inner = (e) => { const cs = getComputedStyle(e); return e.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth); };
        const size = (s) => parseFloat(getComputedStyle(b.querySelector(s)).fontSize);
        // How far the words' own middle sits from the card's, for the step name and the line under it.
        const off = (s) => { const range = document.createRange(); range.selectNodeContents(card.querySelector(s)); const t = range.getBoundingClientRect(), c = card.getBoundingClientRect(); return Math.abs((t.left + t.right) / 2 - (c.left + c.right) / 2); };
        return {
          nameOff: off('h3'), metaOff: off('.because'),
          card: card.getBoundingClientRect().width, column: b.querySelector('#actionsAnchor').getBoundingClientRect().width,
          cta: cta ? cta.getBoundingClientRect().width : 0, head: inner(card.querySelector('.card-head')),
          step: size('#card-dayof-cue h3'), today: size('h2.ask'), sideways: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
      expect(m.card, 'the card is at least the column').toBeGreaterThanOrEqual(m.column - 1);
      expect(m.step, 'the step name is the biggest thing').toBeGreaterThan(m.today);
      expect(Math.abs(m.cta - m.head), 'Run the day is the card’s full width').toBeLessThanOrEqual(1);
      expect(m.sideways).toBe(false);
      expect(m.nameOff, 'the step name is centered in its card').toBeLessThanOrEqual(1.5);
      expect(m.metaOff, 'the line under it is centered too').toBeLessThanOrEqual(1.5);
      const lit = await litKeyInPage(page, (isLitKeyFn) => [...document.querySelectorAll('button, a, [role="button"]')].filter(isLitKeyFn)
        .filter((e) => /gradient|rgb/.test(getComputedStyle(e).boxShadow) && (e.matches('[data-shell-cta] .cta') || e.matches('.hero-card .cta'))).map((e) => e.innerText.trim()));
      expect(lit).toEqual(['Run the day']);
    });
  }
}

// The big step name gives way to "Run the day": a long name is set smaller, never cut, and the key is on the first screen.
for (const [label, width, height] of [['phone', 390, 844], ['phone in Safari', 390, 664], ['iPad in a browser window', 1180, 650], ['iPad upright', 834, 1194]]) {
  test(`a long step name keeps "Run the day" on screen (${label})`, async ({ page }) => {
    await boot(page, { at: '13:21:00', width, height, step: LONG_STEP });
    const m = await board(page).evaluate((b) => {
      const h = b.querySelector('#card-dayof-cue h3'), cta = b.querySelector('#card-dayof-cue .cta'), r = cta.getBoundingClientRect();
      const at = (y) => { const e = document.elementFromPoint(r.left + r.width / 2, y); return !!e && cta.contains(e); };
      return { text: h.textContent, cut: getComputedStyle(h).overflowY === 'visible' ? 0 : h.scrollHeight - h.clientHeight, size: parseFloat(getComputedStyle(h).fontSize), keyShows: at(r.top + 2) && at(r.bottom - 2), sideways: document.documentElement.scrollWidth > window.innerWidth };
    });
    expect(m.text).toBe(LONG_STEP);
    expect(m.cut, 'every word of the name is drawn: nothing is clipped or scrolled away').toBeLessThanOrEqual(1);
    expect(m.size, 'a long name is set smaller than a short one').toBeLessThan(TOK.type.heroPhone);
    expect(m.keyShows, '"Run the day" is wholly on screen, clear of the tab bar').toBe(true);
    expect(m.sideways).toBe(false);
  });
}

// THE RIGHT COLUMN ON THE DAY (owner 12/30/2026, "Add to right column"): on an iPad or wide, the column beside the question names what
// is late and what is next today (the same run the middle column held: it is said in one column, not two). Never a bare "1 late",
// never the step on the now card, and every row opens its step.
const LATE = { createdAt: '2026-11-01T12:00:00Z', timeline: [
  { id: 'l1', task: 'Press the tablecloths', leadDays: -5, done: false },
  { id: 'l2', task: 'Order the candles', leadDays: -3, done: false },
  { id: 'l3', task: NOW_STEP, leadDays: -2, done: false },
  { id: 'l4', task: 'Set out the plates, the cups, the napkins, the forks, the spoons, and the serving trays for the table', leadDays: -1, done: false }] };
const rail = (page) => page.locator('#neu-vp-rail');
for (const theme of ['light', 'dark']) {
  for (const [label, width, height] of [['iPad sideways', 1194, 834], ['iPad in a browser window', 1180, 650], ['wide', 2560, 1440]]) {
    test(`the right column names what is late and next (${label}, ${theme})`, async ({ page }) => {
      await boot(page, { at: '13:21:00', width, height, theme, extra: LATE });
      const late = rail(page).locator('[data-rail-late-list] .ef-row .t');
      for (const name of ['Press the tablecloths', 'Order the candles']) await expect(late.filter({ hasText: name })).toHaveCount(1);
      await expect(rail(page).locator('[data-shell-run] .ef-row .t')).toHaveText(['Start the coffee', 'Cake']);
      await expect(rail(page).getByText(NOW_STEP)).toHaveCount(0);
      await expect(rail(page).getByText(/\d+ late/)).toHaveCount(0);
      // Only what can still be done today (owner 12/30/2026, "trim late list"), each name at most two lines, except that a
      // safety step keeps its cutoff and safe-ride words and is drawn whole (owner 12/31/2026).
      const safe = late.filter({ hasText: 'stop serving alcohol' });
      await expect(safe).toContainText('Line up safe rides home');
      // This plan names no state, so the line for anywhere else (W14, owner/wave3/WORDING.md "State rules", approved 12/31/2026).
      await expect(safe).toContainText('Stop serving alcohol at least an hour before the end. Check your state');
      await expect(safe).not.toContainText('Washington');
      expect(await safe.evaluate((e) => e.scrollHeight - e.clientHeight), 'no safety word is clipped').toBeLessThanOrEqual(1);
      for (const gone of [/Send invites/, /Chase non-responders/, /pick a theme/i, /renting a room/]) await expect(late.filter({ hasText: gone })).toHaveCount(0);
      await expect(late.filter({ hasText: 'Food + pick up the cake' })).toHaveCount(1);
      const tall = await late.evaluateAll((els) => els.filter((e) => !/stop serving alcohol/i.test(e.textContent) && e.getBoundingClientRect().height > 3 * parseFloat(getComputedStyle(e).fontSize)).map((e) => e.textContent));
      expect(tall, 'no paragraph in the list').toEqual([]);
      // One list and one count: the middle's late card is gone, and the count beside its list is the cards listed.
      await expect(board(page).getByText('past their window')).toHaveCount(0);
      const m = await counted(page);
      expect(m.cards).toBe(m.said);
      // Said in one column: the middle no longer lists the run.
      await expect(board(page).locator('[data-shell-run]')).toHaveCount(1);
      await expect(board(page).getByText('Then, today')).toHaveCount(1);
      // The run is on the first screen however long the late list is, and the last late row can be scrolled to.
      for (const row of await rail(page).locator('[data-shell-run] .ef-row').all()) await expect(row).toBeInViewport({ ratio: 1 });
      const last = rail(page).locator('[data-rail-late-list] .ef-row').last();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport({ ratio: 1 });
    });
  }
}

test('a late row in the right column opens its step', async ({ page }) => {
  await boot(page, { at: '13:21:00', width: 1194, height: 834, extra: LATE });
  await rail(page).locator('.ef-row', { hasText: 'Order the candles' }).click();
  await expect(page.getByRole('dialog').filter({ hasText: 'Order the candles' }).first()).toBeVisible();
});

test('a timed row in the right column opens The Day', async ({ page }) => {
  await boot(page, { at: '13:21:00', width: 1194, height: 834 });
  await rail(page).locator('.ef-row', { hasText: 'Start the coffee' }).click();
  await expect(page.locator('#card-dayof-cue')).toHaveCount(0);
});

test('a phone turned sideways has no right column, so the run stays in the middle', async ({ page }) => {
  await boot(page, { at: '13:21:00', width: 844, height: 390, extra: LATE });
  await expect(rail(page)).toBeHidden();
  await expect(board(page).locator('[data-shell-run] .ef-row .t')).toHaveText(['Start the coffee', 'Cake']);
});

test('a phone has no right column, so its late card stays', async ({ page }) => {
  await boot(page, { at: '13:21:00', extra: LATE });
  await expect(board(page).locator('h3', { hasText: 'past their window' })).toBeVisible();
});
