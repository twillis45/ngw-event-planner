// ─── THE PHONE SWEEP'S DEFECTS, EACH ONE MEASURED (?neu=1; owner 12/12/2026: "ipad and mobile are the priorities") ───────────────────
// Each test reproduces one defect the sweep (thePhoneSweep.spec.mjs) found on a phone, as a rectangle or a hit test, so it fails on the build
// that had the defect and passes on the fix. Phone widths only (<= 600px); the iPad and desktop layouts are not touched by these rules.
// Made-up plans only (@example.com, 555 numbers).
import { test, expect, dateIn, installVisibleBox } from './fixtures.mjs';
import { boot } from './a11yKit.mjs';
import { AHEAD } from './phoneSweepKit.mjs';

const PHONES = [{ width: 390, height: 844 }, { width: 430, height: 932 }, { width: 375, height: 667 }, { width: 360, height: 740 }, { width: 195, height: 422 }];
const MIN = 44;
const part = async (page, k) => {
  await page.locator('[data-neu-calm-go]').click();
  await page.locator('[data-shell-tab="plan"]').click();
  await page.locator('[data-yp-section="' + k + '"]').first().click();
  await page.waitForTimeout(900);
};
// the hit area: the box, or the larger ::before/::after a control carries to reach 44px (styles.css does this for chips and minis)
const tapSizes = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => {
  const r = e.getBoundingClientRect(), ext = ['::before', '::after'].map((q) => { const ps = getComputedStyle(e, q); return ps.content !== 'none' && ps.position === 'absolute' ? { w: parseFloat(ps.width) || 0, h: parseFloat(ps.height) || 0 } : { w: 0, h: 0 }; });
  return { who: (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 24), w: Math.round(Math.max(r.width, ...ext.map((x) => x.w)) * 10) / 10, h: Math.round(Math.max(r.height, ...ext.map((x) => x.h)) * 10) / 10 };
}), sel);

// ── 1. THE THANK-YOU RUN'S KEYS: "Open in Messages" was clipped to "Open in Message" with its icon against the left edge ──────────────
const PAST = () => ({ id: 'e2e-phone-thanks', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 3, guestCountSource: 'host',
  guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '(703) 555-0142' }, { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '(703) 555-0143' }, { id: 'g3', name: 'Ana Ruiz', rsvp: 'Yes', email: 'ana@example.com', phone: '(703) 555-0144' }], vendors: [], budget: [], timeline: [] });
for (const vp of PHONES) for (const theme of ['dark', 'light']) test('the thank-you run’s three keys keep their whole labels and their icons off the edge at ' + vp.width + 'x' + vp.height + ', ' + theme, async ({ page }) => {
  await boot(page, { vp, theme, plan: PAST() });
  await page.locator('[data-turnout-record]').click();
  await page.locator('[data-thanks-open]').click();
  await expect(page.locator('[data-thanks-run] .neu-af-trio')).toBeVisible();
  await page.waitForTimeout(700);
  const keys = await page.locator('[data-thanks-run] .neu-af-trio > *').evaluateAll((els) => els.map((el) => {
    const b = el.getBoundingClientRect(), span = el.querySelector('span'), svg = el.querySelector('svg, .gl');
    const r = span ? (() => { const g = document.createRange(); g.selectNodeContents(span); return g.getBoundingClientRect(); })() : null;
    const sr = svg ? svg.getBoundingClientRect() : null;
    return { text: (el.textContent || '').trim(), box: [b.left, b.right], text_: r ? [r.left, r.right] : null, icon: sr ? [sr.left, sr.right] : null, clippedX: el.scrollWidth - el.clientWidth };
  }));
  console.log('TRIO ' + vp.width + ' ' + theme + ' ' + JSON.stringify(keys.map((k) => [k.text, Math.round(k.box[1] - k.box[0])])));
  expect(keys.map((k) => k.text)).toEqual(['Open in Messages', 'Open in Mail', 'Copy']);
  for (const k of keys) {
    expect(k.clippedX, k.text + ' is wider than its key').toBeLessThanOrEqual(1);
    if (k.text_) { expect(k.text_[0], k.text + ' starts inside its key').toBeGreaterThanOrEqual(k.box[0] - 0.5); expect(k.text_[1], k.text + ' ends inside its key').toBeLessThanOrEqual(k.box[1] + 0.5); }
    if (k.icon) { expect(k.icon[0] - k.box[0], k.text + ': the icon is off the left edge by at least 8px').toBeGreaterThanOrEqual(8); }
  }
});

