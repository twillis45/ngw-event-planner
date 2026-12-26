// ─── A PLAN WITH NO DAY HAS ONE LIT KEY: "Pick the day" (owner 12/22-23/2026, approved renders 12/23/2026) ───
// Owner: a plan with no date lights exactly one key on the Next-step hero. It is labeled "Pick the day" and opens the app's own day sheet
// (NeuDaySheet, the Date & time page's sheet); the hero's From / To inputs stay in the full editor, not on the hero. The label is read here from
// the ONE constant (src/lib/eventDates.js PICK_THE_DAY), never retyped. Dates are computed here from the pinned clock, never read from the page.
// Local e2e build only; made-up plans (@example.com); nothing is bought, sent or deleted.
import { test, expect } from './fixtures.mjs';
import { VP, open, snap, litKeys, saved, ensurePlan, created, COOKOUT, addDays, CREATED_CLOCK } from './zzHeroHonestyKit.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const { PICK_THE_DAY, DATES_OWED } = await loadRootLib('eventDates.js', { bundle: true });
const COOKOUT_TODAY = '2026-12-14';
const noDate = (ev) => ({ ...ev, date: undefined, endDate: undefined });
// the plans: a hand seed, a wedding and a trip typed the way a host types them (cached by the audit kit), and a cookout that named a month
const PLANS = {
  cookout: { ev: () => noDate(COOKOUT()), today: COOKOUT_TODAY },
  wedding: { ev: () => noDate(created('wedding')), today: CREATED_CLOCK, make: 'wedding' },
  couples: { ev: () => noDate(created('couples')), today: CREATED_CLOCK, make: 'couples' },
  'cookout, time owed': { ev: () => ({ ...noDate(COOKOUT()), startTime: '', startTimeSource: '' }), today: COOKOUT_TODAY },
  'a named month, days owed': { ev: () => ({ ...noDate(COOKOUT()), targetMonth: { year: 2027, month: 5, label: 'June 2027' }, datesToConfirm: true }), today: COOKOUT_TODAY },
  'a named month': { ev: () => ({ ...noDate(COOKOUT()), targetMonth: { year: 2027, month: 5, label: 'June 2027' } }), today: COOKOUT_TODAY },
};
const boot = async (browser, k, vp, theme = 'dark') => {
  const P = PLANS[k]; if (P.make) await ensurePlan(browser, P.make);
  return open(browser, { vp, ev: P.ev(), today: P.today, theme, skipCalm: true });
};
// the pixel height the app's own tap token resolves to, measured on the page
const tapMin = (page) => page.evaluate(() => { const p = document.createElement('div'); p.style.cssText = 'position:absolute;visibility:hidden;height:var(--tap-min)'; document.body.appendChild(p); const h = p.getBoundingClientRect().height; p.remove(); return h; });
const heroInputs = (page) => page.evaluate(() => [...document.querySelectorAll('.board[data-shell-view="next"] .escreen input, .board[data-shell-view="next"] .hero input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map((e) => (e.type || 'text') + ':' + (e.getAttribute('aria-label') || e.className)));
const sheet = (page) => page.locator('[data-dt-daysheet]');
// the key opens the Date & time page with its day sheet already up; Back returns to the hero
const backToHero = async (page) => { await page.locator('[data-part-back]').first().click(); await page.waitForTimeout(700); };
const pressKey = (page) => page.locator('.board[data-shell-view="next"] .cta', { hasText: PICK_THE_DAY }).first().click();
const openSheet = async (page) => { await pressKey(page); await expect(sheet(page)).toBeVisible(); };
const onDatePage = (page) => page.locator('[data-part-back]').first();

test('the day key label is one constant, exported by src/lib/eventDates.js', () => { expect(typeof PICK_THE_DAY, 'PICK_THE_DAY is exported').toBe('string'); expect(PICK_THE_DAY.length).toBeGreaterThan(0); });

for (const k of Object.keys(PLANS)) for (const vp of [VP.P, VP.D]) {
  // (1) and (5): exactly one lit key, named by the constant, a real tap target, and no date inputs on the hero
  test(`no day, ${k} ${vp.name}: one lit key (the day key), at least the tap token, no date inputs on the hero`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page, errors } = await boot(browser, k, vp);
    try {
      const nx = (await snap(page)).next;
      expect(nx, 'the Next step screen is up').toBeTruthy();
      expect(nx.ask, 'the headline stays the honest floor').toBe('Add the day.');
      const keys = litKeys(nx);
      expect(keys.map((x) => x.t), 'exactly one lit key, and it is the constant').toEqual([PICK_THE_DAY]);
      expect(keys[0].cls.split('.')[0], 'it is a cta, the hero key class').toBe('cta');
      const min = await tapMin(page);
      expect(keys[0].r.w, 'wide enough to tap').toBeGreaterThanOrEqual(min);
      expect(keys[0].r.h, 'tall enough to tap (the tap token)').toBeGreaterThanOrEqual(min);
      expect(await heroInputs(page), 'no input of any kind on the hero').toEqual([]);
      // the key sits in an .actions-row like every other hero key: the row's own gap above it, and the slot does not clip its shadow
      const lay = await page.evaluate(() => { const c = [...document.querySelectorAll('.board[data-shell-view="next"] .editor-slot .cta')][0]; if (!c) return null; const row = c.parentElement; const slot = c.closest('.editor-slot'); const px = (v) => parseFloat(v) || 0; return { rowIsActions: row.classList.contains('actions-row'), mt: px(getComputedStyle(row).marginTop), gap: Math.round(row.getBoundingClientRect().top - (slot.previousElementSibling ? slot.previousElementSibling.getBoundingClientRect().bottom : slot.parentElement.getBoundingClientRect().top)), oy: getComputedStyle(slot).overflowY }; });
      expect(lay, 'the key is in the answer slot').not.toBeNull();
      expect(lay.rowIsActions, 'the key is wrapped in the hero actions row').toBe(true);
      expect(lay.mt, 'the row brings its own gap above the key').toBeGreaterThan(0);
      expect(lay.gap, 'the gap above the key is the row margin').toBe(lay.mt);
      expect(lay.oy, 'the slot does not clip the key shadow').toBe('visible');
      expect(nx.heroText, 'the From / To line is gone from the hero').not.toMatch(/Set .From. to the first day/);
      expect(errors, 'no uncaught page errors').toEqual([]);
    } finally { await ctx.close(); }
  });
}

// (2) tap, pick, commit saves the date and the ask advances; cancel writes nothing
// after a save the page STAYS (the time is asked next), it does not drop you back on the hero
test('no day: after a save the Date page stays and asks the time', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, 'cookout, time owed', VP.P);
  try {
    await openSheet(page);
    await page.locator(`[data-dt-day="${addDays(COOKOUT_TODAY, 4)}"]`).click();
    await page.locator('[data-dt-commit]').click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.locator('[data-dt-ask]'), 'the page asks the next thing, here').toBeVisible();
    await expect(page.locator('[data-dt-row="change-day"]'), 'and the day is set on this page').toBeVisible();
  } finally { await ctx.close(); }
});
test('no day: tap opens the day sheet, picking and committing saves the day and the ask moves on', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, 'cookout', VP.P);
  try {
    const day = addDays(COOKOUT_TODAY, 4);
    await openSheet(page);
    await page.locator(`[data-dt-day="${day}"]`).click();
    await page.locator('[data-dt-commit]').click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(onDatePage(page), 'after a save the page stays (it asks the time next)').toBeVisible();
    await expect.poll(async () => (await saved(page)).date, 'the plan holds the day it was given').toBe(day);
    expect((await saved(page)).endDate || '', 'one day: no last day').toBe('');
    await backToHero(page);
    const nx = (await snap(page)).next;
    expect(nx.ask, 'the ask is no longer the date').not.toBe('Add the day.');
    expect(litKeys(nx).map((x) => x.t), 'and the day key is gone').not.toContain(PICK_THE_DAY);
  } finally { await ctx.close(); }
});
test('no day: cancelling the sheet writes nothing and the key stays', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, 'cookout', VP.P);
  try {
    await openSheet(page);
    await page.locator(`[data-dt-day="${addDays(COOKOUT_TODAY, 4)}"]`).click();
    await page.locator('.sheethead .link', { hasText: 'Cancel' }).click();
    await expect(sheet(page)).toHaveCount(0);
    await page.waitForTimeout(700);
    await expect(onDatePage(page), 'cancel returns to the hero in one tap, not to the Date page').toHaveCount(0);
    const ev = await saved(page);
    expect(ev.date || '', 'no date written').toBe('');
    expect(ev.endDate || '', 'no last day written').toBe('');
    const nx = (await snap(page)).next;
    expect(nx.ask).toBe('Add the day.');
    expect(litKeys(nx).map((x) => x.t)).toEqual([PICK_THE_DAY]);
  } finally { await ctx.close(); }
});
// (3) a two-day range saves both days
test('no day: a two-day range saves both days', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, 'cookout', VP.D);
  try {
    const from = addDays(COOKOUT_TODAY, 4), to = addDays(COOKOUT_TODAY, 5);
    await openSheet(page);
    await page.locator(`[data-dt-day="${from}"]`).click();
    await page.locator('[data-dt-field="to"]').click();
    await page.locator(`[data-dt-day="${to}"]`).click();
    await page.locator('[data-dt-commit]').click();
    await expect.poll(async () => { const e = await saved(page); return [e.date, e.endDate]; }, 'both days are saved').toEqual([from, to]);
  } finally { await ctx.close(); }
});

