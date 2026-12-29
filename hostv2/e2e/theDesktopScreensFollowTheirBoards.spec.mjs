// ─── DESKTOP AND TABLET DEFECTS ON CALENDAR, HIRING, NEXT STEP, MONEY AND THE DAY (?neu=1; boards CL-D, BX-hiring-D, NV1-D / NV1-IL / NV1-IP, MN-*, TD5-*; owner 12/12/2026) ──
// Independent reviewers measured these on the built app. Each is a number here, not a look:
//   - a wide screen's plates keep the stage's padding (neuTokens space.stageX / stageY; on a landscape iPad stageXIL on every side), so no plate butts the top
//     or the right edge of the window, and the Calendar's "Keep it in your calendar" banner sits whole inside the window
//   - the Calendar is a screen (CL-D has no sheet handle and no Done key), the sidebar is the way out
//   - the Hiring page pane keeps 10px inside it (neuAudit R3)
// Every screen is saved to review-shots/desk-ch/. Made-up plan only (@example.com, 555 numbers).
import fs from 'node:fs';
import { test, expect, settled, dateIn, railColumns } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';
import { bootDay, LIVE } from './theDayParityFixture.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/desk-ch/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const D = { name: 'D', width: 1440, height: 900, padX: TOK.space.stageX, padY: TOK.space.stageY };
const IL = { name: 'IL', width: 1180, height: 820, padX: TOK.space.stageXIL, padY: TOK.space.stageXIL };
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height) }; });

/** A wide screen's plates keep the stage's padding: the top, the right and the bottom of the window. */
const keepsTheStage = (r, vp, what, { last = true, bottom = true, right = vp.padX } = {}) => {
  expect(r.top, what + ': the plate starts at the stage’s top padding').toBe(vp.padY);
  if (last) expect(vp.width - r.right, what + ': the last plate ends the stage’s right padding from the window').toBe(right);
  if (bottom) expect(vp.height - r.bottom, what + ': the plate ends the stage’s bottom padding from the window').toBe(vp.padY);
};

const openCalendar = async (page, vp) => {
  await bootDay(page, vp, { at: '2026-12-08T10:00:00', event: { ...LIVE, rosDone: {} } });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.getByRole('button', { name: 'Calendar', exact: true }).first().click();
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(800);
};

const NAMES = ['Todd', 'Jordan Ellis', 'Rae Whitfield', 'Kim Park', 'Marcus Lee', 'Tasha Reed'];
const HIRING = {
  id: 'e2e-ch', name: 'Todd’s Winter Cookout', type: 'Cookout', honoree: 'Todd', createdAt: '2026-10-01', date: dateIn(10), startTime: '14:00', startTimeSource: 'host',
  venue: 'Our place', venueKind: 'home', venueConfirmed: true, venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: 'Yes', email: 'g' + i + '@example.com' })),
  vendors: [
    { id: 'v1', name: 'Party Rentals', category: 'Party Rentals', status: 'Deposit Paid', cost: 440, depositAmt: 220, depositPaid: true, phone: '555-0101', email: 'rent@example.com' },
    { id: 'v2', name: 'Fired Up BBQ', category: 'Catering', status: 'Contracted', cost: 600, depositAmt: 150, phone: '555-0102' },
  ],
  timeline: [{ id: 't1', task: 'Run the grill', owner: 'Jordan Ellis' }], budget: [],
};
const openHiring = async (page, vp) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, HIRING);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /People you’re hiring/ }).first().click();
  await expect(page.locator('.gk-part[data-beside] > .tablet')).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(1200);
};

