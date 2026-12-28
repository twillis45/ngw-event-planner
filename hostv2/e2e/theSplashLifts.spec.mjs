// ─── THE SPLASH: A BLUE DOT, THE NAME, THE COVER LIFTS, THE DOT DROPS TO THE LIGHT (owner 12/26/2026, "Build No shadow") ───────────
// Replaces the dark carbon splash (R13) and its falling period (theSplashPeriodDrops.spec.mjs, retired with it). Measured in a real
// browser, motion on unless it says otherwise. Every time and size expected here is read from neuTokens.json, never typed.
//   first paint  the saved theme's page color, only the dot (where the period will sit) and "Getting your plan…"
//   name         the name forms around that dot; the dot does not move; no shadow copy of the name exists
//   lift         held splashHold, then the cover lifts over coverLift; the dot lands on the first screen's light
//   days first   the days left are there as the cover starts to move; the one thing and the key come in behind the dot
//   lands on     "Open the plan", or "Pick the day" with no date
//   how often    once a browser session, and never on a day of the event
//   skip         a tap or a key lifts it over pageFlip; the key does not also open the plan
//   reduced      held splashHoldReduced, faded over splashFade, nothing moves, no flying dot
import { test, expect, settled, pinToday } from './fixtures.mjs';
import { readFileSync, mkdirSync } from 'node:fs';
import { loadRootLib } from './rootLibKit.mjs';

test.describe.configure({ mode: 'parallel' });

const TOK = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const D = TOK.motion.dur;
const { PICK_THE_DAY } = await loadRootLib('eventDates.js', { bundle: true });
const rgb = (hex) => 'rgb(' + [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';

const NOW = '2026-12-14';
const PLAN = (over = {}) => ({ id: 'spl-party', name: 'Football Watch Party', type: 'Cookout', createdAt: '2026-10-01', date: '2026-12-21', startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [], ...over });

const boot = async (page, { vp = [390, 844], theme = 'dark', event = PLAN(), hold = false, reduced = false, path = '?neu=1' } = {}) => {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.setViewportSize({ width: vp[0], height: vp[1] });
  await pinToday(page, NOW);
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-theme', th); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
  }, [event, theme]);
  await page.goto(path + (hold ? '&splashhold' : ''));
};

// THE LIFT IS CAUGHT AS IT IS MADE, never looked for frame by frame: a busy machine can land no frame while it runs (WebKit under
// load, 12/28/2026). The cover's animation is the last one lift() makes, so window.__onLift gets it with all the others in place.
const onLift = (page) => page.addInitScript(() => {
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...x) {
    const a = animate.apply(this, x);
    if (this.matches('.splash-lid')) queueMicrotask(() => window.__onLift && window.__onLift(a));
    return a;
  };
});
// The lift, read as soon as it is made: every one of its animations is paused and stepped through, so the path is measured the
// same on a slow machine as a fast one, then played from the beginning. `upAt` is the first frame after the splash entered the page.
const record = async (page) => { await onLift(page); await page.addInitScript(() => {
  window.__spl = { frames: [], lid: null, upAt: null };
  new MutationObserver((_, mo) => { if (document.querySelector('.splash')) { requestAnimationFrame(() => { window.__spl.upAt = performance.now(); }); window.__spl.upWords = [...document.querySelectorAll('.splash .splash-word')].map((e) => getComputedStyle(e).opacity); mo.disconnect();
    // which hold was asked for: the delay of the timer that had just run when the cover began to leave. Wrapped here, after the
    // pinned clock has put its own setTimeout in place and before the app sets the hold (two frames after this).
    const set = window.setTimeout; let ran = null;
    window.setTimeout = (fn, ms, ...a) => set.call(window, (...x) => { ran = ms; fn(...x); }, ms, ...a);
    const el = document.querySelector('.splash');
    new MutationObserver((__, o) => { if (el.classList.contains('splash-leaving')) { window.__spl.holdAsked = ran; o.disconnect(); } }).observe(el, { attributes: true, attributeFilter: ['class'] });
  } }).observe(document, { childList: true, subtree: true });
  const center = (el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; };
  window.__onLift = (main) => {
      const s = document.querySelector('.splash');
      const duration = main.effect.getTiming().duration;
      const k0 = document.querySelector('[data-pick-day], [data-neu-calm-go]'); window.__spl.keyAt = k0 ? k0.getBoundingClientRect().y : null;
      window.__spl.lid = { at: performance.now(), duration, props: Object.keys(main.effect.getKeyframes()[0]) };
      const all = document.getAnimations().filter((x) => !(x instanceof CSSAnimation) && !(x instanceof CSSTransition) && x.effect.target.closest('.splash, [data-neu-calm]'));
      all.forEach((x) => x.pause());
      const fly = s.querySelector('.splash-fly'); const flying = fly.getAnimations().length > 0;
      for (let k = 0; k <= 20; k++) {
        all.forEach((x) => { x.currentTime = Math.min(duration - 1, (duration * k) / 20); });
        const ask = document.querySelector('.neu-calm-foot'); const n = document.querySelector('.neu-calm-n');
        window.__spl.frames.push({ fly: flying ? center(fly) : null, ask: ask ? +getComputedStyle(ask).opacity : null, n: n ? +getComputedStyle(n).opacity : null });
      }
      all.forEach((x) => { x.currentTime = 0; x.play(); });
  };
  const tick = () => {
    if (!window.__spl.lid || document.querySelector('.splash')) requestAnimationFrame(tick); else window.__spl.gone = performance.now();
  };
  requestAnimationFrame(tick);
}); };
const lifted = (page) => page.waitForFunction(() => window.__spl && window.__spl.gone, null, { timeout: 20_000 }).then(() => page.evaluate(() => window.__spl));
const up = async (page) => { await page.locator('.splash .splash-lid').waitFor(); };
const nameIn = async (page) => { await up(page); await page.waitForTimeout(D.bloom + D.settle + 2 * D.splashStagger + D.press); };
const centerOf = (page, sel) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; });

