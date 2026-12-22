// ─── THE FLIGHTS HEADER'S TWO CONTROLS NEVER SIT ON EACH OTHER (found 12/21/2026, measured on neu-preview 453c26175) ───
// Written FIRST and watched fail on the unfixed code. On Drafts and Compare the "Find a fare" step pill and the ⋯ menu drew at the SAME x,y (a pill 115x44 over a
// 44x44 button); on Compare at 1440x900 and 1180x820 both were also UNDER the Compare side panel, so a host could neither see nor tap them, though Tab still
// reached them. Every number below is read from the page (getBoundingClientRect, elementFromPoint, activeElement), never from a screenshot.
// Desktop project, its own viewports (boot() sets them): 1440x900, 1180x820 and 860x430, on Drafts and on Compare.
import { test, expect } from '@playwright/test';
import { boot, pasteDrafts, KEPT4, withOptions } from './flightsBuildKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

const SIZES = [['1440x900', { w: 1440, h: 900 }], ['1180x820', { w: 1180, h: 820 }], ['860x430', { w: 860, h: 430 }]];
const SCREENS = {
  Drafts: async (page, v) => { const fl = await boot(page, v); await pasteDrafts(page, fl); },
  Compare: async (page, v) => { await boot(page, { ...v, trip: withOptions(KEPT4) }); },
};

// the two controls, found by their names: the step pill (the one that goes back to Find a fare) and the ⋯ menu
const PILL = (page) => page.locator('main.view .ltrow .neu-fl-back');

const measure = (page) => page.evaluate(() => {
  const view = document.querySelector('main.view'); if (view) view.scrollTop = 0;   // the header is the top of the page: a short screen scrolls it away, and a host scrolls back up to it
  const one = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const hits = [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5]].map(([fx, fy]) => { const h = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy); return !!h && (el === h || el.contains(h)); });
    return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, hits, inPanel: !!el.closest('.neu-fl-panelx') };
  };
  const pill = document.querySelector('main.view .ltrow .neu-fl-back');
  const more = [...document.querySelectorAll('main.view .ltrow button')].find((b) => (b.getAttribute('aria-label') || b.textContent || '').trim() === 'More');
  // the step count ("3 of 5"): it keeps its words on one line (neu-flights.css, 770f45b55), so it is one line tall and its white-space is nowrap
  const sn = document.querySelector('main.view .neu-fl-step-n');
  const stepN = sn && { ws: getComputedStyle(sn).whiteSpace, h: sn.getBoundingClientRect().height, lineH: parseFloat(getComputedStyle(sn).lineHeight) || parseFloat(getComputedStyle(sn).fontSize) * 1.2 };
  const panel = document.querySelector('.neu-fl-panelx');
  const pr = panel && panel.getBoundingClientRect();
  // the counter's own words (the label and the figure), not its full-width box
  const words = [...document.querySelectorAll('main.view .parthero > *')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
  const hr = words.length ? { left: Math.min(...words.map((r) => r.left)), top: Math.min(...words.map((r) => r.top)), right: Math.max(...words.map((r) => r.right)), bottom: Math.max(...words.map((r) => r.bottom)) } : null;
  return { stepN, pill: one(pill), more: one(more), panel: pr ? { x: pr.left, y: pr.top, r: pr.right, b: pr.bottom } : null, hero: hr ? { x: hr.left, y: hr.top, r: hr.right, b: hr.bottom } : null, innerW: innerWidth };
});

const intersects = (a, b) => a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;

for (const [tag, v] of SIZES) {
  test.describe(tag, () => {
    for (const [name, open] of Object.entries(SCREENS)) {
      test.describe(name, () => {
        test('Find a fare and More do not overlap, and both can be seen and tapped', async ({ page }) => {
          await open(page, v);
          const m = await measure(page);
          expect(m.pill, 'the Find a fare pill is on the page').not.toBeNull();
          expect(m.stepN, 'the step count ("3 of 5") is on the page').not.toBeNull();
          expect(m.stepN.ws, 'the step count never wraps its words (770f45b55)').toBe('nowrap');
          expect(m.stepN.h, 'and it draws one line, not two').toBeLessThanOrEqual(m.stepN.lineH * 1.5);
          expect(m.more, 'the More button is on the page').not.toBeNull();
          expect(intersects(m.pill, m.more), 'the two rects share no pixel: pill ' + JSON.stringify([m.pill.x, m.pill.y, m.pill.w, m.pill.h].map(Math.round)) + ' More ' + JSON.stringify([m.more.x, m.more.y, m.more.w, m.more.h].map(Math.round))).toBe(false);
          expect(m.pill.hits, 'elementFromPoint at the pill\'s left, middle and right is the pill').toEqual([true, true, true]);
          expect(m.more.hits, 'elementFromPoint at the menu\'s left, middle and right is the menu').toEqual([true, true, true]);
          expect(m.pill.inPanel || m.more.inPanel, 'neither control is inside the Compare side panel').toBe(false);
          expect(m.more.r, 'the menu is on the screen').toBeLessThanOrEqual(m.innerW);
          if (m.hero) expect(intersects(m.pill, m.hero) || intersects(m.more, m.hero), 'neither control sits on the counter ("Booked so far")').toBe(false);
          if (m.panel) {
            expect(intersects(m.pill, m.panel), 'the pill is outside the side panel').toBe(false);
            expect(intersects(m.more, m.panel), 'the menu is outside the side panel').toBe(false);
          }
        });

        test('Tab goes from the Find a fare pill to the menu, left to right', async ({ page }) => {
          await open(page, v);
          const m = await measure(page);
          expect(m.pill.x, 'the pill is left of the menu').toBeLessThan(m.more.x);
          await PILL(page).focus();
          await page.keyboard.press('Tab');
          expect(await page.evaluate(() => (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').trim()), 'Tab from the pill lands on the menu').toBe('More');
          await page.keyboard.press('Shift+Tab');
          expect(await page.evaluate(() => document.activeElement.classList.contains('neu-fl-back')), 'Shift+Tab from the menu lands on the pill').toBe(true);
        });
      });
    }
  });
}
