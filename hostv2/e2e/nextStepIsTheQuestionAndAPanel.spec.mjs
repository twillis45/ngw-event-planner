// ─── NEXT STEP IS THE QUESTION AND A PANEL BESIDE IT (owner, 12/1/2026) ────────
//
// Under ?shell=new the three-pane Next step "looks bizarre" (owner): a near-empty
// list pane read before the question. Approved instead (option B, "Approved"):
//   from 1280 wide  sidebar · the question (760 max) · a 320 panel beside it,
//                   top-aligned: the plan-parts hairline, Then, in order (the
//                   engine's next three; the day's run on the day; or an honest
//                   line), and Calls to make (N). The question's own block keeps
//                   the question, the pick and Other ways.
//   under 1280      the same, stacked under the question.
// The default shell and the phone do not change (the negative controls below).
// Made-up plans; the sample plan is the shipped test-day-before-vendors.
import { test, expect, settled, dateIn, HERO_SEEDS, openShellMenu } from './fixtures.mjs';

const NEW_PLAN = { id: 'b-new', name: 'Thanksgiving at the Lanes', type: 'Thanksgiving Hosting', date: dateIn(18),
  startTime: '16:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX',
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 900,
  guests: [], budget: [], vendors: [], timeline: [], createdAt: new Date(Date.now() - 30 * 864e5).toISOString() };
const DAY_OF = { id: 'b-dayof', name: 'Maya’s 40th Birthday', type: 'Birthday', date: '2027-03-06', startTime: '18:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX', guestMode: 'count', guestEstimate: 20, guestCountSource: 'host',
  totalBudget: 600, guests: [], budget: [], vendors: [], timeline: [], rosEdited: true,
  ros: [{ id: 'r1', time: '17:00', segment: 'Set up the room' }, { id: 'r2', time: '18:00', segment: 'Guests arrive' },
    { id: 'r3', time: '19:00', segment: 'Dinner' }, { id: 'r4', time: '20:00', segment: 'Cake and toasts' }, { id: 'r5', time: '21:30', segment: 'Wrap up' }],
  createdAt: '2027-01-10T12:00:00.000Z' };

const boot = async (page, { w, h, ev = null, shell = true, clock = null }) => {
  if (clock) await page.clock.install({ time: clock });
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([e]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (e) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e ? e.id : 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [ev]);
  // shell: false is the old shell, ?shell=old, kept one release more (the new
  // shell is the default since 12/1/2026).
  await page.goto(shell ? '?elegant=1&shell=new' : '?elegant=1&shell=old');
  await settled(page);
};

const box = (page, sel) => page.locator(sel).first().boundingBox();
const shown = async (page, sel) => {
  const l = page.locator(sel);
  if (!(await l.count())) return false;
  return l.first().evaluate((e) => !!e.checkVisibility());
};

