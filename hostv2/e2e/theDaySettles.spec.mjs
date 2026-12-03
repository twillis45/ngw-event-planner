// ─── WHEN IT'S SETTLED, THE DAY GOES QUIET (owner, 12/2/2026: "Do the
// recommended", on the settled-state renders) ──────────────────────────────
//
// Behind ?parts=new. A finished thing shrinks to one line in its place and
// gives up its lit button, but stays visible: she can still check it.
//   1. The day-of list, all ticked, is one line: "Before guests arrive · All N
//      confirmed"; a tap reopens it.
//   2. The "Next up at …" alert is not shown on the live day: the same moment
//      is already on the now card or the next row.
//   3. The walk-through's "Done — next" is a rehearsal, so it is not lit on any
//      day but the day itself.
//   4. Before the day, the spine's caption is neutral, not amber: nothing could
//      have been done yet.
// Without the flag, 1 and 2 do not change. 3 and 4 apply to everyone (owner,
// 12/2/2026: "Unflag both for everyone too").
import { test, expect, settled, goToStage } from './fixtures.mjs';

const DAY = '2026-12-12';
const EVE = '2026-12-11';
const party = { id: 'settle-probe', type: 'Birthday', name: 'Settle probe', date: DAY, startTime: '18:00', startTimeSource: 'host',
  guestMode: 'count', guestCount: 20, guests: [], vendors: [], budget: [], timeline: [], rosEdited: true,
  ros: [
    { id: 'p1', time: '14:00', segment: 'Set up the tables' },
    { id: 'p2', time: '18:00', segment: 'Guests arrive' },
    { id: 'p3', time: '19:00', segment: 'Dinner' },
    { id: 'p4', time: '20:30', segment: 'Cake' },
  ] };
const open = async (page, flag) => {
  // The flip makes new the default (#417), so "without the flag" names the old path.
  await page.goto(flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old');
  await settled(page);
  await goToStage(page, 'The Day');
  await settled(page);
};
const boot = async (page, { day, at, flag = true, done = {} }) => {
  await page.clock.setFixedTime(new Date(day + 'T' + at));
  await page.addInitScript(([e, d]) => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ ...e, rosDone: d }]));
  }, [party, done]);
  await open(page, flag);
};
// Every day-of row ticked, through the store its ticks write (safetyChecked).
const tickAll = async (page, flag = true) => {
  const keys = await page.locator('[data-dayof-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-dayof-item')));
  expect(keys.length).toBeGreaterThan(3);
  await page.evaluate((ks) => {
    const all = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
    all[0].safetyChecked = Object.fromEntries(ks.map((k) => [k, true]));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(all));
  }, keys);
  await open(page, flag);
  return keys.length;
};
const litCount = (page) => page.evaluate(() => {
  const probe = document.createElement('div');
  probe.style.backgroundImage = 'var(--cta-grad)';
  document.body.appendChild(probe);
  const lit = getComputedStyle(probe).backgroundImage;
  probe.remove();
  return [...document.querySelectorAll('button, a, [role="button"]')].filter((e) => {
    if (!e.getClientRects().length || e.closest('.sheet, [inert], [aria-hidden="true"]')) return false;
    const cs = getComputedStyle(e);
    return cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01 && cs.backgroundImage === lit;
  }).map((e) => (e.innerText || '').trim());
});

test('1. the day before, all ticked: the day-of list is one line, and a tap reopens it', async ({ page }) => {
  await boot(page, { day: EVE, at: '10:00:00' });
  const n = await tickAll(page);
  const line = page.locator('[data-dayof-collapsed]');
  await expect(line).toBeVisible();
  await expect(line).toContainText('Before guests arrive');
  await expect(line).toContainText(`All ${n} confirmed`);
  await expect(page.locator('.dayof-card:not([data-day-path]) .sheet-hero, .dayof-card:not([data-day-path]) [data-dayof-fold]')).toHaveCount(0);
  await line.click();
  await expect(page.locator('[data-dayof-collapsed]')).toHaveCount(0);
  await expect(page.locator('[data-dayof-fold]')).toBeVisible();
});

test('1b. live, before the doors, all ticked: one line there too', async ({ page }) => {
  await boot(page, { day: DAY, at: '17:30:00', done: { p1: true } });
  const n = await tickAll(page);
  await expect(page.locator('[data-dayof-collapsed]')).toContainText(`All ${n} confirmed`);
});

test('2. the live day does not repeat the next moment as an alert', async ({ page }) => {
  await boot(page, { day: DAY, at: '19:10:00', done: { p1: true, p2: true } });
  await expect(page.locator('#ros-now')).toContainText('Dinner');
  await expect(page.locator('.then-row', { hasText: 'Cake' })).toBeVisible();
  await expect(page.locator('[data-day-alert="heads-next"]')).toHaveCount(0);
});

