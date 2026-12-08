// ─── EVERY PART SAYS WHY, AND THE SIDEBAR FOLLOWS THE PART (owner, 12/5/2026) ─
// 1. THE REASONS LIST: what decides "handled". Every plan part is listed, a
//    handled part with ✓, an open part with its reason ("2 menu choices left ·
//    diets", "16 to buy", "$738 over"). Phone: under the progress strip. iPad
//    upright: the reason under each open part on the ribbon. iPad sideways:
//    a row of parts, "· reason" after each open one. One source: the `why` on
//    each phaseProgress item (planRibbon carries it). On the phone the list
//    is closed at rest and opens with "What's counted ▾" (owner, 12/5/2026).
// 2. THE SIDEBAR FOLLOWS THE PLAN PART where a row is the part itself: a row
//    with no Start to finish page of its own (Date & time, If it rains, the
//    stay, the crab order, the dinner) reads the part's verdict, so a part
//    with ✓ on the ribbon never reads Open (or goes missing) in the sidebar.
// Made-up plans only (@example.com); every request that is not a GET is aborted.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const ROSA = {
  id: 'why-rosa', name: 'Rosa’s backyard birthday', type: 'Birthday Party', createdAt: '2026-11-01', date: dateIn(5), startTime: '15:00', startTimeSource: 'host',
  venueKind: 'home', venue: 'Home', indoorOutdoor: 'outdoor', venueAddress: '12 Elm St, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA',
  guestMode: 'list', guestCount: 30, guestCountSource: 'host', totalBudget: 400, rainPlan: 'Move under the carport',
  guests: [{ id: 'g0', name: 'Ada Pine', email: 'ada@example.com', rsvp: 'Yes' }], vendors: [], budget: [], timeline: [],
};
// Outdoors by its type alone (a cookout), with a backup saved and the
// indoors-or-out question never answered.
const COOKOUT = {
  ...ROSA, id: 'why-cookout', name: 'Lee’s cookout', type: 'Backyard BBQ', indoorOutdoor: undefined, venueAddress: '', venueCity: 'Springfield', venueState: 'VA',
};
// Date & time set and confirmed, with dates offered to guests and none used.
const OFFERED = {
  ...ROSA, id: 'why-offered', name: 'Rosa’s backyard birthday',
  dateOptions: [{ id: 'o1', start: dateIn(5), end: dateIn(5) }, { id: 'o2', start: dateIn(12), end: dateIn(12) }],
};

const PARTS = ['datetime', 'location', 'headcount', 'food', 'shopping', 'rain', 'budget'];
const NAMES = [PART_NAME.date, PART_NAME.venue, PART_NAME.guests, PART_NAME.food, 'Shopping', 'If it rains', 'Budget'];

const boot = async (page, [w, h], ev) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', 'light');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
  await page.waitForTimeout(500);
};

// Each listed part, as the screen shows it.
const listed = (page) => page.locator('[data-reason-part]:visible').evaluateAll((els) => els.map((el) => ({
  id: el.getAttribute('data-reason-part'), state: el.getAttribute('data-state'), text: el.innerText.replace(/\s+/g, ' ').trim(),
  why: ((el.querySelector('[data-part-why]') || {}).innerText || '').trim(),
})));

for (const [tag, size] of [['390', [390, 844]], ['834x1194', [834, 1194]], ['1194', [1194, 834]]]) {
  test(`at ${tag}: every part is listed, ✓ when handled, its reason when open`, async ({ page }) => {
    await boot(page, size, ROSA);
    if (size[0] < 600) {
      // On the phone the list is closed at rest (the word budget) and opens
      // with "What's counted ▾".
      await expect(page.locator('[data-part-reasons]')).toHaveCount(0);
      await page.locator('[data-pp-prog] .pp-prog-b').click();
    }
    await expect(page.locator('[data-reason-part]:visible').first()).toBeVisible();
    const rows = await listed(page);
    expect(rows.map((r) => r.id)).toEqual(PARTS);
    rows.forEach((r, i) => expect(r.text).toContain(NAMES[i]));
    for (const r of rows) {
      if (r.state === 'done') {
        expect([r.id, r.text.startsWith('✓')]).toEqual([r.id, true]);
        expect([r.id, r.why]).toEqual([r.id, '']);
      } else {
        expect([r.id, r.why.length > 0]).toEqual([r.id, true]);
        expect([r.id, r.text.includes('✓')]).toEqual([r.id, false]);
      }
    }
    const by = Object.fromEntries(rows.map((r) => [r.id, r]));
    expect(by.rain.state).toBe('done');
    expect(by.food.why).toMatch(/^\d+ menu choices? left · diets$/);
    expect(by.shopping.why).toMatch(/^\d+ to buy$/);
    expect(by.budget.why).toMatch(/^\$[\d,]+ over$/);
  });
}

// The sidebar (1194) and Your plan (390): a row that is a plan part says Done
// exactly when the part has ✓.
const rowState = async (page, k) => {
  const sel = k === 'datetime' ? '[data-yp-part="datetime"]' : `[data-side-section="${k}"], [data-yp-section="${k}"]`;
  const row = page.locator(sel).filter({ visible: true }).first();
  if (!(await row.count())) return 'missing';
  return ((await row.locator('[data-yp-state]').textContent().catch(() => '')) || '').trim() || 'no status';
};
// The part's verdict as the progress shows it: the reasons list, else the
// phone's strip, else the hairline's strip (its title names the state).
const partDone = async (page, id, name) => {
  for (const [sel, done] of [[`[data-reason-part="${id}"]`, (el) => el.getAttribute('data-state') === 'done'],
    [`[data-seg="${id}"]`, (el) => el.getAttribute('data-state') === 'done'],
    [`.eprog [title^="${name} — "]`, (el) => /handled$/.test(el.getAttribute('title'))]]) {
    const loc = page.locator(sel).filter({ visible: true });
    if (await loc.count()) return loc.first().evaluate(done);
  }
  return null;
};
const toRows = async (page, w) => {
  if (w < 600) await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  await page.waitForTimeout(400);
};

for (const [tag, size] of [['390', [390, 844]], ['1194', [1194, 834]]]) {
  test(`at ${tag}: If it rains ✓ on the ribbon reads Done in the sidebar, outdoors by its type alone`, async ({ page }) => {
    await boot(page, size, COOKOUT);
    // PREMISE: the ribbon counts the rain plan, and it is handled.
    expect(await partDone(page, 'rain', 'If it rains')).toBe(true);
    await toRows(page, size[0]);
    expect(await rowState(page, 'rain')).toBe('Done');
  });

  test(`at ${tag}: ${PART_NAME.date} ✓ on the ribbon reads Done in the sidebar, with dates offered`, async ({ page }) => {
    await boot(page, size, OFFERED);
    // PREMISE: the ribbon says Date & time is handled.
    expect(await partDone(page, 'datetime', PART_NAME.date)).toBe(true);
    await toRows(page, size[0]);
    expect(await rowState(page, 'datetime')).toBe('Done');
  });
}
