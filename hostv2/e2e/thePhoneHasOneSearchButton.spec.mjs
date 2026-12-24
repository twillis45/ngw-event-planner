// ─── ONE SEARCH BUTTON ON EVERY PHONE TAB (owner-approved renders 12/4/2026,
// artifact B8Wv6YL7m79o8oyuFp7cMj) ──────────────────────────────────────────
// On the new shell's phone, Search could be reached only from the "Search your
// plan" field on Your plan: two taps from Next step, none from The Day or
// After. Now a 44×44 round Search button sits at the top right of every tab
// (Next step, Your plan, The Day, After), in the same place, scrolling away with
// the title. It wears the kit's round-button look (card fill, ink glyph, the
// search icon), is never lit, and opens the same Search sheet as ⌘K and the
// iPad's sidebar row. The Your plan field is gone, so each screen has one door
// (UX_11 rule 8). The Day gains a top row with a large title (UX_12 §4). The
// plan name never runs under the button. The iPad keeps its sidebar row.
// Signed out, made-up names.
import { test, expect, settled, atRest, dateIn, pinToday } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const EV = {
  id: 'phone-search', name: 'Supper at ours with the whole extended family and friends', type: 'Dinner Party', createdAt: '2026-11-20',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', vendors: [], budget: [], timeline: [], guests: [],
};
// The one day the small-title premise is pinned to (see the 390 test below).
const PREMISE_DAY = '2026-12-07';
// The small title shows only when the answers sit under the bottom bar, so the
// premise needs a phone short enough that they do, by a wide margin. At 844 high
// the answers cleared the bar by 9px locally (need = 9), and CI (webfonts, other
// Chromium) measured them shorter and never showed the title (12/7/2026, CI red
// on the 390 and 360 cases while 320 held). At this height the margin is 150px
// at 390 and 360 and 218px at 320. Every case that needs the small title uses it.
const SMALL_TITLE_H = 700;
const boot = async (page, [w, h], ev = EV) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?shell=new');
  await settled(page);
};
const TABS = ['next', 'plan', 'day', 'after'];
const tab = async (page, id) => {
  await page.locator(`[data-shell-tab="${id}"]`).click();
  // The phone's page scrolls in #app, not the window.
  await page.evaluate(() => { document.getElementById('app').scrollTop = 0; });
  await page.waitForTimeout(400);
};
const btn = (page) => page.locator('[data-phone-search]');

