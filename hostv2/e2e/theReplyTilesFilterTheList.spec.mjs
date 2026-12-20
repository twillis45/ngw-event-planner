// ─── THE REPLY TILES FILTER THE GUEST LIST (owner 12/17/2026: "go with your recommendations but multi and bulk now too", slice 1) ───
// From 8 names the four reply tiles (Coming, Maybe, No reply, Can't) are keys that show only those guests; below 8 they are readouts.
// A tile counts PEOPLE (plus-ones and kids), the list shows NAMES, so a line over the list says both. "Show everyone" clears. The guest's
// Next / Previous walk the filtered list ("1 of 9"), not the opened guest's reply group. Made-up plan (@example.com); nothing is sent.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const NAMES = ['Jordan Hale', 'Dee Park', 'Ana Ruiz', 'Rob Wu', 'Sam Ortiz', 'Lena Cho', 'Kim Nash', 'Priya Shah', 'Marcus Bell', 'Tess Moon', 'Omar Haddad', 'Ivy Reed', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Gray', 'Ruth Katz', 'Hank Ross', 'Nora Stone', 'Gus Webb', 'Ada Yang', 'Finn Zhu', 'Jade Diaz', 'Cole Pike'];
const RS = ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Maybe', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'No', 'No', 'No', 'Pending', 'Pending'];
const mk = (n, id) => ({
  id, name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: n, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  // the first coming guest brings one: 9 names are coming, 10 people
  guests: NAMES.slice(0, n).map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0'), ...(i === 0 ? { plusOne: 'Pat Hale' } : {}) })),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
});
const COMING = NAMES.filter((_, i) => RS[i] === 'Yes');

const boot = async (page, w, h, ev) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
};
// A name is a token with no filter on and the list's own row under one (slice 2, 12/17/2026: the filtered room is rows, with the swipe).
const names = (page) => page.locator('[data-guests-kit] [data-neu-g-room] :is(.neu-g-tok:not(.is-plus), .row.guest)');
const line = (page) => page.locator('[data-reply-line]');
const title = (page) => page.locator('[role="dialog"][aria-label]:not([data-guests-kit]) .sheethead h2, [data-sib-stage] .dhead').first();

for (const [w, h] of [[1440, 900], [1194, 834]]) {
  test('wide ' + w + ': the tiles are keys from 8 names; Coming shows the 9 names, the line says 10 people; Show everyone clears', async ({ page }) => {
    await boot(page, w, h, mk(25, 'e2e-rtf-' + w));
    const left = page.locator('[data-gp-pane="replies"]');
    const coming = left.locator('button[data-reply-key="yes"]');
    await expect(coming, 'Coming is a key at 25 names').toBeVisible();
    await expect(coming).toHaveAttribute('aria-pressed', 'false');
    await expect(coming).toContainText('10');             // the tile counts people
    await expect(names(page)).toHaveCount(25);
    await coming.click();
    await expect(coming).toHaveAttribute('aria-pressed', 'true');
    await expect(names(page)).toHaveCount(9);             // the list shows names
    await expect(line(page)).toContainText('9');
    await expect(line(page)).toContainText('10 people');  // and says why the tile reads 10
    await expect(line(page).locator('button')).toHaveText(/Show everyone/);
    await line(page).locator('button').click();
    await expect(names(page)).toHaveCount(25);
    await expect(coming).toHaveAttribute('aria-pressed', 'false');
    await expect(line(page)).toHaveCount(0);
    // tapping the lit tile again clears too
    await coming.click(); await expect(names(page)).toHaveCount(9); await coming.click(); await expect(names(page)).toHaveCount(25);
    // another tile replaces the first
    await left.locator('button[data-reply-key="no"]').click();
    await expect(names(page)).toHaveCount(3);
    await expect(coming).toHaveAttribute('aria-pressed', 'false');
  });

  test('wide ' + w + ': Next and Previous walk the filtered list, 1 of 9, not the reply group', async ({ page }) => {
    await boot(page, w, h, mk(25, 'e2e-rtfn-' + w));
    const left = page.locator('[data-gp-pane="replies"]');
    await left.locator('button[data-reply-key="yes"]').click();
    await expect(names(page)).toHaveCount(9);
    await names(page).first().click();
    const pos = page.locator('[data-sib-pos]').first();
    await expect(pos).toHaveText('1 of 9');
    for (let i = 1; i < 9; i += 1) {
      await page.locator('[data-sib-next]').first().click();
      await expect(page.locator('[data-gp-detail] .dhead')).toHaveText(COMING[i]);
      await expect(pos).toHaveText((i + 1) + ' of 9');
    }
    await expect(page.locator('[data-sib-next]').first()).toBeDisabled();
  });

  test('wide ' + w + ': under 8 names the tiles stay readouts, not keys', async ({ page }) => {
    await boot(page, w, h, mk(7, 'e2e-rtf7-' + w));
    const left = page.locator('[data-gp-pane="replies"]');
    await expect(left.locator('[data-stat="Coming"]')).toBeVisible();
    await expect(left.locator('button[data-reply-key]')).toHaveCount(0);
    await expect(left.locator('[data-stat] [aria-pressed]')).toHaveCount(0);
  });
}

test('390: a one-row strip of four keys filters the list; the line says names and people; Next follows the filter', async ({ page }) => {
  await boot(page, 390, 844, mk(25, 'e2e-rtf-390'));
  const strip = page.locator('[data-reply-strip]');
  await expect(strip).toBeVisible();
  const keys = strip.locator('button[data-reply-key]');
  await expect(keys).toHaveCount(4);
  const boxes = await keys.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); const l = e.querySelector('.neu-rk-l'); return { top: Math.round(r.top), w: r.width, h: r.height, right: r.right, lh: l ? l.getBoundingClientRect().height : 0, lineH: l ? parseFloat(getComputedStyle(l).fontSize) * 1.5 : 0 }; }));
  expect(new Set(boxes.map((b) => b.top)).size, 'one row').toBe(1);
  for (const b of boxes) { expect(b.h, 'a key is at least 44px tall').toBeGreaterThanOrEqual(44); expect(b.w).toBeGreaterThanOrEqual(44); expect(b.right).toBeLessThanOrEqual(390); expect(b.lh, 'the word is one line').toBeLessThan(b.lineH * 1.6); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll').toBe(true);

  const coming = strip.locator('button[data-reply-key="yes"]');
  await expect(coming).toContainText('10');
  await coming.click();
  await expect(coming).toHaveAttribute('aria-pressed', 'true');
  await expect(names(page)).toHaveCount(9);
  await expect(line(page)).toContainText('10 people');
  await names(page).first().click();
  await expect(page.locator('[data-sib-pos]').first()).toHaveText('1 of 9');
  await page.locator('[data-sib-next]').first().click();
  await expect(title(page)).toHaveText(COMING[1]);
  await expect(page.locator('[data-sib-pos]').first()).toHaveText('2 of 9');
  await page.locator('[role="dialog"] .sheethead .link').first().click();
  await line(page).locator('button').click();
  await expect(names(page)).toHaveCount(25);
  await expect(coming).toHaveAttribute('aria-pressed', 'false');
});

test('390: under 8 names there is no strip', async ({ page }) => {
  await boot(page, 390, 844, mk(7, 'e2e-rtf7-390'));
  await expect(page.locator('[data-reply-strip]')).toHaveCount(0);
});
