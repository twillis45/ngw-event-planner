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
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const EV = {
  id: 'phone-search', name: 'Supper at ours with the whole extended family and friends', type: 'Dinner Party', createdAt: '2026-11-20',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', vendors: [], budget: [], timeline: [], guests: [],
};
const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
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
const underButton = (page) => page.evaluate(() => {
  const b = document.querySelector('[data-phone-search]');
  const r = b.getBoundingClientRect();
  const out = [];
  for (const el of document.querySelectorAll('#app *')) {
    if (el === b || b.contains(el) || el.contains(b)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.display === 'contents') continue;
    const q = el.getBoundingClientRect();
    if (!q.width || !q.height) continue;
    if (q.x < r.x + r.width && q.x + q.width > r.x && q.y < r.y + r.height && q.y + q.height > r.y) {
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
  expect(u.hitIsButton).toBe(true);
  expect((await row.boundingBox()).y).toBeGreaterThanOrEqual((await btn(page).boundingBox()).y + 44);
});

test('at 390: the sign-in row and its ✕ sit below the Search button, never under it', async ({ page }) => {
  // The synctest harness (a fake Supabase project, signed out; every request
  // answered here), with a plan that never reached an account, as
  // theSignInIsOneRow does.
  const BASE = previewUrl(Number(process.env.PW_SYNCTEST_PORT || 5244));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://synctest.supabase.co/**', (route) => route.fulfill({ status: 200, contentType: 'application/json',
    body: route.request().url().includes('/auth/v1/') ? '{}' : '[]' }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...EV, id: 'cust-phone-search-ask', rsvpCode: 'phone-search-ask-code', createdAt: '2026-10-01T10:00:00.000Z' });
  await page.goto(BASE + '?elegant=1');
  const ask = page.locator('[data-keep-ask]');
  await expect(ask).toBeVisible({ timeout: 20000 });
  // The quick intro covers the whole screen for a moment on this bundle; wait it out.
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 15000 });
  await page.waitForTimeout(300);
  const u = await underButton(page);
  expect(u.out).toEqual([]);
  expect(u.hitIsButton, u.hit).toBe(true);
  // Its ✕ is the ✕ where she taps it.
  const x = ask.getByRole('button', { name: 'Dismiss' });
  const xb = await x.boundingBox();
  expect(await page.evaluate(([cx, cy]) => !!document.elementFromPoint(cx, cy).closest('[data-keep-ask] button[aria-label="Dismiss"]'), [xb.x + xb.width / 2, xb.y + xb.height / 2])).toBe(true);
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