// the renders the owner reviews: the no-date hero and its open day sheet, 390x844 and 1440x900, dark and light (skipped unless NDH_SHOTS names a folder; NDH_NOSHEET skips the sheet, for a build that has no key yet)
for (const k of ['wedding', 'cookout', 'a named month']) for (const vp of [VP.P, VP.D]) for (const theme of ['dark', 'light']) {
  test(`renders: ${k} ${vp.name} ${theme}`, async ({ browser }) => {
    test.skip(!process.env.NDH_SHOTS, 'only when NDH_SHOTS is set');
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, k, vp, theme);
    try {
      const tag = `${process.env.NDH_SHOTS}/${k.replace(/\W+/g, '-')}-${vp.w}x${vp.h}-${theme}`;
      await page.screenshot({ path: `${tag}-hero.png` });
      if (k === 'a named month') { await pressKey(page); await page.waitForTimeout(500); await page.screenshot({ path: `${tag}-page.png` }); await page.locator('[data-dt-more]').click(); await page.waitForTimeout(500); await page.screenshot({ path: `${tag}-sheet.png` }); } else if (!process.env.NDH_NOSHEET && await page.locator('.board[data-shell-view="next"] .cta', { hasText: PICK_THE_DAY }).count()) { await openSheet(page); await page.waitForTimeout(500); await page.screenshot({ path: `${tag}-sheet.png` }); }
    } finally { await ctx.close(); }
  });
}

