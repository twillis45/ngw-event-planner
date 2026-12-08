// ─── A NOTICE RAISED IN A SHEET SITS IN THE SHEET (flip triage, 12/2/2026) ───
//
// The new shell puts its notices in the page's flow (owner, 11/29/2026, UX_12:
// "Notices … sit in the page, never over a control"). With a sheet open over
// the page that flow is UNDER the sheet: at 390x844 the Instacart stepper's
// "1 of 26 — Blue crabs … Next: Old Bay" sat at y 708–788 behind the food
// sheet (0–844), and the sheet's own Search Instacart button took the tap.
// Decision relayed 12/2/2026: while a sheet is open, its notices render in the
// sheet's own layer, in its flow at the foot, above its buttons, never over a
// control. One rule for every notice, shown here on the stepper, whose action
// is the one a host must reach. Made-up plan; the store tab is answered empty.
//
// SELF-PINNED: its own viewports, 390x844 and 1194x834.
import { test, expect, settled, dateIn, openSectionByName, partSurface, toFoodSheet } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

// The new-tab path (Android); iPhone and iPad open the search in this tab.
test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36' });

const EV = 'e2e-notice-in-sheet';
const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([id, date]) => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', id);
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{
      id, type: 'Crab Feast', name: 'Notice probe', date,
      venueCity: 'Annapolis', venueState: 'MD',
      guestMode: 'count', guestCount: 18, guestCountLocked: true, totalBudget: 1200,
      guests: [], vendors: [], budget: [], timeline: [],
    }]));
  }, [EV, dateIn(21)]);
  const urls = [];
  await page.context().route('**instacart.com/**', (r) => { urls.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'text/html', body: '' }); });
  await page.goto('./');
  await settled(page);
  await openSectionByName(page, nameRe(PART_NAME.food));
  await settled(page);
  const sheet = await toFoodSheet(page, 'list');
  const shop = sheet.locator('.fmode', { hasText: /^Shop$/ }).first();
  if (await shop.count()) { await shop.click(); await settled(page); }
  return { sheet, urls };
};

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`${w}x${h}: a notice raised with a sheet open is in the sheet, reachable, and over no control`, async ({ page }) => {
    const { sheet, urls } = await boot(page, w, h);
    // The list's search sits in its Share sheet since the shopping package
    // (12/4/2026): Share, then "Search on Instacart". The notice it raises is
    // still raised with a sheet open, which is what this measures.
    await sheet.locator('[data-shop-share]').first().click();
    await page.locator('[data-share-act="Search on Instacart"]').click();
    await expect.poll(() => urls.length, { timeout: 5000 }).toBeGreaterThan(0);
    const toast = page.locator('.toast.on').filter({ hasText: /Next: / });
    await expect(toast, 'premise: the stepper raised its notice').toBeVisible();
    // In the sheet's own layer.
    expect(await toast.evaluate((t) => !!t.closest('.sheet'))).toBe(true);
    // Over no control: no control of the sheet outside the notice is drawn under
    // it. A control scrolled past the scroller's edge is clipped there, so each
    // control's box is cut to every clipping ancestor's box before it is compared.
    const overlaps = await toast.evaluate((t) => {
      const r = t.getBoundingClientRect();
      const sh = t.closest('.sheet') || document;
      const visibleBox = (c) => {
        let b = c.getBoundingClientRect();
        let box = { l: b.left, r: b.right, t: b.top, b: b.bottom };
        for (let p = c.parentElement; p && p !== document.body; p = p.parentElement) {
          const cs = getComputedStyle(p);
          if (/(auto|scroll|hidden|clip)/.test(cs.overflow + cs.overflowY + cs.overflowX)) {
            const q = p.getBoundingClientRect();
            box = { l: Math.max(box.l, q.left), r: Math.min(box.r, q.right), t: Math.max(box.t, q.top), b: Math.min(box.b, q.bottom) };
          }
        }
        return box;
      };
      return [...sh.querySelectorAll('button, a, input, select, textarea, [role="button"]')]
        .filter((c) => !t.contains(c))
        .filter((c) => { const b = visibleBox(c); return b.r - b.l > 0 && b.b - b.t > 0; })
        .filter((c) => { const b = visibleBox(c); return b.l < r.right - 1 && b.r > r.left + 1 && b.t < r.bottom - 1 && b.b > r.top + 1; })
        .map((c) => (c.innerText || c.getAttribute('aria-label') || c.tagName).trim().slice(0, 40));
    });
    expect(overlaps, 'controls under the notice').toEqual([]);
    // Reachable: its action is what a tap at its center hits, and it runs.
    const next = toast.getByRole('button', { name: /^Next: / });
    const hit = await next.evaluate((b) => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b; });
    expect(hit, 'a tap on Next reaches Next').toBe(true);
    await next.click();
    await expect.poll(() => urls.length, { timeout: 5000 }).toBeGreaterThan(1);
  });
}
