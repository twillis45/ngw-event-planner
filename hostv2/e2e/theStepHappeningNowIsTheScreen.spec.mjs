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
const boot = async (page, { at = '13:10:00', width = 390, height = 844, theme = 'light', step = NOW_STEP } = {}) => {
  await page.setViewportSize({ width, height });
  await page.clock.install({ time: new Date(DAY + 'T' + at) });
  await page.addInitScript(([e, t]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', t);
  }, [{ ...EVENT, ros: EVENT.ros.map((r) => (r.id === 'b' ? { ...r, segment: step } : r)) }, theme]);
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