test.describe('the phone at 390', () => {
  test('one Search button, 44px, in the same place on all four tabs, never lit, and it opens Search', async ({ page }) => {
    await boot(page, [390, 844]);
    let first = null;
    for (const id of TABS) {
      await tab(page, id);
      await expect(btn(page), id).toHaveCount(1);
      await expect(btn(page), id).toBeVisible();
      await expect(btn(page)).toHaveAccessibleName('Search');
      const box = await btn(page).boundingBox();
      expect(Math.round(box.width), id).toBe(44);
      expect(Math.round(box.height), id).toBe(44);
      // Top right: 20px from the top and right edges.
      expect(Math.round(box.x + box.width), id).toBe(370);
      expect(Math.round(box.y), id).toBe(20);
      if (!first) first = box;
      else { expect(Math.abs(box.x - first.x), id).toBeLessThan(1); expect(Math.abs(box.y - first.y), id).toBeLessThan(1); }
      // Never lit: round, card-filled, ink glyph; not a .cta or .primary.
      const look = await btn(page).evaluate((el) => {
        const cs = getComputedStyle(el);
        const probe = document.createElement('div'); probe.style.background = 'var(--card)'; probe.style.color = 'var(--ink)'; el.parentElement.appendChild(probe);
        const want = getComputedStyle(probe); const out = { bg: cs.backgroundColor, card: want.backgroundColor, color: cs.color, ink: want.color, radius: cs.borderRadius, cls: el.className };
        probe.remove(); return out;
      });
      expect(look.bg, id).toBe(look.card);
      expect(look.color, id).toBe(look.ink);
      expect(look.radius, id).toBe('22px');
      expect(look.cls, id).not.toMatch(/\b(cta|primary)\b/);
      // It opens the one Search sheet.
      await btn(page).click();
      const pal = page.getByRole('dialog', { name: 'Search' });
      await expect(pal, id).toBeVisible();
      await expect(pal.getByRole('combobox', { name: 'Search places and plans' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(pal).toHaveCount(0);
    }
  });

  test('it scrolls away with the title', async ({ page }) => {
    await boot(page, [390, 844]);
    await tab(page, 'plan');
    await page.evaluate(() => { document.getElementById('app').scrollTop = 400; });
    await page.waitForTimeout(300);
    const box = await btn(page).boundingBox();
    expect(box.y + box.height).toBeLessThan(0);
  });

  test('Your plan has no "Search your plan" field: one door', async ({ page }) => {
    await boot(page, [390, 844]);
    await tab(page, 'plan');
    await expect(page.locator('[data-your-plan]')).toBeVisible();
    await expect(page.locator('[data-yp-search]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Search your plan/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Search', exact: true }).filter({ visible: true })).toHaveCount(1);
  });

  test('The Day has a large title, below the button', async ({ page }) => {
    await boot(page, [390, 844]);
    await tab(page, 'day');
    const h = page.locator('[data-day-head] h2');
    await expect(h).toHaveText('The Day');
    const fs = await h.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(fs).toBeGreaterThanOrEqual(28);
    const hb = await h.boundingBox();
    const bb = await btn(page).boundingBox();
    expect(hb.y).toBeGreaterThanOrEqual(bb.y + bb.height);
    // The first card sits below the title, not under the button.
    const card = await page.locator('.day-sec .card').first().boundingBox();
    expect(card.y).toBeGreaterThanOrEqual(hb.y + hb.height);
  });

  // ITS OWN ROW (owner/coordinator ruling A, 12/4/2026; the large-title
  // pattern UX_12 adapts: trailing buttons sit in the bar row above the large
  // title). The title keeps the page's full width below it.
  test('the button sits in its own row, entirely above the title, on all four tabs', async ({ page }) => {
    await boot(page, [390, 844]);
    for (const id of TABS) {
      await tab(page, id);
      const title = page.locator('[data-tt-title]:visible, [data-yp-head]:visible, [data-day-head]:visible').first();
      await expect(title, id).toBeVisible();
      const t = await title.boundingBox();
      const bb = await btn(page).boundingBox();
      expect(bb.y + bb.height, id + ': the button ends above the title').toBeLessThanOrEqual(t.y + 0.5);
    }
  });

  test('a long plan name never runs under the button: it starts below it, at the page\'s full width', async ({ page }) => {
    await boot(page, [390, 844]);
    for (const id of ['next', 'after']) {
      await tab(page, id);
      const t = await page.locator('[data-tt-title]').first().boundingBox();
      const bb = await btn(page).boundingBox();
      expect(t.y, id).toBeGreaterThanOrEqual(bb.y + bb.height);
      // Full width: the title is no longer cut short for the button (it was 294 of 350).
      expect(Math.round(t.width), id).toBeGreaterThan(300);
    }
  });
});

test('the iPad at 1194 keeps its sidebar Search row, and no phone button', async ({ page }) => {
  await boot(page, [1194, 834]);
  const row = page.locator('[data-shell-side] [data-shell-search]');
  await expect(row).toBeVisible();
  await expect(row).toContainText('Search');
  await expect(btn(page)).toHaveCount(0);
  await row.click();
  await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
});

// ─── NOTHING IN THE TITLE ROW SITS UNDER THE BUTTON (sweep) ─────────────────
// Three knock-ons from this change shared one shape: something in the phone's
// title row ran under the Search button ("Name it", the rename field's Done) or
// covered it. On each tab at 360, 390 and 430 wide, with a placeholder name, with
// the rename field open, and with a long real name: no other interactive element
// intersects the button's box, and the button's own center hits the button.
const PLACEHOLDER = { ...EV, id: 'phone-search-ph', name: 'My Thanksgiving Hosting', type: 'Thanksgiving' };
const clear = async (page, label) => {
  const out = await page.evaluate(() => {
    const b = document.querySelector('[data-phone-search]');
    const r = b.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    const sel = 'a[href], button, input, select, textarea, [role="button"], [role="link"], [tabindex]:not([tabindex="-1"])';
    const over = [...document.querySelectorAll(sel)].filter((el) => {
      if (el === b || b.contains(el) || el.contains(b)) return false;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') return false;
      const q = el.getBoundingClientRect();
      if (!q.width || !q.height) return false;
      return q.x < r.x + r.width && q.x + q.width > r.x && q.y < r.y + r.height && q.y + q.height > r.y;
    }).map((el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40));
    return { over, hitIsButton: !!hit && (hit === b || b.contains(hit)) };
  });
  expect(out.over, label + ': nothing interactive under the button').toEqual([]);
  expect(out.hitIsButton, label + ': the button’s center is the button').toBe(true);
};

for (const w of [360, 390, 430]) {
  test(`at ${w}: nothing in the title row sits under the Search button, on any tab`, async ({ page }) => {
    // A placeholder name carries "Name it" in the title row.
    await page.setViewportSize({ width: w, height: 844 });
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, PLACEHOLDER);
    await page.goto('?shell=new');
    await settled(page);
    for (const id of TABS) {
      await tab(page, id);
      await expect(btn(page), id).toBeVisible();
      await clear(page, `${w} ${id} placeholder`);
    }
    // The rename field open, where the title row has one.
    for (const id of TABS) {
      await tab(page, id);
      const nameIt = page.locator('[data-name-it]');
      if (!(await nameIt.count()) || !(await nameIt.first().isVisible())) continue;
      await nameIt.first().click();
      await page.waitForTimeout(300);
      await clear(page, `${w} ${id} renaming`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }
  });

  test(`at ${w}: a long real name leaves the Search button clear, on any tab`, async ({ page }) => {
    await boot(page, [w, 844]);
    for (const id of TABS) {
      await tab(page, id);
      await clear(page, `${w} ${id} long name`);
    }
  });
}

// ─── NOTHING AT ALL SITS UNDER THE BUTTON, NOTICES INCLUDED ─────────────────
// The button first floated over the page's top, so whatever rendered there sat
// under it: the sign-in row's ✕ (theSignInIsOneRow), the privacy row
// (theNewShellsNoticesSitInThePage) and a long name's first lines
// (mastheadFitsThePhone). This checks every element on the page, not only
// controls, with each of those notices showing.
// With the small title showing (an opaque bar over the page's top, outside
// #app; owner-approved, PR #495), what scrolled under the bar is hidden by it:
// an element whose overlap with the button lies wholly behind an opaque bar is
// not under the button. The bar's own contents still count.
// It measures the page at rest: atRest() waits out the small-title bar's .18s
// fade (mid-fade the bar is not opaque, so the large title under it counted as
// under the button). Callers boot() first, which settles.
const underButton = (page) => atRest(page).then(() => underButtonAtRest(page));
const underButtonAtRest = (page) => page.evaluate(() => {
  const b = document.querySelector('[data-phone-search]');
  const r = b.getBoundingClientRect();
  const bar = document.querySelector('[data-shell-ctitle][data-on]');
  const bcs = bar && getComputedStyle(bar);
  const opaque = !!bar && bcs.opacity === '1' && !/rgba\(.*,\s*0(\.\d+)?\)$/.test(bcs.backgroundColor) && bcs.backgroundColor !== 'transparent';
  const cover = opaque ? bar.getBoundingClientRect() : null;
  const out = [];
  for (const el of document.querySelectorAll('#app *, [data-shell-ctitle][data-on] *')) {
    if (el === b || b.contains(el) || el.contains(b)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.display === 'contents') continue;
    const q = el.getBoundingClientRect();
    if (!q.width || !q.height) continue;
    if (q.x < r.x + r.width && q.x + q.width > r.x && q.y < r.y + r.height && q.y + q.height > r.y) {
      const behind = cover && !bar.contains(el)
        && Math.max(q.x, r.x) >= cover.left - 0.5 && Math.min(q.right, r.right) <= cover.right + 0.5
        && Math.max(q.y, r.y) >= cover.top - 0.5 && Math.min(q.bottom, r.bottom) <= cover.bottom + 0.5;
      if (behind) continue;
      out.push((el.getAttribute('data-keep-ask') !== null ? '[keep-ask] ' : el.getAttribute('data-privacy-row') !== null ? '[privacy-row] ' : '')
        + el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' "' + (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 30) + '"');
    }
  }
  const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return { out, hitIsButton: !!hit && (hit === b || b.contains(hit)), hit: hit && hit.outerHTML.slice(0, 80) };
});

test('at 390: no element on any tab sits under the Search button', async ({ page }) => {
  await boot(page, [390, 844]);
  for (const id of TABS) {
    await tab(page, id);
    const u = await underButton(page);
    expect(u.out, id).toEqual([]);
    expect(u.hitIsButton, id).toBe(true);
  }
});

test('at 390: the privacy row sits below the Search button, never under it', async ({ page, baseURL }) => {
  // Analytics (and its note) runs only on a real hostname: the made-up ngw.test
  // is routed to the local preview, and PostHog is blocked (as
  // theNewShellsNoticesSitInThePage does).
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/^http:\/\/ngw\.test(:\d+)?\//, async (r) => r.fulfill({ response: await r.fetch({ url: r.request().url().replace('ngw.test', '127.0.0.1') }) }));
  await page.route(/posthog\.com/, (r) => r.fulfill({ status: 200, body: '{}' }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(baseURL.replace('127.0.0.1', 'ngw.test') + '?elegant=1&shell=new');
  await settled(page);
  const row = page.locator('[data-privacy-row]');
  await expect(row).toBeVisible({ timeout: 8000 });
  const u = await underButton(page);
  expect(u.out).toEqual([]);
  expect(u.hitIsButton, u.hit).toBe(true);
  // The row's place is read with the page unscrolled (a long name opens the
  // question scrolled, Search pinned in the small title): her scroll to the top.
  await toTop(page);
  const v = await underButton(page);
  expect(v.out).toEqual([]);
  expect(v.hitIsButton, v.hit).toBe(true);
  expect((await row.boundingBox()).y).toBeGreaterThanOrEqual((await btn(page).boundingBox()).y + 44);
});

// ─── SIGNED OUT, THE SIGN-IN ROW SHARES THE SEARCH ROW (option 1, owner-approved
// renders 12/5/2026) ─────────────────────────────────────────────────────────
// Signed out, the sign-in row stacked under the Search row cost 56px, and the
// budget question's last answer fell under the bottom bar. Now, on the phone,
// "Not saved yet." and Sign in to save sit in the Search row, to the left of the
// button: one row, the text on one line, nothing under the button, every target
// 44px. The iPad at 1194 has no phone Search row, so its sign-in row is unchanged.
// The synctest harness (a fake Supabase project, signed out; every request
// answered here), with a plan that never reached an account, as
// theSignInIsOneRow does.
// The iPad's sign-in row as it was before option 1, measured on b3d5172.
const BEFORE_1194 = { inBoard: true, x: 301, y: 79, w: 852, h: 54, gap: '8px', pl: '16px', ws: 'normal', cta: '16px' };
const bootSignedOut = async (page, [w, h]) => {
  const BASE = previewUrl(Number(process.env.PW_SYNCTEST_PORT || 5244));
  await page.setViewportSize({ width: w, height: h });
  await page.route('https://synctest.supabase.co/**', (route) => route.fulfill({ status: 200, contentType: 'application/json',
    body: route.request().url().includes('/auth/v1/') ? '{}' : '[]' }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...EV, id: 'cust-phone-search-ask', rsvpCode: 'phone-search-ask-code', createdAt: '2026-10-01T10:00:00.000Z' });
  await page.goto(BASE + '?elegant=1');
  await expect(page.locator('[data-keep-ask]')).toBeVisible({ timeout: 20000 });
  // The quick intro covers the whole screen for a moment on this bundle; wait it out.
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 15000 });
  await page.waitForTimeout(300);
};

// Her own scroll to the top (a wheel, as a finger would), until the page rests at 0.
const toTop = async (page) => {
  await page.mouse.move(195, 420);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, -400);
  await page.waitForFunction(() => document.getElementById('app').scrollTop === 0, null, { timeout: 5000 });
  await page.waitForTimeout(400);
};

for (const theme of ['light', 'dark']) {
  test(`at 390, ${theme}: signed out, the sign-in row sits in the Search row, on one line, and nothing is under the button`, async ({ page }) => {
    await page.addInitScript((th) => localStorage.setItem('ngw-theme', th), theme);
    await bootSignedOut(page, [390, 844]);
    // At rest (a long name opens the question scrolled, Search pinned in the
    // small title): Search is still the button where she taps, nothing under it.
    const rest = await underButton(page);
    expect(rest.out).toEqual([]);
    expect(rest.hitIsButton, rest.hit).toBe(true);
    // The sign-in row's checks are read with the page unscrolled: her scroll to the top.
    await toTop(page);
    const ask = page.locator('[data-keep-ask]');
    const g = await page.evaluate(() => {
      const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; };
      const a = document.querySelector('[data-keep-ask]');
      const b = document.querySelector('[data-phone-search]');
      const t = a.querySelector('.keep-ask-t');
      const lh = parseFloat(getComputedStyle(t).lineHeight);
      return { inSlot: !!a.closest('.phone-search-slot'), sameSlot: a.closest('.phone-search-slot') === b.closest('.phone-search-slot'),
        ask: box(a), btn: box(b), text: box(t), lh, textOver: t.scrollWidth > t.clientWidth + 1,
        targets: [...a.querySelectorAll('button')].map((x) => ({ n: x.getAttribute('aria-label') || x.innerText.trim(), ...box(x) })),
        vw: document.documentElement.clientWidth };
    });
    // One row: the sign-in row is in the Search row, left of the button, and the
    // two share a horizontal band.
    expect(g.inSlot, 'the sign-in row is in the Search row').toBe(true);
    expect(g.sameSlot).toBe(true);
    expect(g.ask.r, 'the sign-in row ends before the button').toBeLessThanOrEqual(g.btn.x);
    const mid = g.btn.y + g.btn.h / 2;
    expect(mid).toBeGreaterThan(g.ask.y);
    expect(mid).toBeLessThan(g.ask.b);
    expect(g.ask.x, 'it starts inside the page').toBeGreaterThanOrEqual(0);
    expect(g.btn.r).toBeLessThanOrEqual(g.vw);
    // "Not saved yet." on one line, not cut off.
    expect(g.text.h, '"Not saved yet." is one line').toBeLessThan(g.lh * 1.5);
    expect(g.textOver, '"Not saved yet." is not cut off').toBe(false);
    await expect(ask.locator('.keep-ask-t')).toHaveText('Not saved yet.');
    // Every target 44px.
    for (const t of [...g.targets, { n: 'Search', ...g.btn }]) {
      expect(t.w, t.n).toBeGreaterThanOrEqual(44);
      expect(t.h, t.n).toBeGreaterThanOrEqual(44);
    }
    // Nothing under the button, and its ✕ is the ✕ where she taps it.
    const u = await underButton(page);
    expect(u.out).toEqual([]);
    expect(u.hitIsButton, u.hit).toBe(true);
    const xb = await ask.getByRole('button', { name: 'Dismiss' }).boundingBox();
    expect(await page.evaluate(([cx, cy]) => !!document.elementFromPoint(cx, cy).closest('[data-keep-ask] button[aria-label="Dismiss"]'), [xb.x + xb.width / 2, xb.y + xb.height / 2])).toBe(true);
    // The row costs the page nothing more than the Search row: the board starts
    // under it, with no second row between.
    const top = await page.evaluate(() => {
      const slot = document.querySelector('.phone-search-slot').getBoundingClientRect();
      const kids = [...document.querySelectorAll('section.board > *')].filter((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && getComputedStyle(el).display !== 'none'; });
      return { slotBottom: slot.bottom, first: Math.min(...kids.map((el) => el.getBoundingClientRect().top)) };
    });
    expect(top.first - top.slotBottom, 'nothing stacked between the Search row and the page').toBeLessThan(24);
  });
}

