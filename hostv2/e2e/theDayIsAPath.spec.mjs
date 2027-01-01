// ─── THE DAY IS A PATH (Wave 3 session 1, spec frozen 12/1/2026, §4a) ────────
//
// Behind ?parts=new The Day reads as a path, the way the plan parts do: before
// (the day-of list), then the day's phases (Setup · Doors · The event ·
// Send-off), each with its count. The lit step is the phase that holds the cue
// the clock is on (dayState.nowCue); before the doors open with day-of items
// still open, the list is lit and its button is the page's one lit button.
// Preview lights nothing. Without the flag nothing changes.
//
// Drives the screen with the clock set, on a plan whose rows are the host's
// own: a 6 PM birthday, set-up at 2, doors at 6, dinner at 7, cake at 8:30.
import { test, expect, settled, goToStage, dateIn } from './fixtures.mjs';

const DAY = '2026-12-12';
const party = (date) => ({
  id: 'day-path-probe', type: 'Birthday', name: 'Path probe', date, startTime: '18:00', startTimeSource: 'host',
  guestMode: 'count', guestCount: 20, guests: [], vendors: [], budget: [], timeline: [],
  rosEdited: true,
  ros: [
    { id: 'p1', time: '14:00', segment: 'Set up the tables' },
    { id: 'p2', time: '18:00', segment: 'Guests arrive' },
    { id: 'p3', time: '19:00', segment: 'Dinner' },
    { id: 'p4', time: '20:30', segment: 'Cake' },
  ],
});
const boot = async (page, { date = DAY, at = null, flag = true } = {}) => {
  if (at) await page.clock.setFixedTime(new Date(DAY + 'T' + at));
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
  }, party(date));
  // The flip makes new the default (#417), so "without the flag" names the old path.
  await page.goto(flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old');
  await settled(page);
  await goToStage(page, 'The Day');
  await settled(page);
};
const step = (page, k) => page.locator(`[data-day-path] [data-step="${k}"]`);
// On the live day the path is one folded row; it opens in place.
const openPath = async (page) => {
  const fold = page.locator('[data-day-path-fold]');
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
  await fold.click();
  await expect(fold).toHaveAttribute('aria-expanded', 'true');
};

// "Lit" is the measure oneLitButtonOnTheDay uses: computed background-image IS
// --cta-grad. The stage is walked top to bottom through every scroll container.
const litAll = () => {
  const probe = document.createElement('div');
  probe.style.backgroundImage = 'var(--cta-grad)';
  document.body.appendChild(probe);
  const lit = getComputedStyle(probe).backgroundImage;
  probe.remove();
  return [...document.querySelectorAll('button, a, [role="button"]')].filter((e) => {
    if (!e.getClientRects().length || e.closest('.sheet, [inert], [aria-hidden="true"], details:not([open]) > :not(summary)')) return false;
    const cs = getComputedStyle(e);
    return cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01 && cs.backgroundImage === lit;
  }).map((e) => {
    const b = e.getBoundingClientRect();
    return { label: (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40),
      onScreen: b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth };
  });
};
const oneLitAtEveryScrollStop = async (page) => {
  const seen = new Set();
  const take = async () => {
    const found = await page.evaluate(litAll);
    const on = found.filter((f) => f.onScreen);
    expect(on.length, `lit at once: ${on.map((f) => f.label).join(' | ')}`).toBeLessThanOrEqual(1);
    on.forEach((f) => seen.add(f.label));
  };
  await take();
  for (let i = 0; i < 40; i++) {
    const moved = await page.evaluate(() => {
      let any = false;
      for (const el of [document.scrollingElement, ...document.querySelectorAll('*')]) {
        if (!el || el.closest('.sheet')) continue;
        const cs = el === document.scrollingElement ? null : getComputedStyle(el);
        if (cs && !/(auto|scroll)/.test(cs.overflowY)) continue;
        if (el.scrollHeight - el.clientHeight <= 4) continue;
        const before = el.scrollTop;
        el.scrollTop = Math.min(el.scrollHeight, before + Math.max(200, el.clientHeight * 0.8));
        if (el.scrollTop !== before) any = true;
      }
      return any;
    });
    await page.waitForTimeout(120);
    await take();
    if (!moved) break;
  }
  return [...seen];
};
const toTop = (page) => page.evaluate(() => { for (const el of [document.scrollingElement, ...document.querySelectorAll('*')]) if (el && el.scrollTop) el.scrollTop = 0; });

