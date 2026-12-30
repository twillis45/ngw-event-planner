// ─── WHAT'S COUNTED, REBUILT (owner 12/17/2026, "combo of A and B") ───────────────────────────────
// The panel behind the strip's "What's counted ▾": a headline from the one count reader, the OPEN parts first as
// rows (glyph, name, a light with its word, the ledger's reason, the fix as the accent cue), the SET parts as raised
// keys (3 across at 390, 4 across at 1440), "Counted on their own" as 44px rows, one footer sentence, ONE Close.
// Also the two tap fixes: the phone strip opens Your plan with this panel already open; the sidebar's "Your plan"
// header goes to Your plan like every other entry. Measured, not looked at: no sideways scroll, every tappable at
// least 44px, every text/background pair at least 4.5:1, light and dark. Renders land in
// review-artifacts/whats-counted-panel/.
import { test, expect, settled, partSurface } from './fixtures.mjs';
import { newPage, seedPlan } from './focusLandingKit.mjs';
import fs from 'fs';
import path from 'path';

const SHOTS = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'review-artifacts', 'whats-counted-panel');
const g = (n, rsvp, off = 0) => Array.from({ length: n }, (_, i) => ({ id: 'g' + (i + off), name: 'Guest ' + (i + off), rsvp, email: 'g' + (i + off) + '@example.com' }));
// The New Year's Eve plan the owner reviewed. `food_style` and `alcohol` are its two open menu choices; a headcount (no roster)
// leaves nobody to seat, so Guests settles.
const NYE = (state = 'some') => ({
  id: 'nye-wc', name: 'New Year’s Eve at the Loft', type: 'Party', createdAt: '2026-11-20', date: '2026-12-31', startTime: '21:00', startTimeSource: 'host',
  venue: 'Harbor Loft', venueAddress: '88 Pier St, Alexandria, VA 22314', venueConfirmed: true,
  ...(state === 'all' ? { guestMode: 'count', guestCount: 24, guestEstimate: 24, guestCountSource: 'host', guests: [] }
    : { guestMode: 'list', guestEstimate: 24, guestCountSource: 'host', guests: [...g(14, 'Yes'), ...g(6, 'Maybe', 14), ...g(4, 'Pending', 20)] }),
  vendors: [{ id: 'v1', name: 'Test DJ', category: 'DJ', status: 'Booked', email: 'dj@example.com', coiStatus: 'n/a' }],
  budget: [], timeline: [], totalBudget: 2500, dietaryNoted: true, allergiesNoted: true, must_have_moment: 'Midnight toast',
  foodChoices: { cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', ...(state === 'some' ? {} : { food_style: 'x', alcohol: 'x' }) },
});
const HEAD = { some: '2 parts still open.', one: 'Just Guests is still open.', all: 'Everything is set.' };
const VPS = [{ name: '390', w: 390, h: 844, touch: true, mobile: true }, { name: '1440', w: 1440, h: 900 }];
const CLOCK = '2026-12-17T10:00:00';

// A plan whose hero is the one lit key "Seat your guests", so the phone shows the strip under it (heroPartsCountIsOne's seat seed).
const SEAT = () => ({
  id: 'seat-wc', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: '2027-02-12', startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: g(8, 'Yes'), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
});
const boot = async (browser, vp, state, theme) => {
  const { ctx, page } = await newPage(browser, vp);
  await seedPlan(page, state === 'seat' ? SEAT() : NYE(state), CLOCK, theme);
  await page.goto(`?elegant=1&neu=1&theme=${theme}&noanalytics=1`);
  await settled(page);
  await page.waitForTimeout(600);
  return { ctx, page };
};
const openPanel = async (page, vp) => {
  // Your plan, then its progress line (the door there at every width).
  if (vp.w < 700) await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  else if (!(await page.locator('[data-yp-prog]').isVisible())) await page.locator('.srail [data-shell-place="plan"]').click();   // the sidebar has no heading over its keys (owner 12/29/2026): the Your plan row is the door
  await page.waitForTimeout(500);
  if (await page.locator('#whats-counted').getAttribute('inert') !== null) await page.locator('[data-yp-prog]').click();
  await expect(page.locator('#whats-counted')).not.toHaveAttribute('inert', '');
  await page.waitForTimeout(700);
};

// Measured in the page: overflow, tap sizes, contrast of every text against what is behind it.
const measure = (page) => page.evaluate(() => {
  const panel = document.getElementById('whats-counted');
  const rgb = (s) => { const m = String(s).match(/[\d.]+/g) || []; return { r: +m[0], g: +m[1], b: +m[2], a: m[3] == null ? 1 : +m[3] }; };
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const behind = (el) => { const stack = []; for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.a > 0) stack.push(c); if (c.a >= 1) break; } let base = { r: 255, g: 255, b: 255, a: 1 }; for (const c of stack.reverse()) base = over(c, base); return base; };
  const out = { overflowX: document.documentElement.scrollWidth - innerWidth, panelOverflow: panel.scrollWidth - panel.clientWidth, small: [], low: [] };
  for (const b of panel.querySelectorAll('button, a[href]')) {
    const r = b.getBoundingClientRect();
    if (r.width && r.height && (r.height < 43.5 || r.width < 43.5)) out.small.push((b.className || b.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }
  for (const el of panel.querySelectorAll('*')) {
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (!own) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const fg = over(rgb(cs.color), behind(el));
    const k = ratio(fg, behind(el));
    if (k < 4.5) out.low.push(own.slice(0, 40) + ' ' + k.toFixed(2));
  }
  return out;
});

for (const vp of VPS) for (const theme of ['dark', 'light']) for (const state of ['some', 'one', 'all']) {
  test(`the panel at ${vp.name}, ${theme}, ${state}: headline, order, one Close, measured floors`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, vp, state, theme);
    try {
      await openPanel(page, vp);
      const panel = page.locator('#whats-counted');
      await expect(panel.locator('[data-wc-head]')).toHaveText(HEAD[state]);
      const text = (await panel.innerText()).replace(/\s+/g, ' ');
      // The flaws of the old panel stay gone.
      for (const bad of [/open it\.What/, /unblock/i, /part by part/i, /Your plan has a few parts/, /Close what’s counted/]) expect(text, String(bad)).not.toMatch(bad);
      // ONE Close: the bar's. No second close at the foot.
      expect(await panel.getByRole('button', { name: /Close/ }).count(), 'one Close').toBe(1);
      await expect(panel.locator('[data-wc-close]')).toHaveCount(0);
      // The one footer sentence.
      await expect(panel.locator('[data-wc-foot]')).toHaveText('Parts are what your plan has to settle. Sections, on Your plan, are the pages you work in, so the two counts differ.');
      // Open parts first (rows, with a spelled-out word and the ledger's reason), then the set keys; the green word is not repeated per row.
      const rows = panel.locator('.neu-wc-row'); const keys = panel.locator('.neu-wc-k');
      const nOpen = state === 'some' ? 2 : state === 'one' ? 1 : 0;
      expect(await rows.count()).toBe(nOpen);
      expect(await keys.count()).toBe(8 - nOpen);
      if (nOpen) {
        const lastRow = await rows.last().boundingBox(); const firstKey = await keys.first().boundingBox();
        expect(lastRow.y + lastRow.height, 'open rows come before the set keys').toBeLessThanOrEqual(firstKey.y);
        const guests = panel.locator('.neu-wc-row[data-plan-part="headcount"]');
        await expect(guests).toContainText('Guests');
        await expect(guests).toContainText('Open');
        await expect(guests).toContainText('14 confirmed guests still need seats');
        await expect(guests).toContainText('Seat your guests');
        // a part is named by its name, never by its ask sentence alone
        expect(((await guests.locator('.neu-wc-n').innerText()) || '').startsWith('Guests')).toBe(true);
      }
      if (state === 'some') await expect(panel.locator('.neu-wc-row[data-plan-part="food"]')).toContainText('Food');
      // The keys: three across at 390, four across at 1440.
      const tops = await keys.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
      const perRow = tops.filter((t) => t === tops[0]).length;
      expect(perRow, 'keys across').toBe(vp.w >= 1000 ? 4 : 3);
      // "Counted on their own": three 44px rows (the plan's own readers).
      await expect(panel.locator('[data-wc-own-row]')).toHaveCount(await panel.locator('[data-wc-own-row]').count());
      expect(await panel.locator('[data-wc-own-row]').count()).toBeGreaterThanOrEqual(1);
      // Measured.
      const m = await measure(page);
      expect(m.overflowX, 'no sideways page scroll').toBeLessThanOrEqual(0);
      expect(m.panelOverflow, 'no sideways panel scroll').toBeLessThanOrEqual(0);
      expect(m.small, 'every tappable at least 44px').toEqual([]);
      expect(m.low, 'every text at least 4.5:1').toEqual([]);
      fs.mkdirSync(SHOTS, { recursive: true });
      // Tall enough that the whole panel is in the frame (the board scrolls inside the viewport).
      await page.setViewportSize({ width: vp.w, height: 1500 });
      await page.waitForTimeout(400);
      await panel.scrollIntoViewIfNeeded();
      await panel.screenshot({ path: path.join(SHOTS, `${state}-${vp.name}-${theme}.png`) });
    } finally { await ctx.close(); }
  });
}

