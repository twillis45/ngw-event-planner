// ─── NEXT STEP'S HEADER IS ONE ROW, ON THE TABS' LINE (owner 12/28/2026, "A" for HDR-options.png) ──────────────────
// In the depth look on a phone: the name, the pencil, Settings and Search share one row at --neu-col-name-top, the line the
// other tabs' names stand on; the pencil is the same key shape as the two beside it; the date is not said twice (the header's
// date line hides while the big countdown shows it); the runway ends "The day"; no .empty block has a fill; "Open Calls to
// make" is the one lit key. It repairs e5ae35dd0's finding (an open call is not green) for this look: no panel either.
// Every check is a relationship read off the page, never a pinned coordinate. Its own viewports, 360, 390 and 412 in both themes, then iPad and wide.
import { test, expect, settled } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

// A phone has a finger: the pencil is drawn for a coarse pointer only.
test.use({ hasTouch: true, isMobile: true });

const pad = (n) => String(n).padStart(2, '0');
const inDays = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const vendor = (id, category, arrivalTime) => ({ id, name: 'Test ' + category, category, status: 'Booked', email: id + '@example.com', coiStatus: 'n/a', arrivalTime });
const plan = (name, days = 356) => ({
  id: 'hdr-bday', name, type: 'Birthday', createdAt: inDays(-1), date: inDays(days), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: Array.from({ length: 8 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: 'Yes', email: 'g' + i + '@example.com', table: 1 })),
  vendors: [vendor('v1', 'Venue', '15:00'), vendor('v2', 'DJ', '15:30'), vendor('v3', 'Catering', '15:30')], budget: [],
  timeline: [['Pick the cake', 40], ['Buy candles', 7], ['Set up tables', 1]].map(([task, leadDays], i) => ({ id: 't' + i, task, leadDays })),
  totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', foodChoices: {},
});

const boot = async (page, theme, width, ev, height = 780) => {
  await page.setViewportSize({ width, height });
  await page.addInitScript(([e, t]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', t);
  }, [ev, theme]);
  await page.goto('?neu=1');
  await settled(page);
  await page.waitForTimeout(600);
};

// The boxes of what is drawn, read in one pass.
const read = (page) => page.evaluate(() => {
  const box = (s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, radius: getComputedStyle(e).borderTopLeftRadius }; };
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;left:0;top:var(--neu-col-name-top);width:1px;height:1px';
  document.querySelector('.stagewrap').appendChild(probe);
  const line = probe.getBoundingClientRect().top; probe.remove();
  return {
    line,
    name: box('.board[data-shell-view="next"] .tt-title'), pencil: box('.board[data-shell-view="next"] [data-rename-btn]'),
    gear: box('.phone-search-slot [data-settings-key]'), search: box('.phone-search-slot [data-phone-search]'),
    track: box('.board .pulse-track'), count: box('.board .mega'), key: box('.board .empty button'),
    dateLine: box('.board [data-tt-when-door]') || box('.board .tt-r1 > span:not(.tt-chip):not(.tt-wx-slot)'),
    ends: (document.querySelector('.board .pulse-ends > span:last-child') || {}).textContent,
    emptyFills: [...document.querySelectorAll('.board .empty')].map((e) => getComputedStyle(e).backgroundColor),
    lit: [...document.querySelectorAll('.board .neu-af-cta, .shell-cta .neu-af-cta')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()),
    sideways: document.documentElement.scrollWidth > window.innerWidth,
  };
});
const overlaps = (m) => {
  const all = ['name', 'pencil', 'gear', 'search', 'track', 'count', 'key'].filter((k) => m[k]);
  return all.flatMap((a, i) => all.slice(i + 1).filter((b) => Math.min(m[a].r, m[b].r) - Math.max(m[a].l, m[b].l) > 0.5 && Math.min(m[a].b, m[b].b) - Math.max(m[a].t, m[b].t) > 0.5).map((b) => a + '/' + b));
};

