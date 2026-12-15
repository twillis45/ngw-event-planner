// Captures the lodging Go look step (find) for the side-by-side: node-free, run as a Playwright spec (see composite.mjs).
// usage: STAGE=before|after npx playwright test e2e/lodgingTripR2Capture.spec.mjs  (via pwslot.sh)
import { test } from './fixtures.mjs';
import { dateIn, dateAfter } from './lodgingFixesSeed.mjs';
const START = dateIn(120);
const BASE = { id: 'e2e-lr2-cap', name: 'Mom’s 80th Birthday', type: 'Birthday', isDestination: true, venueCity: 'Santa Fe', venueState: 'NM',
  date: START, endDate: dateAfter(START, 3), guestMode: 'count', guestEstimate: 10, guestCount: 10, guestCountSource: 'host',
  totalBudget: 4800, budget: [], guests: [], vendors: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  lodgingMustHaves: ['hottub', 'bigtable', 'laundry', 'parking', 'stepfree', 'kids'] };
const OUT = new URL('../review-artifacts/lodging-trip-r2/shots/', import.meta.url).pathname;
const STAGES = { find: BASE, booked: { ...BASE, lodgingOptions: [{ id: 'p1', label: 'Adobe House near the Plaza', url: 'https://www.airbnb.com/rooms/1001', sleeps: 12, beds: 8, totalPrice: 2400, status: 'chosen' }],
  lodging: { hotelName: 'Adobe House near the Plaza', from: 'typed off the confirmation', code: 'CONF-12345', totalCost: 2400 } } };
for (const stage of ['find', 'booked']) for (const [name, w, h] of [['390x844', 390, 844], ['1440x900', 1440, 900]]) test(`capture ${stage} ${name}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([e]) => { localStorage.setItem('ngw-theme', 'dark'); if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1'); }, [STAGES[stage]]);
  await page.goto('./?demo=lodging&neu=1&theme=dark');
  await page.locator('.lc-wrap').waitFor(); await page.waitForTimeout(600);
  const m = await page.evaluate(() => { const f = document.querySelector('textarea.lc-field'); const b = f && f.getBoundingClientRect(); return { paste: b && [Math.round(b.top), Math.round(b.bottom)], docH: document.documentElement.scrollHeight }; });
  console.log('CAPTURE', stage, name, process.env.STAGE, JSON.stringify(m));
  await page.screenshot({ path: `${OUT}${process.env.STAGE || 'now'}-${stage}-${name}-dark.png` });
  await page.screenshot({ path: `${OUT}${process.env.STAGE || 'now'}-${stage}-${name}-dark-full.png`, fullPage: true });
});
