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
import { test, expect, settled, dateIn, wheelAt } from './fixtures.mjs';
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
  // A rented hall: a private home is asked for no insurance (owner “Approve all three”, 12/29).
  venue: 'Elm Court Hall', venueKind: 'venue', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA',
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
  id: 'E2E_TEST_bar-late', name: 'The Hendersons’ Game Night', type: 'Game Night', date: dateIn(4),
  createdAt: new Date(Date.now() - 6 * 864e5).toISOString(),
  venue: 'Home', venueKind: 'home', venueConfirmed: true, venueCity: 'Baltimore', venueState: 'MD', venueAddress: '42 Elm Ct, Baltimore, MD 21201', startTime: '19:00', startTimeSource: 'host',
  guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', vendors: [], guests: [],
  dietaryNoted: true, allergiesNoted: true, totalBudget: 400, budget: [], rainPlan: 'Indoors',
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

// ─── LONG NAMES AND THE SMALL PHONE (live check 12/5/2026; owner approved
// "B + small title with the rule", 12/5/2026) ────────────────────────────────
// A 3-line event name, the sign-in row or a 375x667 phone pushed a Next step
// question's last answers under the bar at rest: 25 of these 48 cases (6
// questions x 2 phones x signed in and out x short and long names). The page
// scrolled them clear; she met the question with its answers cut. The fix:
// the screen opens scrolled just far enough, cut on a whole line, and once the
// large name is under the top a 44px small title names the event (UX_12 §2).
// THE RULE: when the question block will not fit between the small title and
// the bar (the food question at 375x667: 588 > 567), the page stays at rest,
// unscrolled, and the title shows only once she scrolls herself. Her scroll is
// a real wheel here, never a scrollTop write: the fit yields to her gesture.
const SMALL_PHONE = { width: 375, height: 667 };
const LONG_NAME = 'Grandma Eleanor’s 90th Birthday Garden Party Weekend'; // 3 lines at 28px on both phones
const TITLE_H = 44;
const FOOD_ASK = {
  id: 'E2E_TEST_bar-food', name: 'Game Night at Lee’s', type: 'Game Night', createdAt: '2026-11-01',
  date: dateIn(20), startTime: '19:00', venue: 'Home', venueKind: 'home', venueConfirmed: true, venueCity: 'Baltimore', venueState: 'MD',
  guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', totalBudget: 400, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Indoors',
  budget: [], vendors: [], guests: [], timeline: [],
};
const GUESTS_ASK = {
  id: 'E2E_TEST_bar-guests', name: 'Game Night at Lee’s', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(30), startTime: '18:00', venue: 'Home', venueKind: 'home', budget: [], vendors: [], guests: [], timeline: [],
};
const DATE_ASK = { id: 'E2E_TEST_bar-date', name: 'Game Night at Lee’s', type: 'Birthday', createdAt: '2026-11-01', budget: [], vendors: [], guests: [], timeline: [] };
const BUDGET_20 = {
  id: 'E2E_TEST_bar-budget20', name: 'Game Night at Lee’s', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(30), startTime: '18:00', guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [],
};

// Until the page has stopped moving (the fit runs as the bar and the sign-in
// row arrive): the scroll position unchanged for 400ms.
const atRest = (page) => page.waitForFunction(() => {
  const sc = document.querySelector('.app');
  const now = performance.now();
  if (window.__restY !== sc.scrollTop) { window.__restY = sc.scrollTop; window.__restAt = now; return false; }
  return now - window.__restAt > 400;
}, null, { timeout: 8000, polling: 100 });

