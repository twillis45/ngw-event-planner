// ─── THE HELPERS PAGE MAKES SENSE TO HOST (owner 12/16/2026 02:53: "does this make sense to host?"; 02:56: one person can carry many items) ───
// Space & seats, measured in a real browser at 1440, 820 and 390, dark and light, on made-up plans:
//   ONE   one person carrying seven items (the owner's screenshot)       MANY  three people, one item each, none confirmed
//   MIXED two people, one with two items confirmed, one not              SPLIT one person whose two items stand differently
//   ALLOK everyone confirmed and what to bring covered
// Asserted: the headline never says "covered" while a helper is open; each person is drawn once per surface (the strip and the list);
// every number has a unit; sibling rows never all end in the same status word (it is said once, at the list); the confirm key
// names who and how many and confirming writes every item; exactly one lit key; every control is 44px.
// RED-PROOF: against the build before this change, the headline, once-per-person, unit and key cases fail on ONE.
// UPDATED 12/28/2026 (owner approved: the Helpers screen). The headline is the counts block (Not confirmed N), the groups say the shared word once,
// the one lit key is "Message the N not confirmed", and confirming every item is the switch on the person. 
// Removed: the one-key "7 items" confirm from the page; HELPERS.md problem 5, the person's switch confirms all 7 (owner approved 12/29 EST).
// Removed: the words "1 helper, 7 items" in one line; obsolete per HELPERS-proposed.png (owner approved 12/29 EST).
import fs from 'node:fs';
import { test, expect, openSectionByName } from './fixtures.mjs';
import { bootSpace, stored, PLAN } from './spaceSheetFixture.mjs';

