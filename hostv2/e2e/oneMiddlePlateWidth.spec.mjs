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
  ['Seats', 'Who sits', '.view.neu-bx > .neu-bx-pane:first-child'], ['Risks', 'Risks', '.view.neu-bx > .neu-bx-pane:first-child'], ['Space', 'Space, seats', '.view.neu-bx > .neu-bx-pane:first-child'], ['Venue', 'Venue', '.view.neu-bx > .neu-bx-pane:first-child'],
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
        // every scrolling pane of a two-pane screen: a fade where it really scrolls, and no scroll the fade itself adds (a pane whose content fits must not move)
        const panes = [...document.querySelectorAll('.view.neu-bx > .neu-bx-pane')].filter((p) => p.getBoundingClientRect().width > 100);
        const paneRows = panes.map((p) => {
          const kids = [...p.children].filter((k) => getComputedStyle(k).position !== 'absolute'); const lastB = Math.max(...kids.map((k) => k.getBoundingClientRect().bottom));
          const extent = lastB - p.getBoundingClientRect().top + p.scrollTop + parseFloat(getComputedStyle(p).paddingBottom);
          const cs = getComputedStyle(p, '::after');
          const scrolls = p.scrollHeight > p.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(p).overflowY);
          return { scrolls, phantom: Math.round(p.scrollHeight - Math.max(extent, p.clientHeight)), fade: cs.position === 'sticky' && /gradient/.test(cs.backgroundImage) && parseFloat(cs.height) >= 24 && cs.pointerEvents === 'none', pad: parseFloat(getComputedStyle(p).scrollPaddingBottom) || 0, fadeH: parseFloat(cs.height) || 0 };
        });
        const sibs = [...el.parentElement.children].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 100 && r.height > 100);
        const right = sibs.length > 1 ? Math.round(sibs[sibs.length - 1].width) : 0;
        return { token: Math.round(token), w: Math.round(b.width), right, top: Math.round(b.top), rail: Math.round(rail.top), panes: paneRows, avail: Math.round(innerWidth - rail.right) };
      }, sel);
      rows.push(`${name.padEnd(9)} ${JSON.stringify(m)}`);
      if (m.none) { bad.push(`${name}: first plate not found`); continue; }
      if (!(m.token > 0)) bad.push(`${name}: the --neu-mid-plate-max token is not defined`);
      if (m.w > m.token + 1) bad.push(`${name}: first plate ${m.w}px is wider than the token ${m.token}px`);
      if (Math.abs(m.top - m.rail) > 1) bad.push(`${name}: first plate starts at ${m.top}, the sidebar at ${m.rail}`);
      // a first plate is the token wide whenever the plate beside it keeps at least a readable 300px; below that it gives way, never to less than the share it is left
      if (m.right >= 300 && m.w < m.token - 1) bad.push(`${name}: first plate ${m.w}px is narrower than the token ${m.token}px with ${m.right}px left for the plate beside it`);
      if (m.w < 300) bad.push(`${name}: first plate ${m.w}px is under 300px`);
      (m.panes || []).forEach((p, i) => {
        if (p.phantom > 2) bad.push(`${name}: pane ${i + 1} scrolls ${p.phantom}px more than its content (the fade must add no scroll)`);
        if (p.scrolls && p.phantom <= 2 && !p.fade) bad.push(`${name}: pane ${i + 1} scrolls and has no fade on its bottom edge`);
        if (p.scrolls && p.pad < p.fadeH - 1) bad.push(`${name}: pane ${i + 1} has scroll-padding-bottom ${p.pad}px under its ${p.fadeH}px fade`);
      });
    }
    console.log(`MID ${w}x${h}\n` + rows.map((r) => '  ' + r).join('\n'));
    expect(bad, 'one first-plate width, the shared top, a fade where a plate scrolls').toEqual([]);
  });

// below 1280 (iPad landscape 1180x820 and 1194x834) the two-pane screens are not touched: no fade, no cap
for (const [w, h] of [[1180, 820], [1194, 834]])
  test(`iPad landscape ${w}x${h}: the two-pane plates are left as they were (no fade)`, async ({ page }) => {
    test.setTimeout(120_000);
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
    await page.locator('[data-shell-place]').first().click().then(() => page.waitForTimeout(300));
    await openSectionByName(page, 'Who sits', { timeout: 6000 }); await page.waitForTimeout(2000);
    const r = await page.evaluate(() => [...document.querySelectorAll('.view.neu-bx > .neu-bx-pane')].map((p) => { const c = getComputedStyle(p, '::after'); return { content: c.content, h: Math.round(p.getBoundingClientRect().width) }; }));
    expect(r.length).toBeGreaterThan(1);
    for (const p of r) expect(p.content, 'no fade box under 1280').toMatch(/none|normal/);
  });
