// ─── GUESTS: NEXT-THROUGH (owner, 12/15/2026: "guests lists should be swipe or click through to next") ───
// One opened guest moves to the next or previous guest without going back to the list: the shared keys (SiblingNav), arrow keys and a swipe,
// in the list's own order and filter, first and last disabled, a removed guest handing over to a neighbor. Made-up plan; nothing is sent.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';
import { walkWithKeys, keysAreSizedAndNamed, arrowKeys, touchRules, pos, nextKey } from './_nextThrough.mjs';

const NAMES = ['Ana Cole', 'Ben Ruiz', 'Eve Dunn', 'Ida Moss', 'Lee Fox', 'Max Hart'];
const PLAN = { id: 'g-next', name: 'Sunday Brunch', type: 'Brunch', date: dateIn(30), guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), invitesSentAt: new Date().toISOString(), vendors: [], budget: [], timeline: [],
  guests: NAMES.map((n, i) => ({ id: 'g' + i, name: n, email: 'g' + i + '@example.com', rsvp: '' })) };

const boot = async (browser, vp) => {
  const { ctx, page } = await newPage(browser, vp);
  await page.clock.setFixedTime(new Date('2026-12-14T10:00:00'));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&neu=1&noanalytics=1'); await settled(page);
  await openSectionByName(page, /Guests/, { settle: 700 });
  return { ctx, page };
};
// open a guest from the list (all groups may be folded: unfold the "No reply" group)
const openGuest = async (page, id) => {
  const row = page.locator('[data-guests-kit] [data-guest="' + id + '"], [data-guests-kit] [data-tok="' + id + '"]').first();
  if (!(await row.count())) for (const b of await page.locator('[data-guests-kit] button[aria-expanded="false"]').all()) await b.click().catch(() => {});
  await row.click();
};
const title = (page) => async () => (await page.locator('[role="dialog"][aria-label]:not([data-guests-kit]) .sheethead h2, [data-sib-stage] .dhead').first().innerText()).trim();

test('390 touch: the opened guest steps through the list: keys, arrows, swipe, ends', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, { w: 390, h: 844, touch: true, mobile: true });
  try {
    await openGuest(page, 'g1');
    const t = title(page);
    await expect(pos(page)).toHaveText('2 of 6');
    await keysAreSizedAndNamed(page, 'guest', 6, 1);
    await arrowKeys(page, { titleOf: t, names: NAMES, from: 1 });
    await touchRules(page, { stage: page.locator('[data-sib-stage]').first(), titleOf: t, names: NAMES, from: 1 });
  } finally { await ctx.close(); }
});

test('390 touch: Previous is disabled on the first guest and Next on the last; the order is the list’s', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, { w: 390, h: 844, touch: true, mobile: true });
  try {
    await openGuest(page, 'g0');
    await expect(page.locator('[data-sib-prev]').first()).toBeDisabled();
    await walkWithKeys(page, { titleOf: title(page), names: NAMES, from: 0 });
    await openGuest(page, 'g5').catch(() => {});
  } finally { await ctx.close(); }
});
