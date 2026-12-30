// ─── THE NEXT STEP HERO'S COPY FITS ITS PLATE (owner 12/16/2026, the Cancun hero at 1440: "does this copy fit nicely") ───────────────
// Measured before the fix: the headline of a 115-character step wrapped to five lines of display type; it was centered while the lines under it
// were left; the keys were two small keys, none lit. The board (canvas NV1-D) draws a short headline (12 characters, 46px, 800), a sub line, ONE
// lit key, all centered in one plate. This spec measures, in a real browser, at 1440x900, 1180x820, 820x1180 and 390x844, dark and light,
// on a couples trip, a cookout and a wedding (made-up plans, ?neu=1), and on the three longest steps in the playbooks:
//   1. the headline wraps to at most 3 lines (Range rects: the real line boxes, not height / line-height);
//   2. the headline, the lines under it and the figure all share the headline's alignment (the board centers the plate); the screen's name alone
//      stands top-left inside the plate (owner 12/26/2026, "Keep new, update tests");
//   3. exactly one lit key (isLitKey in fixtures.mjs: one definition, owner rulings 12/24/2026), and the keys sit in one row (stacked only where the width forces it at 390).
// HERO_PHASE=before|after writes the numbers to review-artifacts/hero-copy/data/<phase>.json; HERO_SHOTS=<dir> writes the hero crops.
import fs from 'node:fs';
import { test, expect, settled, litKeyInPage, screenNamePlace, nextNameInset, HERO_SEEDS as SEEDS } from './fixtures.mjs';

const OUT = new URL('../review-artifacts/hero-copy/data/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const PHASE = process.env.HERO_PHASE || '';
const VPS = [{ w: 1440, h: 900 }, { w: 1180, h: 820 }, { w: 820, h: 1180 }, { w: 390, h: 844 }];
const results = [];

const boot = async (page, ev, vp, theme) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, theme]);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page); await page.waitForTimeout(1200);
  if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
  await expect(page.locator('h2.ask').first()).toBeVisible({ timeout: 15000 }); await page.waitForTimeout(700);
};

// WHAT COUNTS (owner rulings 12/24/2026, UX_13 section 4): the plate under the headline. The title header above it (the plan's name, its
// date and days line, the pencil) is the page's own top bar, not the plate; the keyboard legend ([data-dn-keys], .neu-dn-hint, "L later")
// is a quiet foot note, not a key row. Both are left out here by what they ARE (before the headline in the page; the legend's own markers),
// and every threshold below is unchanged. The lit key is the one definition, isLitKey in fixtures.mjs.
const measure = (page) => litKeyInPage(page, (isLitKey) => {
  const a = document.querySelector('h2.ask'); const zone = a.closest('.escreen') || a.closest('.hero') || a.parentElement;
  const rects = (() => { const r = document.createRange(); r.selectNodeContents(a); return [...r.getClientRects()].filter((x) => x.width > 1); })();
  const tops = []; for (const r of rects) if (!tops.some((t) => Math.abs(t - r.top) < 3)) tops.push(r.top);
  const alignOf = (el) => getComputedStyle(el).textAlign.replace('start', 'left').replace('-webkit-', '');
  const askAlign = alignOf(a);
  const skip = (el) => el.closest('button, a, .optlist, [role="list"], .neu-dn-line, .plan-lights, [data-plan-lights], .eyebrow-row, svg, h1.neu-screen-name, .decopt[data-told]'); // the screen's name has its own place (screenNamePlace)
  // .decopt[data-told]: our pick told beside "Go with …" is still an answer row (12/28/2026), exempt as it was as a button; answer rows read left (theHeroPlateIsCenteredAndNeverOverprints).
  const leaves = []; const w = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT); let n;
  const below = (node) => !!(a.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) && !a.contains(node);
  while ((n = w.nextNode())) { const t = n.textContent.trim(); const el = n.parentElement; if (!t || el === a || a.contains(el) || !below(n) || skip(el) || !el.getClientRects().length) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width < 2 || b.top > innerHeight * 1.5) continue;
    const fl = getComputedStyle(el); if (fl.visibility === 'hidden' || fl.display === 'none') continue;
    leaves.push({ t: t.slice(0, 48), align: alignOf(el), tag: el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\s+/)[0] }); }
  const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const keys = [...zone.querySelectorAll('button, a.cta')].filter((b) => vis(b) && below(b) && !b.closest('.optlist, .decopt, [role="list"], [data-dn-keys], .neu-dn-hint') && b.getBoundingClientRect().height > 20);
  // the whole zone, above the headline too: a second lit key anywhere is a second key. Upright, the ask's lit key is in the pane's bar (UX_13 section 2; owner 12/26/2026), so the bar is counted with it.
  const lit = [...zone.querySelectorAll('button, a.cta'), ...document.querySelectorAll('[data-shell-panebar="pane"] [data-shell-cta] :is(button, a.cta)')].filter(isLitKey);
  const tops2 = []; for (const k of keys) { const t = Math.round(k.getBoundingClientRect().top); if (!tops2.some((x) => Math.abs(x - t) < 4)) tops2.push(t); }
  const cs = getComputedStyle(a);
  return { ask: a.textContent, lines: tops.length, fs: parseFloat(cs.fontSize), askAlign, leaves, off: leaves.filter((l) => l.align !== askAlign), keys: keys.map((k) => k.textContent.trim().slice(0, 24)), lit: lit.length, keyRows: tops2.length };
});