test('7 AM on the day: the day-of list is the lit step, and its button is the one lit', async ({ page }) => {
  await boot(page, { at: '07:00:00' });
  await expect(page.locator('[data-day-path]')).toBeVisible();
  await expect(page.locator('[data-day-path-fold]')).toContainText('Now: Before guests arrive');
  await openPath(page);
  await expect(step(page, 'before')).toHaveAttribute('data-state', 'now');
  await expect(step(page, 'before')).toContainText('Before guests arrive');
  for (const k of ['setup', 'doors', 'program']) await expect(step(page, k)).toHaveAttribute('data-state', 'later');
  await expect(step(page, 'setup')).toContainText('1 to go');
  await expect(step(page, 'program')).toContainText('2 to go');
  const lit = await oneLitAtEveryScrollStop(page);
  expect(lit).toEqual(['Check the day-of list']);
  await toTop(page);
  await page.getByRole('button', { name: 'Check the day-of list' }).click();
  await expect(page.locator('.dayof-card [data-dayof-item]').first()).toBeInViewport();
});

test('7:10 PM: the phase holding the cue the clock is on is lit; its button is the cue’s', async ({ page }) => {
  await boot(page, { at: '19:10:00' });
  await expect(page.locator('[data-day-path-fold]')).toContainText('Now: The event');
  // Expectation changed 1/1/2027, approved: CHECKS-batch9.md 3.8. The folded key says where she is, not a second count.
  await expect(page.locator('[data-day-path-fold]')).not.toContainText('to go');
  await openPath(page);
  await expect(step(page, 'program')).toHaveAttribute('data-state', 'now');
  await expect(step(page, 'program')).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('[data-day-path] [data-state="now"]')).toHaveCount(1);
  // Nothing on the record is done, so nothing reads done by its place.
  await expect(step(page, 'setup')).not.toHaveAttribute('data-state', 'done');
  const lit = await oneLitAtEveryScrollStop(page);
  expect(lit).toEqual(['Done — what’s next']);
});

test('a cue marked done moves the count, from the record', async ({ page }) => {
  await boot(page, { at: '19:10:00' });
  await page.getByRole('button', { name: 'Done — what’s next' }).click();
  await settled(page);
  // 3.8: the count is on the phase's own row, under the folded key.
  await openPath(page);
  await expect(step(page, 'program')).toContainText('1 to go');
});

test('preview: the same path, nothing lit as now', async ({ page }) => {
  await boot(page, { date: dateIn(10) });
  await expect(page.locator('[data-day-path]')).toBeVisible();
  await expect(page.locator('[data-day-path] [data-step]')).toHaveCount(4);
  await expect(page.locator('[data-day-path] [data-state="now"]')).toHaveCount(0);
});

test('without ?parts=new, The Day is as it was', async ({ page }) => {
  await boot(page, { at: '07:00:00', flag: false });
  await expect(page.locator('.dayof-card')).toBeVisible();
  await expect(page.locator('[data-day-path]')).toHaveCount(0);
});

test('the live day is uncluttered: the now card comes before the path, and the extras fold', async ({ page }) => {
  await boot(page, { at: '19:10:00' });
  const nowTop = await page.locator('#ros-now').evaluate((e) => e.getBoundingClientRect().top);
  const pathTop = await page.locator('[data-day-path]').evaluate((e) => e.getBoundingClientRect().top);
  expect(nowTop).toBeLessThan(pathTop);
  await expect(page.locator('[data-day-path] [data-step]')).toHaveCount(0);
  const more = page.locator('details[data-day-more]');
  await expect(more).toHaveCount(1);
  expect(await more.evaluate((d) => d.open)).toBe(false);
  await more.locator(':scope > summary').click();
  await expect(more.getByText('Calendar reminders')).toBeVisible();
});

test('the playbook nudge folds into "More for today"; the next moment stays in view, once', async ({ page }) => {
  await boot(page, { at: '19:10:00' });
  // The next moment is in view above the fold (owner, 12/2/2026, superseding
  // the 12/1 "keep the Next up alert": it showed the same moment twice). It is
  // the "Then" list's next row, not folded away, and not repeated as an alert.
  const next = page.locator('.then-row', { hasText: 'Cake' });
  await expect(next).toBeVisible();
  expect(await next.evaluate((e) => !e.closest('details[data-day-more]'))).toBe(true);
  await expect(page.locator('[data-day-alert]', { hasText: 'Next up at 8:30 PM' })).toHaveCount(0);
  // The playbook's nudge is not on the page until "More for today" opens.
  const nudge = page.getByText(/Many hosts anchor the day/);
  await expect(nudge).toBeHidden();
  const more = page.locator('details[data-day-more]');
  await more.locator(':scope > summary').click();
  await expect(more.getByText(/Many hosts anchor the day/)).toBeVisible();
});

