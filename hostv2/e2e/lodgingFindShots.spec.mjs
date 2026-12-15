// Not a gate: the side-by-side capture for the lodging steps (owner 12/15/2026 13:17, "make sure we have the side by side in the process").
// Run it once on the build you are comparing from with LF_PHASE=before, then on the new build with LF_PHASE=after. The after run
// writes sidebyside-<theme>-<size>[-<step>].png, BEFORE on the left, AFTER on the right, labeled. Same seed, same state, ?neu=1.
//   LF_PHASE=before pwslot.sh npx playwright test e2e/lodgingFindShots.spec.mjs --retries=0
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from './fixtures.mjs';
import { dateIn, dateAfter } from './lodgingFixesSeed.mjs';

const OUT = new URL('../review-artifacts/lodging-find/', import.meta.url).pathname;
const PHASE = process.env.LF_PHASE === 'before' ? 'before' : 'after';
fs.mkdirSync(path.join(OUT, 'before'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'after'), { recursive: true });

const START = dateIn(120);
const BASE = {
  id: 'e2e-lf-find', name: 'Mom’s 80th Birthday', type: 'Birthday', isDestination: true, venueCity: 'Santa Fe', venueState: 'NM',
  date: START, endDate: dateAfter(START, 3), guestMode: 'count', guestEstimate: 10, guestCount: 10, guestCountSource: 'host',
  totalBudget: 4800, budget: [], guests: [], vendors: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
};
const OPTS = [
  { id: 'p1', label: 'Adobe House near the Plaza', url: 'https://www.airbnb.com/rooms/1001', sleeps: 12, beds: 8, totalPrice: 2400, status: 'option' },
  { id: 'p2', label: 'Canyon Road Casita', url: 'https://www.airbnb.com/rooms/1002', sleeps: 10, beds: 7, totalPrice: 2180, status: 'option' },
];
// One seed per step; the stage is derived from the data, so each seed lands on its own step.
export const STEPS = {
  find: { ...BASE },
  town: { ...BASE, venueCity: '', venueState: '' },
  weigh: { ...BASE, lodgingOptions: OPTS },
  pick: { ...BASE, lodgingOptions: OPTS, lodging: { hotelName: 'Adobe House near the Plaza', from: 'the plan, not booked yet' } },
  booked: { ...BASE, lodgingOptions: [{ ...OPTS[0], status: 'chosen' }], lodging: { hotelName: 'Adobe House near the Plaza', from: 'typed off the confirmation', code: 'CONF-12345', totalCost: 2400 } },
};
export const SIZES = [['1440', 1440, 900], ['390', 390, 844]];
const STEP_NAMES = (process.env.LF_STEPS || 'find').split(',');

for (const step of STEP_NAMES) {
  for (const theme of ['dark', 'light']) {
    for (const [name, w, h] of SIZES) {
      test(`${PHASE} ${step} ${theme} ${name}`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await page.addInitScript(([e, th]) => {
          localStorage.setItem('ngw-theme', th);
          if (sessionStorage.getItem('lfseeded')) return; sessionStorage.setItem('lfseeded', '1');
          localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
          localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1');
        }, [STEPS[step], theme]);
        await page.goto('./?demo=lodging&neu=1&theme=' + theme);
        await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 });
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await page.waitForTimeout(500);
        const file = `${step === 'find' ? '' : step + '-'}${theme}-${name}.png`;
        await page.screenshot({ path: path.join(OUT, PHASE, file) });
      });
    }
  }
}

// The design-canvas board for this step (canvas Xs2NMYKQ9LpKQv4iwF2nUv, project/LD1.dc.html, "Where everyone stays · go look"; dark, 390 only, no
// light or wide board exists), rendered from the saved copy. The composites are made by scripts/lodgingFindSideBySide.py from these shots.
test('board LD1 dark 390 rendered', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('file://' + path.join(OUT, 'board-LD1.dc.html'));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'board-LD1-dark-390.png') });
});
