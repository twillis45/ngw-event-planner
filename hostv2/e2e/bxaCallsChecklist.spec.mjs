// ─── CALLS TO MAKE AND YOUR CHECKLIST ON A WIDE SCREEN: TWO PLATES (?neu=1; canvas BX-calls and BX-checklist, 1440x900 and 1180x820) ──
// Calls: the call in front of you on the left plate, the next open one on the right, each with its answers one tap away (the canvas
// draws CL1 beside the next call). Checklist: the step up next with its one lit key and the three after it on the left (CK1), the
// whole checklist as phases on the right (CK4). Nothing opens beside the page, so nothing is docked over a plate. Sizes and gaps are
// MEASURED against neuTokens.json; each screen is saved to review-shots/bxa-calls-checklist/ and every plate runs the neumorphism audit
// (R7 reads what a thumb would touch). Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/bxa-calls-checklist/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const VIEWPORTS = [{ name: '1440x900', width: 1440, height: 900 }, { name: '1180x820', width: 1180, height: 820 }];
const g = (n, name, rsvp) => ({ id: 'g' + n, name, rsvp, email: 'g' + n + '@example.com' });
const EV = {
  id: 'e2e-bxa-cc', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01',
  date: dateIn(3), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: [g(1, 'Jordan Hale', 'Yes'), g(2, 'Dee Park', 'Yes'), g(3, 'Ana Ruiz', 'Yes'), g(4, 'Sam Ortiz', 'Pending')],
  vendors: [], totalBudget: 600, budget: [], foodChoices: {},
  timeline: [
    { id: 't1', task: 'Check the forecast', leadDays: -1, week: 'tomorrow', done: false, owner: '', category: 'planning', phase: 'logistics' },
    { id: 't2', task: 'Buy the charcoal', leadDays: -3, week: 'Week of', done: false, owner: '', category: 'planning', phase: 'shopping' },
    { id: 't4', task: 'Pick up the ice', leadDays: -1, week: 'Week of', done: false, owner: '', category: 'planning', phase: 'shopping' },
    { id: 't5', task: 'Set out the chairs', leadDays: 0, week: 'Day of', done: false, owner: '', category: 'planning', phase: 'setup' },
    { id: 't3', task: 'Book the date', leadDays: -20, week: '3 weeks out', done: true, owner: '', category: 'planning', phase: 'planning' },
  ],
};
const px = (n) => n + 'px';
const boot = async (page, vp, section) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click();
  await openSectionByName(page, section); await sheetSettled(page);
};
const css = (page, sel, prop) => page.locator(sel).first().evaluate((el, p) => getComputedStyle(el)[p], prop);
const shot = async (page, vp, name) => { await page.waitForTimeout(450); return page.screenshot({ path: SHOTS + vp.name + '-' + name + '.png' }); };
const audit = (page, scope, what) => expect.poll(() => neuAudit(page, scope), { message: 'neumorphism standards on ' + what, timeout: 12_000 }).toEqual([]);
const twoPlates = async (page, scope) => {
  const plates = page.locator(scope + ' .neu-bxp');
  await expect(plates).toHaveCount(2);
  const [a, b] = await plates.evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, w: r.width }; }));
  expect(Math.abs(a.t - b.t), 'the plates share a top').toBeLessThanOrEqual(1);
  expect(Math.round(b.l - a.r), 'the gap between the plates is the token').toBe(TOK.space.gapWide);
  expect(Math.abs(a.w - b.w), 'equal plates').toBeLessThanOrEqual(1);
  expect(await css(page, scope + ' .neu-bxp', 'borderTopLeftRadius')).toBe(px(TOK.radius.pane));
  expect(await css(page, scope + ' .neu-bxp', 'paddingLeft')).toBe(px(TOK.space.panePad));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
};
const reachable = async (page, scope) => {
  const small = await page.locator(scope).first().evaluate((root) => [...root.querySelectorAll('button, a[href], input, textarea, select')]
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
    .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.h < 44));
  expect(small, 'controls under 44px tall').toEqual([]);
};

