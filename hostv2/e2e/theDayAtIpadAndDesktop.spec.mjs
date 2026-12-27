// ─── THE DAY ON AN IPAD OR A DESKTOP, IN THE DEPTH LOOK (?neu=1; canvas TD5-D, TD5-IL, TD5-IP, BG1, BG2, BG3, BG3W, BG4; owner 12/12/2026) ──
// "Parity is not name only, the new screens are not copies of the current layout." Measured at each board's own viewport:
//   TD5-D 1440x900 and TD5-IL 1180x820: the dial and its one lit key on one side, the next two and one "The whole day" row on the other, a
//   one-line head. TD5-IP 820x1180: the same, stacked (owner 12/26/2026: the whole day is one row that opens the list, no longer a column).
//   BG1 / BG2: Stand it up (the board).  BG3 / BG3W: Screen off, the day, dark and white.  BG4: Screen off before the day (the counter view).
// Every screen is saved to review-shots/vp-day/ and read by eye as well; every size is compared with neuTokens.json. Made-up plan only.
import fs from 'node:fs';
import { test, expect, goToStage } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';
import { bootDay, LIVE, ROS } from './theDayParityFixture.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/vp-day/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const D = { name: 'D', width: 1440, height: 900, dial: TOK.size.dial };
const IL = { name: 'IL', width: 1180, height: 820, dial: TOK.size.dialMid };
const IP = { name: 'IP', width: 820, height: 1180, dial: TOK.size.dialUp };

const openDay = async (page, vp, opts) => {
  await bootDay(page, vp, opts);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await goToStage(page, 'The Day');
  await expect(page.locator('[data-neu-vp-stage]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);
};
const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; });
const openWhole = async (page) => { await page.locator('[data-neu-day-whole]').click(); await expect(page.locator('[data-neu-whole-sheet]')).toBeVisible();
  // moments before the one on fold under "Earlier" (owner 12/26/2026): open it, so the whole day is in front of the test
  const fold = page.locator('[data-neu-vpd-earlier][aria-expanded="false"]'); if (await fold.count()) await fold.click(); };
const smallControls = (page, scope) => page.locator(scope).first().evaluate((root) => [...root.querySelectorAll('button:not([tabindex="-1"]), a[href], [role="button"]')].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden').map((el) => { const r = el.getBoundingClientRect(); return { who: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 28), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44));

for (const vp of [D, IL, IP]) {
  test('The Day, live, at ' + vp.name + ' ' + vp.width + 'x' + vp.height + ': the stage, measured against the tokens', async ({ page }) => {
    await openDay(page, vp);
    const stage = page.locator('[data-neu-vp-stage]');
    // the one-line head: the date, Stand it up, and the clock at the readout size
    const top = await rect(page.locator('[data-neu-vp-top]'));
    expect(top.h, 'the head is one line').toBeLessThan(vp.name === 'IL' ? 80 : 64);
    expect(await css(page.locator('[data-neu-vp-top] .clock'), 'fontSize')).toBe(TOK.type.readout + 'px');
    await expect(page.locator('[data-neu-stand-up]')).toBeVisible();
    // the dial at the board's size, the lit key at the token height and its board width
    const dial = await rect(page.locator('.neu-vp-main .neu-dial'));
    expect(dial.w, 'dial width').toBe(vp.dial);
    expect(await css(page.locator('[data-neu-live-done]'), 'height')).toBe(TOK.size.cta + 'px');
    const cta = await rect(page.locator('[data-neu-live-done]'));
    // the board's width where the column allows it; beside the merged shell's sidebar and rail an iPad column is narrower, and the key fills it
    expect(cta.w, 'lit key width').toBeLessThanOrEqual(TOK.size.ctaWide); expect(cta.w, 'lit key width').toBeGreaterThanOrEqual(TOK.size.ctaWide - 40);
    // THE WHOLE DAY: two moments and one row on the screen; the row opens all 17
    expect(await page.locator('[data-neu-live-next]:visible').count(), 'the next two').toBe(2);
    await expect(page.locator('[data-neu-live-count]')).toHaveText('7 of 17 done');
    const side = await rect(page.locator('[data-neu-live-side]'));
    if (vp.name === 'IP') expect(side.y, 'upright: under the key').toBeGreaterThanOrEqual(cta.y + cta.h);
    else expect(side.x, 'on its side: beside the dial').toBeGreaterThanOrEqual(dial.x + dial.w);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await smallControls(page, '[data-neu-vp-stage]'), 'controls under 44px').toEqual([]);
    await page.screenshot({ path: SHOTS + 'day-' + vp.name + '.png' });
    await openWhole(page);
    await expect(page.locator('[data-neu-vp-day-h]')).toHaveText('The whole day · 7 of 17 done');
    const rows = page.locator('[data-neu-vpd-row]:visible');
    expect(await rows.count(), 'all 17 moments').toBe(17);
    for (const r of await rows.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))) expect(r).toBeGreaterThanOrEqual(TOK.size.keyRow);
    expect(await rows.locator('.neu-vpd-row-t').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).length), 'names wrap, none is cut').toBe(0);
    expect(await css(rows.first(), 'borderTopLeftRadius')).toBe(TOK.radius.row + 'px');
    // the sheet's close is the app's one round × (neu-pop.css): a 40px circle whose tap area reaches 44
    expect((await smallControls(page, '[data-neu-whole-sheet]')).filter((c) => c.who !== 'Close'), 'controls under 44px').toEqual([]);
    expect(await page.locator('[data-neu-whole-close]').evaluate((el) => { const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      return [[-21, 0], [21, 0], [0, -21], [0, 21]].every(([x, y]) => document.elementFromPoint(cx + x, cy + y) === el); }), 'Close answers a 44px touch').toBe(true);
    expect.soft(await neuAudit(page, '[data-neu-vp-day]'), 'neumorphism standards on the whole-day list').toEqual([]);
  });
}