const SHOTS = new URL('../review-shots/helpers-page/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
// rainPlan is set so the engine has no more urgent pick on this part: below 1100px the page's one lit key is the engine's next step
// ("Add a rain backup" outranks confirming helpers), and these cases measure the helper key. 1440 keeps its helper key in the helpers pane either way.
const COVERED = { rainPlan: 'Indoors', capacityHave: { canopies: 1, 'folding chairs': 11, 'folding tables': 1, 'large coolers': 2, 'large speaker': 1, 'extra grill': 1 } };
const tk = (id, owner, extra = {}) => ({ id, task: 'Dish ' + id, owner, week: 'This month', ...extra });
const plan = (timeline, helperConfirmed = {}) => PLAN({ id: 'e2e-helpers', name: 'Winter Cookout', type: 'Cookout', date: '2026-12-26', honoree: 'Todd', guestMode: 'count', guestEstimate: 12, timeline, helperConfirmed, ...COVERED });
const L7 = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const SEEDS = {
  ONE: plan(L7.map((k) => tk(k, 'Vida Hanyes'))),
  MANY: plan([tk('a', 'Jordan Ellis'), tk('b', 'Rae Whitfield'), tk('c', 'Kim Park')]),
  MIXED: plan([tk('a', 'Jordan Ellis'), tk('b', 'Jordan Ellis'), tk('c', 'Rae Whitfield')], { a: true, b: true }),
  SPLIT: plan([tk('a', 'Kim Park'), tk('b', 'Kim Park'), tk('c', 'Jordan Ellis')], { a: true, c: true }),
  ALLOK: plan(L7.map((k) => tk(k, 'Vida Hanyes')), Object.fromEntries(L7.map((k) => [k, true]))),
};
const PEOPLE = { ONE: 1, MANY: 3, MIXED: 2, SPLIT: 2, ALLOK: 1 };
const VPS = [{ name: '1440', width: 1440, height: 900 }, { name: '820', width: 820, height: 1180 }, { name: '390', width: 390, height: 844 }];

const open = async (page, vp, seed, theme) => {
  await bootSpace(page, { vp, theme, plan: SEEDS[seed] });
  await openSectionByName(page, 'Helpers');
  await page.locator('[data-view="helpers"]').waitFor();
  await page.waitForTimeout(1200);
};
// everything measured, read in one pass from the page the host sees
const read = (page) => page.evaluate(() => {
  const root = document.querySelector('[data-view="helpers"]');
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
  const column = root.querySelector('[data-hp-pane="list"]') || root.querySelector('[data-part="helpers"]') || root;
  const counts = root.querySelector('[data-hp-counts]');
  // the counts block draws each number beside its label; every other bare number would be a number with no unit
  const bare = [...column.querySelectorAll('*')].filter((el) => vis(el) && !(counts && counts.contains(el)) && /^\d+$/.test(own(el)) && !el.children.length).map((el) => own(el));
  const lit = [...document.querySelectorAll('[data-hp-message], [data-hp-first]')].filter(vis).map((b) => b.textContent.trim());
  const small = [...root.querySelectorAll('button, a[href]')].filter((el) => vis(el) && !el.closest('[data-sib-live]')).map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((k) => k.h < 44);
  const rows = [...root.querySelectorAll('[data-hp-person]')];
  const list = rows.map((r) => r.querySelector('.nm').childNodes[0].textContent.trim());
  const words = rows.map((r) => (r.querySelector('.val') || {}).textContent).filter(Boolean).map((t) => t.trim());
  const groups = Object.fromEntries([...root.querySelectorAll('[data-hp-list]')].map((g) => [g.getAttribute('data-hp-list'), [...g.querySelectorAll('[data-hp-person] .nm')].map((n) => n.childNodes[0].textContent.trim())]));
  const stat = (k) => ((root.querySelector('[data-hp-stat="' + k + '"] b') || {}).textContent || '').trim();
  // a status word that breaks inside itself ("confir / med") is a squeezed column: every row value must stay on one line
  const valWrapped = [...root.querySelectorAll('.val')].filter(vis).filter((el) => el.getBoundingClientRect().height > parseFloat(getComputedStyle(el).fontSize) * 1.8).map((el) => el.textContent.trim());
  return { valWrapped, waiting: stat('waiting'), head: ((counts || {}).innerText || '').trim(), bare, lit, small, list, words, groups, text: root.innerText };
});
// a phone opens the person; a wide screen already shows the first one
const openPerson = async (page, name) => {
  await page.locator('[data-hp-person]').filter({ hasText: name }).click();
  await expect(page.locator('[data-hp-detail]')).toBeVisible();
};

for (const vp of VPS) {
  for (const theme of ['dark', 'light']) {
    test(`ONE person with seven items, ${vp.name} ${theme}: one helper, one headline that is true, one key that says who`, async ({ page }) => {
      await open(page, vp, 'ONE', theme);
      const r = await read(page);
      await page.screenshot({ path: SHOTS + 'one-' + vp.name + '-' + theme + '.png' });
      expect(r.head, 'headline never says covered over an open helper').not.toMatch(/covered/i);
      expect(r.waiting).toBe('1');
      expect(r.list, 'the person is drawn once').toEqual(['Vida Hanyes']);
      expect(r.groups).toEqual({ waiting: ['Vida Hanyes'] });
      expect(r.bare, 'every number has a unit').toEqual([]);
      expect(r.valWrapped, 'the status word stays on one line').toEqual([]);
      expect(r.words, 'the status is said once, by the group').toEqual([]);
      expect(r.text).toMatch(/Not confirmed/);
      expect(r.lit, 'exactly one lit key, and it says how many').toEqual(['Message the 1 not confirmed']);
      expect(r.small, 'every control is 44px').toEqual([]);
      await openPerson(page, 'Vida Hanyes');
      await expect(page.locator('[data-hp-job]'), 'their seven items').toHaveCount(7);
    });
  }
}
for (const vp of [VPS[0], VPS[2]]) {
  test(`MANY people, ${vp.name}: the shared status is said once; the key is a count`, async ({ page }) => {
    await open(page, vp, 'MANY', 'dark');
    const r = await read(page);
    await page.screenshot({ path: SHOTS + 'many-' + vp.name + '-dark.png' });
    expect(r.list).toEqual(['Jordan Ellis', 'Rae Whitfield', 'Kim Park']);
    expect(r.words, 'no two sibling rows end in the same word').toEqual([]);
    expect(r.text).toMatch(/Not confirmed/);                       // said once, for the list
    expect(r.waiting).toBe('3');
    expect(r.lit).toEqual(['Message the 3 not confirmed']);
    expect(r.bare).toEqual([]);
  });
  test(`MIXED and SPLIT, ${vp.name}: only the exception speaks; a split person names each item`, async ({ page }) => {
    await open(page, vp, 'MIXED', 'dark');
    const r = await read(page);
    expect(r.groups).toEqual({ waiting: ['Rae Whitfield'], confirmed: ['Jordan Ellis'] });
    expect(r.words, 'the groups say it').toEqual([]);
    expect(r.lit).toEqual(['Message the 1 not confirmed']);
    expect(r.waiting).toBe('1');
  });
}
test('SPLIT, 1440: a person whose items differ says each item’s word', async ({ page }) => {
  await open(page, VPS[0], 'SPLIT', 'dark');
  const r = await read(page);
  expect(r.groups).toEqual({ waiting: ['Kim Park'], confirmed: ['Jordan Ellis'] });
  expect(r.words, 'Kim says how many are left').toEqual(['1 of 2 left']);
  await openPerson(page, 'Kim Park');
  await expect(page.locator('[data-hp-job]').filter({ hasText: 'Dish a' }).locator('.val')).toHaveText('Confirmed');
  await expect(page.locator('[data-hp-job]').filter({ hasText: 'Dish b' }).locator('.val')).toHaveText('Not confirmed');
  expect(r.lit).toEqual(['Message the 1 not confirmed']);
});
for (const vp of [VPS[0], VPS[2]]) {
  test(`one switch confirms every item, ${vp.name}; then the headline is true`, async ({ page }) => {
    await open(page, vp, 'ONE', 'dark');
    await openPerson(page, 'Vida Hanyes');
    await page.locator('[data-hp-set="yes"]').click();
    await expect.poll(async () => Object.keys((await stored(page)).helperConfirmed || {}).length).toBe(7);
    // Confirming the last one finishes Helpers, so she moves on (owner 12/5/2026: a finished section goes to the next); back to Helpers for the checks.
    await expect(page.getByText('Helpers is done.').first()).toBeVisible();
    await openSectionByName(page, 'Helpers');
    await page.waitForTimeout(700);
    const r = await read(page);
    expect(r.waiting).toBe('0');
    expect(r.groups).toEqual({ confirmed: ['Vida Hanyes'] });
    expect(r.lit).toEqual([]);
  });
  test(`ALLOK, ${vp.name}: nobody waiting when everyone is confirmed`, async ({ page }) => {
    await open(page, vp, 'ALLOK', 'dark');
    const r = await read(page);
    expect(r.waiting).toBe('0');
    expect(r.lit).toEqual([]);
  });
}
