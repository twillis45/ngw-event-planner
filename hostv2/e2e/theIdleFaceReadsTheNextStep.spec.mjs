// THE IDLE FACE IS WIRED TO NEXT STEP (owner 12/25/2026): "One thing first" names the job Next step shows, "past due" is Today's tile's count, and the face turns over at local midnight.
import { test, expect } from './fixtures.mjs';
import { goToStage } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';

// Its own viewports, 768x1024 and 1194x834: the idle face's wide layout.
const VPS = [{ name: '768x1024', width: 768, height: 1024 }, { name: '1194x834', width: 1194, height: 834 }];
const T = (id, task, leadDays) => ({ id, task, leadDays, week: 'Week of', done: false });
const EVENT = {
  id: 'e2e-idle', name: 'Football Watch Party', type: 'Watch Party', createdAt: '2026-12-01', date: '2026-12-27', startTime: '13:00', startTimeSource: 'host',
  venue: 'Home', guestMode: 'count', guestCount: 12, guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], totalBudget: 300, budgetTarget: 300, spendTarget: 300,
  timeline: [T('t_invite', 'Send the invite', -7), T('t_bring_drinks', 'Ask who’s bringing the drinks', -7), T('s1', 'Shop the non-perishables', -2), T('s2', 'Set up the room', 0)],
  ros: [{ id: 'r1', time: '12:30', segment: 'Food out', owner: 'You' }, { id: 'r2', time: '13:00', segment: 'Kickoff', owner: 'You' }], rosEdited: true,
};
test.use({ timezoneId: 'America/New_York' });

const nextStep = async (page, at) => {
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  const ask = (await page.locator('h2.ask').first().innerText()).trim();
  // the count stands on the tile, or on the side view's "Today's session" row where there are no tiles (an upright iPad: owner 12/26/2026, no dock upright);
  // textContent, because the slid-in side view is not drawn until it is opened
  const late = await page.locator('[data-dn-tile="session"] small, [data-side-now="session"] .srail-n').allTextContents();
  return { ask, late: Number((/(\d+) late/.exec(late.join(' ')) || [0, 0])[1]), at };
};
const idle = async (page) => {
  await goToStage(page, 'The Day');
  await page.locator('[data-neu-screen-off-key]').click();
  const off = page.locator('[data-neu-plan-off]');
  await expect(off).toBeVisible();
  return off;
};

for (const vp of VPS) {
  test('idle face names Next step’s job and turns over at midnight, ' + vp.name, async ({ page }) => {
    await page.clock.install();
    await bootDay(page, vp, { at: '2026-12-25T23:59:00-05:00', event: EVENT });
    const next = await nextStep(page);
    const off = await idle(page);
    await expect(off.locator('.neu-off-what')).toHaveText(next.ask);
    await expect(off.locator('[data-neu-plan-days]')).toHaveText('2');
    await page.waitForTimeout(900);
    if (process.env.IDLE_SHOTS) await page.screenshot({ path: process.env.IDLE_SHOTS + vp.name + '-before.png' });
    await page.clock.setFixedTime(new Date('2026-12-26T00:01:00-05:00'));
    await page.clock.runFor('00:16');   // past one tick of the face's own clock
    await expect(off.locator('[data-neu-plan-days]')).toHaveText('1');
    await expect(off.locator('.neu-off-date')).toContainText('December 27');
    if (process.env.IDLE_SHOTS) await page.screenshot({ path: process.env.IDLE_SHOTS + vp.name + '-after-midnight.png' });
    await off.click();
    await expect(off).toHaveCount(0);
  });
}

test('idle face is still there when midnight starts the event day', async ({ page }) => {
  await page.clock.install();
  await bootDay(page, VPS[0], { at: '2026-12-26T23:59:00-05:00', event: EVENT });
  await nextStep(page);
  const off = await idle(page);
  await expect(off.locator('[data-neu-plan-days]')).toHaveText('1');
  await page.clock.setFixedTime(new Date('2026-12-27T00:01:00-05:00'));
  await page.clock.runFor('00:16');
  const face = page.locator('[data-neu-screen-off]');
  await expect(face).toHaveCount(1);
  await expect(face.locator('.neu-off-date')).toContainText('December 27');
  // An hour or more is never a raw count of minutes (textContent: the phone's line and the wide line both).
  expect(await face.textContent()).not.toMatch(/\b([6-9]\d|\d{3,}) ?min/);
  await expect(face.locator('.neu-off-lead')).toContainText('12 hr 29 min');   // 12:01 AM to the 12:30 PM moment
  await expect(page.locator('[data-neu-plan-off]')).toHaveCount(0);
  if (process.env.IDLE_SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: process.env.IDLE_SHOTS + 'event-day.png' }); }
  await face.click();
  await expect(face).toHaveCount(0);
});

// 'Food out' checked off early: at 12:14 the face said '1 of 2 done' and also 'In 16 min · Food out'. 390x844 is the phone face.
for (const vp of [...VPS, { name: '390x844', width: 390, height: 844 }]) {
  test('idle face never announces a step already checked off, ' + vp.name, async ({ page }) => {
    await page.clock.install();
    await bootDay(page, vp, { at: '2026-12-27T12:14:00-05:00', event: { ...EVENT, id: 'e2e-idle-done', rosDone: { r1: true } } });
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await goToStage(page, 'The Day');
    await page.clock.runFor('02:05');   // the two quiet minutes that bring the face up on the day
    const face = page.locator('[data-neu-screen-off]');
    await expect(face.locator('.neu-off-date')).toContainText('1 of 2 done');
    await expect(face.locator('.neu-off-what')).toHaveText(EVENT.ros[1].segment);
    expect(await face.textContent()).not.toContain(EVENT.ros[0].segment);
  });
}

// A plan whose ask and late count both move at this midnight, and whose Calendar holds no late row (so "past due" is the plan's own late asks).
// A cookout since 1/2/2027: the wedding that stood here moved on its budget question, which the owner removed.
const MOVER = { ...EVENT, id: 'e2e-idle-mover', name: 'Lee Cookout', type: 'The Cookout', date: '2027-01-08', timeline: [], ros: EVENT.ros };
test('after midnight the face reads the plan again, the same as a fresh morning', async ({ page, browser }) => {
  const fresh = await browser.newContext({ timezoneId: 'America/New_York', baseURL: test.info().project.use.baseURL });
  const morning = await fresh.newPage();
  await bootDay(morning, VPS[0], { at: '2026-12-26T00:01:00-05:00', event: MOVER });
  const want = await nextStep(morning);
  await fresh.close();
  await page.clock.install();
  await bootDay(page, VPS[0], { at: '2026-12-25T23:59:00-05:00', event: MOVER });
  const was = await nextStep(page);
  expect({ ask: was.ask, late: was.late }, 'the case must move at this midnight').not.toEqual({ ask: want.ask, late: want.late });
  const off = await idle(page);
  await expect(off.locator('.neu-off-what')).toHaveText(was.ask);
  await page.clock.setFixedTime(new Date('2026-12-26T00:01:00-05:00'));
  await page.clock.runFor('00:16');
  await expect(off.locator('.neu-off-what')).toHaveText(want.ask);
  const pastDue = off.locator('.neu-off-wk.is-late b');
  if (want.late) await expect(pastDue).toHaveText(String(want.late)); else await expect(pastDue).toHaveCount(0);
});
