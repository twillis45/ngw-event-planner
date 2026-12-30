// ─── THE RAIN ALERT IS ONE SLIM ROW (owner 12/28/2026, "go": ALERT-fable) ──────────────────────────────────────
// Depth look. One row, the whole row taps: the fact in bold, then the one thing to know; amber only for an outdoor event
// with no rain plan (a thicker ring in light); a phone and a wide screen always, an upright iPad only while it needs her;
// the drops fall five times after the opening screen has gone, and not at all under Reduce Motion. The same reads check the
// three faults of the Galaxy markup: the line stays on the screen, no header key lies on it at any scroll, the runway's
// last mark and the day's dot stand at least 4px apart. Forecast staged by route interception, never a live service.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { stageWeather } from './weatherStage.mjs';

test.use({ hasTouch: true });

const ISO = dateIn(2);
const EV = (extra = {}) => ({
  id: 'wx-row', name: 'Vida’s Sunday Brunch', type: 'Brunch', date: ISO, startTime: '11:00', startTimeSource: 'host',
  createdAt: new Date(Date.now() - 40 * 864e5).toISOString(), venue: 'Watkins Park', venueCity: 'Annapolis', venueState: 'MD',
  indoorOutdoor: 'outdoor', guestMode: 'count', guestCount: 12, guests: [], vendors: [], budget: [],
  timeline: [['Pick the cake', 30], ['Buy candles', 3], ['Set up tables', 0]].map(([task, leadDays], i) => ({ id: 't' + i, task, leadDays })),
  ...extra,
});
const INDOOR = { indoorOutdoor: 'indoor', venue: 'Elm Court Hall' };

const boot = async (page, { width, height, theme = 'light', ev = EV(), splash = false }) => {
  await page.setViewportSize({ width, height: height || (width >= 1180 ? (width === 1180 ? 820 : 900) : width >= 600 ? 1180 : 780) });
  await stageWeather(page, ev.date);
  await page.addInitScript(([e, t, s]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    if (!s) sessionStorage.setItem('ngw-splash-shown', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', t);
  }, [ev, theme, splash]);
  await page.goto(splash ? '?neu=1&splashhold' : '?neu=1');   // ?splashhold keeps the cover up until a tap

  if (!splash) await settled(page);   // a held cover never settles: that test waits for its own row
};

// The row as drawn.
const read = (page) => page.locator('[data-weather-alert]').evaluate((row) => {
  const cs = getComputedStyle(row), r = row.getBoundingClientRect();
  const text = (s) => (row.querySelector(s) || {}).textContent || '';
  const fits = [...row.querySelectorAll('.wx-line, .wx-sub')].every((e) => { const b = e.getBoundingClientRect(); return e.scrollWidth <= Math.ceil(b.width) + 1 && b.right <= r.right + 0.5; });
  return {
    title: text('.wx-line'), sub: text('.wx-sub'), left: r.left, right: r.right, height: r.height, vw: innerWidth, fits,
    ring: parseFloat(cs.borderTopWidth), ringColor: cs.borderTopColor, lit: !!row.querySelector('.neu-light.is-needs'),
    buttons: row.querySelectorAll('button').length, glyph: row.querySelector('.wx-glyph svg').getBoundingClientRect().width,
  };
});

// Every scroll position of the page: no key of the header lies on the alert or on any header text; the runway's ends stand apart.
const scrollFaults = (page) => page.evaluate(async () => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const scrollers = [document.scrollingElement, ...document.querySelectorAll('*')].filter((e) => e && e.scrollHeight - e.clientHeight > 4 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY)));
  const drawn = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const faults = new Set();
  const check = (at) => {
    const keys = [...document.querySelectorAll('.phone-search-slot button, [data-rename-btn]')].filter(drawn);
    const words = [...document.querySelectorAll('[data-weather-alert], .board[data-shell-view="next"] .tt-title .tt-name, .board[data-shell-view="next"] .pulse-ends > span, .board[data-shell-view="next"] .pulse-line, .board[data-shell-view="next"] .mega')].filter(drawn);
    for (const k of keys) for (const w of words) if (!w.contains(k) && hit(k.getBoundingClientRect(), w.getBoundingClientRect())) faults.add(at + ': ' + (k.getAttribute('aria-label') || k.textContent).trim().slice(0, 20) + ' on ' + w.className);
    const day = document.querySelector('.board .pulse-day');
    if (drawn(day)) for (const m of document.querySelectorAll('.board .pulse-mk')) if (drawn(m)) {
      const a = m.getBoundingClientRect(), d = day.getBoundingClientRect();
      if (d.left - a.right < 4 && a.right <= d.right) faults.add('dots ' + (d.left - a.right).toFixed(1));
    }
  };
  check('rest');
  for (const s of scrollers) {
    for (let y = 8; y <= s.scrollHeight - s.clientHeight; y += 8) { s.scrollTop = y; await frame(); check('scroll ' + y); }
    s.scrollTop = 0; await frame();
  }
  return [...faults].slice(0, 6);
});

