// ─── A PLAN WITH NO DAY HAS ONE LIT KEY: "Pick the day" (owner 12/22-23/2026, approved renders 12/23/2026) ───
// Owner: a plan with no date lights exactly one key on the Next-step hero. It is labeled "Pick the day" and opens the app's own day sheet
// (NeuDaySheet, the Date & time page's sheet); the hero's From / To inputs stay in the full editor, not on the hero. The label is read here from
// the ONE constant (src/lib/eventDates.js PICK_THE_DAY), never retyped. Dates are computed here from the pinned clock, never read from the page.
// Local e2e build only; made-up plans (@example.com); nothing is bought, sent or deleted.
import { test, expect } from './fixtures.mjs';
import { VP, open, snap, litKeys, saved, ensurePlan, created, COOKOUT, addDays, CREATED_CLOCK } from './zzHeroHonestyKit.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const { PICK_THE_DAY } = await loadRootLib('eventDates.js', { bundle: true });
const COOKOUT_TODAY = '2026-12-14';
const noDate = (ev) => ({ ...ev, date: undefined, endDate: undefined });
// the plans: a hand seed, a wedding and a trip typed the way a host types them (cached by the audit kit), and a cookout that named a month
const PLANS = {
  cookout: { ev: () => noDate(COOKOUT()), today: COOKOUT_TODAY },
  wedding: { ev: () => noDate(created('wedding')), today: CREATED_CLOCK, make: 'wedding' },
  couples: { ev: () => noDate(created('couples')), today: CREATED_CLOCK, make: 'couples' },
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
const openSheet = async (page) => { await page.locator('.board[data-shell-view="next"] .cta', { hasText: PICK_THE_DAY }).first().click(); await expect(sheet(page)).toBeVisible(); };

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
      expect(nx.heroText, 'the From / To line is gone from the hero').not.toMatch(/Set .From. to the first day/);
      expect(errors, 'no uncaught page errors').toEqual([]);
    } finally { await ctx.close(); }
  });
}

// (2) tap, pick, commit saves the date and the ask advances; cancel writes nothing
test('no day: tap opens the day sheet, picking and committing saves the day and the ask moves on', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, 'cookout', VP.P);
  try {
    const day = addDays(COOKOUT_TODAY, 4);
    await openSheet(page);
    await page.locator(`[data-dt-day="${day}"]`).click();
    await page.locator('[data-dt-commit]').click();
    await expect(sheet(page)).toHaveCount(0);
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
    await backToHero(page);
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
for (const k of ['wedding', 'cookout']) for (const vp of [VP.P, VP.D]) for (const theme of ['dark', 'light']) {
  test(`renders: ${k} ${vp.name} ${theme}`, async ({ browser }) => {
    test.skip(!process.env.NDH_SHOTS, 'only when NDH_SHOTS is set');
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, k, vp, theme);
    try {
      const tag = `${process.env.NDH_SHOTS}/${k}-${vp.w}x${vp.h}-${theme}`;
      await page.screenshot({ path: `${tag}-hero.png` });
      if (!process.env.NDH_NOSHEET && await page.locator('.board[data-shell-view="next"] .cta', { hasText: PICK_THE_DAY }).count()) { await openSheet(page); await page.waitForTimeout(500); await page.screenshot({ path: `${tag}-sheet.png` }); }
    } finally { await ctx.close(); }
  });
}