for (const theme of ['light', 'dark']) {
  for (const width of [360, 390, 412]) {
    test(`one row on the tabs' line, said once, one lit key (${theme} ${width})`, async ({ page }) => {
      await boot(page, theme, width, plan('Alex’s 50th Birthday'));
      const m = await read(page);
      for (const k of ['name', 'pencil', 'gear', 'search', 'track', 'count', 'key']) expect(m[k], k + ' is drawn').not.toBeNull();
      for (const k of ['name', 'pencil', 'gear', 'search']) expect(Math.abs(m[k].t - m.line), k + ' starts on --neu-col-name-top').toBeLessThanOrEqual(1);
      expect([m.pencil.w, m.pencil.h, m.pencil.radius], 'the pencil is the same key as Settings').toEqual([m.gear.w, m.gear.h, m.gear.radius]);
      expect(parseFloat(m.gear.radius), 'the keys are rounded, not square').toBeGreaterThan(0);
      expect(m.name.r).toBeLessThanOrEqual(m.pencil.l);
      expect(m.pencil.r).toBeLessThanOrEqual(m.gear.l);
      expect(overlaps(m)).toEqual([]);
      expect(m.sideways).toBe(false);
      expect(m.dateLine, 'the header does not repeat the countdown').toBeNull();
      expect(m.ends).toBe('The day');
      expect(m.emptyFills).toEqual(['rgba(0, 0, 0, 0)']);
      expect(m.lit).toEqual(['Open Calls to make']);
      // The other tabs' line: Your plan's keys and name start where Next step's do.
      await page.locator('.shell-tabs button', { hasText: 'Your plan' }).first().click();
      await page.waitForTimeout(700);
      const tops = await page.evaluate(() => ['.phone-search-slot [data-phone-search]', '.yp-title'].map((s) => document.querySelector(s).getBoundingClientRect().top));
      for (const t of tops) expect(Math.abs(t - m.name.t)).toBeLessThanOrEqual(1);
    });
  }

  test(`a long name stays clear of the keys (${theme} 360)`, async ({ page }) => {
    await boot(page, theme, 360, plan('Alexandria and Bartholomew’s Fiftieth Birthday Weekend Celebration'));
    const m = await read(page);
    expect(overlaps(m)).toEqual([]);
    expect(m.name.r).toBeLessThanOrEqual(m.pencil.l);
    expect(Math.abs(m.pencil.t - m.gear.t)).toBeLessThanOrEqual(1);
  });
}

// A placeholder name wears "Name it" instead of the pencil, and renaming swaps the row for a field: neither runs under the keys.
test('"Name it" and the rename field stop short of the keys (light 360)', async ({ page }) => {
  await boot(page, 'light', 360, plan('Birthday'));
  const nameIt = await page.locator('[data-tt-head] [data-name-it]').boundingBox();
  const title = await page.locator('[data-tt-head] .tt-title').boundingBox();
  const gear = await page.locator('.phone-search-slot [data-settings-key]').boundingBox();
  expect(title.width, 'the name is still drawn').toBeGreaterThanOrEqual(nameIt.width / 2);
  expect(title.x + title.width).toBeLessThanOrEqual(nameIt.x);
  expect(nameIt.x + nameIt.width).toBeLessThanOrEqual(gear.x);
  await page.locator('[data-tt-head] [data-name-it]').click();
  const field = await page.locator('[data-tt-head] .tt-renaming input').boundingBox();
  expect(field.x + field.width).toBeLessThanOrEqual(gear.x);
});

test('the day before: the countdown names no date, so the header keeps its date line', async ({ page }) => {
  await boot(page, 'light', 390, plan('Alex’s 50th Birthday', 1));
  const m = await read(page);
  expect(m.dateLine).not.toBeNull();
  expect(overlaps(m)).toEqual([]);
});

// The block and its key are not a phone's alone: iPad both ways, then desktop and wide (owner 12/28/2026).
for (const [width, height] of [[834, 1194], [1194, 834], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]]) {
  test(`no fill, one lit key, inside its column (${width}x${height})`, async ({ page }) => {
    await boot(page, 'light', width, plan('Alex’s 50th Birthday'), height);
    const m = await read(page);
    expect(m.emptyFills).toEqual(['rgba(0, 0, 0, 0)']);
    expect(m.lit).toEqual(['Open Calls to make']);
    expect(m.sideways).toBe(false);
    const column = await page.locator('.board .empty').boundingBox();
    expect(m.key.l).toBeGreaterThanOrEqual(column.x - 0.5);
    expect(m.key.r).toBeLessThanOrEqual(column.x + column.width + 0.5);
  });
}