const UPRIGHT_IPAD = 820;
for (const theme of ['light', 'dark']) {
  for (const width of [320, 360, 390, 412, 820, 1180, 1440]) {
    test(`outdoor, no rain plan: one amber row that opens the rain plan (${theme} ${width})`, async ({ page }) => {
      await boot(page, { width, theme });
      await expect(page.locator('[data-weather-alert]')).toBeVisible();
      await page.screenshot({ path: `test-results/rain-row/outdoor-${theme}-${width}.png`, animations: 'disabled' });
      const m = await read(page);
      expect(m.title).toBe('Rain on the day, 2 PM–6 PM');
      expect(m.sub).toBe('No rain plan yet · Make the plan');
      expect(m.lit, 'the needs light').toBe(true);
      expect(m.ring, 'the amber ring').toBe(theme === 'light' ? 2 : 1);
      expect(m.ringColor).not.toBe('rgba(0, 0, 0, 0)');
      expect(m.buttons, 'the whole row is the one tap').toBe(1);
      expect(m.glyph).toBe(26);
      expect(m.left).toBeGreaterThanOrEqual(0);
      expect(m.right, 'the row ends on the screen').toBeLessThanOrEqual(m.vw);
      expect(m.fits, 'no word is cut or runs out').toBe(true);
      if (width >= 390) expect(m.height, 'slim').toBeLessThanOrEqual(66);
      expect(await scrollFaults(page)).toEqual([]);
      if (width >= 1180) expect(await page.evaluate(() => {
        const row = document.querySelector('[data-weather-alert]').getBoundingClientRect();
        return document.querySelector('.board[data-shell-view="next"]').getBoundingClientRect().top - row.bottom;
      }), 'air between the row and the plates').toBeGreaterThanOrEqual(10);
      if (width === 1440) await expect(page.locator('[data-budget-plan]:visible').first(), 'the lit key is still whole at rest').toBeInViewport({ ratio: 1 });
      await page.locator('[data-weather-alert] .wxpill-head').click();
      await expect(page.locator('#sheet-title')).toHaveText('If it rains');
    });

    for (const [name, extra, sub] of [['indoor', INDOOR, 'Guests may need extra time to get there'], ['plan set', { rainPlan: 'Move it indoors' }, 'Rain plan: Move it indoors']]) {
      test(`${name}: no amber, and an upright iPad stays quiet (${theme} ${width})`, async ({ page }) => {
        await boot(page, { width, theme, ev: EV(extra) });
        if (width === UPRIGHT_IPAD) {
          await expect(page.locator('.board[data-shell-view="next"]')).toBeVisible();
          await page.waitForLoadState('networkidle');
          await expect(page.locator('[data-weather-alert]:visible')).toHaveCount(0);
          return;
        }
        await expect(page.locator('[data-weather-alert]')).toBeVisible();
        await page.screenshot({ path: `test-results/rain-row/${name.replace(' ', '-')}-${theme}-${width}.png`, animations: 'disabled' });
        const m = await read(page);
        expect(m.title).toBe(name === 'indoor' ? 'Rain on the day · 80% chance' : 'Rain on the day, 2 PM–6 PM');
        expect(m.sub).toBe(sub);
        expect(m.lit).toBe(false);
        expect(m.ringColor).toBe('rgba(0, 0, 0, 0)');
        expect(m.right).toBeLessThanOrEqual(m.vw);
        expect(m.fits).toBe(true);
        const head = page.locator('[data-weather-alert] .wxpill-head');
        await expect(head).toHaveAttribute('aria-expanded', 'false');
        await head.click();
        await expect(head).toHaveAttribute('aria-expanded', 'true');
        await expect(page.locator('[data-weather-alert] .wx-body')).toBeVisible();
      });
    }
  }
}

// The day decides the plate's height: an event by a holiday has one more line ("New Year's Day prices"). With the row up and that line due, the
// lit key is still whole, and the reason is one tap down. The clock is pinned, so this runs on that day whatever day it is run (12/30/2026).
for (const theme of ['light', 'dark']) {
  test(`by a holiday, the lit key is whole and the date’s reason waits in the fold (${theme} 1440)`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-30T10:00:00'));
    await boot(page, { width: 1440, theme, ev: EV({ date: '2027-01-01' }) });
    await expect(page.locator('[data-weather-alert]')).toBeVisible();
    await expect(page.locator('[data-budget-plan]:visible').first()).toBeInViewport({ ratio: 1 });
    const why = page.locator('[data-budget-why]:visible').first();
    await expect(why.locator('[data-budget-premium]')).toBeHidden();
    await why.locator('summary').click();
    await expect(why.locator('[data-budget-premium]')).toBeVisible();
    await expect(page.locator('[data-budget-premium]'), 'said once').toHaveCount(1);
  });
}

