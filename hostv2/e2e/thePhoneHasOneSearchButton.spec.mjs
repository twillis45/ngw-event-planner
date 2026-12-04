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

  test('The Day has a top row with its large title beside the button', async ({ page }) => {
    await boot(page, [390, 844]);
    await tab(page, 'day');
    const h = page.locator('[data-day-head] h2');
    await expect(h).toHaveText('The Day');
    const fs = await h.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(fs).toBeGreaterThanOrEqual(28);
    const hb = await h.boundingBox();
    const bb = await btn(page).boundingBox();
    expect(hb.x + hb.width).toBeLessThanOrEqual(bb.x);
    // The first card sits below the row, not under the button.
    const card = await page.locator('.day-sec .card').first().boundingBox();
    expect(card.y).toBeGreaterThanOrEqual(bb.y + bb.height);
  });

  test('a long plan name never runs under the button', async ({ page }) => {
    await boot(page, [390, 844]);
    for (const id of ['next', 'after']) {
      await tab(page, id);
      const t = await page.locator('[data-tt-title]').first().boundingBox();
      const bb = await btn(page).boundingBox();
      expect(t.x + t.width, id).toBeLessThanOrEqual(bb.x);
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