// ─── SEARCH STAYS IN THE BAR (owner-approved option 1, PR #495) ─────────────
// A long name opens the question scrolled just far enough for its answers to
// clear the bottom bar, and the small title shows. The one Search button moves
// into the small title's right slot, glyph only (no round fill against the
// bar's hairline), in the same x as in its row, and the tap there opens Search.
test('at 390: with the small title showing, Search sits in its bar at the top right, glyph only, and opens Search', async ({ page }) => {
  // The small title shows only when the question needs the scroll to clear the
  // bottom bar, and that depends on the plan's date (a plan 21 or more days out,
  // not in a holiday week, loses the "late" line and fits unscrolled). Pin the
  // day and put the plan 20 days out from it, so the premise holds on every day.
  await pinToday(page, PREMISE_DAY);
  await boot(page, [390, SMALL_TITLE_H], { ...EV, date: dateIn(20, PREMISE_DAY) });
  const bar = page.locator('[data-shell-ctitle][data-on]');
  await expect(bar, 'the long name opens the question with the small title showing').toHaveCount(1, { timeout: 8000 });
  await expect(btn(page)).toHaveCount(1);
  await expect(btn(page)).toBeVisible();
  const g = await page.evaluate(() => {
    const b = document.querySelector('[data-phone-search]'); const bar = document.querySelector('[data-shell-ctitle][data-on]');
    const r = b.getBoundingClientRect(); const q = bar.getBoundingClientRect();
    return { inBar: bar.contains(b), right: r.right, top: r.top, bottom: r.bottom, barTop: q.top, barBottom: q.bottom, bg: getComputedStyle(b).backgroundColor };
  });
  expect(g.inBar, 'the button is in the small title').toBe(true);
  expect(Math.round(g.right), 'the same x as in its row').toBe(370);
  expect(g.top).toBeGreaterThanOrEqual(g.barTop - 0.5);
  expect(g.bottom).toBeLessThanOrEqual(g.barBottom + 0.5);
  expect(g.bg, 'glyph only: no round fill against the hairline').toBe('rgba(0, 0, 0, 0)');
  const u = await underButton(page);
  expect(u.out).toEqual([]);
  expect(u.hitIsButton, u.hit).toBe(true);
  await btn(page).click();
  await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
});

