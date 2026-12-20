// ─── THE HELPERS PAGE MAKES SENSE TO HOST (owner 12/16/2026 02:53: "does this make sense to host?"; 02:56: one person can carry many items) ───
// Space, seats & helpers, measured in a real browser at 1440, 820 and 390, dark and light, on made-up plans:
//   ONE   one person carrying seven items (the owner's screenshot)       MANY  three people, one item each, none confirmed
//   MIXED two people, one with two items confirmed, one not              SPLIT one person whose two items stand differently
//   ALLOK everyone confirmed and what to bring covered
// Asserted: the headline never says "covered" while a helper is open; each person is drawn once per surface (the strip and the list);
// every number has a unit; sibling rows never all end in the same status word (it is said once, at the list); the confirm key
// names who and how many and confirming writes every item; exactly one lit key; every control is 44px.
// RED-PROOF: against the build before this change, the headline, once-per-person, unit and key cases fail on ONE.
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
  await openSectionByName(page, 'Space, seats');
  await page.waitForTimeout(1200);
};
// everything measured, read in one pass from the page the host sees
const read = (page) => page.evaluate(() => {
  const wide = !!document.querySelector('[data-neu-bx="space"]');
  const root = document.querySelector(wide ? '[data-neu-bx="space"]' : '[data-part="space"]');
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
  const bare = [...root.querySelectorAll('*')].filter((el) => vis(el) && /^\d+$/.test(own(el)) && !el.children.length).map((el) => own(el));
  // below 1100px the page's one lit key is the DOCKED action (aDockedPartHasOneAction...), a sibling of the page body, so it is read from the document
  const lit = [...(wide ? root : document).querySelectorAll(wide ? '.neu-af-cta' : '[data-parts-kit="space"] [data-part-action]')].filter(vis);
  const small = [...root.querySelectorAll('button, a[href]')].filter(vis).map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((k) => k.h < 44);
  const head = wide ? (root.querySelector('.neu-bx-fig') || {}).textContent : (root.querySelector('[data-part-hero]') || {}).innerText;
  let strip = [], list = [], words = [], listLine = '';
  if (wide) {
    strip = [...root.querySelectorAll('[data-bx-faces] .neu-bx-facebtn:not([data-bx-add])')].map((b) => b.querySelector('.neu-bx-facel').textContent.trim());
    list = [...root.querySelectorAll('[data-bx-person]')].map((p) => p.querySelector('.neu-bx-rowt > span').textContent.trim());
    words = [...root.querySelectorAll('[data-bx-person] .neu-bx-state')].map((e) => e.textContent.trim());
    // the strip's own label says people and items together; the pane's line under its figure says items (the figure above it says people)
    listLine = [...root.querySelectorAll('.neu-af-label')].map((l) => l.textContent).find((x) => /helping/.test(x)) || '';
  } else {
    const rows = [...root.querySelectorAll('[data-part-rows="helpers"] [data-row^="helper-"]')];
    list = rows.map((r) => r.querySelector('.nm').childNodes[0].textContent.trim()); strip = list;
    words = rows.map((r) => (r.querySelector('.val') || {}).textContent).filter(Boolean).map((t) => t.trim());
    listLine = [...root.querySelectorAll('h2.psh')].map((h) => h.textContent).find((t) => /helping/.test(t)) || '';
  }
  // a status word that breaks inside itself ("confir / med") is a squeezed column: every row value must stay on one line
  const valWrapped = [...root.querySelectorAll(wide ? '.neu-bx-state' : '[data-part-rows="helpers"] .val')].filter(vis).filter((el) => el.getBoundingClientRect().height > parseFloat(getComputedStyle(el).fontSize) * 1.8).map((el) => el.textContent.trim());
  const key = lit.map((b) => b.textContent.trim());
  return { wide, valWrapped, head: (head || '').trim(), bare, lit: key, small, strip, list, words, listLine, text: root.innerText };
});