const FIT = (titleH) => {
  const sc = document.querySelector('.app');
  const box = sc.getBoundingClientRect();
  const center = document.querySelector('.hero.elegant .escreen.on > .ecenter');
  const ask = center && center.querySelector('.ask');
  const line = ask && ([...center.children].find((el) => el.contains(ask)) || ask);
  const bars = window.__bars();
  const barTop = window.__barTop(sc);
  const cs = center ? [...center.querySelectorAll('button, a[href], input, select, textarea, [role="button"]')]
    .filter((el) => !bars.some((b) => b.contains(el)) && window.__inPage(el, sc)) : [];
  const low = cs.map((el) => ({ text: (el.textContent || '').trim().slice(0, 40), bottom: Math.round(el.getBoundingClientRect().bottom) }))
    .sort((a, b) => b.bottom - a.bottom)[0] || null;
  const ct = document.querySelector('[data-shell-ctitle]');
  const shown = !!ct && ct.hasAttribute('data-on');
  const ctBottom = shown ? ct.getBoundingClientRect().bottom : box.top;
  // A line the title's edge cuts through: part under it, part showing.
  const straddle = shown ? [...sc.querySelectorAll('[data-keep-ask], [data-tt-head] > *, [data-pp-prog], .escreen.on > .ecenter > *, .hero.elegant button')]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top < ctBottom - 0.5 && r.bottom > ctBottom + 0.5; })
    .map((el) => String(el.className || el.tagName).slice(0, 30)) : [];
  // The large title is gone once its tap target is under the small one, not
  // just its text: a short name's button runs ~12px below the text, and a
  // small title showing over that band would cut through the button (the
  // straddle above). CI on PR #495 stopped in that band: text at 41, button
  // at 53, the small title rightly waiting, and the text-only reading failed.
  const name = [...document.querySelectorAll('.hero.elegant [data-tt-head] .tt-name, .hero.elegant [data-tt-head] .tt-title')]
    .filter((el) => el.getClientRects().length).sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0];
  return {
    barTop, low, scrollTop: sc.scrollTop, shown, ctH: ct ? Math.round(ct.getBoundingClientRect().height) : null, straddle,
    block: low && line ? Math.round(low.bottom - line.getBoundingClientRect().top) : 0, room: Math.round(barTop - box.top),
    nameGone: !!name && name.getBoundingClientRect().bottom <= box.top + titleH + 0.5,   // within half a pixel, as the app reads it
    lineTop: line ? Math.round(line.getBoundingClientRect().top) : null, ctBottom: Math.round(ctBottom),
  };
};

