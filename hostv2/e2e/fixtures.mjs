// ─── A GLOBAL SAFETY NET FOR THE FAKE API HOST (2026-08-06) ────────────────
//
// THE CANONICAL BUILD FOR THIS SUITE IS `npm run e2e:build`, NOT `npm run
// build` (named here 2026-10-19 — see below). It bakes
// REACT_APP_API_BASE_URL=https://e2e-mock.invalid (a real, never-resolving RFC
// 2606 host) so isUnfurlConfigured() reads true and the lodgingCockpit specs
// that depend on it can exercise their real code path (see
// lodgingCockpit.spec.mjs's own header for why).
//
// WHY THAT LINE IS NOW A SCRIPT. This header used to say "the e2e build bakes"
// it, and nothing local did: `npm run build` bakes no REACT_APP_* at all, and
// the only place the fake host was written down was checks.yml's `env:` block.
// Following the webServer comment's "run npm run build first" therefore
// produced a bundle this suite was never written against — 33 specs failed on
// it in Sprint 0 and the failures were read as code defects for an hour. CI now
// calls the same script, so there is one definition of the e2e bundle.
//
// That env var is baked into the WHOLE bundle, not scoped to the lodging
// feature — found live: making it true broke decisionIdentity.spec.mjs and
// boardMatrix.spec.mjs, both asserting "no console errors", because SOME
// OTHER surface also gates on the same API_BASE and fired its own request the
// moment isUnfurlConfigured()-equivalent code saw it was configured. Every
// one of those became a real DNS failure (net::ERR_NAME_NOT_RESOLVED) against
// a host that can never resolve.
//
// Rather than track down and hand-mock every surface that happens to touch
// API_BASE, EVERY test gets a page-level catch-all: any request to the fake
// host is answered with a harmless empty 200 unless a test registers its own,
// more specific route first. Playwright tries routes most-recently-registered
// first, so a spec-specific mock (see mockUnfurl/mockResults in
// lodgingCockpit.spec.mjs) still wins over this fallback.
import { test as base, expect } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// THE SITE-ROOT MANIFEST (WebKit full run, 11/17/2026). index.html links
// /ngw-event-planner/hostv2-manifest.json, which the deploy serves from the
// repo's root public/ (live: 200). The hostv2 preview serves only hostv2's own
// build, so every test page 404'd on it — invisible in Chromium's headless
// shell, which never fetches manifests, and a console error in every WebKit
// spec that asserts none. Served here from the real file. (Since 11/23/2026
// the preview itself serves the site-root files under E2E_BASE — see the
// ngw-preview-site-root plugin in vite.config.js; this route predates it.)
const MANIFEST = readFileSync(new URL('../../public/hostv2-manifest.json', import.meta.url));

// THE OLD GUESTS SHEET, ONE RELEASE MORE (G2c-2c, 11/28/2026). The kit is the
// default Guests door; a spec written against the old sheet declares
// `test.use({ guestsOld: true })` and every page load it makes carries
// ?guests=old, the door hosts keep for one release. When the old sheet retires,
// those specs go with it (their features are covered by the kit's own specs).
export const withGuestsOld = (url) => {
  const s = String(url == null ? '' : url);
  const [path, hash] = s.split('#');
  if (/[?&]guests=/.test(path)) return s;
  const joined = path + (path.includes('?') ? '&' : '?') + 'guests=old';
  return hash != null ? joined + '#' + hash : joined;
};
// THE OLD SHELL AND THE OLD SHEETS, ONE RELEASE MORE (owner, 12/1/2026). The
// new shell and the part pages are the default; a spec written against the
// views they replaced declares `test.use({ shellOld: true, partsOld: true })`
// and every page load it makes carries ?shell=old&parts=old, unless that load
// names its own shell= or parts= (a test of the new views says ?shell=new or
// ?parts=new and keeps it). A page a spec makes itself (browser.newContext,
// or a spec that does not use this fixture) wraps its address in
// withOldViews. When the fallback retires, those pins go with it.
const withParam = (url, key, value) => {
  const s = String(url == null ? '' : url);
  if (/^(about|data|blob|mailto|javascript):/i.test(s)) return s;
  const [path, hash] = s.split('#');
  if (new RegExp('[?&]' + key + '=').test(path)) return s;
  const joined = path + (path.includes('?') ? '&' : '?') + key + '=' + value;
  return hash != null ? joined + '#' + hash : joined;
};
export const withShellOld = (url) => withParam(url, 'shell', 'old');
export const withPartsOld = (url) => withParam(url, 'parts', 'old');
export const withOldViews = (url) => withPartsOld(withShellOld(url));
export const test = base.extend({
  guestsOld: [false, { option: true }],
  shellOld: [false, { option: true }],
  partsOld: [false, { option: true }],
  page: async ({ page, guestsOld, shellOld, partsOld }, use) => {
    hear(page);
    if (guestsOld || shellOld || partsOld) {
      const go = page.goto.bind(page);
      page.goto = (url, opts) => {
        let u = url;
        if (guestsOld) u = withGuestsOld(u);
        if (shellOld) u = withShellOld(u);
        if (partsOld) u = withPartsOld(u);
        return go(u, opts);
      };
    }
    await page.route('https://e2e-mock.invalid/**',
      (route) => route.fulfill({ status: 200, json: { ok: true } }));
    await page.route('**/ngw-event-planner/hostv2-manifest.json',
      (route) => route.fulfill({ status: 200, contentType: 'application/manifest+json', body: MANIFEST }));
    await use(page);
  },
});

export { expect };

// THE SPLASH, ALREADY SEEN (owner 12/26/2026: once a browser session). The one seed for a spec that is not about the splash: the
// app's own mark (src/splashDue.js SPLASH_SHOWN_KEY; theSplashLifts measures that key). The older ngw-v2-splash-seen is read by nothing.
export const seedSplashSeen = (page) => page.addInitScript(() => { try { sessionStorage.setItem('ngw-splash-shown', '1'); } catch { /* no storage */ } });

// ─── ONE PLACE FOR WHAT ONLY CHROMIUM CAN DO, AND FOR THE WEBKIT DIFFERENCES THAT ARE NOT THE APP (12/20/2026) ───
// The 16-shard WebKit run (workflow webkit-full.yml) failed ~250 cells in 50 specs for the harness, not the product:
// Chromium-only APIs (CDP), a wheel that mobile WebKit lacks, a console warning WebKit logs at `error`. Each is answered
// ONCE here; a spec calls the helper and never reaches for the API itself (test/chromiumOnlyRatchet.test.mjs holds it).

/** Skip on every engine but Chromium, with the reason on the report. For a spec that TRULY needs a Chromium-only API
 *  (CDP safe-area override, a real touch scroll gesture, touch-action arbitration). Never to hide a product failure: a
 *  touch the page reads as pointer events goes through finger() below and runs everywhere.
 *  File or describe level:  chromiumOnly(test, 'why')
 *  Inside a test body:      chromiumOnly(test, 'why', browserName)                                                       */
export const chromiumOnly = (t, reason, browserName) => {
  if (!reason) throw new Error('chromiumOnly needs the reason it is Chromium-only');
  if (browserName === undefined) t.skip(({ browserName: b }) => b !== 'chromium', reason);
  else t.skip(browserName !== 'chromium', reason);
};

/** The one console message WebKit logs at `error` that is not one: index.html's viewport carries Chrome's
 *  interactive-widget key (it is the only reason the creation sheet resizes with the keyboard, see index.html), and
 *  WebKit says it does not recognize it. Exactly that message; any other console error still counts. */
export const isHarmlessConsole = (text) => /^Viewport argument key "interactive-widget" not recognized and ignored\.?$/i.test(String(text).trim());

/** page.on('console') that pushes the real errors (not the one above) into `errors`, prefixed. */
export const collectConsoleErrors = (page, errors, prefix = 'console: ') =>
  page.on('console', (m) => { if (m.type() === 'error' && !isHarmlessConsole(m.text())) errors.push(prefix + m.text()); });

/** A wheel at (x, y). Chromium and desktop WebKit send a real wheel event. Mobile WebKit has no mouse.wheel
 *  (Playwright: "Mouse wheel is not supported in mobile WebKit"), so the scroller under the point is scrolled the same
 *  distance instead: the page scrolls and fires its scroll events either way. */
export const wheelAt = async (page, x, y, dx, dy) => {
  await page.mouse.move(x, y);
  try { await page.mouse.wheel(dx, dy); return; } catch (e) { if (!/not supported in mobile WebKit/.test(String(e && e.message))) throw e; }
  // No wheel event exists here, and the app reads `wheel` on its scroller as "her own scroll" (userScrollAt, HostShellV2.jsx):
  // send the event, then scroll.
  await page.evaluate(([px, py, ddx, ddy]) => {
    const el = document.elementFromPoint(px, py);
    if (el) el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, composed: true, clientX: px, clientY: py, deltaX: ddx, deltaY: ddy }));
  }, [x, y, dx, dy]);
  await scrollUnder(page, x, y, dx, dy);
};
const scrollUnder = (page, x, y, dx, dy) =>
  page.evaluate(([px, py, ddx, ddy]) => {
    let el = document.elementFromPoint(px, py);
    for (; el && el !== document.documentElement; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if ((ddy && /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight) || (ddx && /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth)) { el.scrollBy(ddx, ddy); return; }
    }
    window.scrollBy(ddx, ddy);
  }, [x, y, dx, dy]);

/** A touch scroll of `dy` px (positive = the page moves down) at (x, y), as a thumb sends it. Chromium: the browser's own
 *  touch scroll gesture (CDP). Other engines have none: the scroller under the point is scrolled the same distance. */
export async function touchScroll(page, x, y, dy) {
  if (page.context().browser().browserType().name() !== 'chromium') return scrollUnder(page, x, y, 0, dy);
  const cdp = await page.context().newCDPSession(page);
  const scrolled = () => page.evaluate(() => [...document.querySelectorAll('*')].reduce((n, e) => n + e.scrollTop, 0));
  const before = await scrolled();
  await cdp.send('Input.synthesizeScrollGesture', { x, y, yDistance: -dy, gestureSourceType: 'touch', speed: 3000 });
  await cdp.detach();
  // This Chromium build (headless, chromium-1255) accepts that gesture and scrolls nothing, on any page (measured 12/24/2026,
  // PT-packet). A gesture that moved nothing is not a swipe the page failed: send the same swipe as a real finger.
  if (await scrolled() === before) await fingerSwipe(page, x, y, dy);
}

/** A swipe of `dy` px (positive = the page moves down) as a finger drags it: touchStart, small touchMove steps, touchEnd.
 *  The drag is centered on (x, y) and covers at most half the viewport's height, so it never starts or ends on the screen's edge
 *  (measured 12/24/2026: a drag that ends on the top edge scrolls nothing). The caller repeats it until the page stops moving. */
const SWIPE_STEP_PX = 40; // measured 12/24/2026: a drag in steps this size scrolls; one in steps of ~70px did not (iPad landscape)
async function fingerSwipe(page, x, y, dy) {
  const travel = Math.min(dy, page.viewportSize().height / 2), from = y + travel / 2;
  const steps = Math.ceil(travel / SWIPE_STEP_PX), step = travel / steps;
  const f = await finger(page);
  await f.down(x, from);
  for (let i = 1; i <= steps; i++) await f.move(x, from - step * i);
  await f.up(); await f.detach();
}