for (const vp of VIEWPORTS) {
  test('Calls to make, two plates, at ' + vp.name, async ({ page }) => {
    await boot(page, vp, 'Calls to make');
    const here = page.locator('[data-neu-calls-pair]');
    await expect(here).toBeVisible({ timeout: 15_000 });
    await twoPlates(page, '[data-neu-calls-pair]');
    const left = page.locator('[data-calls-pane="now"]'), right = page.locator('[data-calls-pane="next"]');
    const lid = await left.locator('[data-next-call]').getAttribute('data-next-call');
    const rid = await right.locator('[data-up-next-call]').getAttribute('data-up-next-call');
    expect(rid, 'the right plate is a different call').not.toBe(lid);
    await expect(left.locator('.neu-bxp-figure')).toHaveText(/^\d+ open$/);
    const open = Number((await left.locator('.neu-bxp-figure').textContent()).split(' ')[0]);
    expect(open).toBeGreaterThan(1);
    // the page's old docked card is not opened beside it, and nothing here is a second hero
    await expect(page.locator('.sheet')).toHaveCount(0);
    for (const h of await here.locator('.neu-calls-chip').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44);
    await reachable(page, '[data-neu-calls-pair]');
    await audit(page, '[data-calls-pane="now"]', 'the call plate');
    await audit(page, '[data-calls-pane="next"]', 'the next-call plate');
    await shot(page, vp, 'calls-1');
    // ONE TAP on the right plate's own pick settles that call, with no sheet in between; the count on the left follows
    await right.locator('[data-our-pick]').click();
    await expect(left.locator('.neu-bxp-figure')).toHaveText((open - 1) + ' open');
    await expect(page.locator('.sheet')).toHaveCount(0);
    await shot(page, vp, 'calls-2-after-one-tap');
  });

  test('Your checklist, two plates, at ' + vp.name, async ({ page }) => {
    await boot(page, vp, 'Your checklist');
    const here = page.locator('[data-neu-ck-pair]');
    await expect(here).toBeVisible({ timeout: 15_000 });
    await twoPlates(page, '[data-neu-ck-pair]');
    const left = page.locator('[data-ck-pane="next"]'), right = page.locator('[data-ck-pane="phases"]');
    // the count, said where the canvas says it
    await expect(left.locator('.neu-bxp-figure')).toHaveText(/^\d+ of \d+$/);
    await expect(right.locator('.neu-bxp-figure')).toHaveText(await left.locator('.neu-bxp-figure').textContent());
    // exactly ONE lit key on the whole screen, at the token height, and it is the step's own
    await expect(here.locator('.neu-af-cta')).toHaveCount(1);
    expect(await css(page, '[data-neu-ck-pair] .neu-af-cta', 'height')).toBe(px(TOK.size.cta));
    await expect(left.locator('[data-ck-check]')).toHaveText('Check it off');
    expect(await left.locator('[data-ck-then] .neu-bx-row').count()).toBeGreaterThanOrEqual(1);
    for (const h of await left.locator('.neu-bx-row').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(TOK.size.rowBig);
    expect(await right.locator('.neu-ck-phase').count()).toBeGreaterThanOrEqual(3);
    await reachable(page, '[data-neu-ck-pair]');
    await audit(page, '[data-ck-pane="next"]', 'the up-next plate');
    await audit(page, '[data-ck-pane="phases"]', 'the phases plate');
    await shot(page, vp, 'checklist-1');
    // one tap on a phase opens its steps in place, on the same plate
    const closed = right.locator('.neu-ck-phase[aria-expanded="false"]').first();
    await closed.click();
    await expect(right.locator('.neu-ck-steps')).toHaveCount(1);
    await expect(page.locator('.sheet')).toHaveCount(0);
    await shot(page, vp, 'checklist-2-phase-open');
    // checking the step off is one tap and the next step takes its place
    const was = await left.locator('.neu-bx-ask').textContent();
    const n = Number((await left.locator('.neu-bxp-figure').textContent()).split(' ')[0]);
    await left.locator('[data-ck-check]').click();
    await expect.poll(async () => (await left.locator('.neu-bxp-figure').textContent())).toBe((n + 1) + ' of ' + (await right.locator('.neu-bxp-figure').textContent()).split(' of ')[1]);
    await expect(left.locator('.neu-bx-ask')).not.toHaveText(was);
  });
}
