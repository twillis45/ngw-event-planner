// ─── THE CALENDAR SAYS WHERE ITS ALERTS RING (11/29/2026; the owner's call:
// "take your recommendations") ─────────────────────────────────────────────
// Each step now carries a 9:00 AM alert (lib/planCalendar). Apple Calendar
// rings it from the downloaded file; Google keeps the dates but drops alerts,
// and Apple strips alerts from subscribed calendars unless "Remove Alerts" is
// off. The calendar says so, so a host isn't promised a reminder she won't get.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = { id: 'cust-alert-note', name: 'Pie night', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(18),
  guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [{ id: 't1', task: 'Order the pies', leadDays: -10 }] };

test('the download line says where the 9:00 AM alerts ring', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calendar');
  await expect(page.locator('[data-calendar]')).toContainText('Each step rings at 9:00 AM on its day in Apple Calendar; Google Calendar keeps the dates but not the alerts.');
});