// ─── THE SMALL TITLE'S TEXT NEVER RUNS UNDER SEARCH, ON ANY DATE ────────────
// Main went red on the calendar alone: the date line ("Sunday, December 27 ·
// 20 days") and the plan name sat under Search in the pinned small title when
// the weekday and month names were long. The cases above use dateIn(20), so
// their length moved with today's date. These pin the clock and the date to the
// longest weekday + month names, at three phone widths.
const LONGEST = ['2026-12-10', '2027-09-09'].map((now) => ({ now, date: dateIn(20, now) })); // Wednesday, December and Wednesday, September (20 days)
for (const w of [390, 360, 320]) {
  for (const { now, date } of LONGEST) {
    test(`at ${w}: the small title's text never runs under Search, event on ${date} (a Wednesday, long month)`, async ({ page }) => {
      await pinToday(page, now);
      await boot(page, [w, SMALL_TITLE_H], { ...EV, date });
      const bar = page.locator('[data-shell-ctitle][data-on]');
      await expect(bar, 'the long name opens the question with the small title showing').toHaveCount(1, { timeout: 8000 });
      const u = await underButton(page);
      expect(u.out).toEqual([]);
      expect(u.hitIsButton, u.hit).toBe(true);
      // The bar's own text stops short of the button, and the button keeps its 44px.
      const g = await page.evaluate(() => {
        const b = document.querySelector('[data-phone-search]').getBoundingClientRect();
        const t = document.querySelector('[data-shell-ctitle] .shell-ctitle-t').getBoundingClientRect();
        const st = document.querySelector('[data-shell-ctitle] [data-settings-key]').getBoundingClientRect();
        const rg = document.createRange(); rg.selectNodeContents(document.querySelector('[data-shell-ctitle] .shell-ctitle-t'));
        const ask = document.querySelector('h2.ask');
        return { w: b.width, h: b.height, left: b.left, textRight: t.right, setLeft: st.left, setRight: st.right, setW: st.width, nameLeft: rg.getBoundingClientRect().left, askLeft: ask ? ask.getBoundingClientRect().left : null };
      });
      expect(Math.round(g.w)).toBe(44);
      expect(Math.round(g.h)).toBe(44);
      expect(g.textRight).toBeLessThanOrEqual(g.left + 0.5);
      // Settings sits in the bar too (L3, 12/24/2026): beside Search, not on it, and the name stops short of it.
      expect(Math.round(g.setW), 'Settings keeps its 44px').toBe(44);
      expect(g.setRight, 'Settings ends before Search starts').toBeLessThanOrEqual(g.left + 0.5);
      expect(g.textRight, 'the name stops short of Settings').toBeLessThanOrEqual(g.setLeft + 0.5);
      // The name starts flush with the page's text, not 4px in (Opus round 2): the same left as the question's headline.
      expect(g.askLeft, 'premise: the question is on the page').not.toBeNull();
      expect(Math.abs(g.nameLeft - g.askLeft), `the name starts at ${g.nameLeft}, the page text at ${g.askLeft}`).toBeLessThanOrEqual(1);
    });
  }
}

