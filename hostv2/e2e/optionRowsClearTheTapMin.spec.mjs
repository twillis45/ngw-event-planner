// ─── AN OPTION ROW CLEARS THE FILE'S OWN TAP MINIMUM (owner ruling 12/17/2026) ───
// `.optrow` carried the raw literal 44px; styles.css's own minimum is --tap-min (46) and about ten controls use var(--tap-min).
// Measured here from computed style, not by eye: on every screen that draws option rows (Your money's Budget question; You & settings),
// at 390 and 1440, each visible `.optrow`'s computed min-height >= the resolved --tap-min, its rendered box is >= that tall,
// and the page and the sheet do not scroll sideways (no layout overflow from the taller row).
// Red-proof: put `min-height:44px` back on `.optrow` in styles.css (and the Budget rule's var(--tap-min) is not enough alone for You & settings): min-height reads 44 < 46 and this fails.
import fs from 'node:fs';
import { test, expect, settled, sheetSettled, openSectionByName, dateIn, partSurface } from './fixtures.mjs';

const EVENT = { id: 'optrow-tap', name: 'Linden Supper', type: 'Friendsgiving', date: dateIn(20), guestEstimate: 20, guestMode: 'count', guestCountSource: 'host',
  budget: [], vendors: [{ id: 'v-rent', name: 'Table rental', category: 'Rentals', status: 'Booked', cost: 300 }], guests: [], timeline: [] };
const VPS = [{ name: '390', width: 390, height: 844 }, { name: '1440', width: 1440, height: 900 }];
const SCREENS = ['Your money', 'You & settings'];

const measure = () => {
  const probe = document.createElement('i'); probe.style.cssText = 'position:fixed;min-height:var(--tap-min);visibility:hidden'; document.body.appendChild(probe);
  const tapMin = parseFloat(getComputedStyle(probe).minHeight); probe.remove();
  const rows = [...document.querySelectorAll('.optrow')].filter((e) => e.getClientRects().length).map((e) => {
    const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
    return { label: (e.innerText || '').trim().slice(0, 24), minH: parseFloat(cs.minHeight), h: Math.round(r.height * 100) / 100, right: Math.round(r.right), left: Math.round(r.left) };
  });
  const scrollers = [document.documentElement, ...document.querySelectorAll('.sheet, [data-part-surface], main')].map((e) => e.scrollWidth - e.clientWidth);
  return { tapMin, rows, overflowX: Math.max(...scrollers), vw: innerWidth };
};

for (const vp of VPS) for (const screen of SCREENS) {
  test(`option rows clear --tap-min with no sideways overflow: ${screen} at ${vp.name}`, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript((e) => {
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, EVENT);
    await page.goto('?elegant=1'); await settled(page);
    await openSectionByName(page, screen); await settled(page);
    if (await page.locator('.sheet').count()) await sheetSettled(page);
    await page.evaluate(() => { for (const a of document.getAnimations()) a.cancel(); });
    if (process.env.AMBER_SHOTS && screen === 'You & settings') { fs.mkdirSync(process.env.AMBER_SHOTS, { recursive: true }); const l = page.locator('.optlist').filter({ hasText: 'first time' }).first(); await l.scrollIntoViewIfNeeded(); await l.screenshot({ path: `${process.env.AMBER_SHOTS}/${process.env.AMBER_TAG || 'after'}-optrow-${vp.name}.png` }); }
    const got = await page.evaluate(measure);
    console.log('OPTROW', JSON.stringify({ screen, vp: vp.name, tapMin: got.tapMin, overflowX: got.overflowX, rows: got.rows.map((r) => [r.label, r.minH, r.h]) }));
    expect(got.tapMin, '--tap-min resolves').toBeGreaterThanOrEqual(46);
    expect(got.rows.length, `${screen} draws option rows`).toBeGreaterThan(0);
    for (const r of got.rows) {
      expect.soft(r.minH, `"${r.label}" computed min-height ${r.minH} >= --tap-min ${got.tapMin}`).toBeGreaterThanOrEqual(got.tapMin);
      expect.soft(r.h, `"${r.label}" box ${r.h} >= --tap-min`).toBeGreaterThanOrEqual(got.tapMin - 0.5);
      expect.soft(r.right, `"${r.label}" stays inside the ${got.vw}px viewport`).toBeLessThanOrEqual(got.vw);
    }
    expect(got.overflowX, 'nothing scrolls sideways').toBeLessThanOrEqual(0);
  });
}
