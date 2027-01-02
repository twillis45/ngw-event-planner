// ─── FOOD FLOW, CANVAS-TO-CODE PARITY (?neu=1): SH9, ... ─────────────────────
// Each test names the audit row it closes. Runs at the config's phone, tablet,
// tall-tablet and desktop projects. Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'food-parity', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const boot = async (page, query = '&neu=1', plan = PLAN, openList = true) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new&shell=new' + query);
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  if (!openList) return null;
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
};
const openRow = async (sheet, name) => {
  await sheet.getByRole('button', { name: new RegExp('^Open ' + name) }).first().click();
  return sheet.page().locator('[data-shop-item-sheet]');
};

// SH9 · Swapped: the swaps say what they are, what is on the list now and at what price, and one key goes back.
test('SH9: the swaps open with the board\'s sentence; a swapped line says what is on the list now, its price, and one key goes back', async ({ page }) => {
  const sheet = await boot(page);
  const item = await openRow(sheet, 'Chicken wings');
  const swaps = item.locator('[data-swaps]');
  await swaps.locator('summary').click();
  await expect(swaps.locator('[data-swap-intro]')).toHaveText(/^Swaps the playbook suggests for .+\. Your list counts the swap at the same price until it has its own\.$/);
  await expect(swaps.locator('[data-swap-back]')).toHaveCount(0);
  await swaps.locator('.chips .chip').first().click();
  const sw = item.locator('[data-swaps]');
  await expect(sw.locator('[data-swap-now]')).toContainText('On your list now');
  await expect(sw.locator('[data-swap-now]')).toContainText(/\$\d/);
  await expect(sw.locator('.chips .chip', { hasText: /^back to/i })).toHaveCount(0);
  await sw.locator('[data-swap-back]').click();
  await expect(sw.locator('[data-swap-back]')).toHaveCount(0);
  await expect(sw.locator('[data-swap-now]')).toHaveCount(0);
});