// ─── ONE HEIGHT ON EVERY TAB (live check on .9) ─────────────────────────────
// Signed out, the sign-in row shares the Search row on Next step and Your plan
// and is absent on The Day and After; the button sat at 25 on the first two and
// 20 on the others, a 5px jump between tabs. It sits at one height on all four,
// and the sign-in row is whole (not clipped) where it shows.
test('at 390, signed out: the Search button sits at one height on all four tabs, and the sign-in row is whole', async ({ page }) => {
  await bootSignedOut(page, [390, 844]);
  const ys = {};
  const withAsk = [];
  for (const id of TABS) {
    await tab(page, id);
    ys[id] = Math.round((await btn(page).boundingBox()).y);
    const ask = page.locator('.phone-search-slot > [data-keep-ask]');
    if (await ask.count()) {
      withAsk.push(id);
      const k = await ask.evaluate((a) => { const r = a.getBoundingClientRect(); const s = a.parentElement.getBoundingClientRect();
        return { inside: r.top >= s.top - 0.5 && r.bottom <= s.bottom + 0.5, clipped: a.scrollHeight > a.clientHeight + 1 }; });
      expect(k, id + ': the sign-in row is whole').toEqual({ inside: true, clipped: false });
    }
  }
  expect(withAsk.length, 'premise: the sign-in row shows in the Search row on some tab').toBeGreaterThan(0);
  expect(ys, JSON.stringify(ys)).toEqual({ next: 20, plan: 20, day: 20, after: 20 });
});