// ── 2. TAP TARGETS UNDER 44px on a phone ──────────────────────────────────────────────────────────────────────────────────────────────────
for (const vp of PHONES.slice(0, 4)) {
  test('Money’s two views are tabs a thumb can hit at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() }); await part(page, 'budget');
    const s = await tapSizes(page, '.neu-wv');
    expect(s.length).toBe(2);
    for (const x of s) expect(x.h, x.who).toBeGreaterThanOrEqual(MIN);
  });
  test('"Paste their email or text" on Hiring is a tap target at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() }); await part(page, 'vendors');
    const s = await tapSizes(page, '[data-hr-paste]');
    expect(s.length).toBeGreaterThan(0);
    for (const x of s) expect(x.h, x.who).toBeGreaterThanOrEqual(MIN);
  });
  test('Guests’ blank answer keys are tap targets at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() }); await part(page, 'guests');
    const s = await tapSizes(page, '.neu-g-skey');
    expect(s.length).toBeGreaterThan(0);
    for (const x of s) { expect(x.w, x.who + ' wide').toBeGreaterThanOrEqual(MIN); expect(x.h, x.who + ' tall').toBeGreaterThanOrEqual(MIN); }
  });
  test('Seats’ "Use N" is a tap target at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() }); await part(page, 'seating');
    const s = await tapSizes(page, '[data-use-tables]');
    expect(s.length).toBeGreaterThan(0);
    for (const x of s) { expect(x.w, x.who + ' wide').toBeGreaterThanOrEqual(MIN); expect(x.h, x.who + ' tall').toBeGreaterThanOrEqual(MIN); }
  });
  test('Search’s field is a tap target at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() });
    await page.locator('[data-neu-calm-go]').click();
    await page.getByRole('button', { name: /^Search/ }).first().click();
    await page.waitForTimeout(700);
    const s = await tapSizes(page, '.palette-input');
    expect(s.length).toBe(1);
    expect(s[0].h, s[0].who + ' tall').toBeGreaterThanOrEqual(MIN);
  });
}

// ── 3. THE TOAST IS A RECEIPT, NOT ONE OF THE LARGEST OBJECTS ON THE SCREEN ──────────────────────────────────────────────────────────
for (const vp of PHONES.slice(0, 4)) test('the toast with its Undo is one short row and covers no control at ' + vp.width + 'x' + vp.height, async ({ page }) => {
  await boot(page, { vp, plan: PAST() });
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 10_000 });
  const toast = page.locator('.toast.on');
  await expect(toast).toBeVisible();
  await expect(toast.locator('.toast-undo')).toBeVisible();
  await page.waitForTimeout(500);
  await page.evaluate(installVisibleBox);
  const m = await page.evaluate(() => {
    const t = document.querySelector('.toast.on'), r = t.getBoundingClientRect(), u = t.querySelector('.toast-undo').getBoundingClientRect();
    // What is PAINTED (fixtures installVisibleBox): a control scrolled past the page's scroller is under no toast (the same rule
    // neumorphismStandards' "covered" line holds). The toast's own line must not CUT a control either (reserveToastLine brings it up whole).
    const controls = [...document.querySelectorAll('button, a[href], input')].filter((e) => !t.contains(e) && e.getClientRects().length).map((e) => {
      const b = e.getBoundingClientRect(), v = window.ngwVisibleBox(e);
      return { who: (e.textContent || e.className).trim().slice(0, 24), left: v.l, top: v.t, right: v.r, bottom: v.b, cut: v.b > b.top + 1 && b.bottom > v.b + 1 };
    });
    const over = controls.filter((b) => Math.min(b.right, r.right) - Math.max(b.left, r.left) > 2 && Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) > 2).map((b) => b.who);
    return { h: r.height, w: r.width, undoH: u.height, vh: innerHeight, over, cut: controls.filter((b) => b.cut).map((b) => b.who) };
  });
  console.log('TOAST ' + vp.width + 'x' + vp.height + ' ' + JSON.stringify(m));
  expect(m.h, 'the toast’s height').toBeLessThanOrEqual(72);
  expect(m.undoH, 'Undo stays a 44px target').toBeGreaterThanOrEqual(MIN);
  expect(m.over, 'controls under the toast').toEqual([]);
  expect(m.cut, 'controls the toast’s line cuts').toEqual([]);
});

// The measure's own premise: what a box cuts is cut, and a fixed control, painted outside that box, is not.
test('the painted box of a control: a scroller cuts it, but not a position:fixed one', async ({ page }) => {
  await page.setContent('<div style="position:relative;overflow:hidden;width:100px;height:40px"><button id="in" style="position:relative;top:20px;width:90px;height:44px">in</button><button id="fix" style="position:fixed;left:10px;top:200px;width:90px;height:44px">fixed</button></div>');
  await page.evaluate(installVisibleBox);
  const of = (id) => page.evaluate((id) => { const b = window.ngwVisibleBox(document.getElementById(id)); return Math.round(b.b - b.t); }, id);
  expect(await of('in'), 'the cut one keeps only what shows').toBe(20);
  expect(await of('fix'), 'the fixed one is whole').toBe(44);
});
