// ─── THE DOCK IS FROSTED GLASS, AND GETS OUT OF THE WAY (?neu=1; owner 12/12/2026) ───────────────────────────
// "Mobile floating nav is dominating and covering." It was a 72px opaque slab in the flow: the board ended 88px above the foot of the
// phone and could never run under it. Now it is a slim glass island over a full-height board. Measured, not looked at: its size and
// place against neuTokens.json, that it is translucent over a blur (and still reads), that the board reaches the screen's foot and
// still clears the dock at rest, that it slides away on scroll-down and while typing, and that it comes back.
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/dock-glass/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const yes = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: 'Yes', email: 'g' + i + '@example.com' }));
const PAST = { id: 'e2e-dock-glass', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(-2), startTime: '18:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', guests: yes(12), vendors: [], budget: [], timeline: [] };

const boot = async (page, vp) => {
  await page.setViewportSize(vp);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PAST);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await page.getByLabel('Number who came').fill('12');
  await page.locator('[data-turnout-record]').click();                                  // on to the thanks: a tall screen
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.shell-line')).toBeHidden({ timeout: 12_000 });   // the "Recorded" notice sits in the page for a few seconds and shortens the board
  await page.waitForTimeout(400);
};
const dock = (page) => page.locator('[data-shell-tabs]');
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height }; });
const alphaOf = (c) => { const m = /\/\s*([\d.]+)\)/.exec(c) || /rgba\([^)]*,\s*([\d.]+)\)/.exec(c); return m ? parseFloat(m[1]) : 1; };

for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }, { width: 430, height: 932 }]) {
  test('the dock is a glass island over a full-height board, at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, vp);
    const d = dock(page);
    const r = await rect(d);
    expect(Math.round(r.height)).toBe(TOK.size.dockH);                                              // slim: 56, was 72
    expect(Math.round(vp.height - r.bottom)).toBe(TOK.space.dockBottom);                            // floats 12px off the foot
    expect(r.width).toBeLessThanOrEqual(TOK.size.dockMax);                                         // an island, not a slab
    expect(Math.abs(r.left - (vp.width - r.right))).toBeLessThan(1.5);                              // centred
    const css = await d.evaluate((el) => { const c = getComputedStyle(el); return { filter: c.backdropFilter || c.webkitBackdropFilter, bg: c.backgroundColor }; });
    expect(css.filter).toContain('blur');                                                           // glass
    const a = alphaOf(css.bg);
    expect(a).toBeCloseTo(TOK.glass.alpha / 100, 2); expect(a).toBeLessThan(0.95);          // still glass; the alpha is the token's, raised from 70 once the labels measured under 4.5:1
    // the board now runs the full height of the phone (it ended 88px short, under a slab that could not be scrolled beneath)
    const app = await rect(page.locator('.app'));
    expect(Math.round(app.bottom)).toBe(vp.height);
    // …and at rest the last thing on it clears the dock
    const scrolls = await page.locator('.app').evaluate((el) => { el.scrollTo(0, el.scrollHeight); return el.scrollHeight > el.clientHeight + 1; });
    await page.waitForTimeout(450);
    if (vp.height <= 844) expect(scrolls, 'the thanks screen is taller than this phone, so the scroll checks below really run').toBe(true);
    if (scrolls) {
      const money = await rect(page.locator('[data-after-money]'));
      await page.locator('.app').evaluate((el) => el.scrollTo(0, el.scrollHeight));
      await page.evaluate(() => new Promise((res) => setTimeout(res, 50)));
      // scrolled to the end the dock is away; bring it back by scrolling up a touch, then check nothing is hidden beneath it at rest
      await page.locator('.app').evaluate((el) => el.scrollBy(0, -20));
      await page.waitForTimeout(450);
      const now = await rect(page.locator('[data-after-money]')), dk = await rect(d);
      expect(now.bottom, 'the last row clears the dock at rest').toBeLessThanOrEqual(dk.top + 0.5 + 20);
      void money;
    }
    // it slides away on scroll-down and returns on scroll-up (nothing to scroll → nothing to test; the tall screens do)
    await page.locator('.app').evaluate((el) => el.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await expect(d).toHaveCSS('opacity', '1');
    if (scrolls) {
      await page.locator('.app').evaluate((el) => { el.scrollTo(0, 60); });
      // ONE downward scroll, hers: the wheel is the input and also the scroll. A scrollTo(180) after it raced the wheel's own scroll: when the wheel landed
      // first (to 260), the scrollTo was a scroll UP, which brings the dock back, so the dock stayed shown in some runs (measured on the pre-bundle build too).
      await page.mouse.wheel(0, 200);
      await page.waitForTimeout(450);
      await expect(d).toHaveCSS('opacity', '0');                                                   // out of the way
      await expect(d).toHaveCSS('pointer-events', 'none');
      await page.locator('.app').evaluate((el) => el.scrollBy(0, -40));
      await page.waitForTimeout(450);
      await expect(d).toHaveCSS('opacity', '1');                                                   // back on scroll-up
    }
    await page.locator('.app').evaluate((el) => el.scrollTo(0, Math.min(120, el.scrollHeight)));
    await page.waitForTimeout(450);
    await page.screenshot({ path: SHOTS + 'glass-' + vp.width + 'x' + vp.height + '.png' });
  });
}

// The keyboard, not focus, takes the bar (owner 12/25/2026): Android closes the keyboard and leaves the field focused. The keyboard here is a shrunk viewport.
test('the dock slides away while the keyboard is up, so it never covers what is being typed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PAST);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const d = dock(page);
  await expect(d).toHaveCSS('opacity', '1');
  const field = page.getByLabel('Number who came');
  await field.focus();
  await page.setViewportSize({ width: 390, height: 508 });                               // the keyboard comes up
  await expect(d).toHaveCSS('opacity', '0');
  await expect(d).toHaveCSS('pointer-events', 'none');
  await expect(d).toHaveCSS('visibility', 'hidden');
  await page.setViewportSize({ width: 390, height: 844 });                               // closed again, the field still focused
  await expect(d).toHaveCSS('opacity', '1');
  await expect(d).toHaveCSS('visibility', 'visible');
  await expect(d).not.toHaveCSS('pointer-events', 'none');
  await expect(field).toBeFocused();
  await field.blur();
  await expect(d).toHaveCSS('opacity', '1');
});