// the sheet does not come back: hero key, save a day, Calendar, the invite step, Back, Done. The route goes through a page that REPLACES the Date page,
// so the Date page remounts on the way back; without the day flag stripped from `from` (HostShellV2, `here`) it raises the day sheet again. (Repro by the Opus review, round 2.)
test('no day: the day sheet is not raised again when you come back to the Date page', async ({ browser }) => {
  test.setTimeout(120_000);
  const P = PLANS['cookout, time owed'];
  const { ctx, page } = await open(browser, { vp: VP.P, ev: { ...P.ev(), type: 'Backyard BBQ', timeline: [{ id: 't_invite', task: 'Send the invite', label: 'Send the invite', title: 'Send the invite', leadDays: 2, when: 'T-2d', done: false }] }, today: P.today, theme: 'dark', skipCalm: true });
  try {
    await openSheet(page);
    await page.locator(`[data-dt-day="${addDays(COOKOUT_TODAY, 4)}"]`).click();
    await page.locator('[data-dt-commit]').click();
    await expect(sheet(page)).toHaveCount(0);
    await page.locator('[data-dt-row="calendar"]').first().click();
    await page.waitForTimeout(700);
    await page.getByText(/^Agenda$|^List$/).first().click({ timeout: 1500 }).catch(() => {});
    await page.locator('.cal-open', { hasText: 'Send the invite' }).first().click({ timeout: 8000 });
    await page.waitForTimeout(400);
    await page.locator('[data-cal-step-target]').click({ timeout: 8000 });
    await page.waitForTimeout(900);
    await expect(page.locator('[data-guests-kit]'), 'the route reached the invite page, which replaces the Date page').toHaveCount(1);
    await page.getByRole('button', { name: /^Back/ }).first().click();
    await page.waitForTimeout(900);
    await page.evaluate(() => { window.__sheetRaised = 0; new MutationObserver(() => { if (document.querySelector('[data-dt-daysheet]')) window.__sheetRaised++; }).observe(document, { subtree: true, childList: true }); });
    await page.getByRole('button', { name: 'Done', exact: true }).first().click();
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => window.__sheetRaised), 'the day sheet was never raised on the way back').toBe(0);
    await expect(page.locator('[data-dt-row="change-day"]'), 'back on the Date page, not the hero').toHaveCount(1);
    await expect(sheet(page), 'and its day sheet is down').toHaveCount(0);
  } finally { await ctx.close(); }
});
// a sheet opened from the Date page itself cancels to the page, not to the hero
test('no day: a sheet opened from the Date page cancels back to the page', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, 'cookout, time owed', VP.P);
  try {
    await openSheet(page);
    await page.locator(`[data-dt-day="${addDays(COOKOUT_TODAY, 4)}"]`).click();
    await page.locator('[data-dt-commit]').click();
    await page.locator('[data-dt-row="change-day"]').first().click();
    await expect(sheet(page)).toBeVisible();
    await page.locator('.sheethead .link', { hasText: 'Cancel' }).click();
    await page.waitForTimeout(700);
    await expect(sheet(page)).toHaveCount(0);
    await expect(onDatePage(page), 'still on the Date page').toBeVisible();
  } finally { await ctx.close(); }
});
// a named month: the key opens the Date page WITHOUT the sheet (its Saturday tiles stay in reach); "Another day" opens on the named month
test('a named month: the key opens the page with Saturday tiles, and "Another day" opens the sheet on that month', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, 'a named month', VP.P);
  try {
    await pressKey(page);
    await expect(page.locator('[data-dt-tiles]'), 'the Saturdays are offered').toBeVisible();
    await expect(sheet(page), 'and no sheet is up').toHaveCount(0);
    await page.locator('[data-dt-more]').click();
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page), 'the sheet opens on the month the host named').toContainText('June 2027');
  } finally { await ctx.close(); }
});
// a named month with the days owed: the sheet opens (a tile would save one day and clear "which days?"), on the named month, and says what is owed
test('a named month with the days owed: the key opens the sheet on that month and the sheet says which dates are owed', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, 'a named month, days owed', VP.P);
  try {
    await openSheet(page);
    await expect(sheet(page)).toContainText('June 2027');
    await expect(page.locator('[data-dt-owed]'), 'the owed line sits in the sheet before any day is picked').toHaveText(DATES_OWED);
  } finally { await ctx.close(); }
});

