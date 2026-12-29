// ─── THE FIELD SHE IS TYPING IN STAYS ABOVE THE KEYBOARD (owner, 12/25/2026) ─
// "Make sure user can see text field when keyboard is open on devices" and, on
// the same Android screen, the address answers were under the Save key, where
// the keyboard hid them. The rule is src/keyboardSight.js; this walks the app's
// doors and, for every text input and textarea it finds, opens a "keyboard" two
// ways and asks the page what is ON TOP of the field (elementFromPoint), not
// only where its box is:
//   resize   the layout viewport shrinks (Chrome on Android);
//   overlay  only visualViewport shrinks (iOS lays the keyboard over the page).
// A container has no real keyboard: both are stand-ins, and neither is a device.
// The lookup is mocked on every request; Nominatim is never called.
import fs from 'node:fs';
import { test, expect, openSectionByName, openPartMore, scratchDir } from './fixtures.mjs';
import { VP, open } from './zzHeroHonestyKit.mjs';
import { TRIP_SEEDS } from './tripWorkflowsSeeds.mjs';
import { frames, keyboard, keyboardAway, seen, PLAN, NO_PLACE } from './keyboardKit.mjs';

const TODAY = '2026-12-14';
const TABLET = { name: '1180x820 touch', w: 1180, h: 820, touch: true };
const SMALL = { name: '360x640 touch', w: 360, h: 640, touch: true, mobile: true };
const row = (n) => ({ lat: '38.9', lon: '-76.8', name: '', category: 'place', type: 'house', display_name: n + ' Example Way, Greenbelt, Maryland, 20770',
  address: { house_number: n, road: 'Example Way', city: 'Greenbelt', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', postcode: '20770', country_code: 'us' } });

const FIELDS = 'input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]):not([type=range]):not([type=button]):not([type=submit]):not([type=color]), textarea';

async function start(browser, vp, ev = PLAN()) {
  const got = await open(browser, { vp, ev, today: TODAY, theme: 'dark', skipCalm: true });
  await got.page.route('https://nominatim.openstreetmap.org/**', (r) => r.fulfill({ json: [row('8100'), row('8102'), row('8104')] }));
  await got.page.waitForTimeout(500);
  return got;
}

const nameOf = (el) => el.evaluate((e) => [e.tagName.toLowerCase(), e.type, e.id, e.getAttribute('aria-label'), e.getAttribute('placeholder'), e.getAttribute('data-venue-field') !== null ? 'data-venue-field' : ''].join('|'));

const TRIP = { ...Object.values(TRIP_SEEDS)[0], id: 'kb' };

// ── THE DOORS ────────────────────────────────────────────────────────────────
const section = (name, part) => async (page) => { await openSectionByName(page, name); if (part) await openPartMore(page, part, 'Everything on one page'); };
const DOORS = {
  'next step: no place yet': { ev: PLAN(NO_PLACE), go: async () => {} },
  'next step': { go: async () => {} },
  search: { go: async (page) => { await page.keyboard.press('Control+k'); } },
  'next step: no start time': { ev: PLAN({ startTime: '', startTimeSource: '' }), go: async () => {} },
  venue: { go: section('Venue') },
  'venue, one page': { go: section('Venue', 'venue') },
  guests: { go: section('Guests & invite') },
  food: { go: section('Food & supplies') },
  'food, one page': { go: section('Food & supplies', 'food') },
  money: { go: section('Your money') },
  'money, one page': { go: section('Your money', 'money') },
  hiring: { go: section('People you’re hiring') },
  space: { go: section('Space, seats & helpers') },
  seating: { go: section('Who sits where') },
  checklist: { go: section('Your checklist') },
  calendar: { go: section('Calendar') },
  calls: { go: section('Calls to make') },
  'what could go wrong': { go: section('What could go wrong') },
  settings: { go: section('You & settings') },
  'make it yours': { go: section('Make it yours') },
  'trip: stays': { ev: TRIP, go: section(/Travel & stays|where you are staying/) },
  'trip: who pays': { ev: TRIP, go: section('Who pays for what') },
  'trip: days': { ev: TRIP, go: section('Your days') },
};
// Keys that only OPEN a form (nothing here saves or sends): pressed to reach the fields behind them.
const REVEAL = /^(Add\b|New\b|Edit\b|Rename|Name it|A different amount|Change\b|Write\b|Type\b|Enter\b|More$)/;

const outDir = scratchDir('keyboard-sight');

async function walk(browser, vp, mode, visible, door) {
  const D = DOORS[door];
  const { ctx, page } = await start(browser, vp, D.ev);
  const reached = new Map(); const faults = [];
  try {
    await D.go(page).catch((e) => faults.push(`${door}: did not open (${String(e.message).split('\n')[0]})`));
    await page.waitForTimeout(600);
    const check = async (from) => {
      for (const el of await page.locator(FIELDS).all()) {
        if (!(await el.isVisible().catch(() => false)) || !(await el.isEditable().catch(() => false))) continue;
        if (await el.evaluate((e) => !!e.closest('[inert]'))) continue;
        const name = await nameOf(el).catch(() => null);
        if (!name || reached.has(name)) continue;
        // A field under another layer is not hers to tap yet; it is reached when its layer is the top one.
        const onTop = await el.evaluate((e) => { e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === e || t.parentElement === e.parentElement || e.contains(t)); }).catch(() => false);
        if (!onTop) continue;
        await el.focus();
        await keyboard(page, vp, mode, visible);
        const why = await seen(el, visible).catch((e) => 'gone: ' + String(e.message).split('\n')[0]);
        reached.set(name, why);
        if (why) faults.push(`${from}: ${name} ${why}`);
        await keyboardAway(page, vp, mode);
      }
    };
    await check(door);
    const keys = await page.locator('button:visible').evaluateAll((bs, src) => [...new Set(bs.map((b) => (b.getAttribute('aria-label') || b.innerText || '').trim()).filter((t) => new RegExp(src).test(t)))], REVEAL.source);
    for (const label of keys.slice(0, 8)) {
      const key = page.getByRole('button', { name: label, exact: true }).first();
      if (!(await key.isVisible().catch(() => false))) continue;
      await key.click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(350);
      await check(`${door} > ${label}`);
    }
  } finally { await ctx.close(); }
  return { reached, faults };
}

const RUNS = [
  { vp: VP.P, visible: 508, mode: 'resize' },
  { vp: VP.P, visible: 508, mode: 'overlay' },
  { vp: TABLET, visible: 420, mode: 'resize' },
  { vp: TABLET, visible: 420, mode: 'overlay' },
];

for (const run of RUNS) for (const door of Object.keys(DOORS).filter((d) => run.vp !== TABLET || d !== 'venue, one page')) {
  test(`${run.vp.name} → ${run.visible} ${run.mode}: ${door}`, async ({ browser }) => {
    test.setTimeout(150_000);
    const { reached, faults } = await walk(browser, run.vp, run.mode, run.visible, door);
    fs.writeFileSync(`${outDir}/${run.vp.w}-${run.mode}-${door.replace(/\W+/g, '_')}.json`, JSON.stringify([...reached]));
    expect(faults, faults.join('\n')).toEqual([]);
  });
}

// PREMISE: the walk above is worth nothing on a door that found no field.
test('premise: the doors that hold a form are walked with their fields', async ({ browser }) => {
  test.setTimeout(150_000);
  for (const door of ['next step: no place yet', 'search', 'venue, one page']) {
    const { reached } = await walk(browser, VP.P, 'resize', 508, door);
    expect(reached.size, door).toBeGreaterThan(0);
  }
});

// ── THE ADDRESS ANSWERS ──────────────────────────────────────────────────────
// Directly under their field, above Save, and with the keyboard up the field and
// the first two answers are all in sight.
const ADDRESS = [
  { door: 'next step: no place yet', field: '.board input[data-venue-field], input[data-venue-field]' },
  { door: 'venue, one page', field: '.sheet input[data-venue-field]' },
];
// The one-page Venue sheet is not opened at tablet width (no ⋯ door there), so it is measured on the two phones.
for (const a of ADDRESS) for (const [vp, visible] of [[VP.P, 508], [SMALL, 400], [TABLET, 420]].filter(([v]) => v !== TABLET || a.door !== 'venue, one page')) for (const mode of ['resize', 'overlay']) {
  test(`address answers ${vp.w} → ${visible} ${mode}: ${a.door}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const D = DOORS[a.door];
    const { ctx, page } = await start(browser, vp, D.ev);
    try {
      await D.go(page);
      const field = page.locator(a.field).filter({ visible: true }).first();
      await field.focus();
      await keyboard(page, vp, mode, visible);
      await field.pressSequentially('8100 Example');
      await field.press('Enter');   // Find
      const answers = page.locator('[data-venue-suggestion]').filter({ visible: true });
      await expect(answers.first()).toBeVisible();
      await frames(page);
      expect(await seen(field, visible), 'the field').toBe('');
      expect(await seen(answers.nth(0), visible), 'the first answer').toBe('');
      expect(await seen(answers.nth(1), visible), 'the second answer').toBe('');
      const order = await field.evaluate((f) => {
        const list = document.querySelectorAll('[data-venue-suggestion]');
        const save = [...f.closest('[data-kb-block]').querySelectorAll('button')].find((b) => /^(Save|Add the town)$/.test(b.innerText.trim()));
        const last = list[list.length - 1].getBoundingClientRect();
        return { under: list[0].getBoundingClientRect().top >= f.getBoundingClientRect().bottom, aboveSave: save.getBoundingClientRect().top >= last.bottom };
      });
      expect(order, 'under the field, above Save').toEqual({ under: true, aboveSave: true });
    } finally { await ctx.close(); }
  });
}

// ── WHAT IS AND IS NOT A KEYBOARD ────────────────────────────────────────────
test('focus alone, or a browser bar sliding in, is not a keyboard; the keyboard going away ends the state though the field keeps focus', async ({ browser }) => {
  const { ctx, page } = await start(browser, VP.P, PLAN(NO_PLACE));
  try {
    const field = page.locator('input[data-venue-field]').filter({ visible: true }).first();
    const up = () => page.evaluate(() => document.documentElement.hasAttribute('data-kb'));
    await field.focus(); await frames(page);
    expect(await up(), 'focus at full height').toBe(false);
    await keyboard(page, VP.P, 'resize', 788);
    expect(await up(), 'an address bar (56px)').toBe(false);
    await keyboard(page, VP.P, 'resize', 508);
    expect(await up(), 'a keyboard').toBe(true);
    await keyboard(page, VP.P, 'resize', 788);   // Android: the keyboard closes, the field is still focused, the bar is back
    expect(await up(), 'keyboard closed').toBe(false);
    expect(await field.evaluate((e) => e === document.activeElement), 'still focused').toBe(true);
  } finally { await ctx.close(); }
});

// ── A SHEET OVER THE LIST TAKES THE WHOLE PHONE (12/29/2026) ─────────────────
// The item sheet kept its 112px top offset with the keyboard up: the field sat
// behind Skip / Got it, and the list's Done showed above the sheet's own. With
// the keyboard up the sheet starts at the top and the field is whole.
const ANDROID = { name: '412x915 touch', w: 412, h: 915, touch: true, mobile: true };
const UP = [[ANDROID, 341], [SMALL, 285]];

async function sheetStaysUp(page, vp, mode, visible, field) {
  await field.focus();
  await keyboard(page, vp, mode, visible);
  expect.soft(await seen(field, visible), 'the field').toBe('');
  expect(await page.locator('[data-shop-item-sheet]').evaluate((e) => e.getBoundingClientRect().top), 'the sheet top').toBeLessThanOrEqual(0.5);
}

const ITEM_FIELDS = {
  'what you paid': '.fo-paid',
  'price you found': 'input[name="found"]',
  amount: '.ni-qty-edit input',
};
async function openItem(page, what) {
  await section('Food & supplies')(page);
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  await page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet]) .frow.food-row').nth(1).getByRole('button', { name: /^Open / }).first().click();
  // a sheet over the list up to 1023 wide; open in its own row from 1024
  const sheet = page.locator('[data-shop-item-sheet], [data-food-open]').first();
  await expect(sheet).toBeVisible();
  if (what === 'amount') await sheet.locator('[data-qty-edit]').click();
  await page.waitForTimeout(600);
  return sheet;
}
for (const [vp, visible] of UP) for (const mode of ['resize', 'overlay']) for (const [what, field] of Object.entries(ITEM_FIELDS)) {
  test(`item sheet ${vp.w} → ${visible} ${mode}: ${what}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await start(browser, vp);
    try {
      const sheet = await openItem(page, what);
      await sheetStaysUp(page, vp, mode, visible, sheet.locator(field));
    } finally { await ctx.close(); }
  });
}

// The same item on an iPad, upright (a centered panel) and sideways (open in its row, no sheet): the field is whole there too.
const IPAD = { name: '820x1180 touch', w: 820, h: 1180, touch: true, mobile: true };
const PADS = [[IPAD, 760], [TABLET, 420]];
for (const [vp, visible] of PADS) for (const mode of ['resize', 'overlay']) for (const [what, field] of Object.entries(ITEM_FIELDS)) {
  test(`item sheet iPad ${vp.w} → ${visible} ${mode}: ${what}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await start(browser, vp);
    try {
      const sheet = await openItem(page, what);
      const box = sheet.locator(field);
      await box.focus();
      await keyboard(page, vp, mode, visible);
      expect(await seen(box, visible), 'the field').toBe('');
    } finally { await ctx.close(); }
  });
}

// The same sheet on Hiring: the box her vendor's reply is pasted into (the seed and door of hiringDepositConfirmedPaste HR10).
const TENT = { id: 'v1', name: 'Party Rentals', category: 'Tent / canopy + chairs', status: 'Booked', coiWaived: true, cost: 320, depositAmt: 100, depositPaid: false, arrivalTime: '12:00', email: 'hello@partyrentals.example', phone: '3015550101' };
for (const [vp, visible] of UP) for (const mode of ['resize', 'overlay']) {
  test(`paste sheet ${vp.w} → ${visible} ${mode}: their email or text`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await start(browser, vp, PLAN({ vendors: [TENT] }));
    try {
      await section('People you’re hiring')(page);
      await page.locator('[data-parts-kit="vendors"]').first().getByRole('button', { name: /Paste their email or text/ }).click();
      const box = page.locator('[data-shop-item-sheet] [data-hr-paste-text]');
      await expect(box).toBeVisible();
      await page.waitForTimeout(600);
      await sheetStaysUp(page, vp, mode, visible, box);
    } finally { await ctx.close(); }
  });
}