/** A finger on the screen, in every engine. down/move/up take page coordinates.
 *  Chromium: real touch input through CDP (touch-action and the browser's own scrolling are in play, as on a phone).
 *  Other engines have no CDP: the same finger is sent as pointer events of pointerType "touch" to the element the finger
 *  went down on (a touch pointer is captured by it), which is what the page's pointer handlers read. That checks the
 *  page's gesture logic there; touch-action arbitration is Chromium's (a spec that is about THAT is chromiumOnly).
 *  `emulateTouch` also switches on Chromium's touch emulation, for a spec whose context has no hasTouch. */
export async function finger(page, { emulateTouch = false } = {}) {
  const engine = page.context().browser().browserType().name();
  if (engine === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    if (emulateTouch) {
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
      // Touch changes the layout (the desktop frame goes full bleed) a frame or two later: a box read before that is stale.
      await page.waitForFunction(() => matchMedia('(pointer: coarse)').matches);
      await layoutSettled(page);
    }
    const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    return {
      down: (x, y) => send('touchStart', [{ x, y, id: 1 }]),
      move: (x, y) => send('touchMove', [{ x, y, id: 1 }]),
      up: () => send('touchEnd', []),
      detach: () => cdp.detach(),
    };
  }
  let at = [0, 0];
  const fire = (type, x, y) => {
    at = [x, y];
    return page.evaluate(([t, px, py]) => {
      if (t === 'pointerdown') window.__fingerTarget = document.elementFromPoint(px, py);
      const el = window.__fingerTarget; if (!el) return;
      el.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, composed: true,
        clientX: px, clientY: py, button: t === 'pointermove' ? -1 : 0, buttons: t === 'pointerup' ? 0 : 1, width: 1, height: 1, pressure: t === 'pointerup' ? 0 : 0.5 }));
      if (t === 'pointerup') window.__fingerTarget = null;
    }, [type, x, y]);
  };
  return {
    down: (x, y) => fire('pointerdown', x, y),
    move: (x, y) => fire('pointermove', x, y),
    up: () => fire('pointerup', at[0], at[1]),
    detach: async () => {},
  };
}

/** Scratch files a spec writes (screenshots, a plan cache): the OS temp dir, never a path of one person's machine. */
export const scratchDir = (...parts) => {
  const dir = join(tmpdir(), 'ngw-e2e', ...parts);
  mkdirSync(dir, { recursive: true });
  return dir;
};

// ── AN ASYNC CHECK IN THE PAGE, WAITED ON FOR REAL (12/4/2026) ─────────────
// page.waitForFunction does NOT await a predicate that returns a Promise: the
// Promise itself is truthy, so `waitForFunction(async () => false)` resolves at
// once (measured on Playwright 1.61.1: 27 ms). Anything that needs `await` in
// the page (service-worker registrations, Cache Storage) waits through this
// instead: each poll runs the check to completion and reads its answer.
export const untilInPage = (page, fn, timeout) =>
  expect.poll(() => page.evaluate(fn).then((v) => !!v, () => false), { timeout, intervals: [100, 250, 500] }).toBe(true);

// ─── OPEN "WHAT'S COUNTED" THE WAY A HOST DOES (WebKit full run, 11/17/2026) ──
// Readiness pills, "Worth finding out", the unheld-clause block and the plan
// parts live in the #whats-counted slide-down, closed and `inert` until its
// caret is tapped. Chromium's innerText (and a programmatic .click()) reached
// them anyway, so specs read and clicked controls a host could not see; WebKit
// gives them no text, and 17 specs failed there. This taps the visible caret
// when the panel is closed and waits for it to reach its content height — the
// INNER wrapper's, since the panel's own scrollHeight tracks its growing
// height mid-transition. Safe to call twice; call it again after a reload.
export const openWhatsCounted = async (page) => {
  const panel = page.locator('#whats-counted');
  if (!(await panel.count())) return;
  if ((await panel.getAttribute('inert')) !== null) {
    // Beside the sidebar the "Your plan" header is a plain entry (12/17/2026): it goes to Your plan, whose progress line is the door.
    if (!(await page.locator('[aria-controls="whats-counted"]:visible').count())) {
      const side = page.locator('[data-side-prog]:visible');
      if (await side.count()) { await side.first().click(); await page.waitForTimeout(500); }
    }
    await page.locator('[aria-controls="whats-counted"]:visible').first().click();
  }
  await page.waitForFunction(() => {
    const p = document.getElementById('whats-counted');
    const inner = p && p.querySelector('.slidepanel-inner');
    const h = p ? p.getBoundingClientRect().height : 0;
    return !!inner && !p.hasAttribute('inert') && h > 0 && h >= inner.scrollHeight - 1;
  });
};

// ─── THE RAIL IS UP FROM 1024, NOT 1280 (2026-09-02, skip census) ───────────
//
// Nine e2e guards read `viewport.width < 1280` and explained themselves as
// "uses the rail" / "rail is only up at desktop widths". That last one was a
// flat contradiction of the app: `isWideBp` in lib/viewport.js counts
// tablet-land as wide, tablet-land starts at 1024, and styles.css:4915 already
// says in as many words that data-rail is "1" from 1024 and NOT from 1280.
// A unit test asserts the same thing. Only the e2e guards never got the memo.
//
// Measured against the built bundle: 18 rail rows at 1024x768, 1279x800,
// 1280x800 and 1440x900 alike.
//
// Cost: ten tests skipped on two projects each — twenty executions per matrix
// run — on a geometry where the surface they test demonstrably exists. A skip
// reads as a pass in a summary line, so this was twenty silent passes.
//
// Kept as ONE constant so the next breakpoint move has one place to land, and
// railBoundaryMatchesApp.test.js fails if it ever drifts from viewport.js.
export const RAIL_MIN_WIDTH = 1024;

// ─── EVENT FIXTURE DATES ARE LOCAL CALENDAR DAYS, NEVER toISOString ─────────
//
// MEASURED 2026-09-26. `theClosingWindowLeads.spec.mjs` failed in the nightly
// full run and passed on a re-run seven hours later with no code change. It
// built its event date with `toISOString().slice(0, 10)`, which is UTC, while
// the board's day arithmetic (`dates.getToday`, `setHours(0,0,0,0)`) is LOCAL.
// Whenever the two calendars disagree — 8pm to midnight Eastern, and most of
// the day across the eastern hemisphere — three-days-out became four and the
// rows the spec ranks never both appeared.
//
// CI runs in UTC, where they never disagree, so CI could not reproduce it.
//
// 15 sites across 12 specs carried the same idiom. They all come here, so the
// rule has ONE home rather than a per-file idiom: the CRA side already learned
// this lesson three times module by module (dateChips, dayAlerts,
// experienceContext), and each fix stayed local to its module.
//
// For a spec whose date is computed INSIDE `addInitScript` (browser context, no
// imports), call this in Node and pass the string through as an argument —
// never re-derive it in the page.
//
// TODAY IS ONE VALUE FOR THE WHOLE SUITE, AND IT CAN BE PINNED (12/7/2026).
// Main went red on 12/7/2026 with no code change: the layout specs read the REAL
// clock, and the date decides which lines the plan shows (a "One decision is
// late." line appears 20 days out on Dec 7 and not on Dec 28, which moves the
// small title in or out at load). So the day is a single input:
//   NGW_E2E_TODAY=YYYY-MM-DD   makes dateIn() count from that day (opt-in; unset,
//                              the real clock is used and nothing changes), so a
//                              run can be repeated on any day without waiting
//                              for the calendar;
//   pinToday(page, iso)        is the ONLY way a spec pins the browser's clock,
//                              for a spec whose premise needs one known day.
// `from` (a YYYY-MM-DD) counts from that day instead, for a spec that pins.
export const E2E_TODAY = process.env.NGW_E2E_TODAY || null;
/** A LOCAL calendar date `days` from today (E2E_TODAY when set), as YYYY-MM-DD. */
export const dateIn = (days = 0, from = E2E_TODAY) => {
  const d = from ? new Date(from + 'T12:00:00') : new Date();
  d.setDate(d.getDate() + Number(days || 0));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ─── A DATE WITH NO PRICE PREMIUM, FOR A SPEC THAT ASSERTS PRICES (12/2/2026) ─
// The estimate adds a planning premium on certain dates (lib/estimatorFactors:
// Christmas week, New Year's, Valentine's, the holiday weekends), and with it
// the tiers move. A plan dated dateIn(n) walks into one as the calendar turns:
// main went red on 12/1 (theBudgetQuestionWearsT2, #388) and again on 12/2
// (eachPartHasItsPage's money ask) with no code change.
//
// NOT IMPORTED: CI's Node loads src/lib as CommonJS (as the specs reading
// heroAsk.js as text note), so this file cannot import getDatePremium. It keeps
// a deliberately wide rule instead: a Tuesday, Wednesday or Thursday outside
// every holiday window, with days to spare. test/aPricedFixtureStaysOffThePremium
// (vitest, which can load the product) checks it against getDatePremium for
// every day of several years, so a new premium in the product fails CI there.
const QUIET_DOW = new Set([2, 3, 4]);
const AWAY = [ // [month (0-11), first day, last day], inclusive, wider than each window
  [0, 1, 3], [1, 12, 16], [4, 22, 31], [5, 1, 1], [6, 1, 7], [7, 29, 31], [8, 1, 9], [10, 20, 30], [11, 1, 1], [11, 19, 31],
];
const premiumFree = (d) => QUIET_DOW.has(d.getDay()) && !AWAY.some(([m, a, b]) => d.getMonth() === m && d.getDate() >= a && d.getDate() <= b);
/** A LOCAL calendar date at least `days` from today with no price premium, as YYYY-MM-DD. */
export const quietDateIn = (days = 0, now = new Date()) => {
  const d = new Date(now);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + Number(days || 0));
  for (let i = 0; i < 60 && !premiumFree(d); i++) d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** True where the section rail is rendered and can be used as the door.
 *  From 1024 in either orientation: the 13" iPad held upright (1024x1366,
 *  tablet-tall) has the rail again (owner ruling 8, 11/23/2026; 11/22 had
 *  given it the bar). The 768–1023 portrait tablets are below 1024 anyway. */
export const hasRail = (viewport) => !!viewport && viewport.width >= RAIL_MIN_WIDTH;


