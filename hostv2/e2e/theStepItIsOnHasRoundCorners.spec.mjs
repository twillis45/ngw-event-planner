// ─── THE STEP IT IS ON WEARS ITS RING ON ROUND CORNERS (owner 12/28/2026, "Looks weird square") ──────────────
// The one selected recipe rings any row with aria-current; a start-to-finish row had no corner of its own, so on
// Money, Food and Your plan's plate the ring was a square. Made-up plan; nothing is sent.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EV = { id: 'e2e-roundstep', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], timeline: [],
  totalBudget: 500, budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }] };

// Every step rung in view: its corner, the token's, and the hairline of the row under it.
const rung = (page) => page.evaluate(() => [...document.querySelectorAll('.neu-vp-row[aria-current]')].filter((r) => r.getClientRects().length).map((r) => {
  const probe = document.createElement('i'); probe.style.borderTopLeftRadius = 'var(--neu-r-row)'; probe.style.display = 'block'; r.parentElement.appendChild(probe);
  const want = getComputedStyle(probe).borderTopLeftRadius; probe.remove();
  const c = getComputedStyle(r); const next = r.nextElementSibling;
  return { corners: [c.borderTopLeftRadius, c.borderTopRightRadius, c.borderBottomLeftRadius, c.borderBottomRightRadius].every((v) => v === want) && parseFloat(want) > 0,
    under: next && next.matches('.neu-vp-row') ? getComputedStyle(next).borderTopColor : 'rgba(0, 0, 0, 0)' };
}));
const ROUND = { corners: true, under: 'rgba(0, 0, 0, 0)' };

for (const [w, h] of [[1194, 834], [1440, 900]]) for (const theme of ['light', 'dark']) for (const part of ['budget', 'food']) {
  test(`the ${part} step it is on is round, on the plate and on the page, ${theme} ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await page.goto(`./?neu=1&noanalytics=1&theme=${theme}`); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await page.locator('[data-shell-place="plan"]').click();
    const tile = page.locator(`.board[data-shell-view="plan"] .yp-row[data-yp-section="${part}"]`);
    if ((await tile.getAttribute('data-yp-open')) === null) await tile.click();
    await expect(page.locator('[data-dp-plate]')).toBeVisible();
    for (const r of await rung(page)) expect(r, 'on the plate').toEqual(ROUND);
    await page.locator('[data-dp-key]').click();
    await expect.poll(async () => (await rung(page)).length, { message: 'the page shows the step it is on' }).toBeGreaterThan(0);
    for (const r of await rung(page)) expect(r, 'on the page').toEqual(ROUND);
    await page.screenshot({ path: `test-results/round-step/${part}-${theme}-${w}.png`, animations: 'disabled' });
  });
}