// the day sheet is the hero's ONLY date entry, so on a phone turned sideways (the side shell is up) the sidebar must not cover any of it: no title, First day, Sunday column or day key sits under the sidebar
for (const vp of [VP.PL, { name: '667x375 touch', w: 667, h: 375, touch: true, mobile: true }, VP.D]) {
  test(`no day, ${vp.name}: the sidebar covers nothing of the day sheet`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, 'cookout', vp);
    try {
      await openSheet(page);
      await page.waitForTimeout(600);
      const m = await page.evaluate(() => {
        const rail = document.querySelector('.srail'); const rr = rail ? rail.getBoundingClientRect() : null;
        const vw = window.innerWidth, vh = window.innerHeight;
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const ctl = [...document.querySelectorAll('.sheethead h2, .sheethead .link, [data-dt-daysheet] [data-dt-field], [data-dt-daysheet] [data-dt-day], [data-dt-commit]')].filter(vis);
        const under = ctl.filter((e) => { const r = e.getBoundingClientRect(); return rr && rr.width > 0 && r.left < rr.right && r.right > rr.left && r.top < rr.bottom && r.bottom > rr.top; }).map((e) => (e.getAttribute('data-dt-day') || e.getAttribute('data-dt-field') || e.textContent).slice(0, 14));
        const offLeft = ctl.filter((e) => e.getBoundingClientRect().left < 0).length;
        const covered = ctl.filter((e) => { const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || Math.round(x) >= vw || y < 0 || Math.round(y) >= vh) return false; const h = document.elementFromPoint(x, y); return !(h && (e === h || e.contains(h) || h.contains(e) && !h.closest('.srail'))); }).map((e) => { const r = e.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const hr = h ? h.getBoundingClientRect() : null;
          // name the control AND what answered at its centre, so a failure says who covers it
          return (e.getAttribute('data-dt-day') || e.getAttribute('data-dt-field') || e.textContent).slice(0, 14) + ' at y=' + Math.round(r.top + r.height / 2) + ' hit ' + (h ? h.tagName.toLowerCase() + '.' + String(h.className).slice(0, 40) + ' "' + (h.textContent || '').trim().slice(0, 20) + '" [' + [hr.left, hr.top, hr.width, hr.height].map(Math.round).join(',') + ']' : 'nothing'); });
        return { rail: !!rr && rr.width > 0, railRight: rr ? Math.round(rr.right) : 0, n: ctl.length, under, offLeft, covered };
      });
      expect(m.n, 'the sheet has controls').toBeGreaterThan(10);
      expect(m.under, `controls under the sidebar (it ends at x=${m.railRight})`).toEqual([]);
      expect(m.covered, 'controls whose centre hits something else').toEqual([]);
      expect(m.offLeft, 'controls off the left edge').toBe(0);
    } finally { await ctx.close(); }
  });
}