for (const vp of VPS) {
  for (const theme of ['dark', 'light']) {
    test(`ONE person with seven items, ${vp.name} ${theme}: one helper, one headline that is true, one key that says who`, async ({ page }) => {
      await open(page, vp, 'ONE', theme);
      const r = await read(page);
      await page.screenshot({ path: SHOTS + 'one-' + vp.name + '-' + theme + '.png' });
      expect(r.head, 'headline never says covered over an open helper').not.toMatch(/covered/i);
      expect(r.head).toMatch(/1 helper to confirm/);
      expect(r.list, 'the person is drawn once in the list').toEqual(['Vida Hanyes']);
      expect(r.strip, 'and once in the strip').toEqual(['Vida Hanyes']);
      expect(r.bare, 'every number has a unit').toEqual([]);
      expect(r.valWrapped, 'the status word stays on one line').toEqual([]);
      expect(r.listLine).toMatch(/1 helper, 7 items/);
      expect(r.words, 'one status word, for the one person').toEqual(['Not confirmed']);
      expect(r.lit, 'exactly one lit key, and it says who and how many').toHaveLength(1);
      expect(r.lit[0]).toMatch(/Confirm Vida Hanyes.s 7 items/);
      expect(r.small, 'every control is 44px').toEqual([]);
    });
  }
}
for (const vp of [VPS[0], VPS[2]]) {
  test(`MANY people, ${vp.name}: the shared status is said once; the key is a count`, async ({ page }) => {
    await open(page, vp, 'MANY', 'dark');
    const r = await read(page);
    await page.screenshot({ path: SHOTS + 'many-' + vp.name + '-dark.png' });
    expect(r.list).toEqual(['Jordan Ellis', 'Rae Whitfield', 'Kim Park']);
    expect(r.strip).toEqual(r.list);
    expect(r.words, 'no two sibling rows end in the same word').toEqual([]);
    expect(r.text).toMatch(/Not confirmed/);                       // said once, for the list
    expect(r.head).toMatch(/3 helpers to confirm/);
    expect(r.lit).toEqual(['Confirm 3 helpers']);
    expect(r.bare).toEqual([]);
  });
  test(`MIXED and SPLIT, ${vp.name}: only the exception speaks; a split person names each item`, async ({ page }) => {
    await open(page, vp, 'MIXED', 'dark');
    const r = await read(page);
    expect(r.list).toEqual(['Jordan Ellis', 'Rae Whitfield']);
    expect(r.words).toEqual(['Confirmed', 'Not confirmed']);
    expect(r.lit).toEqual(['Confirm Rae Whitfield']);
    expect(r.head).toMatch(/1 helper to confirm/);
  });
}
test('SPLIT, 1440: a person whose items differ says each item’s word and no word of their own', async ({ page }) => {
  await open(page, VPS[0], 'SPLIT', 'dark');
  const r = await read(page);
  expect(r.list).toEqual(['Kim Park', 'Jordan Ellis']);
  expect(r.text).toMatch(/Dish a . Confirmed, Dish b . Not confirmed/);
  expect(r.words, 'Kim has none of her own').toEqual(['Confirmed']);
  expect(r.lit).toEqual(['Confirm Kim Park']);
});
for (const vp of [VPS[0], VPS[2]]) {
  test(`the key confirms every item in one tap, ${vp.name}; then the headline is true`, async ({ page }) => {
    await open(page, vp, 'ONE', 'dark');
    await (await page.locator(vp.width >= 1100 ? '.neu-af-cta' : '[data-part-action]').first()).click();
    await expect.poll(async () => Object.keys((await stored(page)).helperConfirmed || {}).length).toBe(7);
    await page.waitForTimeout(700);
    const r = await read(page);
    expect(r.head).toMatch(/All covered/);
    expect(r.lit.join()).not.toMatch(/Confirm/);
  });
  test(`ALLOK, ${vp.name}: "All covered" is allowed when everyone is confirmed`, async ({ page }) => {
    await open(page, vp, 'ALLOK', 'dark');
    expect((await read(page)).head).toMatch(/All covered/);
  });
}