// Owner, 12/30/2026, "pin it now": with the row up beside the sidebar, the budget key sat under the screen on a sideways iPad and a short desktop.
// It is pinned to the foot of its plate: whole and uncovered at rest, and everything above it in the page still scrolls clear of it.
// Uncovered = the element answers at its own middle and near its corners.
const onTop = (loc) => loc.evaluate((el) => {
  const r = el.getBoundingClientRect(), dx = Math.min(r.width / 4, r.height / 2), dy = r.height / 4;
  return [[r.left + r.width / 2, r.top + r.height / 2], [r.left + dx, r.top + dy], [r.right - dx, r.bottom - dy]]
    .every(([x, y]) => el.contains(document.elementFromPoint(x, y)));
});
const clearOnScroll = async (loc, what) => {
  await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await expect.poll(() => onTop(loc), what).toBe(true);
};
for (const theme of ['light', 'dark']) {
  for (const [width, height] of [[1180, 820], [1024, 768], [1366, 768], [1280, 720]]) {
    for (const [day, now, ev] of [['ordinary day', null, {}], ['by a holiday', '2026-12-30T10:00:00', { date: '2027-01-01' }]]) {
      test(`rain row up, ${day}: the budget key is pinned whole and the fold stays reachable (${theme} ${width}x${height})`, async ({ page }) => {
        if (now) await page.clock.setFixedTime(new Date(now));
        await boot(page, { width, height, theme, ev: EV(ev) });
        await expect(page.locator('[data-weather-alert]')).toBeVisible();
        const key = page.locator('[data-budget-plan]:visible').first();
        await expect(key).toBeInViewport({ ratio: 1 });
        await expect.poll(() => onTop(key), 'nothing lies on the key').toBe(true);
        await page.screenshot({ path: `test-results/rain-row/pinned-${day.replace(/ /g, '-')}-${theme}-${width}x${height}.png`, animations: 'disabled' });
        const why = page.locator('[data-budget-why]:visible').first();
        await clearOnScroll(why.locator('summary'), '“How we got these” scrolls clear of the key');
        await why.locator('summary').click();
        const lines = why.locator('p:visible');
        expect(await lines.count(), 'premise: the fold has lines').toBeGreaterThan(0);
        for (let i = 0; i < await lines.count(); i++) await clearOnScroll(lines.nth(i), 'fold line ' + i + ' scrolls clear of the key');
        await expect(key).toBeInViewport({ ratio: 1 });
      });
    }
  }
}

// A long plan is shown whole: it wraps, and no word of it is cut or runs off the row (batch 2, 12/29/2026).
const LONG_PLAN = 'Move food, seating and the cake into the picnic shelter by the lot, run power from the north post, and text guests the new parking note.';
for (const width of [320, 390, 820, 1440]) {
  test(`a long rain plan is shown whole (${width})`, async ({ page }) => {
    await boot(page, { width, ev: EV({ rainPlan: LONG_PLAN }) });
    if (width === UPRIGHT_IPAD) return;   // the upright iPad shows the row only while it needs her
    await expect(page.locator('[data-weather-alert]')).toBeVisible();
    await page.screenshot({ path: `test-results/rain-row/long-plan-${width}.png`, animations: 'disabled' });
    const m = await read(page);
    expect(m.sub).toBe('Rain plan: ' + LONG_PLAN);
    expect(m.fits).toBe(true);
    expect(await page.locator('[data-weather-alert] .wx-sub').evaluate((e) => e.scrollHeight - e.clientHeight), 'nothing clipped').toBeLessThanOrEqual(1);
    expect(await scrollFaults(page)).toEqual([]);
  });
}

test('the flat look: the last mark stands clear of the day’s dot', async ({ page }) => {
  await boot(page, { width: 390 });
  await page.goto('?neu=0');
  await settled(page);
  const gaps = await page.locator('.board .pulse-track').first().evaluate((t) => {
    const d = t.querySelector('.pulse-day').getBoundingClientRect();
    return [...t.querySelectorAll('.pulse-mk')].map((m) => d.left - m.getBoundingClientRect().right);
  });
  expect(gaps.length, 'premise: the runway has marks').toBeGreaterThan(0);
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(4);
});

// The drops' own animations, as the browser runs them.
const drops = (page) => page.locator('[data-weather-alert] .wx-fall').evaluateAll((els) => els.map((e) => {
  const a = e.getAnimations()[0]; if (!a) return null;
  const t = a.effect.getTiming(); return [t.duration, t.iterations, t.delay];
}));

test('the drops wait for the opening screen, then fall five times one after another', async ({ page }) => {
  await boot(page, { width: 390, splash: true });
  await expect(page.locator('[data-weather-alert]')).toBeAttached();
  await expect(page.locator('.splash'), 'premise: the opening screen is still up').toHaveCount(1);
  expect(await drops(page), 'nothing moves under the opening screen').toEqual([null, null, null]);
  await page.locator('.splash').click();
  await expect(page.locator('.splash')).toHaveCount(0);
  expect(await drops(page)).toEqual([[900, 5, 350], [900, 5, 500], [900, 5, 650]]);
});

test('Reduce Motion: the drops are still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await boot(page, { width: 390 });
  await expect(page.locator('[data-weather-alert]')).toBeVisible();
  expect(await drops(page)).toEqual([null, null, null]);
});
