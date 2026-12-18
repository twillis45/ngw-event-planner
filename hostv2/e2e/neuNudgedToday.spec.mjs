// GI8 · Waiting (?neu=1): everyone still out was nudged today, so the page says so, a blue ring grows around each of their tokens, and there
// is nothing to press. Measured: the note text, the ring on exactly the pending tokens, no nudge key, nothing sideways. Not red-proofed.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
const now = new Date().toISOString(), old = new Date(Date.now() - 5 * 86400000).toISOString();
const g = (n, name, rsvp, x = {}) => ({ id: 'g' + n, name, rsvp, email: 'g' + n + '@example.com', invitedAt: old, ...x });
const EV = { id: 'e2e-gi8', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [], invitesSentAt: old,
  guests: [g(1, 'Jordan', 'Yes'), g(2, 'Rae', 'Yes'), g(3, 'Sam', 'Maybe'), g(4, 'Bo', 'Pending', { nudgedAt: now, nudgedVia: 'email' }), g(5, 'Kim', 'Pending', { nudgedAt: now, nudgedVia: 'email' }), g(6, 'Lena', 'Pending', { nudgedAt: now, nudgedVia: 'email' })] };
test('GI8 waiting: nudged today note and rings', async ({ page }) => {
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page); await page.waitForTimeout(500);
  const note = page.locator('[data-nudged-note]');
  await expect(note).toContainText('Everyone still out was nudged today.');
  await expect(note).toContainText('The blue ring around Bo, Kim and Lena fills over 3 days. Full, they can be nudged again (from ');
  await expect(note).toContainText('Nothing to press. Replies will come to you.');
  await expect(page.locator('[data-nudge-ring]')).toHaveCount(3);
  const ring = await page.locator('[data-nudge-ring]').first().evaluate((el) => { const c = getComputedStyle(el, '::before'); return { content: c.content, w: el.getBoundingClientRect().width }; });
  expect(ring.content).toBe('""');
  // scoped to the Guests page: at 768 the plan's own lit key ("Make the call") stays in the DOM behind the pushed page
  await expect(page.locator('[data-guests-kit] [data-nudge-one], [data-guests-kit] .neu-af-cta')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