test('at 1194: signed out, the sign-in row is unchanged: in the page, no phone Search row', async ({ page }) => {
  await bootSignedOut(page, [1194, 834]);
  await expect(page.locator('.phone-search-slot')).toHaveCount(0);
  const g = await page.locator('[data-keep-ask]').evaluate((a) => {
    const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); const t = a.querySelector('.keep-ask-t');
    return { inBoard: !!a.closest('section.board'), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
      gap: cs.columnGap, pl: cs.paddingLeft, ws: getComputedStyle(t).whiteSpace, cta: getComputedStyle(a.querySelector('.cta')).paddingLeft };
  });
  // Its box and spacing as they were before option 1 (measured on b3d5172).
  expect(g).toEqual(BEFORE_1194);
});

// ─── OFF THE PHONE, NOTHING OF IT ───────────────────────────────────────────
// The button and its row exist only on the new shell's phone (shellNew &&
// phonePill). At the iPad and desktop widths there is no button, no
// has-phone-search on #app, and no room held for one in the title row.
for (const [w, h] of [[768, 1024], [1024, 768], [1024, 1366], [1440, 900], [1920, 1080]]) {
  test(`at ${w}×${h}: no phone Search button and no room held for it`, async ({ page }) => {
    await boot(page, [w, h]);
    await expect(btn(page)).toHaveCount(0);
    await expect(page.locator('.phone-search-slot')).toHaveCount(0);
    expect(await page.evaluate(() => document.getElementById('app').classList.contains('has-phone-search'))).toBe(false);
    const held = await page.evaluate(() => [...document.querySelectorAll('.tt-title-row, .tt-title-row > .tt-title, .yp-head')]
      .map((el) => { const cs = getComputedStyle(el); return { pr: cs.paddingRight, mw: cs.maxWidth }; })
      .filter((x) => x.pr === '56px' || /56px/.test(x.mw)));
    expect(held).toEqual([]);
  });
}
