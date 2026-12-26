// ─── THE SPLASH: A BLUE DOT, THE NAME, THE COVER LIFTS, THE DOT DROPS TO THE LIGHT (owner 12/26/2026, "Build No shadow") ───────────
// Replaces the dark carbon splash (R13) and its falling period (theSplashPeriodDrops.spec.mjs, retired with it). Measured in a real
// browser, motion on unless it says otherwise. Every time and size expected here is read from neuTokens.json, never typed.
//   first paint  the saved theme's page color, only the dot (where the period will sit) and "Getting your plan…"
//   name         the name forms around that dot; the dot does not move; no shadow copy of the name exists
//   lift         held splashHold, then the cover lifts over coverLift; the dot lands on the first screen's light
//   days first   the days left are there as the cover starts to move; the one thing and the key come in behind the dot
//   lands on     "Open the plan", "Up first" on the day, "Pick the day" with no date
//   skip         a tap or a key lifts it over pageFlip; the key does not also open the plan
//   reduced      held splashHoldReduced, faded over splashFade, nothing moves, no flying dot
import { test, expect, settled, pinToday } from './fixtures.mjs';
import { bootMorning, EV, TODAY } from './theMorningFixture.mjs';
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

// The lift, read as soon as it starts: every one of its animations is paused and stepped through, so the path is measured the
// same on a slow machine as a fast one, then played from the beginning. `upAt` is the moment the splash entered the page.
const record = (page) => page.addInitScript(() => {
  window.__spl = { frames: [], lid: null, upAt: null };
  new MutationObserver((_, mo) => { if (document.querySelector('.splash')) { window.__spl.upAt = performance.now(); window.__spl.upWords = [...document.querySelectorAll('.splash .splash-word')].map((e) => getComputedStyle(e).opacity); mo.disconnect(); } }).observe(document, { childList: true, subtree: true });
  const center = (el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; };
  const tick = () => {
    const s = document.querySelector('.splash');
    const lid = s && s.querySelector('.splash-lid');
    const main = lid && lid.getAnimations().find((x) => !(x instanceof CSSAnimation));
    if (main && !window.__spl.lid) {
      const duration = main.effect.getTiming().duration;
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
    }
    if (window.__spl.upAt == null || s) requestAnimationFrame(tick); else window.__spl.gone = performance.now();
  };
  requestAnimationFrame(tick);
});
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
    // the pinned clock's shim serves performance.now, and reads up to a tenth short on a loaded machine
    expect(s.lid.at - s.upAt, 'held before it lifts').toBeGreaterThanOrEqual(D.splashHold - 150);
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

test('on the day the dot lands on Up first', async ({ page }) => {
  await record(page);
  const event = { ...EV, timeline: [] };
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await bootMorning(page, { width: 390, height: 844 }, { event });
  await page.evaluate(() => sessionStorage.removeItem('ngw-neu-calm-seen'));
  expect(event.date).toBe(TODAY);
  await page.locator('[data-neu-up-first]').waitFor();
  const s = await page.evaluate(() => window.__spl);
  const flown = s.frames.filter((f) => f.fly);
  expect(flown.length).toBeGreaterThan(5);
  const dot = await centerOf(page, '[data-neu-up-first] > .neu-light');
  const last = flown[flown.length - 1].fly;
  expect(Math.hypot(last[0] - dot[0], last[1] - dot[1])).toBeLessThanOrEqual(6);
});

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
  expect(s.lid.at - s.upAt, 'shorter than with motion').toBeLessThan(D.splashHold);
  expect(s.frames.some((f) => f.fly), 'no flying dot').toBe(false);
  await settled(page);
  await expect(page.locator('.neu-calm-n')).toHaveText('7');
});

// Renders for a person to look at. Skipped unless SPL_SHOTS names a folder.
for (const vp of [[320, 568], [390, 844], [820, 1180], [1440, 900]]) {
  for (const theme of ['dark', 'light']) {
    test(`renders ${vp[0]}x${vp[1]} ${theme}`, async ({ page }) => {
      test.skip(!process.env.SPL_SHOTS, 'renders are asked for with SPL_SHOTS');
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
for (const theme of ['dark', 'light']) {
  for (const variant of ['day', 'nodate']) {
    test(`renders ${variant} 390x844 ${theme}`, async ({ page }) => {
      test.skip(!process.env.SPL_SHOTS, 'renders are asked for with SPL_SHOTS');
      mkdirSync(process.env.SPL_SHOTS, { recursive: true });
      const shot = (n) => page.screenshot({ path: `${process.env.SPL_SHOTS}/390-${theme}-${variant}-${n}.png` });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      if (variant === 'day') await bootMorning(page, { width: 390, height: 844 }, { theme });
      else await boot(page, { theme, event: PLAN({ date: '' }) });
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
