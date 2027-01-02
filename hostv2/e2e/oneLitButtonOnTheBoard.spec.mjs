// ─── ONE LIT BUTTON ON THE BOARD (owner: "Do those 4", 11/21/2026) ───────────
//
// UX_05 Primary Button: "Maximum ONE primary button per view section." Ruling
// 29 names whose it is on the board: the hero's ask. `oneLitButtonPerSheet`
// walks the sheets only, so the board itself was unguarded, and an EMPTY event
// rendered two lit `.cta`s below the fold at once — the venue card's "Save"
// and the headcount card's "Confirm the headcount" — with the light hero's ask
// as a third, at every size and in both themes.
//
// "Lit" is the same measure `oneLitButtonPerSheet` uses: a rendered control
// whose computed background-image IS the resolved --cta-grad. Counted over the
// FULL board, below the fold included: the board's scroller is walked to its
// end and every lit control seen on the way is collected. Sheets are excluded
// (their own spec owns them).
//
// The rule asserted: nothing outside `.hero` is lit, the hero holds at most
// one lit control, and no scroll stop shows two lit controls at once. In light
// the hero's ask is that one (ruling 29); in dark it wears the soft tier, so
// the dark board shows none.
//
// THE NEXT BAR COUNTS. `.next-bar` (host request 7/16/2026) is the hero ask
// echoed and pinned to the frame bottom once the hero scrolls away. It wore
// --cta-grad, so an empty event showed THREE lit primaries over a scroll
// (hero ask in light, Save, Confirm the headcount, plus the bar), and at
// 860x430 in light the bar and the lit ask shared the screen. It is counted
// like any other board control, outside the hero, so it must not be lit.
// The walk also records whether the bar was seen, so a run that never
// scrolled far enough to show it says so.
//
// Runs on the full project matrix (every geometry, landscape included), on an
// empty event, a plan under way, and four seeded boardMatrix states.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EMPTY = { id: 'board-lit-empty', name: 'Sam’s Graduation', type: 'Graduation', createdAt: '2026-11-01',
  date: dateIn(30), guests: [], vendors: [], budget: [], timeline: [] };

const UNDER_WAY = {
  id: 'board-lit-underway', name: 'Maya’s 40th Birthday', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(9), startTime: '18:00', startTimeSource: 'host',
  venue: 'The Ironwood Room', venueAddress: '41 Market St, Annapolis, MD', venueCity: 'Annapolis, MD',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  guests: [{ id: 'g1', name: 'Jordan Avery', rsvp: 'Yes' }, { id: 'g2', name: 'Riley Park', rsvp: 'Maybe' }],
  vendors: [{ id: 'v-cat', name: 'Harvest Table Catering', category: 'Catering', status: 'Considering', cost: 2400, budgetCategory: 'Food' }],
  budget: [{ id: 'food', category: 'Food', budgeted: 2500, actual: 0 }],
  timeline: [{ id: 't1', task: 'Confirm final headcount with caterer', week: 'This week' }],
};

// Seeded demo events, as boardMatrix boots them (id + optional patch).
const VENUE = { venue: 'The Ironwood Room', venueCity: 'Annapolis, MD' };
// The dinner inside the trip (11/21/2026): its board card's button is soft.
const TRIP = { id: 'board-lit-trip', name: 'Mom’s 80th Birthday', honoree: 'Mom', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(200), endDate: dateIn(203), isDestination: true, destinationBasis: 'travel-language', guestsStayOvernight: true,
  travelMode: 'fly', venueCity: 'Santa Fe', venueState: 'NM', guestMode: 'count', guestEstimate: 30, guestCountSource: 'host',
  celebration: { place: 'adobe courtyard' }, guests: [], vendors: [], budget: [], timeline: [] };
const STATES = [
  { label: 'an empty event', custom: EMPTY },
  { label: 'a plan under way', custom: UNDER_WAY },
  // No budget yet: the hero is the money ask, "Use $2,200" (11/21/2026).
  { label: 'a plan with no budget', custom: { ...UNDER_WAY, id: 'board-lit-nobudget', budget: [], vendors: [] } },
  { label: 'Game Night T-2', id: 'test-two-days', patch: VENUE },
  { label: 'Dinner T-1, vendors', id: 'test-day-before-vendors' },
  { label: 'Renna far-out', id: 'ev-x-wanda' },
  { label: 'Graduation (past)', id: 'ev-x-graduation' },
  { label: 'a destination trip with its dinner', custom: TRIP },
  // THE DAY OF (owner, 12/2/2026: "make the bar echo the day-of button too").
  // The elegant board's hero is the day's cue card ("Run the day"); the full
  // board's day-of hero is the queue's ask ("Open the list"), which the bar
  // said "Run the day" over. The no-cue branch ("Open the day" / "See the
  // day", no card) needs a live day with an empty run of show, which no seed
  // gives; the observer reads its button from the hero zone.
  { label: 'Game Night day-of', id: 'test-two-days', patch: { date: dateIn(0), ...VENUE } },
];