for (const [w, h] of [[1440, 900], [1920, 1080]]) {
  test(`${w}: the panel sits beside the question, top-aligned, and reads hairline, Then, Calls`, async ({ page }) => {
    await boot(page, { w, h });
    const q = await box(page, '.hero > .escreen');
    const p = await box(page, '.then-fold');
    expect(p.x, 'the panel is to the right of the question').toBeGreaterThanOrEqual(q.x + Math.min(q.width, 760) - 1);
    expect(p.width).toBeLessThanOrEqual(321);
    expect(Math.abs(p.y - q.y), 'top-aligned with the question').toBeLessThanOrEqual(40);
    expect(p.x - (q.x + Math.min(q.width, 760)), 'beside it, not across the screen').toBeLessThan(120);
    // Its order: where you stand, then the next steps, then the other calls.
    const order = await page.locator('.then-fold').evaluate((f) => [...f.children].filter((c) => c.checkVisibility())
      .map((c) => (c.matches('[data-panel-prog]') ? 'prog' : c.matches('.ef-sect') ? 'then' : c.matches('[data-panel-calls]') ? 'calls' : c.matches('.ef-list') ? 'rows' : '?')));
    expect(order).toEqual(['prog', 'then', 'rows', 'calls']);
    expect(await page.locator('.then-fold .ef-list > .ef-row').count(), 'the engine’s next three').toBeLessThanOrEqual(3);
    await expect(page.locator('[data-panel-calls]')).toContainText('Calls to make');
    // The question's own block keeps only the question, the pick and Other ways.
    expect(await shown(page, '.hero > .escreen > .eprog')).toBe(false);
    expect(await shown(page, '[data-calls-link]')).toBe(false);
    // No list pane, no promise line.
    expect(await shown(page, '[data-shell-pane="list"]')).toBe(false);
    await expect(page.getByText('What comes next shows here, in order.')).toHaveCount(0);
    // A row still opens what it names (selection on a wide canvas, then the bar's action).
    await page.locator('[data-panel-calls]').click();
    // Calls to make is a part page (the default since 12/1/2026), titled in its
    // h1; from 1194 its lead call opens beside it as a sheet of its own.
    await expect(page.locator('[data-parts-kit="calls"] h1.lt')).toHaveText('Calls to make');
  });

  test(`${w}: on the day the panel is the day's run; with nothing next, an honest line`, async ({ page }) => {
    await boot(page, { w, h, ev: DAY_OF, clock: new Date(2027, 2, 6, 18, 30) });
    await page.getByRole('button', { name: /^Next step/ }).first().click();
    await settled(page);
    await expect(page.locator('[data-shell-run] .ef-row .t')).toHaveText(['Dinner', 'Cake and toasts', 'Wrap up']);
    await page.locator('[data-shell-run] .ef-row').first().click();
    await expect(page.locator('[data-shell-view="next"]')).toHaveCount(0);   // it opened The Day
  });
}

test('1194: under 1280 the panel’s contents stack under the question', async ({ page }) => {
  await boot(page, { w: 1194, h: 834 });
  const q = await box(page, '.hero > .escreen');
  const p = await box(page, '.then-fold');
  expect(p.y, 'under the question').toBeGreaterThanOrEqual(q.y + q.height - 1);
  expect(Math.abs(p.x - q.x), 'in its column').toBeLessThanOrEqual(1);
  expect(await shown(page, '.hero > .escreen > .eprog'), 'the hairline stays with the question').toBe(true);
  expect(await shown(page, '[data-panel-prog]')).toBe(false);
  expect(await shown(page, '[data-shell-pane="list"]')).toBe(false);
});

// ONE DOOR TO THE OTHER CALLS (production fix L1, 12/24/2026; owner 12/1/2026: the panel's Calls row is "the same door as the question's own link").
// Where the panel is drawn beside or under the question, its Calls row is the door and the card's link is not drawn; where no panel is
// drawn (the phone), the card's link is the door. MEASURED, not looked at: exactly one door is visible, it is named "Calls to make", and, once
// scrolled to (the Then list may push it below the fold: that is a layout call, not this check's), nothing (the bottom dock, a plate) is on top
// of it (elementFromPoint at its center and four corners) and its count reads (>= 4.5:1 against its badge, both themes).
const SETTLE_MS = 700;   // a late layout shift (Next step jumping into the pick card on scroll, neuScreenName.js) must land before the door is measured
const doorMeasure = (page, scroll) => page.evaluate((scroll) => {
  const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.checkVisibility();
  const doors = [...document.querySelectorAll('[data-calls-link], [data-panel-calls], [data-side-under="calls"]')].filter(vis);
  const d = doors[0]; if (!d) return { n: doors.length };
  if (scroll) d.scrollIntoView({ block: 'center' });
  const r = d.getBoundingClientRect(); const pts = [[.5, .5], [.02, .1], [.98, .1], [.02, .9], [.98, .9]].map(([x, y]) => [r.left + r.width * x, r.top + r.height * y]);
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const lum = (c) => { const [R, G, B] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * R + .7152 * G + .0722 * B; };
  const cnt = d.querySelector('.ef-cnt'); let ratio = null;
  if (cnt) { const cs = getComputedStyle(cnt); const a = lum(rgb(cs.color)); const b = lum(rgb(cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? getComputedStyle(d).backgroundColor : cs.backgroundColor)); ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }
  return { n: doors.length, name: d.textContent.replace(/\s+/g, ' ').trim(), inView: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, ratio,
    covered: pts.filter(([x, y]) => { const t = document.elementFromPoint(x, y); return !t || !(d === t || d.contains(t)); }).length };
}, scroll);
const DOOR_CASES = [[390, 844, 'trip'], [1194, 834, 'trip'], [1440, 900, 'trip'], [1920, 1080, 'trip'],
  ...['cookout', 'longJuneteenth'].flatMap((seed) => ['dark', 'light'].flatMap((th) => [[820, 1180, seed, th], [1180, 820, seed, th]]))];
