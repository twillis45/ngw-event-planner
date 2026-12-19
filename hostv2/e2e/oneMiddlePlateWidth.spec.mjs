// ─── ONE MIDDLE-PLATE WIDTH ON THE RAIL STAGE (owner 12/18/2026, "as screens get wider the middle represents differently") ───
// Before: the middle plate grew with the window (Seats, Space, Venue 424, 504, 624, 624; Your checklist 432, 512, 632, 632; Calendar 454, 552, 792, 792) while
// Your money and Food held 470. Now ONE token, --neu-mid-plate-max (neu-panel-top.css, the colMain column of Your money and Food), is the most any first plate
// is wide; a narrower window gives it what it has. Measured per screen at 1280, 1440, 1920 and 2560: the first plate is the token wide (or what the window
// leaves, when that is less) and never more, it starts on the sidebar's top line, and a two-pane screen's plate (Seats, Space, Venue) that scrolls under its content wears a fade on its bottom edge,
// so a guest-table bubble is never cut by a hard edge. The phone and the tall iPad have no rail and are not touched. SELF-PINNED (playwright.config.mjs).
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

// (Next step joined the screens on 12/19/2026: its question's plate is the first plate, the Calendar column the right one. Light joined with it: 1440 and 1920 are measured in both looks.)
const SIZES = [[1280, 720, 'dark'], [1366, 768, 'dark'], [1373, 800, 'dark'], [1400, 800, 'dark'], [1439, 800, 'dark'], [1440, 900, 'dark'], [1920, 1080, 'dark'], [2560, 1440, 'dark'], [1440, 900, 'light'], [1920, 1080, 'light']];
// first plate = the middle one; [name in the sidebar, selector of the first plate]
const SCREENS = [
  ['Next step', 'NEXT', '.board[data-shell-view="next"] > .hero > .escreen'],
  ['Seats', 'Who sits', '.view.neu-bx > .neu-bx-pane:first-child'], ['Risks', 'Risks', '.view.neu-bx > .neu-bx-pane:first-child'], ['Space', 'Space, seats', '.view.neu-bx > .neu-bx-pane:first-child'], ['Venue', 'Venue', '.view.neu-bx > .neu-bx-pane:first-child'],
  ['Money', 'Your money', '.neu-vp-cols > .neu-vp-a'], ['Food', 'Food, drinks', '.neu-vp-cols > .neu-vp-a'],
  ['Checklist', 'Your checklist', '.neu-ck .neu-bx > .neu-bxp:first-child'], ['Calendar', 'Calendar', '[data-neu-cal-month-plate]'],
];