for (const theme of ['dark', 'light']) {
  test(`first paint is the dot and the message, in the saved ${theme} theme`, async ({ page }) => {
    await page.route('**/assets/HostShellV2-*.js', () => {});   // the app never arrives: what is on screen is the first paint
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((th) => localStorage.setItem('ngw-theme', th), theme);
    await page.goto('?neu=1', { waitUntil: 'domcontentloaded' });
    const m = await page.evaluate(() => {
      const p = document.querySelector('.preboot'); const dot = p.querySelector('.splash-dot'); const msg = p.querySelector('.splash-msg');
      return { bg: getComputedStyle(p).backgroundColor, dot: getComputedStyle(dot).backgroundColor, msg: msg.textContent, msgSeen: +getComputedStyle(msg).opacity,
        words: [...p.querySelectorAll('.splash-word')].map((w) => getComputedStyle(w).opacity), tag: getComputedStyle(p.querySelector('.splash-tag')).opacity };
    });
    expect(m.bg).toBe(rgb(TOK.color[theme].page));
    expect(m.dot).toBe(rgb(TOK.color[theme].accentInk));
    expect(m.msg).toBe('Getting your plan…');
    expect(m.msgSeen).toBe(1);
    expect(m.words.length).toBeGreaterThan(1);
    expect(m.words.every((o) => o === '0'), 'no letters yet').toBe(true);
    expect(m.tag).toBe('0');
  });
}

for (const vp of [[320, 568], [390, 844], [820, 1180], [1440, 900]]) {
  for (const theme of ['dark', 'light']) {
    test(`the name forms around the first paint's dot, inside the frame, at ${vp[0]}x${vp[1]} ${theme}`, async ({ page }) => {
      let release; const gate = new Promise((r) => { release = r; });
      await page.route('**/assets/HostShellV2-*.js', async (route) => { await gate; await route.continue(); });
      await boot(page, { vp, theme, hold: true });
      await page.locator('.preboot .splash-dot').waitFor();
      const before = await centerOf(page, '.preboot .splash-dot');
      release();
      await nameIn(page);
      const after = await centerOf(page, '.splash .splash-dot');
      expect(Math.abs(after[0] - before[0]), 'the dot did not move sideways').toBeLessThanOrEqual(1);
      expect(Math.abs(after[1] - before[1]), 'the dot did not move up or down').toBeLessThanOrEqual(1);
      const m = await page.evaluate(() => {
        const s = document.querySelector('.splash'); const f = s.getBoundingClientRect();
        const text = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
        const parts = [...s.querySelectorAll('.splash-word, .splash-tag > span')].map(text);
        parts.push(s.querySelector('.splash-dot').getBoundingClientRect());
        return { out: parts.filter((r) => r.left < f.left || r.right > f.right || r.top < f.top || r.bottom > f.bottom).length,
          words: [...s.querySelectorAll('.splash-word')].map((w) => +getComputedStyle(w).opacity), msg: +getComputedStyle(s.querySelector('.splash-msg')).opacity,
          names: s.querySelectorAll('.splash-name').length, shadow: getComputedStyle(s.querySelector('.splash-name')).textShadow,
          scroll: document.documentElement.scrollWidth <= innerWidth };
      });
      expect(m.out, 'nothing is cut off').toBe(0);
      expect(m.words.every((o) => o === 1)).toBe(true);
      expect(m.msg, 'the message has left').toBe(0);
      expect(m.names, 'one name: no shadow copy').toBe(1);
      expect(m.shadow).toBe('none');
      expect(m.scroll).toBe(true);
    });
  }
}

