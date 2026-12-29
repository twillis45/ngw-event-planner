// ─── WHAT'S COUNTED SAYS LATE THE WAY THE REST OF THE PLAN DOES (owner 12/19/2026) ─────────────────
// The panel's Checklist row read "3 late" on a plan made today, over a Next step, Checklist, Calendar and rail that said "Due now"
// and nothing late. It took the readiness engine's past-window count; the other screens take the one verdict (taskIsOverdue).
// Same plan, both ends: made today, the panel says "due now" and no screen says late; made long ago, the panel says "N late" and the
// Calendar tile says late too. The premises are asserted, so this cannot pass by the seed going quiet. Render: review-artifacts/whats-counted-late/.
import { test, expect, settled } from './fixtures.mjs';
import { newPage, seedPlan } from './focusLandingKit.mjs';
import fs from 'fs';
import path from 'path';

const SHOTS = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'review-artifacts', 'whats-counted-late');
const CLOCK = '2026-12-17T10:00:00';
const g = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + i, rsvp: 'Yes', email: 'g' + i + '@example.com' }));
// The Day Party playbook's own checklist rows (playbookChecklist, a Day Party 10 days out): five of them close 21+ days before the day.
const STEPS = [['bookdj', -28, '1 month out'], ['food', -28, '1 month out'], ['food_lock', -28, '1 month out'], ['permit', -21, '1 month out'], ['invite', -21, '1 month out'], ['rsvp', -5, 'Week of'], ['nonperish_shop', -3, 'Week of'], ['fresh_shop', -1, 'Day before'], ['setup', 0, 'Day of']]
  .map(([k, leadDays, week]) => ({ id: 'pbt-wc-late-t_' + k, task: 'Step ' + k, leadDays, week, category: 'planning', done: false }));
const PLAN = (createdAt) => ({
  id: 'wc-late', name: 'Todd’s Day Party', type: 'Day Party', createdAt, date: '2026-12-27', startTime: '14:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: g(0),
  vendors: [], budget: [], timeline: STEPS, totalBudget: 800,
});

const boot = async (browser, createdAt) => {
  const { ctx, page } = await newPage(browser, { name: '1440', w: 1440, h: 900 });
  await seedPlan(page, PLAN(createdAt), CLOCK, 'dark');
  await page.goto('?elegant=1&neu=1&theme=dark&noanalytics=1');
  await settled(page);
  await page.waitForTimeout(600);
  return { ctx, page };
};
const openPanel = async (page) => {
  if (!(await page.locator('[data-yp-prog]').isVisible())) await page.locator('.srail [data-shell-place="plan"]').click();   // the sidebar has no heading over its keys (owner 12/29/2026): the Your plan row is the door
  await page.waitForTimeout(500);
  if (await page.locator('#whats-counted').getAttribute('inert') !== null) await page.locator('[data-yp-prog]').click();
  await expect(page.locator('#whats-counted')).not.toHaveAttribute('inert', '');
  await page.waitForTimeout(700);
};
const read = (page) => page.evaluate(() => {
  const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
  const row = document.querySelector('#whats-counted [data-wc-own-row="Checklist"]');
  const outside = [...document.body.querySelectorAll('*')].filter((e) => !e.closest('#whats-counted') && e.children.length === 0).map((e) => e.textContent).join(' | ');
  return { row: T(row), outside };
});

test('a plan made today: What’s counted says due now, and no screen says late', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, '2026-12-17');
  try {
    await openPanel(page);
    const t = await read(page);
    expect(t.row, 'premise: the Checklist row is drawn').toContain('Checklist');
    expect(t.row, 'the row names no step late on a plan made today').not.toMatch(/\d+ (days? )?late/);
    expect(t.row, 'the row says what it counts').toMatch(/\d+ due now/);
    expect(t.outside, 'agreement: nothing else on the screen says "N late" either').not.toMatch(/\d+ (days? )?late/);
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.locator('#whats-counted').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(SHOTS, 'fresh-plan-1440-dark.png') });
  } finally { await ctx.close(); }
});

test('a plan with a truly late step: What’s counted says late, and the Calendar agrees', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, '2026-10-01');
  try {
    await openPanel(page);
    const t = await read(page);
    const n = (/(\d+) late/.exec(t.row) || [])[1];
    expect(n, 'the row says "N late": ' + t.row).toBeTruthy();
    expect(+n).toBeGreaterThan(0);
    expect(t.outside, 'agreement: the Calendar or the rail says late too').toMatch(/\d+ (days? )?late/);
  } finally { await ctx.close(); }
});