for (const [name, ev] of Object.entries(SEEDS)) for (const theme of ['dark', 'light']) for (const vp of VPS) {
  test(`hero copy fits: ${name}, ${theme}, ${vp.w}x${vp.h}`, async ({ page }) => {
    await boot(page, ev, vp, theme);
    const m = await measure(page); results.push({ name, theme, vp: vp.w + 'x' + vp.h, ...m });
    if (process.env.HERO_SHOTS) await page.screenshot({ path: process.env.HERO_SHOTS + `/${PHASE || 'run'}-${name}-${theme}-${vp.w}.png` });
    expect.soft(m.lines, `headline "${m.ask}" wraps to ${m.lines} lines at ${m.fs}px`).toBeLessThanOrEqual(3);
    expect.soft(m.off.map((l) => `${l.t} [${l.tag}] is ${l.align}`), `the headline is ${m.askAlign}; every line under it is too`).toEqual([]);
    // owner 12/26/2026, "Keep new, update tests": the screen's name is top-left inside the plate (supersedes the 12/22 centered ruling);
    // it is drawn on the rail stage (1180 and wider here) and nowhere else
    const name_ = await screenNamePlace(page);
    if (vp.w < 1180) expect.soft(name_, 'no screen name off the rail').toBeNull();
    else {
      const want = nextNameInset(vp);
      expect.soft(name_, 'the screen name is drawn on the rail').not.toBeNull();
      expect.soft(name_?.align, 'the screen name is left aligned').toBe('left');
      expect.soft(Math.abs((name_?.x ?? NaN) - want.x), `the name starts at the plate's left inset (${name_?.x} vs ${want.x})`).toBeLessThanOrEqual(0.5);
      expect.soft(Math.abs((name_?.y ?? NaN) - want.y), `the name stands at the plate's top inset (${name_?.y} vs ${want.y})`).toBeLessThanOrEqual(0.5);
    }
    expect.soft(m.lit, `exactly one lit key (keys: ${m.keys.join(' | ')})`).toBe(1);
    if (vp.w > 390) expect.soft(m.keyRows, `the keys sit in one row (${m.keys.join(' | ')})`).toBeLessThanOrEqual(1);
  });
}
test.afterAll(() => { if (PHASE) fs.writeFileSync(OUT + PHASE + '.json', JSON.stringify(results, null, 1)); });