for (const [vp, theme] of [[[390, 844], 'dark'], [[390, 844], 'light'], [[820, 1180], 'dark'], [[1440, 900], 'light']]) {
  test(`the cover lifts and the dot drops to Open the plan, days left first, at ${vp[0]}x${vp[1]} ${theme}`, async ({ page }) => {
    await record(page);
    await boot(page, { vp, theme });
    const s = await lifted(page);
    expect(s.lid.duration).toBe(D.coverLift);
    expect(s.lid.props).toContain('transform');
    expect(s.lid.at - s.upAt, 'held before it lifts').toBeGreaterThanOrEqual(D.splashHold - 50);
    expect(s.holdAsked, 'the full hold').toBe(D.splashHold);
    const flown = s.frames.filter((f) => f.fly);
    expect(flown.length, 'the dot flew, frame by frame').toBeGreaterThan(5);
    const led = await centerOf(page, '[data-neu-calm-go] .neu-led');
    const last = flown[flown.length - 1].fly;
    expect(Math.hypot(last[0] - led[0], last[1] - led[1]), 'it lands on the light').toBeLessThanOrEqual(6);
    for (let i = 1; i < flown.length; i++) expect(flown[i].fly[1] + 1, 'it only drops').toBeGreaterThanOrEqual(flown[i - 1].fly[1]);
    expect(s.frames[0].n, 'the number is there as the cover starts').toBe(1);
    expect(s.frames[0].ask, 'the one thing is not yet').toBe(0);
    await expect(page.locator('.neu-calm-ask')).toHaveCSS('opacity', '1');
    await expect(page.locator('[data-neu-calm-go] .neu-led')).toBeVisible();
    await expect(page.locator('.neu-calm-n'), 'the count-down ran to the days left').toHaveText('7');
    await expect(page.locator('.splash-fly')).toHaveCount(0);
  });
}

// A machine too busy to land a frame while the cover lifts (WebKit under load missed it five ways, 12/28/2026): the main thread is
// held from the moment the lift is made until it is over. Registered before the clock is pinned, so it keeps a clock that moves.
const stallAtLift = (page) => page.addInitScript((ms) => {
  const now = performance.now.bind(performance); const animate = Element.prototype.animate;
  Element.prototype.animate = function (...x) {
    const a = animate.apply(this, x);
    if (this.matches('.splash-lid')) queueMicrotask(() => { const end = now() + ms; while (now() < end) { /* no frame lands */ } });
    return a;
  };
}, D.coverLift + D.settle);

test('the lift is measured even when no frame lands while it runs', async ({ page }) => {
  await record(page);
  await stallAtLift(page);
  await boot(page);
  const s = await lifted(page);
  expect(s.lid && s.lid.duration).toBe(D.coverLift);
  expect(s.frames.filter((f) => f.fly).length).toBeGreaterThan(5);
  expect(s.frames[0].ask, 'the one thing is not yet').toBe(0);
});

