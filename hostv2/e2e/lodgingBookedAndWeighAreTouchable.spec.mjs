// ─── THE LODGING WEIGH AND BOOKED STAGES: TAP SIZE, NO CAPS KICKER, EVERY LABEL ABOVE ITS OWN FIELD (independent re-score 12/15/2026, L3 L5 L7 L8) ───
// The re-score measured, on the stages the first redesign did not reach: "ON THE BOOKS", "THE STAY'S COST" and "GETTING IN" in capitals; the label
// "Each person's share is due by" sitting on the deposit input's line between two inputs, so it read as the deposit's second label; three chips under
// 44px at 1440 and 1180 (104x32, 103x32, 82x32); and five links on Weigh under 44 ("Add the fees" 73x18). This MEASURES, in a real browser, at
// 1440x900, 1180x820 and 390x844, dark and light, on the same seeds the re-score used:
//   1 nothing is uppercase (no text-transform, no all-caps text node) on either stage
//   2 every visible control (button, link, summary, input, textarea, select) is at least 44 by 44
//   3 every label sits directly ABOVE its own field: its bottom is at or above the field's top, it starts at the field's left edge, and no other
//     field lies between the two
import { test, expect } from './fixtures.mjs';
import { dateIn, dateAfter } from './lodgingFixesSeed.mjs';

const START = dateIn(120);
const BASE = { id: 'e2e-lr2-stage', name: 'Mom’s 80th Birthday', type: 'Birthday', isDestination: true, venueCity: 'Santa Fe', venueState: 'NM',
  date: START, endDate: dateAfter(START, 3), guestMode: 'count', guestEstimate: 10, guestCount: 10, guestCountSource: 'host',
  totalBudget: 4800, budget: [], guests: [], vendors: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const OPTS = [
  { id: 'p1', label: 'Adobe House near the Plaza', url: 'https://www.airbnb.com/rooms/1001', sleeps: 12, beds: 8, totalPrice: 2400, status: 'option' },
  { id: 'p2', label: 'Canyon Road Casita', url: 'https://www.airbnb.com/rooms/1002', sleeps: 10, beds: 7, totalPrice: 2180, status: 'option' },
];
const STAGES = {
  weigh: { ...BASE, lodgingOptions: OPTS },
  booked: { ...BASE, lodgingOptions: [{ ...OPTS[0], status: 'chosen' }], lodging: { hotelName: 'Adobe House near the Plaza', from: 'typed off the confirmation', code: 'CONF-12345', totalCost: 2400 } },
};
const SIZES = [['1440x900', 1440, 900], ['1180x820', 1180, 820], ['390x844', 390, 844]];

const MEASURE = `(() => {
  document.querySelectorAll('.lc-wrap details').forEach((d) => { d.open = true; });   // a folded section is still a section: measure what opening it shows
  const shown = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const caps = [], small = [], mispaired = [];
  for (const el of document.querySelectorAll('.lc-wrap *')) {
    if (!shown(el)) continue;
    if (getComputedStyle(el).textTransform === 'uppercase') caps.push('transform: ' + el.className);
    for (const n of el.childNodes) if (n.nodeType === 3) { const t = n.textContent.trim(); if (/^[A-Z][A-Z &'’-]{5,}$/.test(t)) caps.push('caps: ' + t); }
  }
  const fields = [...document.querySelectorAll('.lc-wrap input, .lc-wrap textarea, .lc-wrap select')].filter(shown);
  for (const el of document.querySelectorAll('.lc-wrap button, .lc-wrap a[href], .lc-wrap summary, .lc-wrap input, .lc-wrap textarea, .lc-wrap select')) {
    if (!shown(el) || el.closest('.lc-rail')) continue; const r = el.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) small.push((el.getAttribute('aria-label') || el.innerText || el.tagName).trim().slice(0, 40) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }
  for (const lab of document.querySelectorAll('.lc-wrap label[for]')) {
    if (!shown(lab)) continue; const f = document.getElementById(lab.getAttribute('for')); if (!f || !shown(f)) continue;
    const a = lab.getBoundingClientRect(), b = f.getBoundingClientRect(); const name = lab.innerText.trim().slice(0, 40);
    if (a.bottom > b.top + 1) mispaired.push('not above its field: ' + name);
    else if (Math.abs(a.left - b.left) > 2) mispaired.push('not at its field’s left edge: ' + name);
    for (const o of fields) { if (o === f) continue; const c = o.getBoundingClientRect(); if (c.top < b.top - 1 && c.bottom > a.top + 1 && c.left < b.right && c.right > b.left) mispaired.push('another field sits between: ' + name); }
  }
  return { caps, small, mispaired };
})()`;

for (const [stage, ev] of Object.entries(STAGES)) for (const theme of ['dark', 'light']) for (const [name, w, h] of SIZES) {
  test(`lodging ${stage} stage, ${name} ${theme}: no caps kicker, 44px controls, label above its field`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(([e, th]) => { localStorage.setItem('ngw-theme', th); if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1'); }, [ev, theme]);
    await page.goto('./?demo=lodging&neu=1&theme=' + theme);
    await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(500);
    if (stage === 'booked') await expect(page.locator('[data-stay-collect]'), 'the booked stage is showing').toBeVisible();
    const m = await page.evaluate(MEASURE);
    expect.soft(m.caps, '1 caps').toEqual([]);
    expect.soft(m.small, '2 controls under 44').toEqual([]);
    expect.soft(m.mispaired, '3 labels').toEqual([]);
  });
}