// ─── THE BOOT BEAT WAS A SLEEP IN FRONT OF A BROKEN STATE-WAIT (2026-08-15) ──
//
// Five specs opened with this, character for character:
//
//     await page.goto('?elegant=1');
//     await page.waitForTimeout(1600);                                  // guess
//     await page.locator('.splash').waitFor({ state: 'detached', … });  // real
//     await page.waitForTimeout(300);                                   // guess
//
// The state-wait in the middle looks like the load-bearing line and is not.
// `waitFor({ state:'detached' })` resolves IMMEDIATELY when the element has
// never mounted — and right after `goto` the splash usually has not mounted
// yet. So on a fast machine it returned at once, the boot was governed by the
// two sleeps, and on a slow one it did the opposite. That is the race the 1600
// was padding, and padding a race is how you get a suite whose two runs at the
// same SHA produce disjoint failure sets (see the `retries: 1` note in
// playwright.config.mjs — this is the "actual flake source" it names).
//
// `waitForFunction` cannot resolve early, because it asserts the END state
// rather than a transition: the splash is gone AND the app has real content.
// Both halves are needed — "splash gone" alone is true one frame before the
// app paints, which is the same early-return in a new costume.
//
// Typically settles in ~300ms against a fixed 1900ms, and it is DETERMINISTIC:
// a slow machine waits longer instead of failing, a fast one stops waiting.
//
// AND WHEN IT DOES NOT START, IT SAYS WHY (12/4/2026). Two screens have no
// `.app` under them: the crash screen (ErrorBoundary.jsx) and the load
// failure (main.jsx, a code chunk that never arrived). Both carry
// data-app-failed. On either, settled() stops at once and names the screen,
// with the page errors and failed requests the page fixture heard; a plain
// timeout reports what was on screen. Before this, both waited out 20s and
// said "Timeout 20000ms exceeded" — which is all fiftyHostsHeroClears host 40
// left behind in matrix 6 (settledSaysWhyTheAppDidNotStart.spec.mjs).
const heard = new WeakMap();
const hear = (page) => {
  const log = [];
  const add = (line) => { log.push(line); if (log.length > 12) log.shift(); };
  page.on('pageerror', (e) => add('pageerror: ' + String((e && e.message) || e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') add('console.error: ' + m.text().slice(0, 200)); });
  page.on('requestfailed', (r) => add('requestfailed: ' + r.url() + ' ' + ((r.failure() && r.failure().errorText) || '')));
  heard.set(page, log);
};
const whatItSaw = async (page) => {
  const seen = await page.evaluate(() => {
    const sp = document.querySelector('.splash');
    const app = document.querySelector('.app');
    return {
      url: location.href,
      ready: document.readyState,
      splash: sp ? sp.className + ' opacity=' + getComputedStyle(sp).opacity : null,
      appText: app ? (app.innerText || '').trim().length : null,
      page: (document.body.innerText || '').trim().slice(0, 300),
      worker: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
    };
  }).catch((x) => ({ evaluateFailed: String(x).slice(0, 200) }));
  const log = heard.get(page) || ['(this page was not made by the fixture; nothing heard)'];
  return 'settled() saw: ' + JSON.stringify(seen) + '\nit heard:\n  ' + (log.length ? log.join('\n  ') : '(nothing)');
};
/** Pin the browser's clock to `iso` (YYYY-MM-DD, 9am local). Timers still run. */
export const pinToday = (page, iso) => page.clock.setFixedTime(new Date(iso + 'T09:00:00'));

// ONE SUB-PIXEL TOLERANCE (12/22/2026). A 44px tap target lays out as 43.999996 on some cells; a size floor compares
// against `floor - SUBPIXEL`, so rounding of a box that is 44px by design is not a failure and a 43px one still is.
export const SUBPIXEL = 0.01;

// A HIT AREA READ WHERE THE THUMB IS (12/22/2026). The control is scrolled to the middle and the layout is let to
// stop moving before it is measured: probed at once, a tile 1px under the .app clip answered for what sat over it
// (.stagewrap) and a reflow ~250ms later brought it into view. True when 24px under its centre (11px either side) belong to it.
export const hitAreaTall = async (page, sel) => {
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);
  await layoutSettled(page);
  return page.evaluate(([s]) => {
    const el = document.querySelector(s); const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
    return [-11, 0, 11].every((d) => { const t = document.elementFromPoint(cx, cy + d); return t === el || el.contains(t); });
  }, [sel]);
};

// WHAT A THUMB WOULD TOUCH: ONE `covered` FOR EVERY SPEC (12/24/2026). It was copied into theShellAtIpadAndDesktopWidths,
// theDesktopNextStep and yourPlanIsMasterAndDetail (rule 2: one source). Returns the names of the buttons and links under `scope`
// whose centre hits something else (an overlay, another surface). A control with no box, or not wholly in the window, is skipped,
// as before.
//   { reach: true } is for a scope that scrolls (the sidebar, owner 12/24/2026: on an iPad held sideways, 1180x820, Search,
//   Feeling stuck? and Settings are pinned, and the host scrolls the sidebar to reach Calendar and Calls). Then:
//   1. a door the sidebar must always show (SIDEBAR_DOORS: Search and the foot group) or a control it pins (itself or an ancestor under `scope` is position:sticky) must be wholly in the window and hit
//      itself AT REST, before anything scrolls;
//   2. every other control is scrolled into view by its scroll containers (scrollIntoView honors their scroll-padding, which
//      is what keeps a reached key clear of the pinned pair) and is then hit-tested; a control that cannot be brought wholly into the
//      window, that only a script can reach (a scroller that is overflow hidden), or that a pinned door (or anything else) covers
//      once scrolled to, is reported by name;
//   3. scroll positions are put back, so a screenshot after the call shows the screen at rest.
// Under { reach: true } inputs, textareas and selects count too, and a [hidden] ancestor does not excuse a control. Nothing is skipped for being off-screen under { reach: true }: that is the strength a scroll-aware check must keep.
// The doors the sidebar must always show (owner 12/24/2026): Search, and the foot group (Feeling stuck?, Settings). Whether the rail pins
// them (sticky) or lays them out in view, under { reach: true } they must be whole and hit-able AT REST; losing the pin fails, not passes.
export const SIDEBAR_DOORS = '.srail-find, .srail-g:last-child';
export const covered = (page, scope, { reach = false } = {}) => page.locator(scope).first().evaluate((root, [reachScrolled, doorSel]) => {
  const name = (el) => (el.getAttribute('aria-label') || el.textContent || el.className).toString().trim().slice(0, 30);
  const controls = [...root.querySelectorAll(reachScrolled ? 'button, a[href], input, textarea, select' : 'button, a[href]')];
  const hitAt = (el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); };
  const hitsSelf = (el) => { const hit = hitAt(el); return !!(hit && (el === hit || el.contains(hit))); };
  const by = (el) => { const h = hitAt(el); return h ? ' by ' + h.tagName.toLowerCase() + (h.className && h.className.toString ? '.' + h.className.toString().trim().split(/\s+/).slice(0, 2).join('.') : '') : ' by nothing'; };
  const whole = (r) => r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
  if (!reachScrolled) return controls.filter((el) => el.getClientRects().length && whole(el.getBoundingClientRect())).filter((el) => !hitsSelf(el)).map(name);
  const seen = controls.filter((el) => el.getClientRects().length && el.getBoundingClientRect().width > 0);
  const pinned = (el) => { if (el.closest(doorSel)) return true; for (let n = el; n && n !== root.parentElement; n = n.parentElement) if (getComputedStyle(n).position === 'sticky') return true; return false; };
  const scrollers = []; for (let n = root; n; n = n.parentElement) scrollers.push(n); root.querySelectorAll('*').forEach((n) => scrollers.push(n));
  const home = scrollers.filter((n) => n.scrollTop || n.scrollLeft).map((n) => [n, n.scrollTop, n.scrollLeft]);
  const out = [];
  scrollers.forEach((n) => { n.scrollTop = 0; n.scrollLeft = 0; });   // AT REST means the sidebar's own start: a spec that clicked a door may have left the rail scrolled
  const pins = seen.filter(pinned);
  pins.forEach((el) => { if (!whole(el.getBoundingClientRect()) || !hitsSelf(el)) out.push(name(el) + ' (pinned, not whole at rest, hit' + by(el) + ')'); });
  seen.filter((el) => !pins.includes(el)).forEach((el) => {
    const before = scrollers.map((n) => n.scrollTop);
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    // a script can scroll an overflow:hidden box; a hand cannot. A scroller that had to move must be one a hand can move.
    const byHand = (n) => n === document.documentElement || n === document.body || /^(auto|scroll|overlay)$/.test(getComputedStyle(n).overflowY);
    const stuck = scrollers.find((n, i) => n.scrollTop !== before[i] && !byHand(n));
    if (stuck) out.push(name(el) + ' (only a script can scroll to it: its scroller is overflow-y:' + getComputedStyle(stuck).overflowY + ')');
    else if (!whole(el.getBoundingClientRect())) out.push(name(el) + ' (cannot be scrolled whole into the window)');
    else if (!hitsSelf(el)) out.push(name(el) + ' (covered once scrolled to' + by(el) + ')');
  });
  scrollers.forEach((n) => { n.scrollTop = 0; n.scrollLeft = 0; });
  home.forEach(([n, t, l]) => { n.scrollTop = t; n.scrollLeft = l; });
  return out;
}, [reach, SIDEBAR_DOORS]);

// AN EVENT WHOSE ALLERGIES ARE ANSWERED (12/22/2026). Diets never settle allergies (owner decision), so the Calls
// decision board leads with the allergy ask until the event says `allergiesNoted`; a spec that walks the board to a
// different call seeds this answer first, or that call sits under "Also open". Merged into the event's stored patch,
// the layer a real answer lands in, so it composes with any other patch the spec writes.
// seedAllergiesAnswered also sets dietaryNoted: the allergy answer carries the diet answer with it.
export const allergiesAnswered = { dietaryNoted: true, allergiesNoted: true };
export const seedAllergiesAnswered = (page, eventId) => page.addInitScript(([id, answered]) => {
  const k = `ngw-hostv2-patch-${id}`;
  let had = {};
  try { had = JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (_) { had = {}; }
  localStorage.setItem(k, JSON.stringify({ ...had, ...answered }));
}, [eventId, allergiesAnswered]);

// AT REST, NOT MID-TRANSITION (12/7/2026). A layout spec measures boxes and what
// sits under what, and the small-title bar fades in over .18s: mid-fade it is not
// opaque, so the large title scrolled under it counted as under the Search button
// (opacity .999 on main). Finished means: no running CSS transition anywhere (an
// infinite animation, a spinner, is not a transition and is not waited on) and the
// small-title bar, when it is on, at opacity 1.
//
// NOT INSIDE settled(): settled() is the "app started" gate for every spec, and
// motionContinuity reads a sheet's rise animation (260ms) right after it. Waiting
// there let the animation finish and get removed (measured 12/7/2026: the test
// passes without the wait, fails with it). A layout spec calls this itself, after
// settled(), at the moment it measures.
export const atRest = (page) =>
  page.waitForFunction(() => {
    if (document.getAnimations().some((a) => a instanceof CSSTransition && a.playState === 'running')) return false;
    const bar = document.querySelector('[data-shell-ctitle][data-on]');
    return !bar || getComputedStyle(bar).opacity === '1';
  }, null, { timeout: 5_000 });
export const settled = async (page) => {
  let got;
  try {
    got = await settledOnce(page);
  } catch (e) {
    e.message += '\n' + await whatItSaw(page);
    throw e;
  }
  const v = await got.jsonValue();
  if (v === true) return;
  const screen = v.kind === 'load' ? 'load-failure screen (main.jsx)' : 'crash screen (ErrorBoundary.jsx)';
  throw new Error(`settled(): the app did not start; it shows its ${screen}: "${v.text}"\n${await whatItSaw(page)}`);
};
const settledOnce = (page) =>
  page.waitForFunction(() => {
    const failed = document.querySelector('[data-app-failed]');
    if (failed) return { kind: failed.getAttribute('data-app-failed'), text: (failed.innerText || '').trim().slice(0, 200) };
    const sp = document.querySelector('.splash');
    if (sp) {
      // A leaving splash is transparent but still swallows taps until it
      // unmounts, ~220ms later (styles.css, .splash-leaving, a ruled choice):
      // a hit test in that window lands on the splash, not the app.
      if (sp.classList.contains('splash-leaving')) return false;
      const cs = getComputedStyle(sp);
      if (cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01) return false;
    }
    const app = document.querySelector('.app');
    return !!app && (app.innerText || '').trim().length > 120;
  }, null, { timeout: 20_000 });

// ─── AND A SHEET OPENING IS NOT THE APP BOOTING ─────────────────────────────
//
// `settled` above answers "has the app finished starting" — splash gone, shell
// populated. It says nothing about a SHEET, so every spec that taps one open
// guarded it with a guess: `waitForTimeout(1600)` appears across this
// directory more than any other line. Measured 2026-09-28: 192 fixed sleeps,
// 3.6 minutes of dead wall-clock per pass, and — per playwright.config.mjs —
// "the actual flake source". One of them produced the single flaky test in
// matrix14.
//
// A sheet is open when it EXISTS, has finished animating in, and has content.
// All three matter: the element mounts before the transition runs, and an
// assertion against a sheet at opacity 0.4 mid-slide reads a box that is
// still moving — which is how a geometry spec goes flaky without ever being
// wrong about the product.
// THE GUESTS KIT IS A LAYER, NOT A .sheet (G2c-2c, the kit is the default
// Guests door): it counts as the open section here, and closeKitLayer below
// takes it down before a helper walks to the next door. A part page (the
// default since 12/1/2026; ?parts=old keeps the sheets) is the same kind of
// layer and counts the same way.
export const sheetSettled = (page, timeout = 15_000) =>
  page.waitForFunction(() => {
    const sh = document.querySelector('.sheet') || document.querySelector('[data-guests-kit]') || document.querySelector('[data-parts-kit]');
    if (!sh) return false;
    const cs = getComputedStyle(sh);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (parseFloat(cs.opacity) < 0.99) return false;        // still sliding in
    // The fade ends before the travel does (12/4/2026: at opacity 0.99 the
    // rise still had ~20% of its run left; aTurnSettlesBeforeItIsMeasured), so
    // the sheet's own finite animations must have finished too.
    if (sh.getAnimations().some((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime))) return false;
    return (sh.innerText || '').trim().length > 40;          // and it has content
  }, null, { timeout });

// ─── A TURN IS DONE WHEN THE PAGE HOLDS STILL (12/4/2026) ───────────────────
//
// `setViewportSize` then a fixed sleep then a measurement: on #473's CI,
// theRunningTotalCoversNoAction read the total's bar at 768.8 and then 773.8
// against a 768 screen after its 500ms sleep. The bar was not misplaced; it
// was still moving. At 768 wide a sheet is a centered panel (`panelrise`); at
// 1024 it is a bottom sheet (`sheetrise`). Turning the screen swaps the
// animation's name, so the browser runs the entrance again, from 320px down,
// for ~450ms (watched frame by frame 12/4/2026: 773.8 at 439ms, 768.8 at
// 497ms, 767 from 556ms). The sleep read whichever frame the machine reached.
//
// turnTo() resizes, then waits on layoutSettled(), which holds until the page
// is actually still: no finite animation or transition is running (an
// infinite one, a spinner, never ends and is not waited on), and the boxes
// of the app, its stage and any open sheet or dialog are unchanged across two
// frames. If that never happens within `timeout` it throws: a page that will
// not settle is a finding, not a pass.
export const layoutSettled = (page, { timeout = 6_000 } = {}) =>
  page.evaluate(async (timeout) => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    const boxes = () => [...document.querySelectorAll('.app, .stagewrap, .sheet, [role="dialog"], [data-parts-kit], [data-guests-kit]')]
      .map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10)).join(','); })
      .join('|');
    const moving = () => document.getAnimations()
      .filter((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime))
      .map((a) => a.animationName || a.transitionProperty || 'animation');
    const end = performance.now() + timeout;
    await frame(); await frame();   // the resize reaches React and is painted
    let last = boxes(), still = 0, why = [];
    while (performance.now() < end) {
      await frame();
      const now = boxes(); why = moving();
      still = !why.length && now === last ? still + 1 : 0;
      if (still >= 2) return;
      last = now;
    }
    throw new Error(`layout did not settle in ${timeout}ms; still running: ${why.join(', ') || '(boxes still changing)'}`);
  }, timeout);