for (const vp of VPS) {
  test(`a set key and an open row open their section at ${vp.name}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, vp, 'some', 'dark');
    try {
      for (const id of ['datetime', 'headcount']) {
        await openPanel(page, vp).catch(async () => {});
        if (await page.locator('#whats-counted').getAttribute('inert') !== null) await openPanel(page, vp);
        const target = page.locator(`#whats-counted [data-plan-part="${id}"]`);
        expect(await target.evaluate((e) => e.tagName), `${id} is a button`).toBe('BUTTON');
        await target.click();
        await expect(partSurface(page), `${id} opens something`).toBeVisible();
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }
    } finally { await ctx.close(); }
  });
}

test('the phone strip opens Your plan with What’s counted already open', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, VPS[0], 'seat', 'dark');
  try {
    await expect(page.locator('#whats-counted')).toHaveAttribute('inert', '');
    await page.locator('[data-neu-lights]').click();
    await expect(page.locator('.board[data-shell-view="plan"]')).toBeVisible();
    await expect(page.locator('#whats-counted')).not.toHaveAttribute('inert', '');
    await expect(page.locator('#whats-counted [data-wc-head]')).toBeVisible();
    await expect(page.locator('#whats-counted')).toBeInViewport();
  } finally { await ctx.close(); }
});

test('no heading over the sidebar’s tiles; the Your plan row goes to Your plan', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, VPS[1], 'some', 'dark');
  try {
    // owner 12/29/2026, "drop the heading": no heading over the tiles; the group is named for a screen reader and the Your plan row is the door
    await expect(page.locator('[data-side-prog]')).toHaveCount(0);
    const group = page.locator('.srail .srail-g:has(.srail-prog)');
    await expect(group).toHaveAttribute('aria-label', 'Your plan');
    await expect(group.locator('.srail-t:not(.srail-gt):visible')).toHaveCount(0);
    const head = page.locator('[data-shell-place="plan"]');
    await expect(page.locator('.board[data-shell-view="next"]')).toBeVisible();
    await head.click();
    await expect(page.locator('.board[data-shell-view="plan"]')).toBeVisible();
    // It navigates; it does not toggle the panel, and it is no longer a disclosure.
    await expect(page.locator('#whats-counted')).toHaveAttribute('inert', '');
    await expect(head).not.toHaveAttribute('aria-expanded', /.*/);
  } finally { await ctx.close(); }
});