// The owner circled it on the renders (12/2/2026), then chose the
// recommendation: the day before, "Done — next" reads like a task, but it
// only steps the rehearsal. So off the day it is a quiet, unlit "Next moment ›"
// that steps it; "Done — next" is for the day itself.
test('3. the day before, the walk-through steps with "Next moment ›", and nothing is lit', async ({ page }) => {
  await boot(page, { day: EVE, at: '10:00:00' });
  await tickAll(page);
  await expect(page.getByText('Set up the tables.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Done — next$/ })).toHaveCount(0);
  const step = page.getByRole('button', { name: 'Next moment ›' });
  await expect(step).toBeVisible();
  expect(await litCount(page)).toEqual([]);
  await step.click();
  await expect(page.getByText('Guests arrive.')).toBeVisible();
});

test('3b. without ?parts=new too: "Next moment ›", unlit, steps the rehearsal', async ({ page }) => {
  await boot(page, { day: EVE, at: '10:00:00', flag: false });
  await expect(page.getByText('Set up the tables.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Done — next$/ })).toHaveCount(0);
  const step = page.getByRole('button', { name: 'Next moment ›' });
  await expect(step).toBeVisible();
  expect(await litCount(page)).not.toContain('Next moment ›');
  await step.click();
  await expect(page.getByText('Guests arrive.')).toBeVisible();
});

for (const flag of [true, false]) test(`4. the day before, the spine caption is neutral, not amber${flag ? '' : ' (without ?parts=new too)'}`, async ({ page }) => {
  await boot(page, { day: EVE, at: '10:00:00', flag });
  const caption = page.locator('[data-day-spine] [data-spine-caption]');
  await expect(caption).toBeVisible();
  const [color, warn] = await caption.evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--warn)';
    el.parentElement.appendChild(probe);
    const w = getComputedStyle(probe).color;
    probe.remove();
    return [getComputedStyle(el).color, w];
  });
  expect(color).not.toBe(warn);
});

test('without ?parts=new the list and the alert do not change: full card, the alert', async ({ page }) => {
  await boot(page, { day: DAY, at: '19:10:00', flag: false, done: { p1: true, p2: true } });
  await expect(page.locator('[data-day-alert="heads-next"]')).toHaveCount(1);
  await expect(page.locator('[data-dayof-collapsed]')).toHaveCount(0);
});

// ── THE LAST THREE (owner's standing "go with recommendations", relayed 12/2) ─
test('a. before a moment starts its button is not lit; at its start time it lights', async ({ page }) => {
  await boot(page, { day: DAY, at: '17:30:00', done: { p1: true } });
  await tickAll(page);
  await expect(page.locator('#ros-now')).toContainText('Next up · 6:00 PM');
  expect(await litCount(page)).not.toContain('Done — what’s next');
  await page.clock.setFixedTime(new Date(DAY + 'T18:05:00'));
  await open(page, true);
  await expect(page.locator('#ros-now')).toContainText('Happening now');
  expect(await litCount(page)).toContain('Done — what’s next');
});

test('b. the path and the now card name the moment the same way', async ({ page }) => {
  await boot(page, { day: DAY, at: '17:30:00', done: { p1: true } });
  await tickAll(page);
  await expect(page.locator('[data-day-path-fold]')).toContainText('Next up: Doors');
  await page.locator('[data-day-path-fold]').click();
  await expect(page.locator('[data-day-path] [data-step="doors"]')).toContainText('Next up');
  await page.clock.setFixedTime(new Date(DAY + 'T18:05:00'));
  await open(page, true);
  await expect(page.locator('[data-day-path-fold]')).toContainText('Now: Doors');
});

test('c. with the list settled, optional suggestions fold with it and stay reachable', async ({ page }) => {
  await boot(page, { day: EVE, at: '10:00:00' });
  await expect(page.getByText(/Worth a spot on the schedule/)).toBeVisible();
  await tickAll(page);
  await expect(page.getByText(/Worth a spot on the schedule/)).toHaveCount(0);
  const line = page.locator('[data-dayof-collapsed]');
  await expect(line).toContainText('1 suggestion');
  await line.click();
  await expect(page.getByText(/Worth a spot on the schedule/)).toBeVisible();
});

test('d. the day before, settled: the count is said once, on the folded card', async ({ page }) => {
  await boot(page, { day: EVE, at: '10:00:00' });
  const n = await tickAll(page);
  await expect(page.locator('[data-dayof-collapsed]')).toContainText(`All ${n} confirmed`);
  const stepRow = page.locator('[data-day-path] [data-step="before"]');
  await expect(stepRow).toContainText('Done');
  await expect(stepRow).not.toContainText(`${n} of ${n}`);
});