export const turnTo = async (page, size, opts) => {
  await page.setViewportSize(size);
  await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [size.width, size.height]);
  await layoutSettled(page, opts);
};

// THE OPEN PART'S SURFACE (flip triage, 12/2/2026): a part page or the guests
// kit under the new default, the .sheet under ?parts=old (and every section
// that is still a sheet, e.g. Your plans). A part page with a card open over it
// is data-under and inert, so the card is the surface. partTitle is that
// surface's title: #sheet-title on a sheet, the page's h1 on a part page.
export const partSurface = (page) =>
  page.locator('.sheet, [data-parts-kit]:not([data-under]), [data-guests-kit]').last();
export const partTitle = (page) =>
  page.locator('.sheet #sheet-title, [data-parts-kit]:not([data-under]) h1.lt, [data-guests-kit] h1.lt').last();

// DESIGN THIS PAGE IS ONE TAP DOWN FROM YOUR INVITE (audit F-24, 12/3/2026):
// `?open=invite` on the default path lands on the Guests kit's Your invite, by
// its name; its "Design" row opens Design your invite, as she would.
export const openInviteDesign = async (page, timeout = 10_000) => {
  await expect(partTitle(page)).toHaveText('Your invite', { timeout });
  await page.locator('[data-guests-kit="invite"] [data-open-design]').click({ timeout });
  await expect(partTitle(page)).toHaveText('Design your invite', { timeout });
};

// A STEP ON AN OPEN PART PAGE'S PATH (flip triage, 12/2/2026). Below 1440 the
// path is folded to one "Start to finish" row; a spec that taps a step unfolds
// it first, as she would. From 1440 (or on the checklist) it stands open.
export const partStep = async (page, part, key) => {
  const kit = page.locator(`[data-parts-kit="${part}"]:not([data-under])`);
  const fold = kit.locator('[data-path-fold] button');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  const step = kit.locator(`[data-path] [data-step="${key}"]`);
  await step.waitFor({ state: 'visible', timeout: 10_000 });
  return step;
};

// A STORE PICKED, AND EVERY GROUP OPEN (12/4/2026). Picking a store in the
// Prices sheet closes it and re-prices the list. Clicking every group header in
// one blind pass at that moment raced the re-render under a loaded run: a
// header clicked before the list settled was toggled shut again (or toggled an
// already open group), and the priced rows were never on the page (the
// full-matrix failures in whatItActuallyPriced and aStoreWithNoBar). So: wait
// until the list's price line names the store, then open only the groups still
// shut, one at a time, and prove none is left shut.
export const storePicked = async (page, store, timeout = 10_000) => {
  await expect(page.locator('.sheet').last().locator('[data-price-line]')).toContainText(store, { timeout });
  await sheetSettled(page);
};
export const openEveryGroup = async (page) => {
  const list = page.locator('.sheet').last();
  const shut = list.locator('.fgroup:not(.open)');
  for (let n = await shut.count(); n > 0; n -= 1) {
    await shut.first().locator('.fg-head').click();
    await expect(shut).toHaveCount(n - 1);
  }
  await expect(shut).toHaveCount(0);
};

// THE FOOD SHEET, ONE TAP DOWN FROM THE FOOD PAGE (flip triage, 12/2/2026).
// The food page keeps the old sheet's controls (the list, Shop, Search
// Instacart, the menu's answers) one tap down: its step opens the sheet over
// the page. Under ?parts=old the Food door already opened the sheet, so this is
// a no-op there. Returns the open surface.
// With no step named it takes ⋯ > "Everything on one page", which every food
// page has (a repast with nothing to buy has no shopping-list step).
export const toFoodSheet = async (page, step = null) => {
  // The page (or, under ?parts=old, the sheet) mounts a beat after the door.
  await page.locator('[data-parts-kit="food"], .sheet [data-food-section]').first()
    .waitFor({ state: 'attached', timeout: 8000 }).catch(() => {});
  const kit = page.locator('[data-parts-kit="food"]:not([data-under])');
  if (await kit.count()) {
    if (step) await (await partStep(page, 'food', step)).click();
    else {
      await kit.getByRole('button', { name: 'More', exact: true }).first().click();
      await page.locator('[data-more="food"] [data-row="everything"]').click();
    }
    await expect(page.locator('[data-parts-kit="food"]')).toHaveAttribute('data-under', '');
    await settled(page);
  }
  return partSurface(page);
};

// ─── THE PHONE'S PILL TUCKS AWAY ON SCROLL DOWN (owner ruling 5, 11/23/2026) ─
// It comes back when she scrolls up, so a door that starts on the pill first
// scrolls the board up a little, the way she would, and waits for it. A no-op
// where there is no pill, or it is showing.
export const revealBar = async (page) => {
  const hidden = page.locator('[data-tt-bar].is-hidden');
  if (!(await hidden.count())) return;
  await page.evaluate(() => { const a = document.querySelector('.app'); if (a) a.scrollTop = Math.max(0, a.scrollTop - 80); });
  await expect(hidden).toHaveCount(0, { timeout: 5000 });
  await page.waitForTimeout(300);   // its slide back in (240ms)
};

// Wait for the board to carry whichever door this viewport has before a
// helper chooses its path: called right after `goto`, the choice was made on
// an empty page and fell through to the ☰, which a phone no longer has (owner
// ruling 1, 11/23/2026).
// The new shell's four tabs (?shell=new, owner 11/29/2026) are a door too.
const anyDoor = (page, timeout = 15_000) =>
  page.locator('.srail-row, [data-tt-bar], [data-shell-tabs], .ev-eyebrow').first().waitFor({ state: 'attached', timeout });

