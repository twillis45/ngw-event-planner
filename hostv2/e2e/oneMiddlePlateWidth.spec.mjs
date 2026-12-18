// ─── ONE MIDDLE-PLATE WIDTH ON THE RAIL STAGE (owner 12/18/2026, "as screens get wider the middle represents differently") ───
// Before: the middle plate grew with the window (Seats, Space, Venue 424, 504, 624, 624; Your checklist 432, 512, 632, 632; Calendar 454, 552, 792, 792) while
// Your money and Food held 470. Now ONE token, --neu-mid-plate-max (neu-panel-top.css, the colMain column of Your money and Food), is the most any first plate
// is wide; a narrower window gives it what it has. Measured per screen at 1280, 1440, 1920 and 2560: the first plate is the token wide (or what the window
// leaves, when that is less) and never more, it starts on the sidebar's top line, and a two-pane screen's plate (Seats, Space, Venue) that scrolls under its content wears a fade on its bottom edge,
// so a guest-table bubble is never cut by a hard edge. The phone and the tall iPad have no rail and are not touched. SELF-PINNED (playwright.config.mjs).
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440]];
// first plate = the middle one; [name in the sidebar, selector of the first plate]
const SCREENS = [
  ['Seats', 'Who sits', '.view.neu-bx > .neu-bx-pane:first-child'], ['Space', 'Space, seats', '.view.neu-bx > .neu-bx-pane:first-child'], ['Venue', 'Venue', '.view.neu-bx > .neu-bx-pane:first-child'],
  ['Money', 'Your money', '.neu-vp-cols > .neu-vp-a'], ['Food', 'Food, drinks', '.neu-vp-cols > .neu-vp-a'],
  ['Checklist', 'Your checklist', '.neu-ck .neu-bx > .neu-bxp:first-child'], ['Calendar', 'Calendar', '[data-neu-cal-month-plate]'],
];

for (const [w, h] of SIZES)
  test(`the first plate is one width, on the sidebar's line, fades where it scrolls — ${w}x${h}`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(() => {
      localStorage.setItem('ngw-theme', 'dark');
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    });
    await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
    await page.goto('?elegant=1&neu=1&theme=dark'); await settled(page);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await page.waitForTimeout(800);
    const bad = []; const rows = [];
    for (const [name, open, sel] of SCREENS) {
      await page.locator('[data-shell-place]').first().click().then(() => page.waitForTimeout(300));
      await openSectionByName(page, open, { timeout: 6000 }); await page.waitForTimeout(2000);
      const m = await page.evaluate((s) => {
        const probe = document.createElement('div'); const stage = document.querySelector('.stagewrap[data-rail="1"]');
        probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--neu-mid-plate-max)'; stage.appendChild(probe);
        const token = probe.getBoundingClientRect().width; probe.remove();
        const el = [...document.querySelectorAll(s)].find((e) => e.getBoundingClientRect().width > 100); if (!el) return { none: true, token };
        const b = el.getBoundingClientRect(); const rail = document.querySelector('.srail').getBoundingClientRect();
        const scrolls = el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY);
        const cs = getComputedStyle(el, '::after');
        const fade = cs.position === 'sticky' && /gradient/.test(cs.backgroundImage) && parseFloat(cs.height) >= 24 && cs.pointerEvents === 'none';
        return { token: Math.round(token), w: Math.round(b.width), top: Math.round(b.top), rail: Math.round(rail.top), scrolls, fade, avail: Math.round(innerWidth - rail.right) };
      }, sel);
      rows.push(`${name.padEnd(9)} ${JSON.stringify(m)}`);
      if (m.none) { bad.push(`${name}: first plate not found`); continue; }
      if (!(m.token > 0)) bad.push(`${name}: the --neu-mid-plate-max token is not defined`);
      if (m.w > m.token + 1) bad.push(`${name}: first plate ${m.w}px is wider than the token ${m.token}px`);
      if (Math.abs(m.top - m.rail) > 1) bad.push(`${name}: first plate starts at ${m.top}, the sidebar at ${m.rail}`);
      if (m.scrolls && !m.fade && sel.startsWith('.view.neu-bx')) bad.push(`${name}: the plate scrolls and has no fade on its bottom edge`);
    }
    console.log(`MID ${w}x${h}\n` + rows.map((r) => '  ' + r).join('\n'));
    expect(bad, 'one first-plate width, the shared top, a fade where a plate scrolls').toEqual([]);
  });