test('one tap on a moment turns the dial to it, and the Return key marks the moment that is on (a laptop)', async ({ page }) => {
  await openDay(page, D);
  await expect(page.locator('.neu-dial-t')).toContainText('First plates off the grill');
  await openWhole(page);
  await page.locator('[data-neu-vpd-row="r11"]').click();
  await expect(page.locator('.neu-dial-t')).toContainText('Spades table');
  await openWhole(page);
  await expect(page.locator('[data-neu-vpd-row="r11"]')).toHaveAttribute('aria-current', 'step');
  await page.locator('[data-neu-vpd-row="r8"]').click();                       // back to the one that is on
  await expect(page.locator('[data-neu-live-back]')).toHaveCount(0);
  await page.evaluate(() => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });   // focus on the page, not on a key (a click at a fixed point lands on a control beside the shell's sidebar)
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-neu-live-count]')).toHaveText('8 of 17 done');
});

for (const vp of [D, IL]) {
  test('Stand it up (BG1) at ' + vp.name + ': the clock, the next moment with its one lit key, each person’s lane, the day on one line', async ({ page }) => {
    await openDay(page, vp);
    await page.locator('[data-neu-stand-up]').click();
    const board = page.locator('[data-neu-board]');
    await expect(board).toBeVisible();
    expect(await css(page.locator('[data-neu-board-clock]'), 'fontSize')).toBe(TOK.type.board + 'px');
    expect(await css(page.locator('.neu-bo-hero-t'), 'fontSize')).toBe(TOK.type.heroBoard + 'px');
    await expect(page.locator('.neu-bo-hero-t')).toHaveText('First plates off the grill — feed the elders and kids first');
    expect(await page.locator('[data-neu-lane]').count(), 'one lane per person who owns a moment').toBe(3);
    expect(await rect(page.locator('[data-neu-board-done]')).then((r) => r.w)).toBe(TOK.size.ctaWide);
    expect(await css(page.locator('[data-neu-board-done]'), 'height')).toBe(TOK.size.cta + 'px');
    await expect(page.locator('[data-neu-board-pill]')).toContainText('Nothing behind');
    await expect(page.locator('[data-neu-day-line]')).toBeVisible();
    expect(await page.locator('.neu-bo-bead').count()).toBe(17);
    expect(await smallControls(page, '[data-neu-board]'), 'controls under 44px').toEqual([]);
    expect.soft(await neuAudit(page, '[data-neu-board]'), 'neumorphism standards on the board').toEqual([]);
    await page.screenshot({ path: SHOTS + 'board-' + vp.name + '.png' });
    // Done writes the same thing the live key writes; the next moment steps up; Escape leaves
    await page.locator('[data-neu-board-done]').click();
    await expect(page.locator('.neu-bo-hero-t')).toHaveText('Fix plates for the elders already seated');
    await page.keyboard.press('Escape');
    await expect(board).toHaveCount(0);
    await expect(page.locator('[data-neu-live-count]')).toHaveText('8 of 17 done');
  });
}

test('Stand it up, running behind (BG2): the lanes that slipped say how far, and the overlap line pushes the rest 30 minutes', async ({ page }) => {
  // 4:52 PM, with the 3:45 and 3:55 moments still open and two moments sharing 4:30 (the board's own story)
  const ros = ROS.map((r) => (r.id === 'r11' ? { ...r, time: '16:30' } : r));
  const behind = { ...LIVE, ros, rosDone: Object.fromEntries(ROS.slice(0, 7).map((r) => [r.id, true])) };
  await openDay(page, D, { at: '2026-12-12T16:52:00', event: behind });
  await page.locator('[data-neu-stand-up]').click();
  await expect(page.locator('[data-neu-board-pill]')).toContainText('behind');
  const late = page.locator('.neu-bo-lane.is-behind');
  expect(await late.count(), 'at least one lane is behind').toBeGreaterThan(0);
  await expect(late.first().locator('.neu-bo-lane-st')).toContainText('Behind');
  await expect(page.locator('[data-neu-board-overlap]')).toBeVisible();
  expect(await page.locator('[data-neu-board]').evaluate((el) => el.scrollHeight <= el.clientHeight), 'the whole board, lanes, overlap line and the day line, fits one 1440x900 screen').toBe(true);
  expect.soft(await neuAudit(page, '[data-neu-board]'), 'neumorphism standards on the running-behind board').toEqual([]);
  await page.screenshot({ path: SHOTS + 'board-behind.png' });
  const before = await page.locator('.neu-bo-hero-k').innerText();
  await page.locator('[data-neu-board-push]').click();
  await expect(page.locator('[data-neu-board-overlap]')).toHaveCount(0);
  expect(await page.locator('.neu-bo-hero-k').innerText(), 'the day moved later').not.toBe(before);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].ros.map((r) => r.time));
  expect(stored[7], '3:45 PM + 30 min').toBe('16:15');
  expect(stored[0], 'what was done does not move').toBe('10:00');
});