const boot = async (page, state, theme, elegant = '1', extra = '') => {
  await page.addInitScript(([s, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (s.custom) {
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([s.custom]));
      localStorage.setItem('ngw-hostv2-last-event', s.custom.id);
    } else {
      localStorage.setItem('ngw-hostv2-last-event', s.id);
      if (s.patch) localStorage.setItem('ngw-hostv2-patch-' + s.id, JSON.stringify(s.patch));
    }
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', th);
  }, [state, theme]);
  await page.goto(`?elegant=${elegant}&theme=${theme}${extra}`);
  await settled(page);
  await page.waitForTimeout(400);
};

// Runs in the page: the lit controls on the board right now (outside sheets),
// each tagged with whether it sits in the hero and whether it is on screen.
const litOnBoard = () => {
  const probe = document.createElement('div');
  probe.style.backgroundImage = 'var(--cta-grad)';
  document.body.appendChild(probe);
  const lit = getComputedStyle(probe).backgroundImage;
  probe.remove();
  const found = [...document.querySelectorAll('button, a, [role="button"]')].filter((e) => {
    if (!e.getClientRects().length || e.closest('.sheet, [inert], [aria-hidden="true"], details:not([open]) > :not(summary)')) return false;
    const cs = getComputedStyle(e);
    return cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01 && cs.backgroundImage === lit;
  }).map((e) => {
    const b = e.getBoundingClientRect();
    return {
      label: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40),
      // The new shell (the default, 12/1/2026) carries the hero's ask in its
      // action slot, [data-shell-cta], beside the question: the same one act.
      hero: !!e.closest('.hero, [data-shell-cta]'),
      onScreen: b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth,
    };
  });
  return { lit, found };
};

// Runs in the page: is the hero's ask on screen, and is the pinned bar?
//
// THE BAR ECHOES AN ASK THAT HAS LEFT (12/1/2026). The bar was driven by an
// observer on `.hzone`, the hero's display slot. The ask sits BELOW that slot,
// on the hero card, so at 860x430 on "Dinner T-1, vendors" the slot left the
// screen at scrollTop ~300 and the bar appeared while "Go with family-style"
// was still whole on screen until ~480, in both themes. The lit count above
// stopped seeing it once the bar went soft, so it is measured here directly:
// at no scroll stop may the bar and the hero's ask both be on screen.
//
// The ask is the hero card's first `.cta` that is not `.soft` or `.ghost`
// (every hero branch, the day-of cue included, renders an `.hero-card`; the
// dark soft tier is CSS, not a class). On screen means inside the viewport
// AND inside every clipping ancestor, since wider frames scroll inner columns.
const echoState = () => {
  const visibleIn = (e) => {
    if (!e || !e.getClientRects().length) return false;
    const b = e.getBoundingClientRect();
    let top = 0, bottom = innerHeight, left = 0, right = innerWidth;
    for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      if (!/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowY)) continue;
      const r = a.getBoundingClientRect();
      top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom);
      left = Math.max(left, r.left); right = Math.min(right, r.right);
    }
    return b.bottom > top && b.top < bottom && b.right > left && b.left < right;
  };
  // The hero card's button; a hero with no card (the day of, with no
  // schedule) holds its button in the hero zone itself.
  const card = document.querySelector('.hero .hero-card') || document.querySelector('.hero .hzone');
  const ask = card && ([...card.querySelectorAll('.cta')].find((c) => c.getClientRects().length && !c.matches('.soft, .ghost'))
    || [...card.querySelectorAll('.cta')].find((c) => c.getClientRects().length));
  const bar = document.querySelector('.next-bar');
  return {
    ask: ask ? (ask.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40) : null,
    askOnScreen: visibleIn(ask),
    bar: bar ? (bar.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 50) : null,
    barOnScreen: visibleIn(bar),
    // The bar's wording against the button it echoes, in full. Not compared
    // when the bar says the board is quiet: that repeats no hero button. The
    // day of is compared too (12/2/2026): its bar echoes the day's button.
    askText: ask ? (ask.innerText || '').replace(/\s+/g, ' ').trim() : null,
    barTitle: bar ? ((bar.querySelector('.nb-title') || {}).innerText || '').replace(/\s+/g, ' ').trim() : null,
  };
};