// EVERY STATE, THE SAME ROW (the coordinator's ruling applying the owner's "A", 12/28/2026; not the owner's words): the sign-in ask and the notices sit below the row.
const rowThen = async (page, note) => {
  await expect(page.locator(note)).toBeVisible({ timeout: 20000 });
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 15000 });
  await page.evaluate(() => { document.getElementById('app').scrollTop = 0; });
  await page.waitForTimeout(500);
  const m = await read(page);
  for (const k of ['name', 'pencil', 'gear', 'search']) {
    expect(m[k], k + ' is drawn').not.toBeNull();
    expect(Math.abs(m[k].t - m.line), k + ' starts on --neu-col-name-top').toBeLessThanOrEqual(1);
  }
  expect(overlaps(m)).toEqual([]);
  expect(m.sideways).toBe(false);
  const n = await page.locator(note).boundingBox();
  expect(n.y, 'the notice sits below the row').toBeGreaterThanOrEqual(Math.max(m.name.b, m.gear.b));
  expect(n.y + n.height, 'and above the runway').toBeLessThanOrEqual(m.track.t);
  expect(n.x, 'inside the screen').toBeGreaterThanOrEqual(0);
  expect(n.x + n.width).toBeLessThanOrEqual(page.viewportSize().width);
};
const seed = (page, ev, theme) => page.addInitScript(([e, t]) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
  localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', t);
}, [ev, theme]);

for (const theme of ['light', 'dark']) {
  for (const width of [360, 390, 412]) {
    test(`signed out, the sign-in ask sits below the one row (${theme} ${width})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.route('https://synctest.supabase.co/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: r.request().url().includes('/auth/v1/') ? '{}' : '[]' }));
      await seed(page, { ...plan('Alex’s 50th Birthday'), id: 'cust-hdr-ask', rsvpCode: 'hdr-ask-code', createdAt: '2026-10-01T10:00:00.000Z' }, theme);
      await page.goto(previewUrl(Number(process.env.PW_SYNCTEST_PORT || 5244)) + '?neu=1');
      await rowThen(page, '[data-keep-ask]');
      // The ask reads whole: its words, Sign in and its ✕ side by side inside it, none under another.
      const parts = await page.locator('[data-keep-ask]').evaluate((a) => [a.querySelector('.keep-ask-t'), ...a.querySelectorAll('button')].map((e) => {
        const r = e.getBoundingClientRect(), o = a.getBoundingClientRect();
        return { inside: r.left >= o.left - 0.5 && r.right <= o.right + 0.5, onTop: e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)), l: r.left, r: r.right, cut: e.scrollWidth > e.clientWidth + 1 };
      }));
      expect(parts.length).toBe(3);
      for (const [i, q] of parts.entries()) {
        expect([q.inside, q.onTop, q.cut], 'part ' + i + ' of the ask: inside it, on top, whole').toEqual([true, true, false]);
        if (i) expect(q.l, 'part ' + i + ' starts after the one before').toBeGreaterThanOrEqual(parts[i - 1].r - 0.5);
      }
      for (const b of await page.locator('[data-keep-ask] button').all()) {
        const r = await b.boundingBox(); expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44);
      }
    });
  }

  test(`an update waiting sits below the one row (${theme} 390)`, async ({ page }) => {
    await boot(page, theme, 390, plan('Alex’s 50th Birthday'), 844);
    await page.evaluate(() => window.dispatchEvent(new Event('ngw-shell-update-waiting')));
    await rowThen(page, '.shell-update');
  });

  test(`no signal sits below the one row (${theme} 390)`, async ({ page, context }) => {
    await boot(page, theme, 390, plan('Alex’s 50th Birthday'), 844);
    await context.setOffline(true);
    await rowThen(page, '.no-signal');
  });
}

test('the privacy note sits below the one row (light 390)', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/posthog\.com/, (r) => r.fulfill({ status: 200, body: '{}' }));
  await page.route(/^http:\/\/ngw\.test(:\d+)?\//, async (r) => r.fulfill({ response: await r.fetch({ url: r.request().url().replace('ngw.test', '127.0.0.1') }) }));
  await seed(page, plan('Alex’s 50th Birthday'), 'light');
  await page.goto(baseURL.replace('127.0.0.1', 'ngw.test') + '?neu=1');
  await settled(page);
  await rowThen(page, '[data-privacy-row]');
});
