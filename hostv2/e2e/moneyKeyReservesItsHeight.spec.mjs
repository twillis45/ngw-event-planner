// ─── THE PHONE'S "REVIEW VENDOR PAYMENTS" KEY NEVER HIDES A ROW (?neu=1; canvas MN7; re-score 12/15/2026, M2) ──────────
// On the phone the page ends with one lit key standing at the foot of the screen. The scroll area above it must stop where the
// key starts (its own height, plus the safe area) so that, scrolled to the end, no row of the page sits under the key.
// This MEASURES it at 390 and 360 (three heights each, both themes, under and over budget): scrolled to the end, no row,
// legend row, or door box meets the key's box; and every control is reachable (the last row's bottom is above the key's top).
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const base = { id: 'e2e-mkr', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };
const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const SCEN = { under: { ...base, totalBudget: 2000, vendors: V }, over: { ...base, totalBudget: 600, vendors: V } };

for (const [w, h] of [[390, 844], [390, 700], [360, 780], [360, 640]]) for (const theme of ['dark', 'light']) for (const [kind, plan] of Object.entries(SCEN)) {
  test(`the key hides no row at ${w}x${h} ${theme} ${kind}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await bootNeu(page, plan, { section: 'Your money', query: '&neu=1&theme=' + theme });
    await page.waitForTimeout(500);
    // RED-PROOF HOOK (run by hand, never set in CI): take the reserve away by laying the key over the scroll area, and this spec must fail
    if (process.env.MKR_REMOVE_RESERVE) await page.addStyleTag({ content: '.gk-part .action{ position:absolute !important; left:0; right:0; bottom:0; }' });
    const key = page.locator('.gk-part .action').first();
    await expect(key, 'the phone has its foot key').toBeVisible();
    const read = () => page.evaluate(() => {
      const b = (e) => { const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right }; };
      const act = document.querySelector('.gk-part .action');
      const main = document.querySelector('.gk-part main.view, .gk-part .view');
      const rows = [...main.querySelectorAll('button, a[href], [data-row], .neu-vp-band, .neu-wellrow, .neu-wq-way')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => [(e.getAttribute('data-row') || e.textContent || e.className).trim().replace(/\s+/g, ' ').slice(0, 28), b(e)]);
      return { act: b(act), main: b(main), rows };
    });
    await page.evaluate(() => { const m = document.querySelector('.gk-part .view'); m.scrollTop = m.scrollHeight; });
    await page.waitForTimeout(400);
    const m = await read();
    const hidden = m.rows.filter(([, r]) => r.b > r.t && r.t < m.act.b && m.act.t < r.b && r.l < m.act.r && m.act.l < r.r).map(([n]) => n);
    expect(hidden, `scrolled to the end, rows meeting the key (key ${Math.round(m.act.t)}-${Math.round(m.act.b)})`).toEqual([]);
    const last = Math.max(...m.rows.map(([, r]) => r.b));
    expect(last, 'the last row ends above the key').toBeLessThanOrEqual(m.act.t + 0.5);
  });
}

// at rest (scroll 0) on a 390x844 phone the "Log a payment" row is whole above the key: the re-score's check
for (const theme of ['dark', 'light']) test(`Log a payment is whole above the key at rest, 390x844 ${theme}`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await bootNeu(page, SCEN.under, { section: 'Your money', query: '&neu=1&theme=' + theme });
  await page.waitForTimeout(500);
  if (process.env.MKR_REMOVE_RESERVE) await page.addStyleTag({ content: '.gk-part .action{ position:absolute !important; left:0; right:0; bottom:0; }' });
  const m = await page.evaluate(() => { const r = document.querySelector('.gk-part [data-row="pay"]').getBoundingClientRect(); const a = document.querySelector('.gk-part .action').getBoundingClientRect(); return { rowT: r.top, rowB: r.bottom, keyT: a.top }; });
  expect(m.rowB, `the row (${Math.round(m.rowT)}-${Math.round(m.rowB)}) ends above the key (${Math.round(m.keyT)})`).toBeLessThanOrEqual(m.keyT + 0.5);
});