// Walk every scroller on the board (the phone scrolls `.app`, wider frames
// scroll inner columns) from top to bottom, collecting lit controls as it goes.
const walkBoard = async (page) => {
  const seen = new Map();
  const together = [];
  const echoed = [];
  const misnamed = [];
  let barSeen = false;
  const take = async () => {
    const r = await page.evaluate(litOnBoard);
    expect(r.lit, 'premise: --cta-grad resolves to a gradient').toMatch(/gradient/);
    if (!barSeen) barSeen = await page.locator('.next-bar').isVisible();
    for (const f of r.found) seen.set(`${f.hero ? 'hero' : 'board'}:${f.label}`, f);
    const onScreen = r.found.filter((f) => f.onScreen);
    if (onScreen.length > 1) together.push(onScreen.map((f) => f.label).join(' + '));
    const e = await page.evaluate(echoState);
    if (e.askOnScreen && e.barOnScreen) echoed.push(`${e.ask} + ${e.bar}`);
    // THE BAR SAYS WHAT THE BUTTON SAYS (owner, 12/2/2026). It read the queue
    // head's title ("Resolve 6 decisions") over a hero whose button said "Go
    // with family-style" (#378). An echo that names a different act is not one.
    if (e.barOnScreen && e.askText && !/^All quiet/.test(e.barTitle)
      && e.barTitle !== e.askText) misnamed.push(`bar "${e.barTitle}" over button "${e.askText}"`);
  };
  await take();
  for (let i = 0; i < 40; i++) {
    const moved = await page.evaluate(() => {
      let any = false;
      const scrollers = [document.scrollingElement, ...document.querySelectorAll('*')].filter((el) => {
        if (!el || el.closest('.sheet')) return false;
        const cs = el === document.scrollingElement ? null : getComputedStyle(el);
        if (cs && !/(auto|scroll)/.test(cs.overflowY)) return false;
        return el.scrollHeight - el.clientHeight > 4;
      });
      for (const el of scrollers) {
        const before = el.scrollTop;
        el.scrollTop = Math.min(el.scrollHeight, before + Math.max(200, el.clientHeight * 0.8));
        if (el.scrollTop !== before) any = true;
      }
      return any;
    });
    await page.waitForTimeout(120);
    await take();
    if (!moved) break;
  }
  return { lit: [...seen.values()], together, echoed, misnamed, barSeen };
};