// A slow device: the app is still starting after it has mounted the cover, and paints nothing until it is done. Not on the pinned
// clock: the busy wait needs a performance.now that moves.
test('the hold is counted from when the cover is seen, not from when it was mounted', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await onLift(page);
  await page.addInitScript((busy) => {
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    window.__held = {};
    new MutationObserver((_, mo) => {
      if (!document.querySelector('.splash')) return;
      mo.disconnect();
      const end = performance.now() + busy; while (performance.now() < end) { /* the start-up still running */ }
      requestAnimationFrame(() => { window.__held.seen = performance.now(); });
      window.__onLift = () => { window.__held.lift = performance.now(); };
    }).observe(document, { childList: true, subtree: true });
  }, D.splashHold + D.splashHoldReduced);
  await page.goto('?neu=1');
  await page.waitForFunction(() => window.__held && window.__held.lift, null, { timeout: 20_000 });
  const h = await page.evaluate(() => window.__held);
  expect(h.lift - h.seen, 'seen for the whole hold').toBeGreaterThanOrEqual(D.splashHold - 50);
});

test('the count-down waits under the cover and starts with the lift', async ({ page }) => {
  await boot(page, { hold: true });
  await nameIn(page);
  await page.waitForTimeout(D.splashHold);
  await expect(page.locator('.neu-calm-n'), 'still at its start').not.toHaveText('7');
  await page.mouse.click(2, 2);
  await expect(page.locator('.neu-calm-n')).toHaveText('7');
});

test('a tap skips: the cover lifts over the fast move', async ({ page }) => {
  await record(page);
  await boot(page, { hold: true });
  await nameIn(page);
  await page.mouse.click(195, 300);
  const s = await lifted(page);
  expect(s.lid.duration).toBe(D.pageFlip);
  await expect(page.locator('[data-neu-calm]'), 'the tap did not open the plan').toBeVisible();
});

for (const key of ['Enter', 'Escape', 'a']) {
  test(`the ${key} key skips and does not also act on the screen beneath`, async ({ page }) => {
    await record(page);
    await boot(page, { hold: true });
    await nameIn(page);
    await page.keyboard.press(key);
    const s = await lifted(page);
    expect(s.lid.duration).toBe(D.pageFlip);
    await expect(page.locator('[data-neu-calm]')).toBeVisible();
  });
}

// ONCE A SESSION, AND NEVER ON THE DAY (owner 12/26/2026, "Use Opus rule"). One rule (src/splashDue.js), read by the first paint's
// script and by the app, so both are measured: what index.html draws with the app held back, and whether the app ever mounts a cover.
const watch = (page) => page.addInitScript(() => {
  window.__cover = false;
  new MutationObserver((_, mo) => { if (document.querySelector('.splash')) { window.__cover = true; mo.disconnect(); } }).observe(document, { childList: true, subtree: true });
});
const firstPaint = async (page) => {
  await page.route('**/assets/HostShellV2-*.js', () => {});
  await page.reload({ waitUntil: 'domcontentloaded' });
  const m = await page.evaluate(() => {
    const p = document.querySelector('.preboot');
    return { stage: getComputedStyle(p.querySelector('.splash-stage')).display, msg: getComputedStyle(p.querySelector('.preboot-msg')).display, bg: getComputedStyle(p).backgroundColor };
  });
  await page.unroute('**/assets/HostShellV2-*.js');
  return m;
};
const cover = async (page) => { await settled(page); return page.evaluate(() => window.__cover); };
const PLAIN = (theme) => ({ stage: 'none', msg: 'block', bg: rgb(TOK.color[theme].page) });

test('the cover plays once a session: a reload, even one during the hold, does not replay it', async ({ page }) => {
  await watch(page);
  await boot(page, { theme: 'light' });
  await up(page);
  expect(await firstPaint(page), 'first paint on the reload').toEqual(PLAIN('light'));
  await page.reload();
  expect(await cover(page), 'no cover on the reload').toBe(false);
});

test('a new session plays it again', async ({ page, context }) => {
  await watch(page);
  await boot(page);
  await up(page);
  const tab = await context.newPage();
  await boot(tab);
  await up(tab);   // a new tab is a new session: its cover mounts
});

for (const [name, event] of [['the day itself', PLAN({ date: NOW })], ['the middle day of a trip', PLAN({ date: '2026-12-13', endDate: '2026-12-15' })]]) {
  test(`never on event day: ${name}`, async ({ page }) => {
    await watch(page);
    await boot(page, { event });
    expect(await firstPaint(page), 'first paint').toEqual(PLAIN('dark'));
    await page.reload();
    expect(await cover(page), 'no cover').toBe(false);
  });
}

test('the day after, it plays', async ({ page }) => {
  await watch(page);
  await boot(page, { event: PLAN({ date: '2026-12-13' }) });
  expect(await cover(page)).toBe(true);
});