for (const [w, h, theme] of SIZES)
  test(`the first plate is one width, on the sidebar's line, fades where it scrolls — ${w}x${h} ${theme}`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((th) => {
      localStorage.setItem('ngw-theme', th);
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, theme);
    await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
    await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await page.waitForTimeout(800);
    const bad = []; const rows = [];
    for (const [name, open, sel] of SCREENS) {
      await page.locator('[data-shell-place]').first().click().then(() => page.waitForTimeout(300));
      if (open === 'NEXT') await page.locator('[data-shell-place]').filter({ hasText: 'Next step' }).first().click(); else await openSectionByName(page, open, { timeout: 6000 });
      await page.waitForTimeout(2000);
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
        const inter = (x, y) => x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1;
        const tabs = [...document.querySelectorAll('[data-bx-floor] > *')].filter((e) => /^Table \d+/.test(e.textContent.trim())).map((e) => e.getBoundingClientRect());
        let hits = 0, depth = 0; for (let i = 0; i < tabs.length; i++) for (let j = i + 1; j < tabs.length; j++) if (inter(tabs[i], tabs[j])) { hits++; depth = Math.max(depth, Math.min(Math.min(tabs[i].right, tabs[j].right) - Math.max(tabs[i].left, tabs[j].left), Math.min(tabs[i].bottom, tabs[j].bottom) - Math.max(tabs[i].top, tabs[j].top))); }
        const h1 = document.querySelector('[data-bx-pane="floor"] .neu-bx-h1'); const h1Lines = h1 ? Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).fontSize) * 10) / 10 : 0;
        const longText = (() => { const pl = document.querySelector('.neu-ck .neu-bx'); if (!pl) return 0; const t = [...pl.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim().length > 12);
          t.slice(0, 6).forEach((e) => { e.textContent = 'Unbreakable' + 'x'.repeat(90); }); return [...pl.children].reduce((n, c) => n + (c.scrollWidth > c.clientWidth + 1 ? 1 : 0), 0); })();
        const calRail = document.querySelector('.neu-cal-plate.is-rail'); let calHit = 0;
        if (calRail) { const head = [...calRail.querySelectorAll('*')].find((e) => e.children.length === 0 && /^Your plan by date/.test(e.textContent.trim())); const add = calRail.querySelector('.neu-cal-add');
          if (head && add) { const r = document.createRange(); r.selectNodeContents(head); calHit = inter(r.getBoundingClientRect(), add.getBoundingClientRect()) || head.scrollWidth > head.clientWidth + 1 ? 1 : 0; } }
        return { squeeze: { longText, tables: tabs.length, hits, depth: Math.round(depth), h1Lines, calHit }, token: Math.round(token), w: Math.round(b.width), right, top: Math.round(b.top), rail: Math.round(rail.top), panes: paneRows, avail: Math.round(innerWidth - rail.right) };
      }, sel);
      rows.push(`${name.padEnd(9)} ${JSON.stringify(m)}`);
      if (m.none) { bad.push(`${name}: first plate not found`); continue; }
      if (!(m.token > 0)) bad.push(`${name}: the --neu-mid-plate-max token is not defined`);
      if (m.w > m.token + 1) bad.push(`${name}: first plate ${m.w}px is wider than the token ${m.token}px`);
      if (Math.abs(m.top - m.rail) > 1) bad.push(`${name}: first plate starts at ${m.top}, the sidebar at ${m.rail}`);
      // a first plate is min(the token, the even share of its row with the plate beside it): Your money and Food keep their fixed 470 column; the five that split a row
      // (Seats, Space, Venue, Risks, Checklist, Calendar) give way to an even split below 1440, so the plate beside them (a floor plan, the Calendar's list) is never squeezed narrower than they are
      const fixedCol = name === 'Money' || name === 'Food' || name === 'Next step';   // Next step's column is the token wide, the Calendar column takes the rest
      const want = fixedCol ? m.token : Math.min(m.token, Math.round((m.w + m.right) / 2));
      if (!fixedCol && Math.abs(m.w - want) > 2) bad.push(`${name}: first plate ${m.w}px, expected min(token ${m.token}, even share) = ${want}px`);
      if (fixedCol && m.right >= 300 && m.w < m.token - 1) bad.push(`${name}: first plate ${m.w}px is narrower than the token ${m.token}px with ${m.right}px left for the plate beside it`);
      if (m.w < 300) bad.push(`${name}: first plate ${m.w}px is under 300px`);
      // the right plate is never squeezed into a collision: no two floor-plan tables touch, the floor-plan title stays on one line, the Calendar's title clears its Add a date button
      if (m.squeeze.longText > 0) bad.push(`${name}: a long unbreakable word overflows ${m.squeeze.longText} plate(s)`);
      if (m.squeeze.hits > 0) bad.push(`${name}: ${m.squeeze.hits} floor-plan table pairs overlap`);
      if (m.squeeze.h1Lines > 1.8) bad.push(`${name}: the floor plan title wraps (${m.squeeze.h1Lines} times its type size tall)`);
      if (m.squeeze.calHit) bad.push(`${name}: the Calendar's right-plate title runs into "Add a date"`);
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