// ?elegant=0, the full board (11/21/2026): the hero's money ask "Use $2,200"
// and the bundle card's "See all 3" below it were both lit. Same rule, and in
// dark its hero ask is unlit like the elegant one (11/22/2026).
for (const elegant of ['1', '0'])
for (const theme of ['light', 'dark'])
for (const state of STATES)
test(`the board shows at most one lit primary, and only in the hero — ${state.label}, ${theme}${elegant === '0' ? ', ?elegant=0' : ''}`, async ({ page }) => {
  test.setTimeout(60_000);
  await boot(page, state, theme, elegant);
  // A hero that proposes a pick (our pick, not yet settled) carries the
  // board's one lit act (owner F1, 11/24/2026: "Go with drop-off catering").
  const heroPick = await page.locator('.hero .decopts .decopt.pick:not([aria-pressed])').count();
  // A pick that is itself an act ("Order pizza/trays", the birthday's food since the theme became a note, owner
  // 1/2/2027) is the button's words as they stand (goWithLabel, partPaths.js); any other pick reads "Go with …".
  const pickName = heroPick ? (await page.locator('.hero .decopts .decopt.pick:not([aria-pressed]) .decopt-name').first().innerText()).trim() : '';
  const pickButton = /^Order /.test(pickName) ? pickName : expect.stringMatching(/^Go with /);
  const { lit, together, echoed, misnamed, barSeen } = await walkBoard(page);
  test.info().annotations.push({ type: 'lit', description: JSON.stringify(lit) });
  test.info().annotations.push({ type: 'next-bar seen', description: String(barSeen) });
  test.info().annotations.push({ type: 'echoed', description: JSON.stringify(echoed) });
  expect(echoed, 'the next bar on screen while the hero ask it echoes is still on screen').toEqual([]);
  expect([...new Set(misnamed)], 'the next bar names the act the hero button names').toEqual([]);
  expect(lit.filter((f) => !f.hero).map((f) => f.label), 'lit primaries outside the hero (the board\'s lit button is the hero ask)').toEqual([]);
  const heroLit = lit.filter((f) => f.hero).map((f) => f.label);
  expect(heroLit.length, `lit primaries in the hero: ${heroLit.join(' | ')}`).toBeLessThanOrEqual(1);
  // Ruling 31: none lit in dark, `?elegant=0` included (#220 Open, 11/22/2026:
  // the full board's hero card kept its ask lit in dark). In light the hero's
  // ask is the board's one lit button in both modes.
  // OWNER, 11/26/2026 ("C"): on the elegant board the dark hero ask wears the
  // steel primary too, so dark reads like light there. The full board
  // (`?elegant=0`) keeps ruling 31's soft dark ask.
  if (theme === 'dark' && elegant === '0') expect(heroLit, 'the ?elegant=0 dark hero ask wears the soft tier (ruling 31)').toEqual([]);
  expect(together, 'two lit controls on screen at once').toEqual([]);
  // TIGHTENED TO ONE (cohesion F1, owner 11/24/2026; UX_11 rule 1). The choice
  // card used to show 0 lit at every width ("Tap one to settle it"), so the
  // board had no lit act at all. In light, our pick is said as the one button.
  if ((theme === 'light' || elegant === '1') && heroPick) expect(heroLit, 'the pick is the board’s one lit button').toEqual([pickButton]);
});

// F1: the lit button settles our pick, the same write as tapping its row.
// ?shell=old: "under the pick row" is the old card's layout. The new shell puts
// the same button in its action slot (theNewShellKeepsEveryFeature: "Next step:
// the one question, one primary button…" and "deciding says so once with Undo").
test('?shell=old, Renna: "Go with …" under our pick settles it, and the lead says what the rows are', async ({ page }) => {
  test.setTimeout(60_000);
  await boot(page, { id: 'ev-x-wanda' }, 'light', '1', '&shell=old');
  const hero = page.locator('.hero .hero-card');
  await expect(hero.locator('.decopts-lead')).toHaveText('Our pick is first. Tap another to choose it instead — nothing else changes.');
  const pickName = (await hero.locator('.decopt.pick .decopt-name').first().innerText()).replace(/\s*\/.*$/, '').trim();
  expect(pickName).toBe('Drop-off catering');
  const go = hero.locator('[data-pick-go]');
  await expect(go).toHaveText(`Go with ${pickName.charAt(0).toLowerCase()}${pickName.slice(1)}`);
  // Directly under the pick row, on one row with its secondary ("Other ways").
  expect(await go.evaluate((b) => { const row = b.closest('.decopt-acts'); return !!row && !!row.previousElementSibling && row.previousElementSibling.classList.contains('pick'); })).toBe(true);
  expect((await go.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await go.click();
  await expect(page.locator('.toast, [role="status"]').filter({ hasText: /Decided|Undo|planned|set/i }).first()).toBeVisible();
  await expect(page.locator('.hero').getByText('How is the food handled?', { exact: false })).toHaveCount(0);
});

// THE BAR DOES WHAT IT SAYS (owner, 12/2/2026; ctaNamesTheAct). Once it says
// "Go with family-style", a tap must make that call, not scroll back to it:
// the same write as the hero's button, with its undo.
// Landscape only: the geometry where the bar was measured over the button
// (860x430), and one where a wheel reaches the board's scroller. The walk
// above checks the bar's words at every project; this checks the tap once.
// ?shell=old (12/4/2026): a phone held sideways now wears the new shell, whose
// pane has no pinned bar; this is the old board's bar, checked where it lives.
// The shell's counterpart follows.
test('?shell=old, Dinner T-1: the pinned bar says the hero button’s words, and its tap makes that call', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'landscape', 'behaviour test, pinned to the 860x430 geometry');
  test.setTimeout(60_000);
  await boot(page, { id: 'test-day-before-vendors' }, 'light', '1', '&shell=old');
  const go = page.locator('.hero [data-pick-go]');
  const words = (await go.innerText()).trim();
  expect(words).toMatch(/^Go with /);
  const bar = page.locator('.next-bar');
  // Scroll the board until the button has left and the bar is up.
  for (let i = 0; i < 30 && !(await bar.isVisible()); i++) {
    await page.mouse.move(200, 200); await page.mouse.wheel(0, 150); await page.waitForTimeout(120);
  }
  await expect(bar).toBeVisible();
  await expect(bar.locator('.nb-title')).toHaveText(words);
  await bar.click();
  await expect(page.locator('.toast, [role="status"]').filter({ hasText: /Decided|Undo|planned|set/i }).first()).toBeVisible();
  await expect(page.locator('.hero [data-pick-go]').filter({ hasText: words })).toHaveCount(0);
});