// ONE DECISION (review, 12/26/2026): the first paint decides and the app reads what it drew, so the two cannot disagree.
test('an alert that links to today\'s event: no cover, though the last plan she had open is a week away', async ({ page }) => {
  await watch(page);
  await boot(page);
  await settled(page);
  await page.evaluate((e) => {
    const k = 'ngw-hostv2-custom-events'; localStorage.setItem(k, JSON.stringify([...JSON.parse(localStorage.getItem(k)), e]));
    sessionStorage.removeItem('ngw-splash-shown');
  }, PLAN({ id: 'spl-today', name: 'Block Party', date: NOW }));
  await page.goto('?neu=1&event=spl-today');
  expect(await cover(page), 'no cover').toBe(false);
  await expect(page.getByText('Block Party').first(), 'it opened the linked event').toBeAttached();
});

test('the first paint\'s script never arrives: the plain dot, then the app, no late cover', async ({ page }) => {
  await page.route('**/splash-boot*.js', (r) => r.abort());
  await watch(page);
  await boot(page);
  expect(await cover(page)).toBe(false);
  await expect(page.locator('[data-neu-calm-go]')).toBeVisible();
});

// THE COVER NEVER TRAPS THE APP: whatever goes wrong with it, the app is there and answers a tap.
const opens = async (page) => {
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('#app')).not.toHaveAttribute('inert', /.*/);
  await page.locator('[data-neu-calm-go]').click();
  await expect(page.locator('[data-neu-calm]')).toHaveCount(0);
};
for (const [name, breakIt] of [
  ['the lift throws', () => { const a = Element.prototype.animate; Element.prototype.animate = function (...x) { if (this.matches('.splash-lid')) throw new TypeError('no'); return a.apply(this, x); }; }],
  ['a browser with no document.getAnimations', () => { delete Document.prototype.getAnimations; document.getAnimations = undefined; }],
  ['the lift never finishes', () => { const a = Element.prototype.animate; Element.prototype.animate = function (...x) { const r = a.apply(this, x); if (this.matches('.splash-lid')) r.pause(); return r; }; }],
  ['a tab opened in the background: no frame until it is looked at', () => {
    const raf = window.requestAnimationFrame; const held = [];
    window.requestAnimationFrame = (f) => held.push(f);
    setTimeout(() => { window.requestAnimationFrame = raf; held.forEach((f) => raf(f)); }, 3000);
  }],
  ['storage is blocked', () => { for (const k of ['sessionStorage', 'localStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('blocked', 'SecurityError'); } }); }],
]) {
  test(`never a trap: ${name}`, async ({ page }) => {
    await watch(page);
    if (name === 'storage is blocked') {
      await page.addInitScript(breakIt);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('?neu=1');
      expect(await cover(page), 'with nothing to remember, it plays').toBe(true);
      await expect(page.locator('.splash')).toHaveCount(0);
      await expect(page.locator('#app')).not.toHaveAttribute('inert', /.*/);
      return;
    }
    await boot(page);              // seeds the plan
    await settled(page);
    await page.addInitScript(breakIt);
    await page.evaluate(() => sessionStorage.removeItem('ngw-splash-shown'));
    await page.reload();
    await up(page);
    await opens(page);
  });
}

for (const vp of [[390, 844], [1440, 900]]) {
  test(`with no date the dot lands on ${PICK_THE_DAY}, at ${vp[0]}x${vp[1]}`, async ({ page }) => {
    await record(page);
    await boot(page, { vp, event: PLAN({ date: '' }) });
    const s = await lifted(page);
    const flown = s.frames.filter((f) => f.fly);
    expect(flown.length).toBeGreaterThan(5);
    const key = page.getByRole('button', { name: PICK_THE_DAY, exact: true }).filter({ visible: true }).first();
    const b = await key.boundingBox();
    const [x, y] = flown[flown.length - 1].fly;
    // the screen's name goes into the first plate while the cover is still down, so nothing under it moves (rail stage)
    expect(Math.abs(b.y - s.keyAt), 'the key is where it was when the cover started to lift: ' + [s.keyAt, b.y]).toBeLessThanOrEqual(1);
    expect(x > b.x && x < b.x + b.width / 2 && Math.abs(y - (b.y + b.height / 2)) <= 4, 'the dot lands on the light before the words: ' + [x, y] + ' in ' + JSON.stringify(b)).toBe(true);
    await expect(page.locator('.splash-fly')).toHaveCount(0);
  });
}

test('reduced motion: held shorter, faded, nothing moves', async ({ page }) => {
  await record(page);
  await boot(page, { reduced: true });
  const s = await lifted(page);
  expect(s.upWords.length).toBeGreaterThan(1);
  expect(s.upWords, 'the name is there at once').toEqual(s.upWords.map(() => '1'));
  expect(s.lid.duration).toBe(D.splashFade);
  expect(s.lid.props).toContain('opacity');
  expect(s.lid.props).not.toContain('transform');
  expect(s.lid.at - s.upAt, 'held').toBeGreaterThanOrEqual(D.splashHoldReduced - 50);
  // read from the timer, not the wall clock: a busy machine adds its own time to any measured wait
  expect(s.holdAsked, 'the shorter hold').toBe(D.splashHoldReduced);
  expect(D.splashHoldReduced).toBeLessThan(D.splashHold);
  expect(s.frames.some((f) => f.fly), 'no flying dot').toBe(false);
  await settled(page);
  await expect(page.locator('.neu-calm-n')).toHaveText('7');
});

if (process.env.SPL_SHOTS) {
// Renders for a person to look at. They exist only when SPL_SHOTS names a folder, so no run reports them as skipped.
for (const vp of [[320, 568], [390, 844], [820, 1180], [1440, 900]]) {
  for (const theme of ['dark', 'light']) {
    test(`renders ${vp[0]}x${vp[1]} ${theme}`, async ({ page }) => {
      mkdirSync(process.env.SPL_SHOTS, { recursive: true });
      const shot = (n) => page.screenshot({ path: `${process.env.SPL_SHOTS}/${vp[0]}-${theme}-${n}.png` });
      await page.route('**/assets/HostShellV2-*.js', () => {});
      await boot(page, { vp, theme });
      await page.locator('.preboot .splash-dot').waitFor();
      await shot('1-paint');
      await page.unroute('**/assets/HostShellV2-*.js');
      await page.goto('?neu=1&splashhold');
      await nameIn(page);
      await shot('2-name');
      // freeze the lift part way, then at its end
      await page.mouse.click(2, 2);
      await page.locator('.splash-fly').waitFor({ state: 'attached' });
      await page.evaluate((t) => document.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation)) { a.pause(); a.currentTime = t; } }), D.pageFlip * 0.45);
      await shot('3-lifting');
      await page.evaluate(() => document.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation)) a.play(); }));
      await settled(page);
      await page.waitForTimeout(D.litBreath / 2);
      await shot('4-open');
    });
  }
}

