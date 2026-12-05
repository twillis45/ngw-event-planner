// NOTHING RESTS UNDER THE BOTTOM BAR (live check of v2026.12.04.12, 12/4/2026).
//
// At 390x844 the over-budget ask (#467) docked "Trim the shopping list" in the
// bar at the foot of the screen and left its second button, "Change the
// budget", in the page above it. Under the signed-out "Not saved yet" row the
// page ran past the bar's top edge, so the quiet button sat half under the bar
// until she scrolled. The class: an ask's actions split across the docked bar,
// the lit one in the bar and the rest in the page, where the page's foot is
// the bar's edge. The rule, at 390x844 and 1194x834, with and without the
// sign-in row: every ACTION of the hero's ask (its buttons, not the rows of a
// list it shows) sits above the bar at rest, and at the end of the page the
// last control clears the bar. A list's rows (the parts of the overrun, the
// answers to a question, a door like "Calls to make") may run on past the
// first screen; the page scrolls them clear. Made-up plans only, no sends.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';
import { OVER_PLAN } from './overBudgetPlan.mjs';

// The sign-in row only shows with an account service: the synctest harness
// (a fake one, signed out), the way the live site meets a new visitor.
const SYNC = previewUrl(Number(process.env.PW_SYNCTEST_PORT || 5244));
const PROJECT = 'https://synctest.supabase.co';

const CARD_ASK = {
  id: 'E2E_TEST_bar-card', name: 'Maya’s 40th Birthday', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(9), startTime: '18:00', startTimeSource: 'host',
  venue: 'The Ironwood Room', venueAddress: '41 Market St, Annapolis, MD', venueCity: 'Annapolis, MD',
  hostName: 'Casey Morgan', guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  guests: [{ id: 'g1', name: 'Jordan Avery', email: 'jordan@example.com', rsvp: 'Yes' }, { id: 'g2', name: 'Riley Park', email: 'riley@example.com', rsvp: 'Yes' }],
  vendors: [
    { id: 'v-cat', name: 'Harvest Table Catering', category: 'Catering', status: 'Considering', cost: 2400, budgetCategory: 'Food' },
    { id: 'v-dj', name: 'Night Shift DJ', category: 'DJ', status: 'Deposit Paid', cost: 900, depositAmt: 300, depositPaid: true, contractSigned: true },
  ],
  budget: [{ id: 'food', category: 'Food', budgeted: 2500, actual: 0 }, { id: 'music', category: 'Music', budgeted: 1000, actual: 300 }],
  timeline: [{ id: 't1', task: 'Confirm final headcount with caterer', week: 'This week' }],
};
const OPTIONS_ASK = {
  id: 'E2E_TEST_bar-options', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-11-01',
  date: dateIn(25), startTime: '18:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 900,
  guests: [{ id: 'g1', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g2', name: 'Ben Oak', rsvp: 'Maybe' }, { id: 'g3', name: 'Cy Fern', rsvp: '' }],
  vendors: [{ id: 'v1', name: 'Maple Table Catering', category: 'Catering', status: 'Considering', cost: 600, budgetCategory: 'Food' }],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 0 }],
  timeline: [{ id: 't1', task: 'Confirm final headcount', week: 'This week' }],
};
const BUDGET_ASK = {
  id: 'E2E_TEST_bar-budget', name: 'Game Night at Lee’s', type: 'Game Night', createdAt: '2026-11-01',
  date: dateIn(20), startTime: '19:00', venue: 'Home', venueKind: 'home', guestMode: 'count', guestEstimate: 10, guestCountSource: 'host',
  budget: [], vendors: [], guests: [], timeline: [],
};

// A late checklist step: the card's button and its "Mark done" tick
// (aLateStepCanBeFinishedFromTheBoard's plan).
const LATE_STEP = {
  id: 'E2E_TEST_bar-late', name: 'My Game Night', type: 'Game Night', date: dateIn(4),
  createdAt: new Date(Date.now() - 6 * 864e5).toISOString(),
  venue: 'Home', venueKind: 'home', venueConfirmed: true, venueCity: 'Baltimore', venueState: 'MD', startTime: '19:00',
  guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', vendors: [], guests: [],
  dietaryNoted: true, totalBudget: 400, budget: [], rainPlan: 'Indoors',
  foodChoices: { game_type: 'Board games', food_model: 'Host provides snacks', drinks: 'Beer/wine/soda only', sourcing: 'cook' },
  foodGot: Object.fromEntries(['p_batch', 'p_beer_wine', 'p_board', 'p_cups_plates', 'p_dessert', 'p_dips', 'p_ice',
    'p_napkins', 'p_salsa', 'p_scorepad', 'p_snacks', 'p_soda', 'p_trash'].map((k) => [k, true])),
  timeline: [{ id: 'pbt-e2e-late-t_invite', task: 'Send the invite with date, time, and a one-line "what we are playing"; ask for a rough RSVP to size food/seats', leadDays: -7, week: '1 week out', done: false, owner: '', category: 'planning', phase: 'guest' }],
};