// THE SHELL'S COUNTERPART (12/4/2026): sideways, the hero's button is the
// pane's top-bar action. It says the button's words, it stays on the screen
// while the board scrolls under it, and its tap makes that call.
test('Dinner T-1, the new shell sideways: the top-bar action says “Go with …”, stays put, and its tap makes that call', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'landscape', 'behaviour test, pinned to the 860x430 geometry');
  test.setTimeout(60_000);
  await boot(page, { id: 'test-day-before-vendors' }, 'light');
  await expect(page.locator('.stagewrap')).toHaveAttribute('data-shell', 'side');
  const go = page.locator('[data-shell-cta] [data-pick-go]');
  await expect(go).toHaveCount(1);
  const words = (await go.innerText()).trim();
  expect(words).toMatch(/^Go with /);
  const top0 = (await go.boundingBox()).y;
  for (let i = 0; i < 6; i++) { await page.mouse.move(500, 300); await page.mouse.wheel(0, 150); await page.waitForTimeout(120); }
  // PREMISE: the board scrolled.
  expect(await page.locator('.app').evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
  const b = await go.boundingBox();
  expect(Math.abs(b.y - top0), 'the action stays put while the board scrolls').toBeLessThanOrEqual(1);
  expect(b.y + b.height).toBeLessThanOrEqual(430);
  await go.click();
  await expect(page.locator('.toast, [role="status"]').filter({ hasText: /Decided|Undo|planned|set/i }).first()).toBeVisible();
  await expect(page.locator('[data-pick-go]').filter({ hasText: words })).toHaveCount(0);
});

// THE DAY OF ECHOES TOO (owner, 12/2/2026). On the full board the day-of hero's
// button is the queue's ask; the bar said "Run the day" over it. It now says
// the button's words, and a tap does what the button does (here it opens a
// sheet), not a trip to The Day.
test('Game Night day-of, ?elegant=0: the bar says the hero button’s words, and its tap does what the button does', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'landscape', 'behaviour test, pinned to the 860x430 geometry');
  test.setTimeout(60_000);
  // Pinned to the old path (#417): there the button opens a sheet. Since the flip
  // it opens the Food part page, and the bar does the same; the bar's tap doing
  // the hero's act on the new path is held by "Dinner T-1: the pinned bar says
  // the hero button's words, and its tap makes that call" above.
  // The plan this was written on, held here: the allergies answered and the day-before prep step open. The sample ticks the first half
  // of its steps, and the steps added 12/31/2026 (J5 and J1, owner/wave3/WORDING.md) moved prep into that half and left allergies open.
  const prep = { id: 'pbt-test-two-days-t_prep', task: 'Pre-portion dips, assemble the snack/charcuterie board, start chilling all drinks', leadDays: -1, week: 'Day before', done: false, owner: '', category: 'food' };
  await boot(page, { id: 'test-two-days', patch: { date: dateIn(0), ...VENUE, allergiesNoted: true, timeline: [prep] } }, 'light', '0', '&parts=old');
  const words = (await page.locator('.hero .hero-card .cta:not(.soft):not(.ghost)').first().innerText()).trim();
  expect(words).not.toBe('Run the day');
  const bar = page.locator('.next-bar');
  for (let i = 0; i < 30 && !(await bar.isVisible()); i++) {
    await page.evaluate(() => { const a = document.querySelector('.app'); if (a) a.scrollTop += 60; });
    await page.waitForTimeout(120);
  }
  await expect(bar).toBeVisible();
  await expect(bar.locator('.nb-title')).toHaveText(words);
  await bar.click();
  await expect(page.locator('.sheet').first()).toBeVisible();
  await expect(page.locator('.app.dark-stage')).toHaveCount(0); // not sent to The Day
});