// AN OPEN SHEET IS CLOSED BEFORE A DOOR IS WALKED (flip triage C5, 12/2/2026):
// at 768 the rail sits under the open sheet's scrim, so ☰ and the rail rows
// take no click. Blur first (a focused field keeps Escape), then Escape, up to
// twice (a sheet opened from inside another closes back to the first).
const closeOpenSheets = async (page) => {
  for (let i = 0; i < 2 && await page.locator('.sheet').count(); i++) {
    await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
};
// A section's rail row, by its words (flip triage C7): never the plan switcher,
// whose label carries the plan's own name ("Your plans. This one: Ask Probe
// Party" matched "Ask"), and the one a host can see when the label is twice
// in the page (the sidebar's hidden copy matched first).
// Settings is one row, at the sidebar's foot, under its short word (owner 12/28/2026: the second "Settings" left the list).
const railRow = (page, name) => (String(name) === 'You & settings' ? page.locator('.srail-row[data-settings-key]') : page.locator('.srail-row:not([data-shell-plan])', { hasText: name }));
const openRailRow = async (page, name, timeout) => {
  const rail = railRow(page, name);
  await closeOpenSheets(page);
  // Decide by the menu's own state, not the rows': a sidebar still sliding shut
  // counts its rows as visible for a beat, and a click then lands on a row
  // that goes hidden (p1, tablet, after goToStage). openShellMenu is a no-op
  // when the menu is already open.
  if (await page.locator('[data-shell-menu]').isVisible()) {
    await openShellMenu(page, timeout);
  }
  const seen = rail.filter({ visible: true }).first();
  await seen.waitFor({ state: 'visible', timeout });
  await seen.click({ timeout });
};

// The phone's Settings key: in the page's header, or in the small title bar once she has scrolled.
const phoneGear = (page) => page.locator('[data-settings-key]:visible').first();

// THE IPAD UPRIGHT'S SIDEBAR SLIDES IN (the new shell's pane, the default
// since 12/1/2026): its rows are in the page but inert until the menu button
// opens it, so a helper that walks the rail opens it first, as she would. A
// no-op where the sidebar is always showing or there is none.
export const openShellMenu = async (page, timeout = 8000) => {
  const btn = page.locator('[data-shell-menu]');
  if (!(await btn.count()) || (await btn.first().getAttribute('aria-expanded')) === 'true') return;
  await btn.first().click({ timeout });
  await page.locator('[data-shell-side]').first().waitFor({ state: 'visible', timeout });
  await page.waitForTimeout(300);   // its slide in
};

// The Guests kit covers the whole stage, the rail and the bar included, so a
// helper that walks to another door closes it first: Escape closes a kit
// sheet, then the kit (aKitSheetClosesBeforeItsPage).
export const closeKitLayer = async (page) => {
  for (let i = 0; i < 3 && await page.locator('[data-guests-kit], [data-parts-kit]').count(); i++) {
    await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
};

// ─── THE SECTION DOOR MOVES WITH THE VIEWPORT ───────────────────────────────
//
// Below the rail band, the way into a section is two taps: the eyebrow menu,
// then "Jump to a section". At rail widths that row is deliberately NOT
// rendered — with the rail up it opened a sheet whose only content was a
// second copy of the rail (2026-08-21) — and the rail IS the section list.
//
// Ten specs had hand-rolled the phone path inline. Hiding that row turned all
// ten red in CI at `desktop` and `wide` while the app was fine, and I fixed
// exactly one of them (a11yFloor) because that was the one my local desktop
// run happened to execute. Nine were still carrying the old assumption.
//
// So the door lives here now, once. A spec that wants a section asks for the
// section; which door this viewport has is not a spec's business.
// THE UPDATES COMPOSER STARTS CLOSED (owner ruling 12/17/2026, G3): a spec that writes an update taps "Write an update" first, as she does.
// When the composer is already open (or the day's limit hides it) there is no key and nothing happens.
export const openTheUpdateComposer = async (scope) => {
  const key = scope.locator('[data-update-open]');
  if (await key.count()) await key.click();
};

export const openSectionByName = async (page, name, opts = {}) => {
  const timeout = opts.timeout || 8000;
  await anyDoor(page);
  await closeKitLayer(page);
  if (await page.locator('.srail-row').count()) {
    // THE NEW SHELL'S ONE-PANE DOOR (?shell=new at 601-1023, 12/2/2026): the
    // rail is drawn but tucked away behind "Show places"; open it first
    // (main's invite-swatch-proximity hunk), with any open sheet closed (C5)
    // and the row a host can see (C7).
    await openRailRow(page, name, timeout);
  } else if (await page.locator('[data-shell-tabs]').count()) {
    // THE NEW SHELL'S PHONE DOOR (?shell=new, #363): every section is a row on
    // Your plan (theNewShellKeepsEveryFeature), so the walk is the tab, then the row.
    if (await page.locator('.sheet').count()) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
    }
    await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout });
    // THE PHONE'S LIST FOLDS ITS "MORE" GROUP behind one tile at the end (planDoors.js collapseExtras,
    // 12/15/2026): Make it yours, Share with family, Co-hosts, Ask, Feeling stuck? and You & settings sit
    // behind it. A row that is not drawn yet is one More tap away, as she would find it.
    // Settings has no tile there: the page's own header carries the gear (owner 12/28/2026, "remove the repeats").
    const yp = String(name) === 'You & settings' ? phoneGear(page) : page.locator('[data-your-plan] [data-yp-section]', { hasText: name }).first();
    await page.locator('[data-your-plan]').first().waitFor({ timeout });
    if (!(await yp.count())) await unfoldYourPlanMore(page, timeout);
    await yp.click({ timeout });
  } else if (await page.locator('[data-tt-bar]').count()) {
    // THE TALL IPAD'S DOOR (owner, 11/22/2026): a portrait tablet has no rail
    // and no eyebrow; its bar's "All sections" opens the index. Same sheet
    // walk-back as the phone path below: the bar sits under an open sheet.
    if (await page.locator('.sheet').count()) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
    }
    await revealBar(page);
    await page.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click({ timeout });
    await page.locator('.sheet').last().locator('[data-door]', { hasText: name }).first().click({ timeout });
  } else {
    // CLOSE ANY OPEN SHEET FIRST. Below the rail band the sheet covers the
    // whole stage, including the eyebrow this walk starts from, so calling
    // this helper while a sheet is open put the click on a scrim and timed out
    // eight seconds later.
    //
    // Fixed HERE rather than at the call site, and that is the point: this is
    // the fifth time in one session that the phone door-walk broke a spec at
    // every width except desktop. Four of those were patched locally, which is
    // how it came back a fifth time. A shared helper that only works from one
    // starting state is a trap with a countdown on it.
    if (await page.locator('.sheet').count()) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
    }
    await page.locator('.ev-eyebrow').first().click({ timeout });
    await page.locator('.sheet').last()
      .getByText('Jump to a section', { exact: false }).first().click({ timeout });
    await page.locator('.sheet').last()
      .getByText(name, { exact: false }).first().click({ timeout });
  }
  await page.waitForTimeout(opts.settle == null ? 400 : opts.settle);
};

