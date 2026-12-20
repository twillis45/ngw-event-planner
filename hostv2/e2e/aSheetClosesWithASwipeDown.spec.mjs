// ─── A SHEET CLOSES WITH A SWIPE DOWN (UX_12 §2: "they rise from the bottom,
// show a grabber, have Done, and swipe down to close") ──────────────────────
// The kit's one Sheet had the grabber and Done but no swipe. A drag down that
// starts on the grabber or the sheet's head closes it; a short one springs
// back. Every kit sheet (and the calendar's) gets it from the one Sheet.
// Made-up plan.
import { test, expect, settled, dateIn, openSectionByName, chromiumOnly } from './fixtures.mjs';

const EV = { id: 'gk-swipe', name: 'Pie night', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(18),
  guestMode: 'list', guestEstimate: 10, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane' }] };

const openMore = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  await page.locator('[data-guests-kit]').getByRole('button', { name: 'More', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'More about guests' });
  await expect(sheet).toBeVisible();
  return sheet;
};
const drag = async (page, sheet, dy) => {
  // The sheet rises in; measure the grabber once it has landed.
  await sheet.evaluate((n) => Promise.all(n.getAnimations().map((a) => a.finished)));
  const box = await sheet.locator('.grabber').boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 6; i += 1) await page.mouse.move(x, y + (dy * i) / 6);
  await page.mouse.up();
};

test('a long swipe down from the grabber closes the sheet', async ({ page }) => {
  const sheet = await openMore(page);
  await drag(page, sheet, 220);
  await expect(sheet).toHaveCount(0);
});

test('a short one springs back', async ({ page }) => {
  const sheet = await openMore(page);
  await drag(page, sheet, 30);
  await expect(sheet).toBeVisible();
  await expect.poll(() => sheet.evaluate((n) => (n.style.translate || n.style.transform || ''))).toBe('');
});

// A FINGER, NOT A MOUSE (live-check session, 11/29/2026, on 715d606b): real
// touch drags on the More sheet fired pointercancel. The grabber and head had no
// `touch-action: none` inside a scrolling sheet, so the browser took the drag as
// a scroll and cancelled it before the close distance. Driven here with real
// touch events (CDP), as a phone sends them.
test.describe('on a touch screen', () => {
test.use({ hasTouch: true, isMobile: true });
chromiumOnly(test, 'about touch-action: real touch input is what the browser arbitrates between a scroll and a drag (pointercancel); only CDP sends it, and synthetic pointer events would pass without testing it');
test('a finger swiping down from the head closes the sheet', async ({ page }) => {
  const sheet = await openMore(page);
  await sheet.evaluate((n) => Promise.all(n.getAnimations().map((a) => a.finished)));
  const box = await sheet.locator('.sheethead h2').boundingBox();
  const x = Math.round(box.x + 4), y = Math.round(box.y + box.height / 2);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, yy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy, id: 1 }] });
  await touch('touchStart', y);
  for (let i = 1; i <= 8; i += 1) await touch('touchMove', y + (220 * i) / 8);
  await touch('touchEnd', y + 220);
  await expect(sheet).toHaveCount(0);
});
});