// The two variants, for a person to look at: the lift part way and the screen it lands on.
for (const [vp, theme] of [[320, 568], [390, 844], [820, 1180], [1440, 900]].flatMap((v) => ['dark', 'light'].map((t) => [v, t]))) {
  for (const variant of ['day', 'nodate']) {
    test(`renders ${variant} ${vp[0]}x${vp[1]} ${theme}`, async ({ page }) => {
      mkdirSync(process.env.SPL_SHOTS, { recursive: true });
      const shot = (n) => page.screenshot({ path: `${process.env.SPL_SHOTS}/${vp[0]}-${theme}-${variant}-${n}.png` });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      if (variant === 'day') {
        await page.route('**/assets/HostShellV2-*.js', () => {});
        await boot(page, { vp, theme, event: PLAN({ date: NOW }) });
        await page.locator('.preboot-msg').waitFor();
        await shot('1-paint');
        await page.unroute('**/assets/HostShellV2-*.js');
        await page.reload();
        await settled(page);
        await page.waitForTimeout(D.litBreath / 2);
        await shot('4-open');
        return;
      }
      await boot(page, { vp, theme, event: PLAN({ date: '' }) });
      await page.goto(`?neu=1&splashhold&theme=${theme}`);
      await nameIn(page);
      await page.mouse.click(2, 2);
      await page.locator('.splash-fly').waitFor({ state: 'attached' });
      await page.evaluate((t) => document.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) { a.pause(); a.currentTime = t; } }), D.pageFlip * 0.6);
      await shot('3-lifting');
      await page.evaluate(() => document.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation)) a.play(); }));
      await settled(page);
      await page.waitForTimeout(D.litBreath / 2);
      await shot('4-open');
    });
  }
}
}