test.describe('a touch screen: long names and the small phone', () => {
  test.use({ isMobile: true, hasTouch: true });
  const QUESTIONS = [['the budget question', BUDGET_ASK], ['a three-answer ask', OPTIONS_ASK], ['the food question', FOOD_ASK],
    ['the guest count', GUESTS_ASK], ['the date', DATE_ASK], ['the budget for twenty', BUDGET_20]];
  for (const [kind, plan] of QUESTIONS) {
    for (const [vp, long] of [[PHONE, true], [SMALL_PHONE, true], [SMALL_PHONE, false]]) for (const withRow of [false, true]) {
      test(`${vp.width}x${vp.height}, ${long ? '3-line name' : 'short name'}: ${kind}${withRow ? ', under the sign-in row,' : ''} opens clear of the bar, or at rest`, async ({ page }) => {
        const ev = long ? { ...plan, name: LONG_NAME } : plan;
        await page.addInitScript(() => { window.__restY = -1; window.__restAt = 0; });
        await boot(page, ev, vp, withRow);
        await atRest(page);
        const m = await page.evaluate(FIT, TITLE_H);
        expect(m.low, 'the question offers an answer').not.toBeNull();
        const tooTall = m.block + 12 + TITLE_H > m.room;
        if (tooTall) {
          // The rule: a block taller than the space leaves the page at rest.
          expect(m.scrollTop, `the block (${m.block}) is taller than the room under the title (${m.room - TITLE_H}): no auto-scroll`).toBe(0);
          expect(m.shown, 'and no small title until she scrolls').toBe(false);
        } else {
          expect(m.low.bottom, `"${m.low.text}" vs the bar's top ${m.barTop} (block ${m.block}, room ${m.room})`).toBeLessThanOrEqual(m.barTop);
        }
        expect(m.straddle, 'the small title never cuts through a line').toEqual([]);

        // A jump before any touch of hers (a link, a focus move, a screen
        // reader, an automation's scroll-into-view): the page stays where the
        // jump put it. The fit is never a fight (WebKit CI, PR #495: the fit
        // pulled Playwright's scroll-into-view back until the click timed out).
        const jumped = await page.evaluate((down) => {
          const app = document.querySelector('.app');
          const center = document.querySelector('.hero.elegant .escreen.on > .ecenter');
          const ctl = [...center.querySelectorAll('button, a[href], input, select, textarea, [role="button"]')].filter((el) => el.getClientRects().length);
          if (down) ctl[ctl.length - 1].scrollIntoView({ block: 'start' });
          else document.querySelector('.hero.elegant [data-tt-head]').scrollIntoView({ block: 'start' });
          return app.scrollTop;
        }, m.scrollTop === 0);
        await atRest(page);
        const k = await page.evaluate(() => document.querySelector('.app').scrollTop);
        expect(k, `the jump put the page at ${jumped}; nothing pulls it back`).toBe(jumped);

        // Her own scroll, a real wheel, to the end: the last answer clears the
        // bar, and with the large name under the top the small title shows.
        for (let i = 0; i < 12; i++) await wheelAt(page, vp.width / 2, vp.height / 3, 0, 150);
        await atRest(page);
        const e = await page.evaluate(FIT, TITLE_H);
        expect(e.low.bottom, `at the page's end, "${e.low.text}" vs the bar's top ${e.barTop}`).toBeLessThanOrEqual(e.barTop);
        expect(e.shown, `the large name is ${e.nameGone ? 'under the top' : 'in view'}: the small title ${e.nameGone ? 'shows' : 'waits'}`).toBe(e.nameGone);
        if (e.shown) expect(e.ctH, 'the small title is 44px').toBe(TITLE_H);

        // Exactly at the edge, set rather than left to where a machine's
        // scroll happens to stop: the large title (text and tap target) 3px
        // still under the small one's foot keeps it waiting; 3px past, it
        // shows. (No straddle check here: her own scroll may stop anywhere, and
        // the line below the name passes under the bar as on any phone; the
        // half-line rule is for where the page itself comes to rest, above.)
        for (const past of [-3, 3]) {
          const want = await page.evaluate(([past, titleH]) => {
            const sc = document.querySelector('.app');
            const end = Math.max(...[...document.querySelectorAll('.hero.elegant [data-tt-head] .tt-name, .hero.elegant [data-tt-head] .tt-title')]
              .filter((el) => el.getClientRects().length).map((el) => el.getBoundingClientRect().bottom));
            const to = sc.scrollTop + Math.round(end - sc.getBoundingClientRect().top - titleH + past);
            sc.scrollTop = to;
            return to;
          }, [past, TITLE_H]);
          await atRest(page);
          const s = await page.evaluate(FIT, TITLE_H);
          // A short page can end before the large title gets past (a 3-line
          // name over a short question): there the title shows only if gone.
          if (s.scrollTop === want) expect(s.shown, `the large title ${past > 0 ? 'past' : 'not yet past'} the small one's foot: it ${past > 0 ? 'shows' : 'waits'}`).toBe(past > 0);
          else expect(s.shown, `the page ends at ${s.scrollTop} (asked ${want}): the large title is ${s.nameGone ? 'gone' : 'in view'}`).toBe(s.nameGone);
        }

        // A jump to the question (scrollIntoView, as a link or a focus move
        // does) lands below the small title, not under it.
        await page.evaluate(() => {
          const center = document.querySelector('.hero.elegant .escreen.on > .ecenter');
          const ask = center.querySelector('.ask');
          ([...center.children].find((el) => el.contains(ask)) || ask).scrollIntoView({ block: 'start' });
        });
        await atRest(page);
        const j = await page.evaluate(FIT, TITLE_H);
        if (j.shown) expect(j.lineTop, `the question's top (${j.lineTop}) vs the small title's foot (${j.ctBottom})`).toBeGreaterThanOrEqual(j.ctBottom);
        else expect(j.nameGone, 'after the jump the name is in view, or the small title shows').toBe(false);
      });
    }
  }
});

// ─── AN INSURANCE ASK NAMES WHO TO ASK (12/29/2026) ─────────────────────────
// With only a caterer she is considering, the board led with "You're clear on
// insurance." and "Every vendor's proof is on file": untrue, with nothing to tap.
test('an insurance ask nobody owes yet still names its vendor, and never says "clear on insurance"', async ({ page }) => {
  await boot(page, OPTIONS_ASK, PHONE);
  const hero = page.locator('.hero').first();
  await expect(hero.locator('h2.ask').first()).toHaveText('Ask Maple Table Catering about insurance.');
  await expect(hero).not.toContainText(/clear on insurance|proof is on file|you.re clear here/i);
  expect(await hero.locator('.decopt').count(), 'its three answers').toBeGreaterThanOrEqual(3);
});