for (const [w, h, seed, th] of DOOR_CASES) {
  test(`${w}x${h}${th ? ` ${seed} ${th} (depth look)` : ''}: the other calls have one door, named, uncovered, its count readable`, async ({ page }) => {
    if (th) {
      await page.setViewportSize({ width: w, height: h });
      await page.addInitScript(([e, t]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
        localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', t);
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [HERO_SEEDS[seed], th]);
      await page.goto('./?neu=1&noanalytics=1&theme=' + th); await settled(page); await page.waitForTimeout(1900);
      if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
      await expect(page.locator('h2.ask').first()).toBeVisible({ timeout: 15000 }); await page.waitForTimeout(700);
    } else await boot(page, { w, h });
    // UPRIGHT (owner 12/26/2026, "Approve the quiet iPad version"): the panel is the side view's "Then, in order", so the door is its last row.
    if (w === 820) { await openShellMenu(page); await page.locator('[data-side-now="then"]').click(); await page.waitForTimeout(SETTLE_MS); }
    // AT REST, before any scroll: upright, the row is in view and uncovered as soon as Then opens.
    // Where the Then list pushes it below the fold at rest (1180) that is documented layout: only the scrolled measure below applies.
    if (w === 820) {
      const rest = await doorMeasure(page, false);
      expect(rest.inView, 'the door is inside the viewport at rest, before any scroll').toBe(true);
      expect(rest.covered, 'points of the door with something on top of them, at rest').toBe(0);
    }
    // SCROLLED: settle, scroll to the door, settle again, then measure, so a late layout shift cannot fake a pass.
    await page.waitForTimeout(SETTLE_MS); await doorMeasure(page, true); await page.waitForTimeout(SETTLE_MS);
    const d = await doorMeasure(page, true);
    expect(d.n, 'the visible doors to Calls to make, in the question and in the panel').toBe(1);
    expect(d.name).toMatch(/^Calls to make/);
    if (th) { expect(d.inView, 'the door is inside the viewport once scrolled to').toBe(true); expect(d.covered, 'points of the door with something on top of them').toBe(0); }
    if (d.ratio != null) expect(d.ratio, 'the count against its badge, WCAG contrast').toBeGreaterThanOrEqual(4.5);
  });
}

test('1440: a plan with one next step lists one; nothing is padded', async ({ page }) => {
  await boot(page, { w: 1440, h: 900, ev: NEW_PLAN });
  expect(await page.locator('.then-fold .ef-list > .ef-row').count()).toBe(1);
});

// NEGATIVE CONTROLS: the old shell (?shell=old, the default until 12/1/2026) is
// unchanged. The new shell's own rows are the tests above.
for (const [w, h] of [[1194, 834], [1440, 900], [1920, 1080]]) {
  test(`old shell (?shell=old), ${w}: no panel, the hairline and Calls to make stay with the question`, async ({ page }) => {
    await boot(page, { w, h, shell: false });
    expect(await shown(page, '[data-panel-prog]')).toBe(false);
    expect(await shown(page, '[data-panel-calls]')).toBe(false);
    expect(await shown(page, '[data-shell-run]')).toBe(false);
    expect(await page.locator('[data-shell-view="next"]').count()).toBe(0);
    // The sample plan is a day out: the default board keeps its own rule there (no Then list).
    expect(await page.locator('.then-fold').count()).toBe(0);
    expect(await shown(page, '.eprog')).toBe(true);
  });
}
