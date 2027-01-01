// ─── ADDING A VENDOR KEEPS A FINISHED SECTION FINISHED (NYE-25 #360, P1-3) ───
// A New Year's Eve at home, all three jobs set to "I'll do it yourself": People you're hiring is done.
// Add on a job writes a row with no name. That row is not a hire, so Your plan keeps its count.
// A vendor she has NAMED and not booked is real work, so the section opens and the count drops by one.
// Made-up plans only; every request that is not a GET is aborted.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const ROLES = ['Rideshare / car service staging', 'Late-night food drop (the midnight wave, outsourced)', 'Morning-after cleaning'];
const EV = (id, vendors) => ({
  id, name: 'New Year’s at ours', type: 'New Year\'s Eve party', createdAt: '2026-12-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
  venue: 'My home', venueKind: 'home', guestMode: 'count', guestCount: 25, guestCountSource: 'host', guests: [], budget: [], timeline: [],
  vendorDiy: Object.fromEntries(ROLES.map((r) => [r, true])), vendors,
});

const planCount = async (page, ev) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
  await page.waitForTimeout(600);
  await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  // Your plan counts parts now (CHECKS-batch9.md decision 4), so the sections that read Done are counted off their rows.
  const done = await page.locator('[data-your-plan] [data-yp-state="done"]').count();
  const row = await page.getByRole('button', { name: /^People you’re hiring/ }).first().innerText();
  return { n: done, hiring: /\bDone\b/.test(row) ? 'done' : 'open' };
};

test('an Add with no name yet leaves Your plan where it was', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  const before = await planCount(a, EV('p13-a', []));
  const withSlot = await planCount(b, EV('p13-b', [{ id: 'v-slot', category: ROLES[0], name: '' }]));
  expect(before.hiring).toBe('done');
  expect(withSlot).toEqual(before);
});

test('a vendor she named and has not booked opens the section and lowers the count by one', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  const before = await planCount(a, EV('p13-c', []));
  const named = await planCount(b, EV('p13-d', [{ id: 'v-n', category: ROLES[0], name: 'Lyft staging crew', status: 'Considering' }]));
  expect(before.hiring).toBe('done');
  expect(named.hiring).toBe('open');
  expect(named.n).toBe(before.n - 1);
});