// ─── THE BOARD'S IDENTITY AND ITS EVENT SWITCHER, WHEREVER THEY ARE ─────────
// (tall iPad, owner 11/22/2026). On a portrait tablet the ☰ eyebrow is gone:
// the same identity values print in the header's first row, and the title is
// the event switcher. A spec that wants the identity line or the events sheet
// asks for it here; which layout this viewport has is not a spec's business.
// Read with { useInnerText: true }: both lines show their dates uppercased,
// the eyebrow in its text and the header through text-transform.
export const identityLine = (page) => page.locator('.ev-eyebrow .eb-text, [data-tt-head] .tt-r1').first();
export const openEventsSheet = async (page, opts = {}) => {
  const timeout = opts.timeout || 15_000;
  // Her own plan after its day lands on After (owner, 11/24/2026, cohesion
  // batch E), and the event switcher lives in the board's header: on a stage
  // without it, step to Plan first, as she would.
  await anyDoor(page);
  // The new shell (the default since 12/1/2026): her plan's name at the top of
  // the sidebar opens her plans (UX_13 §1). Behind ☰ where the sidebar slides in.
  // A phone held sideways (the short band, data-shortside) packs the sidebar and
  // keeps the name once, on the board's title, as the phone does: it is the door.
  const plan = page.locator('[data-shell-plan]');
  const shortSide = (await page.locator('.stagewrap[data-shortside="1"]').count()) > 0;
  if (shortSide) {
    await closeKitLayer(page);
    if (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
    await page.locator('[data-shell-side] [data-shell-place="next"]').click({ timeout });
  } else if (await plan.count()) {
    await closeKitLayer(page);
    await openShellMenu(page, timeout);
    await plan.first().click({ timeout });
    return;
  }
  // The new shell's phone: the plan's name is the title on Next step; from
  // another tab, step there first, as she would.
  const tabs = page.locator('[data-shell-tabs]');
  if (await tabs.count()) {
    await closeKitLayer(page);
    if (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
    await tabs.getByRole('button', { name: 'Next step', exact: true }).click({ timeout });
  }
  if (!(await page.locator('[data-tt-title], .ev-eyebrow').count())) await goToStage(page, 'Plan');
  // Wait for the board's header, whichever layout it is, before choosing.
  await page.locator('[data-tt-title], .ev-eyebrow').first().waitFor({ timeout });
  const title = page.locator('[data-tt-title]');
  if (await title.count()) { await title.first().click({ timeout }); return; }
  await page.locator('.ev-eyebrow').first().click({ timeout });
  await page.locator('.navrow', { hasText: 'Your plans' }).first().click({ timeout });
};

// The phases (Create · Plan · The Day · After): the tall iPad's bar, or the
// menu's segmented control everywhere else.
export const goToStage = async (page, label, opts = {}) => {
  const timeout = opts.timeout || 8000;
  await anyDoor(page);
  await closeKitLayer(page);
  const closeSheets = async () => {
    if (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  };
  const bar = page.locator('[data-tt-bar]');
  if (await bar.count()) {
    await closeSheets();
    await revealBar(page);
    await bar.getByRole('button', { name: label, exact: true }).click({ timeout });
    return;
  }
  // Your plan is the new shell's place. Where there is none (the landscape
  // phone keeps the old board, p2b), the board's blocks are already on the
  // board, so there is nowhere to go: a no-op, not a walk into the old menu.
  if (label === 'Your plan' && !(await page.locator('[data-shell-tabs], [data-shell-side] [data-shell-place]').count())) return;
  // The new shell has no Create stage: Create is "+ New plan" in the plan
  // switcher (theShellHasFourTabs, "Create is '+ New plan'"). #417 flip, 12/3.
  if (label === 'Create' && await page.locator('[data-shell-tabs], [data-shell-side]').count()) {
    await closeSheets();
    await openEventsSheet(page, { timeout });
    await page.getByRole('button', { name: '+ New plan' }).first().click({ timeout });
    return;
  }
  // The new shell's tabs (?shell=new): Plan is Next step, the question.
  const tabs = page.locator('[data-shell-tabs]');
  if (await tabs.count() && label !== 'Create') {
    await closeSheets();
    await tabs.getByRole('button', { name: label === 'Plan' ? 'Next step' : label, exact: true }).click({ timeout });
    return;
  }
  // The new shell's sidebar (the default since 12/1/2026): the same four
  // places as the phone's tabs, Plan being Next step.
  const place = page.locator('[data-shell-side] [data-shell-place]');
  if (await place.count() && label !== 'Create') {
    await closeSheets();
    await openShellMenu(page, timeout);
    await page.locator('[data-shell-side]').getByRole('button', { name: label === 'Plan' ? 'Next step' : label, exact: true }).click({ timeout });
    return;
  }
  // The 13" iPad upright: the rail's Your event group (owner ruling 8, 11/23/2026).
  const railStage = page.locator('.srail [data-rail-stage]', { hasText: label });
  if (await railStage.count()) {
    await closeSheets();
    await railStage.first().click({ timeout });
    return;
  }
  // The menu may already be open (a spec that read Jump to first).
  if (!(await page.locator('.sheet .navseg-b').count())) {
    await closeSheets();
    await page.locator('.ev-eyebrow').first().click({ timeout });
  }
  await page.locator('.navseg-b', { hasText: label }).first().click({ timeout });
};

// The menu's own rows that are doors in the section list too (You & settings,
// Ask, The One-Event Pass): the rail where it is up, the tall iPad's index,
// or the menu's row on a phone. "Feeling stuck?" is reached the same way.
export const openMenuDoor = async (page, label, opts = {}) => {
  const timeout = opts.timeout || 8000;
  await anyDoor(page);
  if (await railRow(page, label).count()) { await openRailRow(page, label, timeout); return; }
  // The new shell's phone (flip triage C4): You & settings, Ask, Feeling
  // stuck? and the Pass are rows on Your plan, as every section is.
  const tabs = page.locator('[data-shell-tabs]');
  if (await tabs.count()) {
    await closeOpenSheets(page);
    await tabs.getByRole('button', { name: 'Your plan', exact: true }).click({ timeout });
    // On the phone and the upright iPad the extras (You & settings, Ask, Feeling stuck?, the Pass) sit behind the one
    // "More" tile at the end of Your plan (planDoors.js collapseExtras; dfe6d6953, 12/15/2026). Open it when the row is not out.
    await page.locator('[data-your-plan]').first().waitFor({ timeout });
    const row = String(label) === 'You & settings' ? phoneGear(page) : page.locator('[data-your-plan] [data-yp-section]', { hasText: label }).first();
    if (!(await row.count())) await unfoldYourPlanMore(page, timeout);
    await row.click({ timeout });
    return;
  }
  const bar = page.locator('[data-tt-bar]');
  if (await bar.count()) {
    if (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
    await revealBar(page);
    await bar.getByRole('button', { name: 'All sections' }).click({ timeout });
    await page.locator('.sheet').last().locator('[data-door]', { hasText: label }).first().click({ timeout });
    return;
  }
  await page.locator('.ev-eyebrow').first().click({ timeout });
  await page.locator('.navrow', { hasText: label }).first().click({ timeout });
};

// "Jump to", wherever it is: the ☰ menu sheet, or on a tall iPad the index the
// bar's "All sections" opens (which carries the same pass row). `passRow`
// finds that row in either.
// THE PHONE'S YOUR PLAN FOLDS ITS "MORE" GROUP behind one tile (planDoors.js collapseExtras, 12/15/2026): the Pass, You & settings and
// Feeling stuck? rows are drawn only once More is open. A spec that reaches one of them taps More first, as she does; where there is
// no More tile (the sidebar layouts draw every door) or it is already open, nothing happens.
export const unfoldYourPlanMore = async (page, timeout) => {
  await page.locator('[data-your-plan]').first().waitFor({ timeout });   // the page is drawn before its More tile is counted
  const more = page.locator('[data-your-plan] [data-yp-more][aria-expanded="false"]');
  if (await more.count()) await more.first().click({ timeout });
};
export const openJumpTo = async (page) => {
  // The 13" iPad upright: the rail is the menu, always open (owner ruling 8).
  if (await page.locator('.srail [data-rail-stage]').count()) return;
  // The new shell (flip triage C4): the index is Your plan on a phone, and the
  // sidebar (opened, where it slides in) from 768.
  const tabs = page.locator('[data-shell-tabs]');
  if (await tabs.count()) {
    await closeOpenSheets(page);
    await tabs.getByRole('button', { name: 'Your plan', exact: true }).click();
    await expect(page.locator('[data-your-plan]')).toBeVisible();
    await unfoldYourPlanMore(page);   // the Pass row is in the phone's folded More group
    return;
  }
  if (await page.locator('[data-shell-side]').count()) {
    await closeOpenSheets(page);
    await openShellMenu(page);
    await expect(page.locator('[data-shell-side]').first()).toBeVisible();
    return;
  }
  const bar = page.locator('[data-tt-bar]');
  if (await bar.count()) {
    await revealBar(page);
    await bar.getByRole('button', { name: 'All sections' }).click();
    await expect(page.locator('#sheet-title')).toHaveText('All sections');
    return;
  }
  await page.locator('[aria-label="Menu"]').first().click();
  await expect(page.locator('#sheet-title')).toHaveText('Menu');
};
// The new shell (flip triage C4): Your plan's Pass row on a phone, the
// sidebar's from 768.
export const passRow = (page) => page.locator('.nav-pass, .tt-index-pass, .srail:has([data-rail-stage]) .srail-pass, [data-your-plan] [data-yp-section="pass"], [data-shell-side] .srail-pass');

// SEED / RESET MAKES THREE PLANS AND LANDS ON THE COUPLES TRIP (3046a9c56, 12/15/2026): a spec about the Retirement Party opens it the way the app remembers
// an open event, then reloads. The one home of that step (theDemoShowsWhatItSays and readingAReplySaysSignInFirst both walked it, one by copy, one not at all).
export const landOnTheRetirementParty = async (page) => {
  const found = await page.evaluate(() => {
    const ev = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').find((e) => e && e.type === 'Retirement Party' && String(e.id).startsWith('demoqa-'));
    if (ev) localStorage.setItem('ngw-hostv2-last-event', ev.id);
    return !!ev;
  });
  expect(found, 'Seed made the Retirement Party (a missing one would leave the spec on the Couples Trip)').toBe(true);
  await page.reload();
  await settled(page);
};
// ─── THE CHECKLIST'S STEPS OPEN IN PLACE (cohesion batch D, 11/24/2026) ──────
// Owner D1–D5: the first open step is "Up next" (its route is the sheet's one
// lit button), the rest sit in phases by when with only the current phase
// open, and a step's controls live inside the step, opened under its row. A
// spec that wants a step's own action asks here, wherever that step sits.
// Rows carry `data-step-action` (the route's label), so nothing reads words
// to find them.
// THE HERO'S BUTTONS, WHEREVER THE SHELL DRAWS THEM (the new shell is the
// default since 12/1/2026). The question's own controls stay in the hero
// (.escreen.on); its one lit button, and the Save of an answer typed there, sit
// in the shell's action slot, [data-shell-cta], beside or under the question
// (oneLitButtonOnTheBoard counts the slot as the hero). `sel` narrows both,
// e.g. heroButtons(page, '.cta:not(.soft)').
export const heroButtonsSelector = (sel = '') => `.escreen.on button${sel}, [data-shell-cta] button${sel}`;
export const heroButtons = (page, sel = '') => page.locator(heroButtonsSelector(sel));
// THE LIT KEY, DEFINED ONCE (owner rulings 12/24/2026, from the product's own definition). One question, one function: is this
// element the hero's lit key? The product's own lines: the Enter key reads the first `.cta:not([disabled])` in the Next-step hero
// (NeuDeskNext.jsx LIT_KEY); the glow and the LED are drawn on `.cta:not(.soft):not(:disabled)` (neu.css, "THE LIT KEY, ONCE");
// and the hero's lit recipe leaves `.ghost` out (styles.css, `.hero.elegant .cta:not(.soft):not(.ghost)`).
//   (A) "Yes on run the day": on the event day "Run the day" is the one lit key; the softer keys under it ("5 haven't replied",
//       "Open event Day Schedule") are `.soft`, so they are not lit keys.
//   (B) "Next step can be an input": a hero whose next step is a typed ask (the budget dial's Save it, the address field's Save)
//       counts its one primary as the lit key while it is disabled until she types, PROVIDED the reason is printed: the product's
//       own pattern (whyOff.jsx) is a disabled button whose aria-describedby points at a visible [data-why-off] line. A disabled
//       key with no printed reason is a dead end, never a lit key. Only a lit-key class can be waiting: a disabled `.mini` Save, or the
//       dial's disabled Under/Over, is not the primary even with its reason printed. "Paste the venue's website" has no reason line.
//   Never a lit key: Later (the set-aside), the keyboard legend ([data-dn-keys], .neu-dn-hint; a quiet foot note, UX_13 section 4),
//   anything `.soft` or `.ghost`, anything not drawn, anything outside the Next-step board and the shell's action slot.
// SELF-CONTAINED ON PURPOSE: it runs inside the page, so it reads nothing from this module. Use it there with litKeyInPage().
// This function counts nothing: "exactly one" is the caller's check (two lit keys, or none, is the defect it reports).
export const isLitKey = (el) => {
  const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
  if (!(r.width > 0 && r.height > 0) || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity <= 0.01 || el.closest('[inert]')) return false;
  if (!el.closest('.board[data-shell-view="next"], [data-shell-cta]')) return false;
  if (el.closest('[data-dn-keys], .neu-dn-hint') || el.matches('.soft, .ghost') || /^later$/i.test((el.innerText || '').replace(/\s+/g, ' ').trim())) return false;
  if (!el.matches('.cta, .neu-af-cta, [data-wrapped-lit]')) return false;   // the product's lit-key classes (neu.css THE LIT KEY, ONCE; neu-after.css .neu-af-cta; NeuWrapped's data-wrapped-lit): only these can be lit, enabled or waiting
  if (el.disabled) {
    const why = (el.getAttribute('aria-describedby') || '').split(/\s+/).map((id) => document.getElementById(id)).find((n) => n && n.matches('[data-why-off]'));
    return !!why && !why.classList.contains('sr-only') && why.getClientRects().length > 0;
  }
  return true;
};
// Run a function in the page with isLitKey handed in as its argument: `await litKeyInPage(page, (isLitKey) => ...)`.
export const litKeyInPage = (page, fn) => page.evaluate(`(${fn})(${isLitKey})`);
// THE VENDOR CARDS ARE ONE TAP DOWN (the part page is the default since
// 12/1/2026; ?parts=old keeps the sheet as the door). "People you're hiring"
// opens its part page; every card, the workstream chips, search, lenses and the
// top-risk line stay on the old sheet, which the page's ⋯ opens as "Everyone,
// card by card" (test/partFeatureMap.json, oneTapDown). A spec that wants the
// cards walks there, as she would: from the board, or from the part page. A
// no-op when the cards' sheet is already open.
export const openVendorCards = async (page, opts = {}) => {
  const timeout = opts.timeout || 8000;
  if (await page.locator('#sheet-title', { hasText: /hiring/i }).count()) return;
  if (!(await page.locator('[data-parts-kit="vendors"]').count())) await openSectionByName(page, /People you/, opts);
  await openPartMore(page, 'vendors', 'Everyone, card by card', opts);
  await expect(page.locator('#sheet-title')).toHaveText(/hiring/i, { timeout });
  await page.waitForTimeout(opts.settle == null ? 400 : opts.settle);
};
// A row on a part page's ⋯ sheet, by the start of its label: a no-op when that
// part page is not up (?parts=old, or the sheet is already open).
export const openPartMore = async (page, part, label, opts = {}) => {
  const timeout = opts.timeout || 8000;
  const kit = page.locator(`[data-parts-kit="${part}"]`);
  if (!(await kit.count())) return;
  // A card opened over the page (its lead item, below the three-column widths)
  // leaves the page under it, inert (data-under): close the card first, as she
  // would, and the page's ⋯ is in reach.
  for (let i = 0; i < 2 && (await kit.first().getAttribute('data-under')) !== null; i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
  await kit.getByRole('button', { name: 'More', exact: true }).first().click({ timeout });
  const esc = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  await page.locator(`[data-more="${part}"]`).getByRole('button', { name: new RegExp('^' + esc) }).first().click({ timeout });
};
// THE MONEY SHEET IS ONE TAP DOWN TOO: "Your money" opens its part page, and
// the old sheet (spoken for, actually spent, the records that disagree and
// which line, Log a payment, Expected costs) is its ⋯ "Everything on one page"
// (test/partFeatureMap.json, money). A no-op past the walk on ?parts=old.
export const openMoneySheet = async (page, opts = {}) => {
  const timeout = opts.timeout || 8000;
  if (!(await page.locator('[data-parts-kit="money"]').count())) await openSectionByName(page, 'Your money', opts);
  await openPartMore(page, 'money', 'Everything on one page', opts);
  await page.locator('.sheet').last().waitFor({ state: 'visible', timeout });
  await sheetSettled(page);
  await page.waitForTimeout(opts.settle == null ? 400 : opts.settle);
};
// THE CHECKLIST IS A PART PAGE (the default since 12/1/2026; ?parts=old keeps
// the sheet): its count, its sentence and Start to finish by phase. Every
// step's own controls stay on the whole list, which the page's ⋯ opens as
// "Every step on one page", one tap more. A helper that wants a step walks
// there first, as she would. A no-op when the list is already open.
// From 1024 beside the sidebar the part page docks the step up next beside the
// list: a sheet titled with that step, holding its Up next card and nothing
// else. That is not the whole list, so it does not count as already open.
const toWholeChecklist = async (page) => {
  // Open already only when the sheet IS the whole list: from 1024 the part
  // page docks its up-next step beside it as a sheet of its own, which carries
  // [data-up-next] but not the other steps (flip triage, 12/2/2026).
  const whole = page.locator('.sheet:has(#sheet-title:text-is("Your checklist"))');
  if (await page.locator('.sheet [data-step-row]').count()
    || await whole.locator('[data-up-next] [data-row-action]').count()) return;
  const kit = page.locator('[data-parts-kit="checklist"]');
  if (!(await kit.count())) return;
  await kit.getByRole('button', { name: 'More', exact: true }).first().click();
  await page.locator('[data-more="checklist"]').getByText('Every step on one page', { exact: true }).first().click();
  await expect(page.locator('#sheet-title')).toHaveText('Your checklist');
};
export const openAllPhases = async (page) => {
  await toWholeChecklist(page);
  const sheet = page.locator('.sheet').last();
  // FINISHED WORK COLLAPSES (owner, 11/24/2026): with every step done, the
  // whole list is one "All N done" row until she opens it, and "done" is the
  // count the page and Your plan read (ticked, or handled by the plan; #502).
  // Every phase open means that row opened too, as she would.
  const allDone = sheet.locator('[data-done-all] .done-show');
  if (await allDone.count()) await allDone.first().click();
  const closed = sheet.locator('[data-phase][data-open="false"] [data-phase-toggle]');
  for (let n = await closed.count(); n > 0; n -= 1) {
    await closed.first().click();
  }
};
// THE WHOLE CHECKLIST AS TEXT (cohesion D, 11/24/2026). Later phases fold and
// one step opens at a time, holding its detail; a spec that reads "is this
// sentence anywhere on the checklist" opens every phase, then each step in
// turn, and gets the sheet's text plus every step's opened text.
export const readWholeChecklist = async (page) => {
  await openAllPhases(page);
  const sheet = page.locator('.sheet').last();
  const parts = [await sheet.innerText()];
  const bodies = sheet.locator('[data-step-body]');
  for (let i = 0, n = await bodies.count(); i < n; i += 1) {
    const b = bodies.nth(i);
    if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
    parts.push(await sheet.locator('[data-step-row]').nth(i).innerText());
  }
  return parts.join('\n');
};
// The step whose title holds `text`, opened in place. Returns its [data-step-row].
export const openChecklistStep = async (page, text) => {
  await openAllPhases(page);
  const row = page.locator('.sheet').last().locator('[data-step-row]')
    .filter({ has: page.locator('[data-step-body]', { hasText: text }) }).first();
  await row.waitFor();
  const body = row.locator('[data-step-body]');
  if ((await body.getAttribute('aria-expanded')) !== 'true') await body.click();
  return row;
};
// A step's own action button by its label: Up next's lit button when that
// step is next, else the button inside the (opened) step.
export const checklistStepAction = async (page, label, { nth = 0 } = {}) => {
  await toWholeChecklist(page);
  const sheet = page.locator('.sheet').last();
  const up = sheet.locator('[data-up-next] [data-row-action]').filter({ hasText: label });
  const upN = await up.count();
  if (nth < upN) return up.nth(nth);
  await openAllPhases(page);
  const row = sheet.locator('[data-step-row]').filter({ has: page.locator(`[data-step-action="${label}"]`) }).nth(nth - upN);
  const rowSelf = sheet.locator(`[data-step-row][data-step-action="${label}"]`).nth(nth - upN);
  const target = (await rowSelf.count()) ? rowSelf : row;
  await target.waitFor();
  const body = target.locator('[data-step-body]');
  if ((await body.getAttribute('aria-expanded')) !== 'true') await body.click();
  return target.locator('[data-row-action]').first();
};
// A step's row (title holding `text`) whether it is Up next, in a phase, or
// done: for class checks (.got) and check-offs.
export const checklistRow = (page, text) => page.locator('.sheet').last().locator('.frow').filter({ hasText: text });
// A step's own action, found by the step's title: Up next's lit button when
// that step is next, else the button inside the opened step.
export const checklistActionByTitle = async (page, text) => {
  await toWholeChecklist(page);
  const sheet = page.locator('.sheet').last();
  const up = sheet.locator('[data-up-next]').filter({ has: page.locator('.ck-next-name', { hasText: text }) });
  if (await up.count()) return up.locator('[data-row-action]').first();
  const row = await openChecklistStep(page, text);
  return row.locator('[data-row-action]').first();
};
// Every word the checklist can show: every phase opened, then each step opened
// in turn (its detail and controls live inside it). For specs that check that
// a step's words reach the screen. Lower-cased only if asked.
export const checklistText = async (page) => {
  await openAllPhases(page);
  const sheet = page.locator('.sheet').last();
  const parts = [await sheet.innerText()];
  const bodies = sheet.locator('[data-step-row] [data-step-body]');
  const n = await bodies.count();
  for (let k = 0; k < n; k += 1) {
    const b = bodies.nth(k);
    if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
    const open = sheet.locator('[data-step-row]').nth(k).locator('[data-step-open]');
    if (await open.count()) parts.push(await open.innerText());
  }
  return parts.join('\n');
};
// Bring a step's controls on screen by its title: nothing to do when it is up
// next (the card shows them), else open it in place.
export const revealChecklistStep = async (page, text) => {
  await toWholeChecklist(page);
  const up = page.locator('.sheet').last().locator('[data-up-next]').filter({ has: page.locator('.ck-next-name', { hasText: text }) });
  if (await up.count()) return up.first();
  return openChecklistStep(page, text);
};

// ─── TEST-ONLY CSS UNDER THE REAL CSP (12/2/2026) ───────────────────────────
// The built app ships a Content-Security-Policy whose style-src allows no inline
// <style> (only hashed ones), so page.addStyleTag is refused. A constructed
// stylesheet adopted through CSSOM is not an inline <style> and applies under
// the same policy, so specs keep running against the real CSP (no bypassCSP).
// Returns { remove() } to take the sheet off again.
export const addSheet = async (page, css) => {
  const key = await page.evaluate((c) => {
    const s = new CSSStyleSheet(); s.replaceSync(c);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
    const k = '__e2eSheet' + Math.random().toString(36).slice(2); window[k] = s; return k;
  }, css);
  return { remove: () => page.evaluate((k) => {
    const s = window[k]; document.adoptedStyleSheets = document.adoptedStyleSheets.filter((x) => x !== s); delete window[k];
  }, key) };
};

// MEASURED TEXT CONTRAST (UX_11–13: 4.5:1, or 3:1 for large text). Every
// ancestor background and opacity composited the way the eye gets them, after
// any finite animation settles (quietTextStillReads' method, shared here so
// every spec that checks contrast measures it one way).
export const contrastOf = (locator) => locator.evaluate(async (el) => {
  const anims = [];
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    for (const a of n.getAnimations()) {
      const t = a.effect && a.effect.getComputedTiming && a.effect.getComputedTiming();
      if (t && Number.isFinite(t.endTime)) anims.push(a.finished.catch(() => {}));
    }
  }
  await Promise.race([Promise.all(anims), new Promise((r) => setTimeout(r, 4000))]);
  const cv = document.createElement('canvas').getContext('2d');
  const parse = (s) => {
    if (!s || s === 'transparent') return null;
    const m = String(s).match(/^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/);
    if (m) return { r: +m[1] * 255, g: +m[2] * 255, b: +m[3] * 255, a: m[4] === undefined ? 1 : +m[4] };
    const n = String(s).match(/rgba?\(([^)]+)\)/);
    if (n) { const p = n[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    cv.fillStyle = '#000'; cv.fillStyle = s; const h = cv.fillStyle;
    if (h.startsWith('#')) return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16), a: 1 };
    const x = h.match(/[\d.]+/g).map(Number); return { r: x[0], g: x[1], b: x[2], a: x.length > 3 ? x[3] : 1 };
  };
  const over = (t, b) => {
    const a = t.a + b.a * (1 - t.a);
    const ch = (k) => (t[k] * t.a + b[k] * b.a * (1 - t.a)) / a;
    return { r: ch('r'), g: ch('g'), b: ch('b'), a };
  };
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const layers = [];
  let opacity = 1;
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const cs = getComputedStyle(n);
    opacity *= parseFloat(cs.opacity);
    // A gradient fill (the steel button) is read at its darkest stop for light text.
    const img = cs.backgroundImage && cs.backgroundImage !== 'none' ? (cs.backgroundImage.match(/(rgba?\([^)]+\)|color\([^)]+\)|#[0-9a-f]{3,8})/gi) || []).map(parse).filter(Boolean) : [];
    const c = img.length ? img.reduce((d, x) => (lum(x) < lum(d) ? x : d)) : parse(cs.backgroundColor);
    if (c && c.a > 0 && layers.every((l) => l.a < 1)) layers.push(c);
  }
  let bg = parse(getComputedStyle(document.body).backgroundColor) || { r: 0, g: 0, b: 0, a: 1 };
  bg = { ...bg, a: 1 };
  for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
  const cs = getComputedStyle(el);
  const fc = parse(cs.color);
  const text = over({ ...fc, a: fc.a * opacity }, bg);
  const l1 = lum(text), l2 = lum(bg);
  const size = parseFloat(cs.fontSize), weight = Number(cs.fontWeight);
  const large = size >= 24 || (size >= 18.66 && weight >= 700);
  return { ratio: Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100, need: large ? 3 : 4.5, size };
});

// THE MESSAGES APP, STOOD IN FOR (12/4/2026). On a phone an sms: link opens
// Messages and the page lives on; headless Chromium instead holds the page on
// the external hand-off and later taps go nowhere. This stops the hand-off
// only (React's own click handlers still run) and keeps each href it stopped,
// so a spec can say what was opened. Call it once the page is loaded.
export const standInForMessages = (page) => page.evaluate(() => {
  if (window.__smsOpened) return;
  window.__smsOpened = [];
  window.addEventListener('click', (x) => {
    const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"]');
    if (a) { x.preventDefault(); window.__smsOpened.push(a.getAttribute('href')); }
  }, true);
});
export const smsOpened = (page) => page.evaluate(() => window.__smsOpened || []);

// THE PLAN'S OWN FIGURE, READ OFF THE MONEY SHEET (budget audit class K,
// 12/5/2026). A budget choice says how it sits against what the plan is
// expected to cost: "Less than your plan’s $X" under it, "Covers your plan’s
// $X" on the lit choice that covers it, and nothing when the plan has no
// figure. A spec reads X here, on another surface, so the note is checked
// exactly by state rather than allowed to be there or not. Whole dollars, as
// the note prints it; null when nothing is priced. Leaves the sheet closed.
export const planExpectedFromSheet = async (page) => {
  await openMoneySheet(page);
  const t = (await page.locator('.sheet').last().innerText()).replace(/\s+/g, ' ');
  // While bookings are out the sheet names what the figure holds instead of "expected in total" (owner 12/29/2026).
  const m = t.match(/\$([\d,]+(?:\.\d\d)?) (?:expected in total|priced so far|for food, drinks, rentals and supplies)/);
  await page.keyboard.press('Escape');
  return m ? Math.round(Number(m[1].replace(/,/g, ''))) : null;
};
// The note a budget choice of `amount` carries when the plan is expected to
// cost `planX` (null: none), `lit` when it is the choice the button offers,
// `soFar` when bookings are still not priced (a trip's stay and travel too, H3).
export const budgetChoiceNote = (amount, planX, lit, soFar) => {
  if (!(planX > 0)) return '';
  const x = '$' + planX.toLocaleString('en-US');
  const what = soFar ? `the ${x} priced so far` : `your plan’s ${x}`;
  if (amount < planX) return `Less than ${what}`;
  return lit ? `Covers ${what}` : '';
};

// ─── WHERE A TRIP'S DATES AND DAYS LIVE NOW (owner, 12/18/2026, Space Option 2) ──
// Space, seats & helpers' WHOLE SHEET keeps no dates row and no days row ("the address, dates, your days and decor each have
// their own page and are not here", NeuSpaceSheet.jsx); its PART PAGE still lists "Dates" and "Your days" as link rows
// (SpacePartPage.jsx, data-row="dates" / "days"). The dates are read and set in Date & time; the day count is read in Your days.
// A spec that wants a date, a span or a day count asks the helpers below, so the door, the label and the words are written once.
// The seed sentence and every expected span, day count and day list come from ./tripDatesKit.mjs (read from the engine).
/** One tap down from a part page: its ⋯ > "Everything on one page", the sheet it had before it had a page. THROWS when the part page is not up (no kit), so a spec cannot pass on an empty page. */
export const openWholeSheet = async (page, part, title) => {
  await expect(page.locator(`[data-parts-kit="${part}"]`), `the ${part} part page is up`).toHaveCount(1);
  await openPartMore(page, part, 'Everything on one page');
  await expect(partTitle(page)).toHaveText(title);
  await sheetSettled(page);
};
/** Date & time's From / To editor, reached as a host reaches it: the section's own door, then ⋯ > "Everything on one page". Returns that surface. */
export const openDateEditor = async (page, opts = {}) => {
  // Date & time is a PART row (data-yp-part="datetime"), not a section row: openSectionByName does not find it.
  const timeout = opts.timeout || 8000;
  await closeOpenSheets(page);
  await closeKitLayer(page);
  const tabs = page.locator('[data-shell-tabs]');
  if (await tabs.count()) await tabs.getByRole('button', { name: 'Your plan', exact: true }).click({ timeout });
  else await openShellMenu(page, timeout);
  await page.locator('[data-shell-side] [data-yp-part="datetime"], [data-your-plan] [data-yp-part="datetime"]').filter({ visible: true }).first().click({ timeout });
  await openPartMore(page, 'date', 'Everything on one page', opts);
  await sheetSettled(page);
  return partSurface(page);
};
/** Space, seats & helpers' PART PAGE. Its link rows (data-row="dates", "days", ...) are drawn here only: the whole sheet below has none. Throws without the page. */
export const openSpacePage = async (page) => {
  await openSectionByName(page, 'Space, seats');
  await settled(page);
  const kit = page.locator('[data-parts-kit="space"]');
  await expect(kit, 'the Space part page is up').toHaveCount(1);
  return kit;
};

// THE MADE-UP PLANS THE HERO SPECS SHARE (moved here from theHeroHeadlineIsShort.spec.mjs, production fix L1, 12/24/2026, so a second spec reads them instead of copying them): a couples trip, a cookout, a wedding and the three longest playbook steps.
export const HERO_SEEDS = (() => {
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const base = (o) => ({ createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [], venue: 'The Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield, VA', ...o });
const only = (id, task) => [{ id: `pbt-${id}-${task}`, task, leadDays: 30, week: '4 weeks out', done: false, owner: '', category: 'planning', phase: 'planning' }];
const SEEDS = {
  trip: base({ id: 'p-trip', name: 'Cancun Couples Trip', type: 'Couples Trip', date: dateIn(120), endDate: dateIn(125), venueCity: 'Cancún', venueState: '', venueCountry: 'MX', isDestination: true, foodChoices: { budget: 'Decide the budget together first' }, totalBudget: 6500 }),
  cookout: base({ id: 'p-cook', name: 'Winter Cookout', type: 'The Cookout', date: dateIn(4), totalBudget: 600 }),
  wedding: base({ id: 'p-wed', name: 'The Wedding', type: 'Wedding', date: dateIn(150), guestEstimate: 80, totalBudget: 30000 }),
  longJuneteenth: base({ id: 'p-jt', name: 'Juneteenth Cookout', type: 'Juneteenth Cookout', date: dateIn(3), totalBudget: 600, timeline: only('p-jt', 't_moment') }),
  longPassport: base({ id: 'p-pp', name: 'Passport Trip', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45), venueCity: 'Paris', venueCountry: 'FR', isDestination: true, totalBudget: 6500, timeline: only('p-pp', 't_passport_valid') }),
  longEurope: base({ id: 'p-eu', name: 'Europe Trip', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45), venueCity: 'Rome', venueCountry: 'IT', isDestination: true, totalBudget: 6500, timeline: only('p-eu', 't_europe_entry') }),
};
  return SEEDS;
})();

// ─── THE SCREEN NAME'S PLACE ON NEXT STEP (owner 12/26/2026, "Keep new, update tests": top-left inside the plate; supersedes the 12/22 centered ruling) ───
// src/neu-dn.css: the name stands space.pad under the plate's top and at the plate's own left padding (space.dnPlateXD at 1280 and wider,
// space.dnPlateXIL below). One plate sets its own side padding: the typed-answer plate on a sideways phone (neu-vp-shell.css, 16px).
// Read here once for theHeroPlateIsCenteredAndNeverOverprints and theHeroHeadlineIsShort.
// On a phone turned sideways the name stands space.dnTopIL under the plate's top, not space.pad: that plate is one screen tall and the padding pushed
// the question's key off it (b5a3041ba). Owner 12/26/2026, "Accept tighter spacing".
const SPACE = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8')).space;
const SIDEWAYS_EDITOR_PAD = 16;
export const nextNameInset = (vp, typedAnswer = false) => ({ x: vp.w >= 1280 ? SPACE.dnPlateXD : (typedAnswer && vp.h < 500 ? SIDEWAYS_EDITOR_PAD : SPACE.dnPlateXIL), y: vp.h < 500 ? SPACE.dnTopIL : SPACE.pad });
// where the drawn name stands inside its plate; null when no name is drawn
export const screenNamePlace = (page) => page.evaluate(() => {
  const el = document.querySelector('h1.neu-screen-name');
  if (!el || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') return null;
  const p = el.closest('.escreen').getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(el);
  return { x: r.getBoundingClientRect().left - p.left, y: el.getBoundingClientRect().top - p.top, align: getComputedStyle(el).textAlign.replace('start', 'left') };
});

// ─── THE TWO COLUMNS BESIDE THE SIDEBAR (owner 12/25/2026 column rule; 12/26/2026, "Keep new, update tests") ───
// src/neu-panel-top.css: the frame starts space.stageY past the sidebar and ends space.stageY from the window; the first plate is the smaller of
// size.colMain and half the frame less space.gapWide, and the second takes the rest. Specs that measure two plates read their edges and widths here.
const TOKENS = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
export const railColumns = async (page, windowWidth) => {
  const sidebarRight = await page.locator('.srail').first().evaluate((el) => el.getBoundingClientRect().right);
  const left = sidebarRight + TOKENS.space.stageY, right = windowWidth - TOKENS.space.stageY;
  const first = Math.min(TOKENS.size.colMain, (right - left - TOKENS.space.gapWide) / 2);
  return { left, right, first, second: right - left - TOKENS.space.gapWide - first };
};

// ─── WHAT IS PAINTED OF A CONTROL (one reader: aNoticeRaisedInASheetSitsInTheSheet, thePhoneFixes) ───
// A control's box cut by every box around it that clips. A position:fixed box is painted outside those boxes, so they do not cut it (unless one
// of them holds fixed boxes: a transform, filter, perspective or containment). Run `await page.evaluate(installVisibleBox)`, then call
// window.ngwVisibleBox(el) in the page: { l, r, t, b }.
export const installVisibleBox = () => {
  window.ngwVisibleBox = (c) => {
    const own = c.getBoundingClientRect();
    const box = { l: own.left, r: own.right, t: own.top, b: own.bottom };
    let free = getComputedStyle(c).position === 'fixed';
    for (let p = c.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      const holds = cs.transform !== 'none' || cs.filter !== 'none' || cs.perspective !== 'none' || /paint|layout|strict|content/.test(cs.contain);
      if (free && !holds) continue;
      free = cs.position === 'fixed';
      if (/(auto|scroll|hidden|clip)/.test(cs.overflow + cs.overflowY + cs.overflowX)) {
        const q = p.getBoundingClientRect();
        box.l = Math.max(box.l, q.left); box.r = Math.min(box.r, q.right); box.t = Math.max(box.t, q.top); box.b = Math.min(box.b, q.bottom);
      }
    }
    return box;
  };
};

// THE SAMPLE, FROM THE FIRST SCREEN: "Explore a sample first", with the calm entry closed if it opens.
export const exploreTheSample = async (page) => {
  await page.getByText('Explore a sample first').first().click();
  await expect(page.locator('[data-neu-calm]:visible, [data-shell-tabs]:visible, [data-shell-place="plan"]:visible').first()).toBeVisible();
  await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await expect(page.locator('[data-neu-calm]')).toHaveCount(0); }
};