test('SH9: Back goes back for THIS line only (a second swapped line keeps its swap), sits clear of the reasons, and the swap is counted at the right price', async ({ page }) => {
  const sheet = await boot(page);
  const swapOne = async (name) => {
    const rowText = await sheet.getByRole('button', { name: new RegExp('^Open ' + name) }).first().innerText();
    const item = await openRow(sheet, name);
    const sw = item.locator('[data-swaps]');
    if (!(await sw.count())) return null;
    await sw.locator('summary').click();
    const before = rowText.match(/\$[\d,]+(?:\.\d+)?–\$[\d,]+(?:\.\d+)?/);
    await sw.locator('.chips .chip').first().click();
    await expect(item.locator('[data-swap-now]')).toBeVisible();
    return { item, before: before && before[0] };
  };
  const first = await swapOne('Chicken wings');
  // the price the list counts the swap at is the line's own range when the swap has no price of its own
  const counted = await first.item.locator('[data-swap-now]').innerText();
  const ownPrice = /Counts at its own price/.test(await first.item.locator('[data-swaps]').innerText());
  if (!ownPrice && first.before) expect(counted).toContain(first.before);
  // Back sits clear of the last reason
  const gap = await first.item.locator('[data-swaps]').evaluate((el) => {
    const b = el.querySelector('[data-swap-back]').getBoundingClientRect(); const l = [...el.querySelectorAll('.neu-swaps li')].pop().getBoundingClientRect();
    return b.top - l.bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(8);
  const w = await first.item.locator('[data-swap-intro]').evaluate((e) => getComputedStyle(e).fontWeight);
  expect(Number(w)).toBeLessThanOrEqual(400);
  await page.keyboard.press('Escape');
  // a second line, swapped too
  const names = await sheet.getByRole('button', { name: /^Open / }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.textContent).slice(0, 12));
  let second = null; let secondName = null;
  for (const n of names) {
    const short = String(n).replace(/^Open\s+/, '').split(/[,·.]/)[0].trim();
    if (!short || /^Chicken/.test(short)) continue;
    second = await swapOne(short);
    if (second) { secondName = short; break; }
    await page.keyboard.press('Escape');
  }
  expect(second, 'a second line that has swaps').toBeTruthy();
  await second.item.locator('[data-swap-back]').click();
  await expect(second.item.locator('[data-swap-now]')).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
  expect(Object.keys(saved.foodSwap || {}).length, 'the first line keeps its swap (' + secondName + ' went back)').toBe(1);
});

// W15 · Is it enough?: the opened line draws its amount against the aim and says what a guest gets.
test('W15: an opened line draws the portion meter, a notch at the aim and a fill inside the track, with the sentence under it', async ({ page }) => {
  const sheet = await boot(page);
  const item = await openRow(sheet, 'Chicken wings');
  const meter = item.locator('[data-ni-meter]');
  await expect(meter).toBeVisible();
  await expect(meter.locator('[data-ni-meter-line]')).toHaveText(/^About .+ a guest\. The aim is .+ a guest for \d+, so (plenty, and leftovers likely|it may run short|about right)\./);
  const g = await meter.evaluate((el) => {
    const bar = el.querySelector('.ni-meter-bar').getBoundingClientRect();
    const fill = el.querySelector('.ni-meter-fill').getBoundingClientRect();
    const notch = el.querySelector('.ni-meter-notch').getBoundingClientRect();
    return { bar: bar.width, fill: fill.width, notchIn: notch.left >= bar.left - 1 && notch.right <= bar.right + 1, fillIn: fill.right <= bar.right + 1, h: bar.height };
  });
  await expect(meter.locator('.ni-meter-aim')).toHaveText(/^aim \S+/);
  expect(g.bar).toBeGreaterThan(100);
  expect(g.fill).toBeGreaterThan(0);
  expect(g.fillIn && g.notchIn).toBe(true);
});

// The fill is the amount, the notch is the aim: on Ribs the aim is 7 lb at 14 planned-for, so an amount of 12 puts the fill past the notch and 2 puts it short of it, at exactly their share of the bar.
for (const [qty, verdict, kind] of [[12, 'plenty, and leftovers likely', 'plenty'], [2, 'it may run short', 'short'], [7, 'about right', 'ok'],
  // the owner's thresholds, both sides of each (aim 7): 6.3 is 0.9 of it (amber), 6.4 is not; 7.6 is under 1.1, 7.7 is 1.1 (plenty)
  [6.3, 'it may run short', 'short'], [6.4, 'about right', 'ok'], [7.6, 'about right', 'ok'], [7.7, 'plenty, and leftovers likely', 'plenty']]) {
  test(`W15: Ribs at ${qty} lb: the fill sits at ${qty}/max, the notch at the aim, and the sentence says "${verdict}"`, async ({ page }) => {
    const base = 7;
    const plan = { ...PLAN, id: 'meter-' + qty, name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS, guestEstimate: 12, foodQty: { p_ribs: qty } };
    const sheet = await boot(page, '&neu=1', plan);
    const item = await openRow(sheet, 'Ribs');
    const meter = item.locator('[data-ni-meter]');
    await expect(meter).toBeVisible();
    await expect(meter.locator('[data-ni-meter-line]')).toContainText(verdict);
    await expect(meter.locator('[data-ni-meter-line]')).toContainText('a guest for 12, so');
    await expect(meter.locator('[data-ni-meter-line]')).not.toContainText('14');
    const g = await meter.evaluate((el) => {
      const bar = el.querySelector('.ni-meter-bar').getBoundingClientRect();
      const fill = el.querySelector('.ni-meter-fill').getBoundingClientRect();
      const notch = el.querySelector('.ni-meter-notch').getBoundingClientRect();
      return { fill: fill.width / bar.width, notch: (notch.left + notch.width / 2 - bar.left) / bar.width };
    });
    const max = Math.max(qty, base) * 1.25;
    expect(Math.abs(g.fill - qty / max)).toBeLessThan(0.03);
    expect(Math.abs(g.notch - base / max)).toBeLessThan(0.04);
    if (Math.abs(qty - base) >= 2) expect(Math.abs(g.fill - g.notch)).toBeGreaterThan(0.1);
    // OWNER RULING: the fill is amber (the theme's warn fill token, --neu-c-warn-light) only when it may run short; neutral for on-aim and over-aim
    await expect(meter).toHaveAttribute('data-ni-meter-verdict', kind);
    const c = await meter.evaluate((el) => {
      const rgb = (v) => { const e = document.createElement('i'); e.style.color = v; document.body.appendChild(e); const o = getComputedStyle(e).color; e.remove(); return o; };
      const fill = el.querySelector('.ni-meter-fill'); const notch = el.querySelector('.ni-meter-notch');
      const z = (e) => { const v = getComputedStyle(e).zIndex; return v === 'auto' ? 0 : Number(v); };
      // painted above the fill: later in the document, and no lower a z-index, both absolutely placed in the same track
      const above = !!(fill.compareDocumentPosition(notch) & Node.DOCUMENT_POSITION_FOLLOWING) && z(notch) >= z(fill) && getComputedStyle(notch).position === getComputedStyle(fill).position;
      return { bg: getComputedStyle(fill).backgroundColor, warn: rgb('var(--neu-c-warn-light)'), neutral: rgb('var(--neu-c-ink2)'), notchOnTop: above, topIs: '' };
    });
    expect(c.warn).not.toBe(c.neutral);
    if (kind === 'short') expect(c.bg).toBe(c.warn); else { expect(c.bg).not.toBe(c.warn); expect(c.bg).toBe(c.neutral); }
    expect(c.notchOnTop, c.topIs).toBe(true);
  });
}
// W3 · The menu calls: with how-it-is-cooked answered, two or three open menu calls sit on one plate (our pick lit in each,
// its reason under it) and one key takes them all. At 390 the key is the page's lit key; past 600 (no board: ASSUMPTION, the phone design on the plate layout of FD-D/FD-IL) the calls sit above the path and the step card's key is the one.
// The game-on question is a note now (owner, 1/2/2027): the cooking model is left open instead, so three calls still sit on the plate (two with a pick of ours, the fire without).
const W3_PLAN = { ...PLAN, id: 'menu-calls', name: 'Cookout', type: 'The Cookout', foodChoices: { grill_master: 'Host grills' }, guestEstimate: 12 };
const savedEvent = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
test('W3: every open menu call is on the plate (three open, two with a pick): our pick lit in two, the third answerable, copy without a dangling bracket', async ({ page }) => {
  await boot(page, '&neu=1', W3_PLAN, false);
  const q = page.locator('[data-parts-kit="food"] [data-menu-calls]');
  await expect(q).toBeVisible();
  // the menu step counts three; the plate shows three, so no call is left without a path
  await expect(q.locator('[role="radiogroup"]')).toHaveCount(3);
  await expect(q.locator('[data-our-pick]')).toHaveCount(2);
  await expect(q.locator('h2.gk-q').first()).toHaveText('Three calls');
  await expect(q.locator('[data-engine-why]').filter({ hasText: /^Our pick is lit: / })).toHaveCount(2);
  await expect(q.locator('[data-engine-why]').filter({ hasText: /^We have no pick for this one/ })).toHaveCount(1);
  const text = await q.innerText();
  const open = (text.match(/\(/g) || []).length; const close = (text.match(/\)/g) || []).length;
  expect(open).toBe(close);
  const key = page.locator('[data-parts-kit="food"] [data-part-action="menu-all"], [data-parts-kit="food"] [data-vp-key]').first();
  await expect(key).toHaveText('Go with our 2 picks');
  // compact: the board's calls are short rows of tiles, not a page of repeated sentences
  expect((await q.boundingBox()).height / 3).toBeLessThan(420);
  // nothing else on the page is lost: the path and its menu step stay
  const fold = page.locator('[data-parts-kit="food"] [data-path-fold] button');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await expect(page.locator('[data-parts-kit="food"] [data-step="menu"]')).toBeVisible();
});
test('W3: the one key settles EVERY picked call to its own lit pick, and leaves the call we have no pick for open', async ({ page }) => {
  await boot(page, '&neu=1', W3_PLAN, false);
  const q = page.locator('[data-parts-kit="food"] [data-menu-calls]');
  await expect(q).toBeVisible();
  const lit = await q.locator('[data-our-pick]').evaluateAll((els) => els.map((e) => e.getAttribute('data-choice')));
  expect(lit).toHaveLength(2);
  const key = page.locator('[data-parts-kit="food"] [data-part-action="menu-all"], [data-parts-kit="food"] [data-vp-key]').first();
  await key.click();
  await expect.poll(async () => Object.keys((await savedEvent(page)).foodChoices).length).toBeGreaterThanOrEqual(3);
  const saved = (await savedEvent(page)).foodChoices;
  expect(saved.cooking_model.startsWith(lit[0])).toBe(true);
  expect(saved.drinks.startsWith(lit[1])).toBe(true);
  expect(saved.game_day, 'a note is not one of the picks the key takes').toBeUndefined();
  expect(saved.fire_type).toBeUndefined();
  // the call we had no pick for is now the one question, still answerable
  await expect(q).toHaveCount(0);
  await expect(page.locator('[data-parts-kit="food"] [data-part-action], [data-parts-kit="food"] [data-vp-key]').first()).toHaveText(/^(Make the menu call|Go with )/);
  const fold = page.locator('[data-parts-kit="food"] [data-path-fold] button');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await expect(page.locator('[data-parts-kit="food"] [data-step="menu"]')).toContainText('1 to decide');
});
test('W3 offline: "Go with our picks" while offline is written to the device, and is still there after the connection returns and the page reloads (the app has no separate edit queue: edits live on the device and sync when they can)', async ({ page, context }) => {
  await boot(page, '&neu=1', W3_PLAN, false);
  const q = page.locator('[data-parts-kit="food"] [data-menu-calls]');
  await expect(q).toBeVisible();
  await context.setOffline(true);
  await page.locator('[data-parts-kit="food"] [data-part-action="menu-all"], [data-parts-kit="food"] [data-vp-key]').first().click();
  await expect.poll(async () => Object.keys((await savedEvent(page)).foodChoices).length).toBeGreaterThanOrEqual(3);
  await context.setOffline(false);
  await page.reload();
  await settled(page);
  const saved = (await savedEvent(page)).foodChoices;
  expect(saved.drinks).toBeTruthy(); expect(saved.cooking_model).toBeTruthy();
});
test('W3: the call with no pick of ours can be answered from the plate, and it writes that answer', async ({ page }) => {
  await boot(page, '&neu=1', W3_PLAN, false);
  const q = page.locator('[data-parts-kit="food"] [data-menu-calls]');
  const third = q.locator('[role="radiogroup"]').filter({ hasNot: page.locator('[data-our-pick]') });
  await expect(third).toHaveCount(1);
  const opt = third.locator('[role="radio"]').nth(1);
  const label = await opt.getAttribute('data-choice');
  await opt.click();
  await expect.poll(async () => ((await savedEvent(page)).foodChoices || {}).fire_type || '').toContain(label);
});

// C24 · A new allergy reopens it: a reply that adds a need after Dietary needs was noted says who, what, and that it is open again.
const ALL_CALLS = { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Full bar + punch', game_day: 'No — cookout only', fire_type: 'Charcoal' };
test('C24: a reply that adds an allergy after Dietary needs was noted says so on the food page, with the new need marked', async ({ page }) => {
  const plan = { ...PLAN, id: 'diet-reopen', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS, dietaryNoted: true, allergiesNoted: true, dietaryNotedTags: ['Vegetarian'],
    guests: [{ id: 'a', name: 'Sam', rsvp: 'yes', diets: ['Vegetarian'] }, { id: 'b', name: 'Kim', rsvp: 'yes', needs: 'shellfish allergy' }] };
  await boot(page, '&neu=1', plan, false);
  const card = page.locator('[data-parts-kit="food"] [data-diet-reopen]');
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('Kim has a shellfish allergy.');
  // A new allergy is reported as one even where allergies were noted (owner, 12/27/2026: "Always say it").
  await expect(card).toContainText('A guest reported an allergy. It’s open again until you note this one.');
  await expect(card.locator('[data-chip-new]')).toHaveText('Shellfish allergy · new');
  await expect(card.locator('[data-chip]:not([data-chip-new])')).toHaveText(['Vegetarian']);
  // the board's row under the card: the host buys no shellfish on this menu, and nobody brings dishes here
  const rows = page.locator('[data-parts-kit="food"] [data-reopen-rows] [data-reopen-row]');
  await expect(rows).toHaveText(['On your menuno dish name says shellfish · read the labels']);
});
test('C24: the rows under the card say what the menu holds for the new need and how many dishes guests bring', async ({ page }) => {
  const plan = { ...PLAN, id: 'diet-reopen-bring', name: 'Cookout', type: 'The Cookout', foodChoices: { ...ALL_CALLS, cooking_model: 'Potluck — assign dishes' }, dietaryNoted: true, allergiesNoted: true, dietaryNotedTags: ['Vegetarian'],
    guests: [{ id: 'a', name: 'Sam', rsvp: 'yes', diets: ['Vegetarian'] }, { id: 'b', name: 'Kim', rsvp: 'yes', needs: 'shellfish allergy' }] };
  await boot(page, '&neu=1', plan, false);
  const rows = page.locator('[data-parts-kit="food"] [data-reopen-rows] [data-reopen-row]');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('On your menu');
  await expect(rows.nth(1)).toHaveText(/^Dishes guests bring\d+ · ask them$/);
});
test('C24 control: with every reported need noted there is no reopen card', async ({ page }) => {
  const plan = { ...PLAN, id: 'diet-noted', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS, dietaryNoted: true, allergiesNoted: true, dietaryNotedTags: ['Vegetarian', 'Shellfish'],
    guests: [{ id: 'a', name: 'Sam', rsvp: 'yes', diets: ['Vegetarian'] }, { id: 'b', name: 'Kim', rsvp: 'yes', needs: 'shellfish allergy' }] };
  await boot(page, '&neu=1', plan, false);
  await expect(page.locator('[data-parts-kit="food"]')).toBeVisible();
  await expect(page.locator('[data-parts-kit="food"] [data-diet-reopen]')).toHaveCount(0);
});

// W4 · dietary needs lit, W9 · Bought lit: the next step says what is true now under its title, on the phone page.
test('W4: with the menu settled and nothing noted, the diet step says what is noted so far and who has not said', async ({ page }) => {
  const plan = { ...PLAN, id: 'why-diet', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS,
    guests: [{ id: 'a', name: 'Sam', rsvp: 'yes', needs: 'nut allergy' }, { id: 'b', name: 'Kim', rsvp: 'yes' }, { id: 'c', name: 'Lee', rsvp: 'yes' }, { id: 'd', name: 'Ann', rsvp: 'maybe' }, { id: 'e', name: 'Bo', rsvp: 'no' }] };
  await boot(page, '&neu=1', plan, false);
  // three coming guests have said nothing (the one who declined is not counted, nor is the one who named an allergy)
  await expect(page.locator('[data-parts-kit="food"] [data-step-why]')).toHaveText('1 nut allergy so far; 3 haven’t said.');
});
test('W9: with the menu and diet done, the list step says how much is bought and what is biggest to buy', async ({ page }) => {
  const plan = { ...PLAN, id: 'why-list', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS, dietaryNoted: true, allergiesNoted: true };
  await boot(page, '&neu=1', plan, false);
  await expect(page.locator('[data-parts-kit="food"] [data-step-why]')).toHaveText(/^0 of \d+ bought\. Biggest to buy: [^.]+\./);
});

// SH8 · Two prices were entered: each price is one key that shows the amount and what keeping it means, and the sheet says what the list counts now.
const SH8_PLAN = { ...PLAN, id: 'two-prices', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS, paidConflicts: { p_ribs: { amounts: [64.65, 68] } } };
for (const [k, amt] of [[0, 64.65], [1, 68]]) {
  test(`SH8: the ${k === 0 ? 'first' : 'second'} key keeps ITS price (${amt}) as what was paid and clears the ask`, async ({ page }) => {
    const sheet = await boot(page, '&neu=1', SH8_PLAN);
    const item = await openRow(sheet, 'Ribs');
    const ask = item.locator('[data-paid-conflict]');
    await expect(ask).toBeVisible();
    const keys = ask.locator('[data-price-key]');
    await expect(keys).toHaveCount(2);
    await expect(keys.nth(0)).toHaveText(/^\$64\.65\s*Keep \$64\.65$/);
    await expect(keys.nth(1)).toHaveText(/^\$68\.00\s*Keep \$68\.00$/);
    await keys.nth(k).click();
    await expect(item.locator('[data-paid-conflict]')).toHaveCount(0);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
    expect(saved.foodLocked.p_ribs).toBe(amt);
    expect((saved.paidConflicts || {}).p_ribs).toBeUndefined();
  });
}
test('SH8: "Counting now" says the estimate and its range, the list row shows the middle of the range the card shows, and the keys and the line sit inside the card', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', SH8_PLAN);
  // The row she buys has a Paid box where the price was, with one figure under it (owner, 12/28/2026 "Build shopping").
  const rowFigure = (await sheet.locator('[data-paid-row="p_ribs"] .f-price-s').innerText()).trim();
  const item = await openRow(sheet, 'Ribs');
  const ask = item.locator('[data-paid-conflict]');
  const now = ask.locator('[data-counting-now]');
  const RANGE = /^Counting now\s*estimate · \$([\d,]+(?:\.\d+)?)–\$([\d,]+(?:\.\d+)?)$/;
  await expect(now).toHaveText(RANGE);
  const [lo, hi] = (await now.innerText()).trim().match(RANGE).slice(1).map((n) => Number(n.replace(/,/g, '')));
  expect(rowFigure, 'the row shows the middle of the card’s range').toBe('about $' + Math.round((lo + hi) / 2).toLocaleString('en-US'));
  // inside the card: breathing room on both sides of the keys and of the Counting now line
  const g = await ask.evaluate((el) => {
    const c = el.getBoundingClientRect(); const ks = [...el.querySelectorAll('[data-price-key]')].map((x) => x.getBoundingClientRect()); const k = { left: Math.min(...ks.map((r) => r.left)), right: Math.max(...ks.map((r) => r.right)) }; const n = el.querySelector('[data-counting-now] span:first-child').getBoundingClientRect();
    const t = el.querySelector('[data-counting-now] span:last-child').getBoundingClientRect();
    return { keyL: k.left - c.left, keyR: c.right - k.right, nowR: c.right - t.right, nowL: n.left - c.left };
  });
  expect(g.keyL).toBeGreaterThanOrEqual(12); expect(g.keyR).toBeGreaterThanOrEqual(12);
  expect(g.nowR).toBeGreaterThanOrEqual(12); expect(g.nowL).toBeGreaterThanOrEqual(12);
});

// W6 · who brings what lit: at the bring step each dish is a token, raised when someone is bringing it and sunken when no one is, under a one-line key.
test('W6: at the bring step the phone page shows each dish as a token (raised if named, sunken if not) and the key to read them', async ({ page }) => {
  const plan = { ...PLAN, id: 'bring-tokens', name: 'Cookout', type: 'The Cookout', foodChoices: { ...ALL_CALLS, cooking_model: 'Potluck — assign dishes' }, dietaryNoted: true, allergiesNoted: true };
  await boot(page, '&neu=1', plan, false);
  const w = page.locator('[data-parts-kit="food"] [data-bring-tokens]');
  await expect(w).toBeVisible();
  await expect(page.locator('[data-parts-kit="food"] [data-step-why]')).toHaveText(/^Raised: someone’s bringing it\. Sunken: no one yet\./);
  const rows = w.locator('[data-bring]');
  expect(await rows.count()).toBeGreaterThanOrEqual(2);
  await expect(w.locator('.is-open').first()).toBeVisible();
  await expect(page.locator('[data-parts-kit="food"] [data-part-action="bring"], [data-parts-kit="food"] [data-vp-key]').first()).toHaveText(/^Name who brings \d+ dishes$/);
  await rows.first().click();
  await expect(page.locator('.sheet[role="dialog"]').last()).toBeVisible();
});

// F8 · No kitchen: an inset card says why there is no list and offers the two things the day needs, who brings what and a caterer.
test('F8: with no kitchen the page says why there is no list and offers Who brings what and Hire a caterer, each a door', async ({ page }) => {
  const plan = { ...PLAN, id: 'no-kitchen', name: 'Mom’s 80th', type: 'Birthday', date: '2027-06-17', endDate: '2027-06-21', isDestination: true, venueCity: 'Santa Fe', state: 'NM',
    guestCount: 10, totalBudget: 4000, foodChoices: { food_style: 'Drop-off catering', alcohol: 'Beer + wine', dest_lodging: 'A room block I guarantee fills' } };
  await boot(page, '&neu=1', plan, false);
  const card = page.locator('[data-parts-kit="food"] [data-no-kitchen]');
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('No shopping list here');
  await expect(card).toContainText('There is no kitchen to cook in. What the day needs is a caterer, or food people bring ready to eat.');
  await expect(card.locator('[data-nk-door]')).toHaveCount(2);
  await expect(card.locator('[data-nk-door="bring"]')).toContainText('Who brings what');
  await expect(card.locator('[data-nk-door="bring"]')).toContainText('Ready-to-eat dishes from guests');
  await expect(card.locator('[data-nk-door="caterer"]')).toContainText('Hire a caterer');
  await expect(card.locator('[data-nk-door="caterer"]')).toContainText('People you’re hiring');
  await expect(page.locator('[data-parts-kit="food"] [data-part-rows="groups"]')).toHaveCount(0);
  // no kitchen means no list at all: no rows, no shopping key
  await expect(page.locator('[data-parts-kit="food"]').getByRole('button', { name: /Shop the list|Find it on Instacart/ })).toHaveCount(0);
  await card.locator('[data-nk-door="caterer"]').click();
  const dlg = page.locator('.sheet[role="dialog"], [data-parts-kit="vendors"]').last();
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText(/^People you’re hiring/);
  await expect(dlg).not.toContainText('Who’s bringing what');
});

test('F8: the Who brings what door opens Bringing (not the vendors sheet)', async ({ page }) => {
  const plan = { ...PLAN, id: 'no-kitchen-b', name: 'Mom’s 80th', type: 'Birthday', date: '2027-06-17', endDate: '2027-06-21', isDestination: true, venueCity: 'Santa Fe', state: 'NM',
    guestCount: 10, totalBudget: 4000, foodChoices: { food_style: 'Drop-off catering', alcohol: 'Beer + wine', dest_lodging: 'A room block I guarantee fills' } };
  await boot(page, '&neu=1', plan, false);
  await page.locator('[data-parts-kit="food"] [data-no-kitchen] [data-nk-door="bring"]').click();
  const dlg = page.locator('.sheet[role="dialog"], [data-parts-kit="bringing"]').last();
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText(/bring/i);
  await expect(dlg).not.toContainText('People you’re hiring');
});

// SH10 · Where this number came from: two inset cards (the amount with its sum, the price with when it was checked), the sources under a label,
// and the one-line promise for a line with no source. Same facts as before, in the board's order.
test('SH10: "Where this number came from" is an amount card, a price card with its check date, a Sources list and the no-source line', async ({ page }) => {
  const plan = { ...PLAN, id: 'where-from', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS, guestEstimate: 12 };
  const sheet = await boot(page, '&neu=1', plan);
  const item = await openRow(sheet, 'Ribs');
  await item.locator('details[data-where-from] summary').click();
  const from = item.locator('details[data-where-from]');
  const amount = from.locator('[data-from-card="amount"]');
  await expect(amount.locator('.nf-l')).toHaveText('The amount');
  await expect(amount.locator('.nf-big')).toHaveText(/× \d+ guests = [\d.]+ lbs\./);
  const price = from.locator('[data-price-from] [data-from-card="price"]');
  await expect(price.locator('.nf-l')).toHaveText('The price');
  await expect(price).toContainText(/Checked [A-Z][a-z]+ \d{4} · \w+ confidence/);
  await expect(from.locator('[data-price-from] .nf-sh')).toHaveText('Sources');
  await expect(from.locator('[data-price-from] li').first()).toBeVisible();
  await expect(from.locator('[data-from-foot]')).toHaveText('A line with no source says “Estimate — no price source yet”.');
});

// F4 · What's in the estimate: the total, how many lines are priced, the six biggest lines with their amount and range (biggest first),
// what the number is made of, and what friends bringing dishes cost. The meal counts it already held stay.
test('F4: "What\'s in the estimate" lists the six biggest lines, biggest first, with how many are priced and what the number is made of', async ({ page }) => {
  const plan = { ...PLAN, id: 'in-estimate', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS, guestEstimate: 12 };
  const sheet = await boot(page, '&neu=1', plan);
  await sheet.getByRole('button', { name: /^What’s in the estimate$/ }).click();
  const box = sheet.locator('[data-est-lines]');
  await expect(box).toBeVisible();
  await expect(box.locator('[data-est-count]')).toHaveText(/^\d+ of \d+ lines priced$/);
  const rows = box.locator('[data-est-line]');
  await expect(rows).toHaveCount(6);
  const highs = await rows.locator('.est-v').allInnerTexts();
  const hi = highs.map((t) => Number(t.replace(/,/g, '').match(/\$?(\d+)\D*$/)[1]));
  expect([...hi].sort((a, b) => b - a)).toEqual(hi);
  await expect(rows.first().locator('.est-n')).toContainText(/·/);
  await expect(box.locator('[data-est-note]')).toContainText(/^The biggest lines shown\. Each is the playbook’s per-guest amount times \d+ guests?/);
});

// W4, W6, W9 (phone boards): the step is the page's Next-step plate: kicker, the step as the title, its sentence, and the one lit key inside the plate.
// The sticky bottom key is gone (one lit key per screen). W9's plate carries the bought bar; W6's carries the dish tokens.
const PLATE = '[data-parts-kit="food"] [data-vp-step]';
test('W4 plate: at 390 the step is a Next-step plate holding its title, its sentence and the one key', async ({ page }) => {
  test.skip((page.viewportSize() || {}).width > 600, 'phone composition (390 boards W4, W6, W9)');
  const diet = { ...PLAN, id: 'plate-diet', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS,
    guests: [{ id: 'a', name: 'Sam', rsvp: 'yes', needs: 'nut allergy' }, { id: 'b', name: 'Kim', rsvp: 'yes' }] };
  await boot(page, '&neu=1', diet, false);
  let plate = page.locator(PLATE);
  await expect(plate).toBeVisible();
  await expect(plate.locator('.neu-vp-kick')).toHaveText('Next step');
  await expect(plate.locator('.neu-vp-title')).toHaveText('Note dietary needs.');
  await expect(plate.locator('[data-step-why]')).toHaveText(/^1 nut allergy so far/);
  await expect(plate.locator('[data-vp-key]')).toHaveText('Note dietary needs');
  await expect(page.locator('[data-parts-kit="food"] [data-part-action], [data-parts-kit="food"] [data-vp-key]')).toHaveCount(1);
});
test('W9 plate: at 390 the list step is a plate with the bought bar inside it', async ({ page }) => {
  test.skip((page.viewportSize() || {}).width > 600, 'phone composition (390 board W9)');
  const list = { ...PLAN, id: 'plate-list', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS, dietaryNoted: true, allergiesNoted: true };
  await boot(page, '&neu=1', list, false);
  const plate = page.locator(PLATE);
  await expect(plate.locator('.neu-vp-title')).toHaveText('Shop the list.');
  await expect(plate.locator('[data-bought-bar] [role="progressbar"]')).toHaveAttribute('aria-valuenow', '0');
  await expect(plate.locator('[data-bought-bar]')).not.toContainText('paid');   // nothing typed yet (ruling 1, 12/16)
  await expect(plate.locator('[data-bought-bar]')).toContainText(/about \$[\d,]+ still estimated/);
});
test('W9: the sentence counts the REAL lines (its total is the number of rows in the list), and the bar says what was paid and what is still estimated', async ({ page }) => {
  const plan = { ...PLAN, id: 'why-list-paid', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS, dietaryNoted: true, allergiesNoted: true, foodGot: { p_ribs: true }, foodLocked: { p_ribs: 64.65 }, foodReal: { p_ribs: true } };
  const sheet = await boot(page, '&neu=1', plan, false);
  const why = page.locator('[data-parts-kit="food"] [data-step-why]');
  await expect(why).toHaveText(/^1 of \d+ bought\./);
  const total = Number((await why.innerText()).match(/^1 of (\d+) bought/)[1]);
  // the paid line is the entered price, to the cent; the remainder is an estimate of what is left to buy
  const bar = page.locator('[data-parts-kit="food"] [data-bought-bar]');
  if (await bar.count()) {
    await expect(bar).toContainText('$64.65 paid');
    await expect(bar.locator('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '1');
    await expect(bar.locator('[role="progressbar"]')).toHaveAttribute('aria-valuemax', String(total));
  }
  // the list itself: open Shop the list and count its rows
  const key = page.locator('[data-parts-kit="food"] [data-part-action], [data-parts-kit="food"] [data-vp-key]').first();
  await key.click();
  const dlg = page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').last();   // the list: the ask key may open one line's own sheet on top of it (owner approved, 12/25/2026)
  await expect(dlg).toBeVisible();
  const rows = await dlg.getByRole('button', { name: /^Open / }).count();
  expect(rows, 'the sentence total is the list row count (shopping rows the host buys)').toBe(total);
});
test('W9: a line ticked and then skipped is not bought: the count, the bar and the paid figure leave it out', async ({ page }) => {
  const plan = { ...PLAN, id: 'why-list-skipped', name: 'Cookout', type: 'The Cookout', foodChoices: ALL_CALLS, dietaryNoted: true, allergiesNoted: true, foodGot: { p_ribs: true, p_chicken: true }, foodSkip: { p_chicken: true }, foodLocked: { p_chicken: 25 } };
  await boot(page, '&neu=1', plan, false);
  const why = page.locator('[data-parts-kit="food"] [data-step-why]');
  await expect(why).toHaveText(/^1 of \d+ bought\./);
  const bar = page.locator('[data-parts-kit="food"] [data-bought-bar]');
  if (await bar.count()) {
    await expect(bar.locator('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '1');
    await expect(bar).not.toContainText('paid');   // a tick with no price is not money paid (ruling 1, 12/16)
    await expect(bar).toContainText('1 price to add');
  }
});
// Checker 2: at 820x1180 the opened line's sheet sat 268px above the screen (its phone `top:112px` under the tablet panel's
// centering transform), so the amount control could not be reached. On neu-trips too: the same defect fails F09 at 768.
for (const [w, h] of [[820, 1180], [768, 1024], [834, 1194], [1024, 1366], [390, 844]]) {
  test(`the opened line's sheet is on the screen and its amount can be tapped, at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const sheet = await boot(page);
    const item = await openRow(sheet, 'Chicken wings');
    // Measured: the sheet rises 24px (sheetrise's --from-y) for --sheet-ms, so a flush-bottom sheet (390, 1024+) reads 24px below the screen
    // for that moment (bottom 1390 at 1366, 868 at 844) and 1366 / 844 once it rests. The claim is where it rests, so wait for its animations.
    await item.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const box = await item.evaluate((el) => { const b = el.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), vh: innerHeight, vw: innerWidth }; });
    expect(box.top, 'sheet top is on the screen').toBeGreaterThanOrEqual(0);
    expect(box.bottom, 'sheet bottom is on the screen').toBeLessThanOrEqual(box.vh);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(box.vw);
    const qty = item.locator('[data-qty-edit]');
    const q = await qty.boundingBox();
    expect(q.y, 'the amount control is on the screen').toBeGreaterThanOrEqual(0);
    expect(q.y + q.height).toBeLessThanOrEqual(h);
    await qty.click({ timeout: 4000 });
    await expect(item.locator('.ni-qty-edit input')).toBeVisible();
  });
}
const W6_PLAN = { ...PLAN, id: 'bring-named', name: 'Cookout', type: 'The Cookout', foodChoices: { ...ALL_CALLS, cooking_model: 'Potluck — assign dishes' }, dietaryNoted: true, allergiesNoted: true, foodOwner: { p_mac: 'Aunt May', p_greens: 'Ray Walker' } };
test('W6 plate: at 390 the dish tokens sit inside the plate: raised with initials when named, sunken when not, clear of the sentence', async ({ page }) => {
  test.skip((page.viewportSize() || {}).width > 600, 'phone composition (390 board W6)');
  await boot(page, '&neu=1', W6_PLAN, false);
  const plate = page.locator(PLATE);
  // two of seven are named, so five are still to name
  await expect(plate.locator('.neu-vp-title')).toHaveText('Name who brings 5 dishes.');
  const toks = plate.locator('[data-bring-tokens] [data-bring]');
  expect(await toks.count()).toBeLessThanOrEqual(5);
  await expect(plate.locator('[data-bring="p_mac"] .nb-tok')).not.toHaveClass(/is-open/);
  await expect(plate.locator('[data-bring="p_mac"] .nb-who')).toHaveText('AM');
  await expect(plate.locator('[data-bring="p_greens"] .nb-who')).toHaveText('RW');
  await expect(plate.locator('[data-bring="p_beans"] .nb-tok')).toHaveClass(/is-open/);
  await expect(plate.locator('[data-bring="p_beans"] .nb-who')).toHaveCount(0);
  await expect(plate.locator('[data-vp-key]')).toHaveText('Name who brings 5 dishes');
  // measured: the raised token fits its badge, the row is a 44px target, and the first row clears the sentence
  const g = await plate.evaluate((el) => {
    const why = el.querySelector('[data-step-why]').getBoundingClientRect();
    const row = el.querySelector('[data-bring="p_mac"]').getBoundingClientRect();
    const tok = el.querySelector('[data-bring="p_mac"] .nb-tok').getBoundingClientRect();
    const who = el.querySelector('[data-bring="p_mac"] .nb-who').getBoundingClientRect();
    return { gap: row.top - why.bottom, h: row.height, w: row.width, whoOut: Math.max(0, who.right - row.right) + Math.max(0, who.bottom - row.bottom), tokW: tok.width };
  });
  expect(g.gap).toBeGreaterThanOrEqual(8);
  expect(g.h).toBeGreaterThanOrEqual(44); expect(g.w).toBeGreaterThanOrEqual(44);
  expect(g.whoOut).toBeLessThanOrEqual(1);
});
test('W6: a token opens THAT dish in Bringing, its bringer field ready, not the generic food sheet', async ({ page }) => {
  await boot(page, '&neu=1', W6_PLAN, false);
  const token = page.locator('[data-parts-kit="food"] [data-bring="p_beans"]').first();
  await expect(token).toBeVisible();
  await token.click();
  const dlg = page.locator('.sheet[role="dialog"]').last();
  await expect(dlg.locator('[data-bringer-row="p_beans"]')).toBeVisible();
  await expect(dlg.locator('[data-bringer-row="p_beans"]')).toContainText('Who is bringing it?');
  await expect(dlg.locator('[data-bringer-row="p_mac"]')).not.toContainText('Who is bringing it?');
});

// C24 · the board's footnote and its two keys: "Tell the N bringers" (a draft handed over, nothing sent) and the one lit "Noted".
const C24_BRING = () => ({ ...PLAN, id: 'diet-reopen-keys', name: 'Cookout', type: 'The Cookout', foodChoices: { ...ALL_CALLS, cooking_model: 'Potluck — assign dishes' }, dietaryNoted: true, allergiesNoted: true, dietaryNotedTags: ['Vegetarian'],
  guests: [{ id: 'a', name: 'Sam', rsvp: 'yes', diets: ['Vegetarian'] }, { id: 'b', name: 'Kim', rsvp: 'yes', needs: 'shellfish allergy' }] });
test('C24: the footnote and the two keys show under the rows, "Noted" is the one lit key, and both reach 44px', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'the two keys are the phone page; past 600px the step card keeps its own key');
  await boot(page, '&neu=1', C24_BRING(), false);
  const kit = page.locator('[data-parts-kit="food"]');
  const tell = kit.locator('[data-reopen-tell]'); const noted = kit.locator('[data-reopen-noted]');
  await expect(kit.locator('[data-reopen-foot]')).toHaveText('Their words, as they wrote them, stay on this page. Bringers aren’t told unless you send it.');
  await expect(tell).toHaveText(/^Tell the \d+ bringers$/);
  await expect(noted).toHaveText('Noted');
  for (const k of [tell, noted]) { await k.scrollIntoViewIfNeeded(); const b = await k.boundingBox(); expect(b.height).toBeGreaterThanOrEqual(44); }
  await expect(kit.locator('.neu-key.is-lit:visible')).toHaveCount(1);
});
test('C24: "Noted" notes the needs and the reopen card goes', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'phone page only');
  await boot(page, '&neu=1', C24_BRING(), false);
  await page.locator('[data-parts-kit="food"] [data-reopen-noted]').click();
  await expect(page.locator('[data-parts-kit="food"] [data-diet-reopen]')).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
  expect(saved.dietaryNotedTags).toContain('Shellfish');
});
test('C24: with nobody bringing a dish there is no "Tell the bringers" key and no footnote, but "Noted" stays', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'phone page only');
  await boot(page, '&neu=1', { ...C24_BRING(), id: 'diet-reopen-nobring', foodChoices: ALL_CALLS }, false);
  const kit = page.locator('[data-parts-kit="food"]');
  await expect(kit.locator('[data-reopen-noted]')).toBeVisible();
  await expect(kit.locator('[data-reopen-tell]')).toHaveCount(0);
  await expect(kit.locator('[data-reopen-foot]')).toHaveCount(0);
});

// W3 · at 860x430 the places rail was drawn over the page column and ate the taps on the third call. Hit-tested, not eyeballed:
// the point a thumb lands on at the centre of EVERY option of EVERY call, after scrolling it into view, must be that option.
test('W3: every option of every menu call is the element a tap lands on (no rail or bar over it)', async ({ page }) => {
  await boot(page, '&neu=1', W3_PLAN, false);
  const groups = page.locator('[data-parts-kit="food"] [data-menu-calls] [role="radiogroup"]');
  const n = await groups.count();
  expect(n).toBeGreaterThanOrEqual(3);
  for (let g = 0; g < n; g++) {
    const opts = groups.nth(g).locator('[role="radio"]');
    for (let o = 0; o < await opts.count(); o++) {
      const opt = opts.nth(o);
      await opt.scrollIntoViewIfNeeded();
      const hit = await opt.evaluate((el) => {
        const r = el.getBoundingClientRect(); const x = r.left + r.width / 2; const y = r.top + r.height / 2;
        const top = document.elementFromPoint(x, y);
        return { ok: !!top && (top === el || el.contains(top)), over: top ? (top.className || top.tagName) + '' : null, x: Math.round(x), y: Math.round(y), vw: innerWidth, vh: innerHeight };
      });
      expect(hit.ok, `call ${g} option ${o} is covered by ${hit.over} at ${hit.x},${hit.y} of ${hit.vw}x${hit.vh}`).toBe(true);
    }
  }
});