const boot = async (page, ev, vp, withRow) => {
  if (withRow) await page.route(`${PROJECT}/**`, (route) => route.fulfill({ status: 200, contentType: 'application/json',
    body: route.request().url().includes('/auth/v1/') ? '{}' : '[]' }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.addInitScript(PAGE_PROBES);
  await page.setViewportSize(vp);
  await page.goto(withRow ? SYNC + '?elegant=1' : './?elegant=1');
  if (withRow) await expect(page.locator('[data-keep-ask]'), 'the sign-in row is up').toBeVisible({ timeout: 20000 });
  await settled(page);
  await page.waitForFunction(() => {
    const a = document.querySelector('.hero.elegant .ask');
    return !!a && a.getAnimations().every((x) => x.playState !== 'running');
  }, null, { timeout: 5000 });
};

// In the page: drawn, and not clipped away by a closed panel (a 0px
// slide-in, an animating slot) inside the page's scroller. The scroller's own
// edge is what is being measured, so it does not count as a clip.
const PAGE_PROBES = () => {
  window.__inPage = (el, scroller) => {
    if (!el.getClientRects().length) return false;
    const r = el.getBoundingClientRect();
    if (r.height <= 0 || r.width <= 0) return false;
    let top = r.top, bottom = r.bottom, left = r.left, right = r.right;
    for (let a = el.parentElement; a && a !== scroller; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const c = a.getBoundingClientRect();
      top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom); left = Math.max(left, c.left); right = Math.min(right, c.right);
      if (bottom - top < 1 || right - left < 1) return false;
    }
    return true;
  };
  // The top edge of whatever is docked at the foot of the screen: the action
  // bar and the tab bar under it, or a bottom-anchored fixed or sticky bar.
  // With none, the page scroller's own foot.
  window.__bars = () => [...document.querySelectorAll('body *')].filter((el) => {
    if (!el.getClientRects().length) return false;
    const r = el.getBoundingClientRect();
    if (r.height <= 0 || r.bottom < innerHeight - 2 || r.top < innerHeight / 2 || r.width < innerWidth / 2) return false;
    if (el.matches('[data-shell-cta], [data-shell-tabs]')) return true;
    const cs = getComputedStyle(el);
    return (cs.position === 'fixed' || cs.position === 'sticky' || cs.position === 'absolute') && cs.bottom !== 'auto';
  });
  window.__barTop = (scroller) => {
    const tops = window.__bars().map((b) => b.getBoundingClientRect().top);
    if (scroller) tops.push(scroller.getBoundingClientRect().bottom);
    return Math.round(Math.min(innerHeight, ...tops));
  };
  // A list's rows: the overrun's parts, a question's answers, the board's
  // part rows and doors.
  const ROWS = '.decopt, .bop-part, .line, .later-row, .frow, .fstat, .pill, .wc-bar';
  window.__controls = (root, scroller, { actionsOnly = false } = {}) => {
    const bars = window.__bars();
    return [...root.querySelectorAll('button, a[href], input, select, textarea, [role="button"]')]
      .filter((el) => !(actionsOnly && el.closest(ROWS)))
      .filter((el) => !bars.some((b) => b.contains(el)) && window.__inPage(el, scroller))
      .map((el) => { const r = el.getBoundingClientRect(); return { text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40), top: Math.round(r.top), bottom: Math.round(r.bottom) }; });
  };
};

// At rest: every action of the hero's ask sits above the bar.
const measure = (page) => page.evaluate(() => {
  const scroller = document.querySelector('.app');
  const root = document.querySelector('.hero.elegant .escreen.on .ecenter') || document.querySelector('.hero.elegant');
  return { barTop: window.__barTop(scroller), offered: root ? root.querySelectorAll('button').length : 0,
    controls: root ? window.__controls(root, scroller, { actionsOnly: true }) : [] };
});

// At the page's end: its last control clears the bar.
const lastClears = (page) => page.evaluate(() => {
  const scroller = document.querySelector('.app');
  scroller.scrollTop = scroller.scrollHeight;
  return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const all = window.__controls(scroller, scroller).sort((a, b) => b.bottom - a.bottom);
    res(all[0] ? { ...all[0], barTop: window.__barTop(scroller) } : null);
  })));
});

const PHONE = { width: 390, height: 844 };
const IPAD = { width: 1194, height: 834 };

test.describe('a touch screen', () => {
  test.use({ isMobile: true, hasTouch: true });
  for (const [kind, ev] of [['the over-budget ask', OVER_PLAN], ['a card ask', CARD_ASK], ['a three-answer ask', OPTIONS_ASK], ['the budget question', BUDGET_ASK], ['a late step with its tick', LATE_STEP]]) {
    for (const vp of [PHONE, IPAD]) for (const withRow of [false, true]) {
      test(`${vp.width}x${vp.height}: ${kind}${withRow ? ', under the sign-in row,' : ''} rests clear of the bottom bar`, async ({ page }) => {
        await boot(page, ev, vp, withRow);
        const m = await measure(page);
        expect(m.offered + (await page.locator('[data-shell-cta] button').count()), 'the ask offers something').toBeGreaterThan(0);
        for (const c of m.controls) expect(c.bottom, `"${c.text}" (${c.top}–${c.bottom}) vs the bar's top ${m.barTop}`).toBeLessThanOrEqual(m.barTop);
        const last = await lastClears(page);
        if (last) expect(last.bottom, `at the page's end, "${last.text}" vs the bar's top ${last.barTop}`).toBeLessThanOrEqual(last.barTop);
      });
    }
  }
});
