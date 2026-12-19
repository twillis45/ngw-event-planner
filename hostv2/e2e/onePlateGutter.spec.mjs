// ─── ONE GUTTER, ONE CENTERED GROUP ON THE RAIL STAGE (owner 12/18/2026, review of cc5029ae2) ───
// After the 470 cap Your checklist left ~190px of nothing between its two plates and the Calendar ~200px between the sidebar and its plate, while Seats had the gutter.
// ONE rule: on every rail screen the plates of the group (sidebar | middle | right) are one gutter apart, the same on every screen and size, and the group ends one inset from the window's edge (the left end is the sidebar's own stageX margin, the right end stageY: the existing token relationship).
// Measured per screen at 1280, 1440, 1920 and 2560. SELF-PINNED (playwright.config.mjs).
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

// (Next step joined on 12/19/2026, its question's plate and the Calendar column being the group's two; light joined with it, at 1440 and 1920.)
const SIZES = [[1280, 720, 'dark'], [1373, 800, 'dark'], [1400, 800, 'dark'], [1439, 800, 'dark'], [1440, 900, 'dark'], [1920, 1080, 'dark'], [2560, 1440, 'dark'], [1440, 900, 'light'], [1920, 1080, 'light']];
const SCREENS = [
  ['Next step', 'NEXT', '.board[data-shell-view="next"]'],
  ['Seats', 'Who sits', '.view.neu-bx'], ['Risks', 'Risks', '.view.neu-bx'], ['Space', 'Space, seats', '.view.neu-bx'], ['Venue', 'Venue', '.view.neu-bx'],
  ['Money', 'Your money', '.neu-vp-cols'], ['Food', 'Food, drinks', '.neu-vp-cols'],
  ['Checklist', 'Your checklist', '.neu-ck .neu-bx'], ['Calendar', 'Calendar', '[data-neu-cal-cols]'],
];

for (const [w, h, theme] of SIZES)
  test(`the plates are one gutter apart and the group's ends are the same on every screen — ${w}x${h} ${theme}`, async ({ page }) => {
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
        const tok = (n) => { probe.style.cssText = `position:absolute;visibility:hidden;width:var(--neu-sp-${n})`; stage.appendChild(probe); const v = probe.getBoundingClientRect().width; probe.remove(); return Math.round(v); };
        const gutter = tok('gapWide'), inset = tok('stageY'), edge = tok('stageX') - tok('stageY');
        const box = document.querySelector(s); if (!box) return { none: true, gutter };
        const rail = document.querySelector('.srail').getBoundingClientRect();
        const kidEls = s.includes('data-shell-view="next"') ? [box.querySelector(':scope > .hero > .escreen'), box.querySelector(':scope > #neu-vp-rail')].filter(Boolean) : [...box.children];   // Next step: the question's plate and the Calendar column
        const kids = kidEls.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 100 && r.height > 100).sort((a, b) => a.left - b.left);
        const edges = [rail, ...kids];
        const gaps = edges.slice(1).map((r, i) => Math.round(r.left - edges[i].right));
        const last = edges[edges.length - 1];
        return { gutter, inset, edge, plates: kids.length, gaps, left: Math.round(rail.left), right: Math.round(innerWidth - last.right) };
      }, sel);
      rows.push(`${name.padEnd(9)} ${JSON.stringify(m)}`);
      if (m.none) { bad.push(`${name}: plates not found`); continue; }
      // sidebar | first plate is the stage inset; every plate after it is one gutter (gapWide) from the last; the group ends one inset from the window's edge, and starts
      // where the sidebar does (the sidebar's own edge margin is stageX, so the two ends differ by exactly stageX - stageY, the same on every screen)
      m.gaps.forEach((g, i) => { const want = i === 0 ? m.inset : m.gutter; if (Math.abs(g - want) > 1) bad.push(`${name}: gap ${i + 1} is ${g}px, it should be ${want}px`); });
      if (m.plates !== 2) bad.push(`${name}: ${m.plates} plates beside the sidebar, expected 2`);
      if (Math.abs((m.left - m.right) - m.edge) > 2) bad.push(`${name}: group margin ${m.left}px left, ${m.right}px right (they differ by ${m.edge}px by design)`);
    }
    console.log(`GUT ${w}x${h}\n` + rows.map((r) => '  ' + r).join('\n'));
    expect(bad, 'one gutter between plates, the same inset at the ends of the group').toEqual([]);
  });