for (const vp of [D, IL]) {
  test('Calendar at ' + vp.name + ': a screen on the stage, not a sheet, and the banner whole inside the window', async ({ page }) => {
    await openCalendar(page, vp);
    keepsTheStage(await rect(page.locator('[data-neu-cal-month-plate]')), vp, 'the month', { last: false, bottom: false });
    const rail = await rect(page.locator('[data-neu-cal-rail-plate]'));
    expect(rail.top, 'the rail starts at the stage’s top padding').toBe(vp.padY);
    expect(vp.width - rail.right, 'the rail ends where the column frame ends, space.stageY from the window (owner 12/25/2026)').toBe(TOK.space.stageY);
    const sb = await rect(page.locator('.srail'));
    const month = await rect(page.locator('[data-neu-cal-month-plate]'));
    expect(month.top, 'the plates start where the sidebar starts').toBe(sb.top);
    const foot = await rect(page.locator('[data-neu-cal-foot]'));
    expect(vp.height - foot.bottom, 'the foot with the banner ends the stage’s bottom padding from the window').toBe(vp.padY);
    expect(Math.max(month.bottom, rail.bottom), 'the plates end above the foot, one plate gap clear').toBe(foot.top - TOK.space.plate);
    const sub = await rect(page.locator('.cal-sub'));
    expect(sub.top, 'the banner starts inside the window').toBeGreaterThanOrEqual(0);
    expect(sub.bottom, 'the banner ends inside the window, above the stage’s bottom padding').toBeLessThanOrEqual(vp.height - vp.padY);
    await expect(page.locator('.sheet-grabber'), 'CL-D has no sheet handle').toBeHidden();
    await expect(page.getByRole('button', { name: 'Done', exact: true }), 'CL-D has no Done key; the sidebar is the way out').toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: SHOTS + 'calendar-' + vp.name + '.png' });
  });

  test('Hiring at ' + vp.name + ': the two plates keep the stage’s padding and the page pane keeps its inside', async ({ page }) => {
    await openHiring(page, vp);
    // the reviewers' scope: the middle pane's column, whose plate (.tablet) held the page flush (R3 read 0px)
    expect.soft((await neuAudit(page, '.gk-part[data-beside]', { rhythm: TOK.space.gap })).filter((v) => /^R3/.test(v)), 'a plate keeps 10px inside: the page pane').toEqual([]);
    const list = await rect(page.locator('.gk-part[data-beside] > .tablet'));
    const card = await rect(page.locator('.sheet > .sheet-body').first());
    keepsTheStage(list, vp, 'the page', { last: false });
    keepsTheStage(card, vp, 'the card', { right: TOK.space.stageY });   // the column rule's right inset (owner 12/26/2026, "Keep new, update tests")
    const col = await railColumns(page, vp.width);   // and its widths (fixtures.mjs); rects here are rounded to whole px
    expect([list.left, list.width, card.width, card.right], 'the page, then the card, on the column frame').toEqual([col.left, col.first, col.second, col.right].map(Math.round));
    await page.screenshot({ path: SHOTS + 'hiring-' + vp.name + '.png' });
  });
}

// ─── NEXT STEP: ONE PLATE AT 1440 AND AT 1180 (NV1-D / NV1-IL) ──────────────────────────────────────────────────────────────────
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const STEP = { id: 'e2e-ch-next', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [],
  totalBudget: 700, dietaryNoted: true, allergiesNoted: true, foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle' } };
const ASK = { ...STEP, id: 'e2e-ch-ask', totalBudget: undefined, dietaryNoted: undefined, foodChoices: undefined };
const bootNext = async (page, vp, ev) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 15_000 });
  await page.waitForTimeout(800);
};
/** What the plate shows, as numbers: where the lit key is, what is in the plate, and what runs past the window's foot. */
const plateFacts = (page) => page.evaluate(() => {
  const plate = document.querySelector('.board[data-shell-view="next"] > .hero > .escreen'), app = document.querySelector('.app');
  const pr = plate.getBoundingClientRect(), ar = app.getBoundingClientRect();
  const key = plate.querySelector('.cta'), kr = key.getBoundingClientRect();
  const vis = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
  const options = [...plate.querySelectorAll('.decopt')].filter(vis).length;
  // a control of the plate cut in half by the column's foot is what the reviewers saw (the Calls to make bar ran over it); the page under the plate scrolls in its own column
  const clipped = [...document.querySelectorAll('.board[data-shell-view="next"] > .hero > .escreen button')].filter((el) => { if (!vis(el)) return false; const r = el.getBoundingClientRect(); return r.top < ar.bottom - 1 && r.bottom > ar.bottom + 1; }).map((el) => (el.textContent || '').trim().slice(0, 30));
  return { keyDx: Math.round(Math.abs(kr.left + kr.width / 2 - (pr.left + pr.width / 2))), keyRel: Math.round((kr.top - pr.top) / pr.height * 100), options, otherWays: /Other ways/.test(plate.innerText), plateBottomInside: pr.bottom <= ar.bottom, clipped, scrolls: document.documentElement.scrollHeight > innerHeight };
});
for (const [what, ev] of [['a decision', STEP], ['a question', ASK]]) {
  test('Next step answers ' + what + ' the same way at 1440 and 1180: the answers inline in the plate, the lit key centered, nothing past the foot', async ({ page }) => {
    const out = {};
    for (const vp of [D, IL]) {
      const pg = vp === D ? page : await page.context().newPage();
      await bootNext(pg, vp, ev);
      out[vp.name] = await plateFacts(pg);
      await pg.screenshot({ path: SHOTS + 'next-' + (ev === STEP ? 'decision' : 'ask') + '-' + vp.name + '.png' });
    }
    const said = JSON.stringify(out);
    expect(out.IL.options, 'the same answers are in the plate at 1180; ' + said).toBe(out.D.options);
    expect(out.IL.otherWays, 'no "Other ways" fold at 1180 unless 1440 has it; ' + said).toBe(out.D.otherWays);
    for (const k of ['D', 'IL']) {
      expect(out[k].keyDx, 'the lit key is centered in the plate at ' + k + '; ' + said).toBeLessThanOrEqual(2);
      expect(out[k].clipped, 'nothing of the screen runs off the bottom edge at ' + k + '; ' + said).toEqual([]);
      expect(out[k].scrolls, 'the page does not scroll at ' + k + '; ' + said).toBe(false);
    }
    expect(Math.abs(out.IL.keyRel - out.D.keyRel), 'the lit key sits at the same place in the plate (percent of its height) at both widths; ' + said).toBeLessThanOrEqual(8);
  });
}