// ── THE START-TIME QUESTION (spec §4a, Q2) ──────────────────────────────────
// Asked on the preview day, only while the start time is ours, with Date &
// time's own button; it writes through writeStartTime. It is the one ask: the
// walk-through's pencil offer (the same ask) steps aside while it is up.
const untimed = (extra) => ({ id: 'day-q-probe', type: 'Birthday', name: 'Question probe', date: dateIn(10), timeOfDay: 'afternoon',
  guestMode: 'count', guestCount: 20, guests: [], vendors: [], budget: [], timeline: [], ...extra });
const bootEvent = async (page, ev, flag = true) => {
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
  }, ev);
  // The flip makes new the default (#417), so "without the flag" names the old path.
  await page.goto(flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old');
  await settled(page);
  await goToStage(page, 'The Day');
  await settled(page);
};

test('no start time yet: "Is {proposal} right?", and Use {proposal} is the one lit button', async ({ page }) => {
  await bootEvent(page, untimed());
  const q = page.locator('[data-day-path] [data-day-question="start-time"]');
  await expect(q).toBeVisible();
  await expect(q).toContainText(/Is \d{1,2}:\d{2} [AP]M right\?/);
  const use = q.getByRole('button', { name: /^Use \d{1,2}:\d{2} [AP]M$/ });
  await expect(use).toBeVisible();
  await expect(page.getByText('Want me to pencil in times?')).toHaveCount(0);
  const lit = await oneLitAtEveryScrollStop(page);
  expect(lit).toHaveLength(1);
  expect(lit[0]).toMatch(/^Use /);
  await toTop(page);
  await use.click();
  await settled(page);
  await expect(page.locator('[data-day-question]')).toHaveCount(0);
});

test('our derived time: "Is 3:00 PM right?" and "Yes, 3:00 PM is right" confirms it', async ({ page }) => {
  await bootEvent(page, untimed({ startTime: '15:00', startTimeSource: 'derived' }));
  const q = page.locator('[data-day-path] [data-day-question="start-time"]');
  await expect(q).toContainText('Is 3:00 PM right?');
  await q.getByRole('button', { name: 'Yes, 3:00 PM is right' }).click();
  await settled(page);
  await expect(page.locator('[data-day-question]')).toHaveCount(0);
});

test('without ?parts=new the pencil offer is as it was', async ({ page }) => {
  await bootEvent(page, untimed(), false);
  await expect(page.getByText('Want me to pencil in times?')).toBeVisible();
  await expect(page.locator('[data-day-question]')).toHaveCount(0);
});

// ── THE LIST STAYS REACHABLE, UNDER ONE NAME (orchestrator, 12/2/2026) ──────
test('after the doors open, the day-of step still opens its list', async ({ page }) => {
  await boot(page, { at: '19:10:00' });
  // The card steps aside once guests are due...
  await expect(page.locator('.dayof-card:not([data-day-path])')).toHaveCount(0);
  await openPath(page);
  // ...but unticked prep is still true: the step opens the list in place.
  const before = step(page, 'before');
  await expect(before).toHaveJSProperty('tagName', 'BUTTON');
  await before.click();
  await expect(page.locator('.dayof-card:not([data-day-path]) [data-dayof-item]').first()).toBeInViewport();
  await expect(page.locator('.dayof-card:not([data-day-path])')).toContainText('Before guests arrive');
});

test('preview: the path step and the card it opens share one name', async ({ page }) => {
  await boot(page, { date: dateIn(10) });
  const card = page.locator('.dayof-card:not([data-day-path])');
  await expect(card).toContainText('Before guests arrive');
  await expect(card).not.toContainText('Before the big day');
});

test('without ?parts=new the preview card keeps its old name', async ({ page }) => {
  await boot(page, { date: dateIn(10), flag: false });
  await expect(page.locator('.dayof-card').first()).toContainText('Before the big day');
});