for (const [vp, theme, shot] of [[IL, 'dark', 'BG3'], [IL, 'light', 'BG3W']]) {
  test('Screen off, the day (' + shot + '), ' + theme + ': the clock at 168px, what is next, the day on one line, in the theme’s own colors', async ({ page }) => {
    await openDay(page, vp, { theme });
    await page.locator('[data-neu-stand-up]').click();
    await page.locator('[data-neu-board-off]').click();
    const off = page.locator('[data-neu-screen-off]');
    await expect(off).toBeVisible();
    expect(await css(off.locator('.neu-off-clock'), 'fontSize')).toBe(TOK.type.clockOff + 'px');
    expect(await css(off.locator('.neu-off-what'), 'fontSize')).toBe(TOK.type.offHero + 'px');
    await expect(off.locator('.neu-off-lead')).toContainText('Jordan');
    await expect(off.locator('.neu-off-date')).toContainText('7 of 17 done');
    await expect(off.locator('[data-neu-day-line]')).toBeVisible();
    expect(await off.locator('.neu-bo-bead').count()).toBe(17);
    const bg = await css(off, 'backgroundColor');
    expect(bg, 'the page-off color of the ' + theme + ' theme').toBe(theme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(12, 12, 12)');
    // nothing on it asks to be touched but the face itself, and the face never vibrates or sounds
    expect(await off.locator('button, a[href]').count()).toBe(0);
    await page.waitForTimeout(900);                                             // the face fades in over 600ms
    await page.screenshot({ path: SHOTS + shot + '-' + theme + '.png' });
    await off.click();
    await expect(off).toHaveCount(0);
  });
}

test('Screen off before the day (BG4), the counter view: days to go, the one thing first, the week as beads', async ({ page }) => {
  const ahead = { ...LIVE, rosDone: {}, ros: ROS, timeline: [
    { id: 't0', week: 'Week of Dec 7', task: 'Shop the list', done: false, due: '2026-12-08' },
    { id: 't1', week: 'Week of Dec 7', task: 'Check the forecast', done: false, due: '2026-12-09' },
    { id: 't2', week: 'Week of Dec 7', task: 'Confirm the headcount', done: false, due: '2026-12-09' },
    { id: 't3', week: 'Week of Dec 7', task: 'Grill master buys the meat', done: false, due: '2026-12-10' },
    { id: 't4', week: 'Week of Dec 7', task: 'Season the meat overnight', done: false, due: '2026-12-11' },
  ] };
  await bootDay(page, IL, { at: '2026-12-08T10:00:00', event: ahead });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await goToStage(page, 'The Day');
  await page.locator('[data-neu-screen-off-key]').click();
  const off = page.locator('[data-neu-plan-off]');
  await expect(off).toBeVisible();
  await expect(page.locator('[data-neu-plan-days]')).toHaveText('4');
  expect(await css(off.locator('.neu-off-clock'), 'fontSize')).toBe(TOK.type.clockOff + 'px');
  expect(await css(off.locator('.neu-off-what'), 'fontSize')).toBe(TOK.type.offHeroPlan + 'px');
  await expect(off.locator('.neu-off-what')).toHaveText(/\S{3}/);                 // the plan's own first open step, whatever it is
  await expect(off.locator('.neu-off-lead')).toHaveText('One thing first');
  const beads = off.locator('.neu-off-wk');
  expect(await beads.count()).toBeGreaterThanOrEqual(4);
  await expect(beads.last()).toContainText('the day');
  expect(await css(off.locator('.neu-off-bead.is-today'), 'width')).toBe(TOK.size.offBeadNow + 'px');
  await page.waitForTimeout(900);
  await page.screenshot({ path: SHOTS + 'BG4.png' });
  await off.click();
  await expect(off).toHaveCount(0);
});

test('on a phone none of it appears: no list on the screen, no Stand it up key, no Return hint', async ({ page }) => {
  await openDay(page, { name: 'P', width: 390, height: 844 }).catch(() => {});
  await expect(page.locator('[data-neu-stand-up]')).toBeHidden();
  await expect(page.locator('[data-neu-vp-day]')).toBeHidden();
  await expect(page.locator('[data-neu-vp-enter]')).toBeHidden();
  await expect(page.locator('[data-neu-live-day] .neu-dial-turn')).toBeVisible();   // the phone keeps its own Earlier / Later
});
