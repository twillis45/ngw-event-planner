// ─── A LATE PROMISE ON THE CALENDAR OPENS ON ITSELF AND CAN BE MARKED ───────
// Owner, 12/26/2026, iPad, depth look, the retirement sample: the Calendar's
// Past due listed "Tasting(s) complete" and nothing could mark it.
import { test, expect, settled, openSectionByName, dateIn, partTitle } from './fixtures.mjs';

// Past due: the month view's list, or the Today view's Late group on an upright iPad.
const LATE = '[data-cal-late], [data-today-group="late"]';
const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-retirement-party');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?neu=1');
  await settled(page);
  // The idle face stands in front on a first load only.
  const open = page.getByRole('button', { name: 'Open the plan' });
  if (await open.count()) await open.click();
  await settled(page);
};
const openCalendar = async (page) => {
  await openSectionByName(page, 'Calendar');
  const cal = page.locator('[data-calendar]');
  await expect(cal).toBeVisible();
  const fold = cal.locator('[data-cal-late-fold]');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) === 'false') await fold.click();
  return cal;
};

for (const [w, h] of [[1180, 820], [820, 1180]])
test(`past due: the row opens the vendor card on that item, and Mark done clears it — ${w}x${h}`, async ({ page }) => {
  await boot(page, w, h);
  let cal = await openCalendar(page);
  const name = 'Hearthstone Catering Co.: Tasting(s) complete';
  await cal.locator(LATE).getByRole('button', { name }).click();
  // The landed anchor IS the asked item: first on its card, on screen.
  const item = page.locator('[id="v-promises-ev-x-retirement-party-v2"][data-promise="tastings_complete"]');
  await expect(item).toHaveCount(1);
  await expect(item).toBeInViewport();
  await item.getByRole('button', { name: 'Mark done' }).click();
  await expect(page.locator('[id="v-promises-ev-x-retirement-party-v2"]')).not.toHaveAttribute('data-promise', 'tastings_complete');
  await boot(page, w, h);
  cal = await openCalendar(page);
  await expect(cal.locator(LATE).getByText(name)).toHaveCount(0);
  await expect(cal.locator(LATE).getByText('ClearTone AV Rentals: Tasting(s) complete')).toHaveCount(1);
});

// ─── CATCH UP LANDS WHERE THE LATE ROWS CAN BE MARKED ───────────────────────
const seed = async (page, ev, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?neu=1');
  await settled(page);
};
const PLAN = (extra) => ({
  id: 'late-door', name: 'Pie night at ours', type: 'Dinner Party', createdAt: new Date(Date.now() - 60 * 864e5).toISOString(),
  date: dateIn(10), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [], ...extra,
});

test('steps late only: Catch up opens the checklist, which holds them', async ({ page }) => {
  // Every question answered: only the step is late (a bare plan this near also has late calls, a mix, which has no Catch up).
  await seed(page, ANSWERED({ timeline: [{ id: 't1', task: 'Order the pies', leadDays: -210 }, { id: 't2', task: 'Set the table', leadDays: 0 }] }), 1180, 820);
  const cal = await openCalendar(page);
  await cal.locator('[data-cal-late-go]').click();
  await expect(partTitle(page)).toHaveText('Your checklist');
  await expect(page.getByText('Order the pies').filter({ visible: true }).first()).toBeVisible();
});

test('a row the checklist does not hold: no Catch up, every late row is its own door', async ({ page }) => {
  await boot(page, 1180, 820);
  const cal = await openCalendar(page);
  const late = cal.locator('[data-cal-late]');
  await expect(late.locator('.cal-item')).not.toHaveCount(0);
  await expect(late.locator('[data-cal-late-go]')).toHaveCount(0);
  await expect(late.locator('.cal-item:not(:has(button.cal-open))')).toHaveCount(0);
});

test('Next step’s “N late” key opens the Calendar, which holds those rows', async ({ page }) => {
  await boot(page, 1180, 820);
  await page.getByRole('button', { name: /^\d+ late\s*, opens Calendar$/ }).click();
  await expect(page.locator('[data-calendar]')).toBeVisible();
});

test('Food’s “Is there a tasting?” answered Not offered: no tasting is past due', async ({ page }) => {
  const sf = Object.fromEntries(['staffing', 'chafing', 'staff', 'guarantee', 'deposit', 'dietaryMatrix'].map((k) => ['serve_' + k, 'x']));
  await seed(page, PLAN({ type: 'Retirement Party', date: dateIn(43), foodChoices: { food_style: 'Drop-off catering / buffet', serve_style: 'Buffet', ...sf },
    vendors: [{ id: 'v1', name: 'Test Caterer', category: 'Catering', status: 'Contracted', contractSigned: true }] }), 1180, 820);
  let cal = await openCalendar(page);
  await expect(cal.getByRole('button', { name: 'Test Caterer: Tasting(s) complete' }).first()).toBeAttached();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  // The question lives on Calls to make, as the call "Tasting".
  await openSectionByName(page, 'Calls to make');
  await page.getByRole('button', { name: /^Tasting/ }).filter({ visible: true }).first().click();
  await page.getByRole('radio', { name: 'Not offered' }).filter({ visible: true }).first().click();
  await page.getByRole('button', { name: 'Go with this one' }).filter({ visible: true }).first().click();
  await expect.poll(() => page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].foodChoices))).toContain('"serve_tasting":"Not offered"');
  await settled(page);
  await page.reload();
  await settled(page);
  cal = await openCalendar(page);
  await expect(cal.getByText('Test Caterer: Tasting(s) complete')).toHaveCount(0);
});

// ─── THE "N LATE" LINK (owner, 12/26/2026, "Build it that way") ─────────────
// One late item: the link names it and opens the control that resolves it. Several: Calendar, Past due open and on screen.
const caterer = (extra) => ({ id: 'v1', name: 'Test Caterer', category: 'Other', status: 'Contracted', contractSigned: true, ...extra });

test('one late payment: the link names it and opens the payment section', async ({ page }) => {
  await seed(page, PLAN({ date: dateIn(200), vendors: [caterer({ cost: 900, payDueDate: dateIn(-3), balancePaid: false })] }), 1180, 820);
  await page.getByRole('button', { name: /^1 late: Balance due, Test Caterer\.\s*, opens / }).filter({ visible: true }).first().click();
  await expect(page.locator('[id="v-paydue-v1"], [id="v-cost-v1"]').first()).toBeInViewport();
});

test('one late step: the link names it and opens that step on the checklist', async ({ page }) => {
  await seed(page, PLAN({ date: dateIn(200), timeline: [{ id: 't1', task: 'Order the pies', leadDays: -210 }, { id: 't2', task: 'Set the table', leadDays: 0 }] }), 1180, 820);
  await page.getByRole('button', { name: /^1 late: Order the pies\.\s*, opens / }).filter({ visible: true }).first().click();
  await expect(partTitle(page)).toContainText(/Order the pies|Your checklist/);
  await expect(page.getByText('Order the pies').filter({ visible: true }).first()).toBeVisible();
});

for (const [w, h] of [[1180, 820], [820, 1180]]) {
  test(`several late at ${w}x${h}: the Calendar opens with Past due open and on screen`, async ({ page }) => {
    await boot(page, w, h);
    // Upright, the count sits on the side view's "Today’s session" row.
    if (h > w) {
      await page.getByRole('button', { name: /^Show places/ }).click();
      await page.locator('[data-side-now="session"]').click();
    } else await page.getByRole('button', { name: /^\d+ late\s*, opens Calendar$/ }).filter({ visible: true }).first().click();
    const late = page.locator('[data-calendar]').locator(LATE);
    await expect(late.getByRole('button', { name: 'Hearthstone Catering Co.: Tasting(s) complete' })).toBeInViewport();
  });
}

// ─── EVERY "N late" DOOR FOLLOWS THE ONE RULE (review 2, 12/26/2026) ─────────
// The tile link, the hero's late card (rows and key), the sentence under the tiles, the rail's today bead. Stay dates raise no ask, so the
// hero's card and that sentence are on screen. Each opens a page that HOLDS the late rows.
// Everything else answered, so no question is asked: the hero's late card and the sentence under the tiles are on screen.
const ANSWERED = (extra) => PLAN({ type: 'Cookout', date: dateIn(200), startTime: '15:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true,
  guestMode: 'list', guestEstimate: 8, guests: Array.from({ length: 8 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: 'Yes', email: 'g' + i + '@example.com', table: 1 })),
  totalBudget: 5000, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' }, ...extra });
const stay = (extra) => ANSWERED({ lodging: { hotelName: 'Elm Inn', needed: true, deadline: dateIn(-3), ...extra } });
const TWO = () => ({ ...stay(), moneyDates: { installmentDue: dateIn(-5) } });
const holdsThem = async (page, rows) => {
  const cal = page.locator('[data-calendar]');
  await expect(cal.locator('[data-cal-late-fold]')).toHaveAttribute('aria-expanded', 'true');
  for (const r of rows) await expect(cal.locator('[data-cal-late]').getByText(r)).toBeInViewport();
};
const BOTH = ['Group rate ends · Elm Inn', 'Next payment due · Elm Inn'];
for (const [name, door] of [
  ['the tile link', (p) => p.locator('[data-dn-tiles] button.neu-ref', { hasText: 'late' })],
  ['the hero card key', (p) => p.locator('[data-overdue-all]')],
  ['the hero card row', (p) => p.locator('[data-overdue-step]').first()],
  ['the rail’s today bead', (p) => p.locator('[data-neu-rail-b].is-today').filter({ hasText: 'late' })],
]) {
  test(`two late stay dates: ${name} opens the Calendar, Past due open`, async ({ page }) => {
    await seed(page, TWO(), 1180, 820);
    await door(page).filter({ visible: true }).first().click();
    await holdsThem(page, BOTH);
  });
}

test('the hero card key names the page it goes to', async ({ page }) => {
  await seed(page, TWO(), 1180, 820);
  await expect(page.locator('[data-overdue-all]')).toHaveText(/your calendar$/);
});

test('one late stay date reads item then place, and every door holds it', async ({ page }) => {
  await seed(page, stay(), 1180, 820);
  await page.getByRole('button', { name: /^1 late: Group rate ends, Elm Inn\.\s*, opens Calendar$/ }).filter({ visible: true }).first().click();
  await holdsThem(page, ['Group rate ends · Elm Inn']);
});

test('“2 late, in your calendar.” is drawn as a line of text, not a squashed box', async ({ page }) => {
  await seed(page, TWO(), 1440, 900);
  const line = page.locator('[data-shell-empty]');
  await expect(line).toBeVisible();
  await expect(line).toHaveText('2 late, in your calendar.');
  const box = await line.evaluate((el) => { const c = getComputedStyle(el); return { border: c.borderTopWidth, shadow: c.boxShadow, bg: c.backgroundColor, bgi: c.backgroundImage }; });
  expect(box).toEqual({ border: '0px', shadow: 'none', bg: 'rgba(0, 0, 0, 0)', bgi: 'none' });
});

// ─── SAID SENT IS NOT PROOF (owner, 12/26/2026) ──────────────────────────────
// The line names a key: the screen the row opens must hold that key, with those words, on screen.
for (const [w, h] of [[1180, 820], [820, 1180], [390, 844]]) {
  test(`food needs said sent: the allergy list stays open and says so, at ${w}x${h}`, async ({ page }) => {
    await seed(page, PLAN({ type: 'Retirement Party', date: dateIn(5), foodChoices: { serve_dietaryMatrix: 'Yes, the list is sent' },
      vendors: [{ id: 'v1', name: 'Test Caterer', category: 'Catering', status: 'Contracted', contractSigned: true }] }), w, h);
    const cal = await openCalendar(page);
    // Upright, the late group shows three rows until asked for all.
    const all = cal.locator('[data-cal-late-more]'); if (await all.count()) await all.click();
    const row = cal.locator('.cal-item').filter({ hasText: 'Test Caterer: Allergy / dietary list' }).first();
    const said = row.locator('[data-host-said]');
    await expect(said).toBeVisible();
    const line = await said.innerText();
    await row.getByRole('button', { name: 'Test Caterer: Allergy / dietary list' }).click();
    const card = page.locator('[data-promise="allergy_dietary"]');
    await expect(card.locator('[data-host-said]')).toHaveText(line);
    await expect(card.locator('[data-host-said]')).toBeInViewport();
    const key = card.getByRole('button');
    await expect(key).toBeInViewport();
    expect(line).toContain((await key.innerText()).trim());
  });
}

// ─── THE TODAY BEAD IS A LATE DOOR (review 3, 12/27/2026) ────────────────────
// One late item: the bead opens what resolves it, like the tile and the sentence. Several: the Calendar (tested above with TWO).
const todayBead = (page) => page.locator('[data-neu-rail-b].is-today').filter({ hasText: '1 late', visible: true }).first();
test('one late payment: the today bead opens the payment section', async ({ page }) => {
  await seed(page, PLAN({ date: dateIn(200), vendors: [caterer({ cost: 900, payDueDate: dateIn(-3), balancePaid: false })] }), 1180, 820);
  await todayBead(page).click();
  await expect(page.locator('[id="v-paydue-v1"], [id="v-cost-v1"]').first()).toBeInViewport();
  await expect(page.locator('[data-calendar]').filter({ visible: true })).toHaveCount(0);
});
test('one late step: the today bead opens that step on the checklist', async ({ page }) => {
  await seed(page, PLAN({ date: dateIn(200), timeline: [{ id: 't1', task: 'Order the pies', leadDays: -210 }, { id: 't2', task: 'Set the table', leadDays: 0 }] }), 1180, 820);
  await todayBead(page).click();
  await expect(partTitle(page)).toContainText(/Order the pies|Your checklist/);
  await expect(page.locator('[data-calendar]').filter({ visible: true })).toHaveCount(0);
});

// ─── A KEY BESIDE A LONG LINE STAYS ON ONE LINE (12/27/2026) ─────────────────
// Every row key on the vendor card, the insurance pair included: "Mark asked" and "Not needed" were held to equal thirds and broke in two.
for (const [w, h] of [[320, 700], [390, 844], [820, 1180], [1440, 900]]) {
  test(`the vendor card's row keys keep their words on one line at ${w}x${h}`, async ({ page }) => {
    await seed(page, PLAN({ type: 'Retirement Party', date: dateIn(5), foodChoices: { serve_dietaryMatrix: 'Yes, the list is sent' },
      vendors: [{ id: 'v1', name: 'Test Caterer', category: 'Catering', status: 'Contracted', contractSigned: true, contractUrl: 'https://example.com/contract.pdf' }] }), w, h);
    const cal = await openCalendar(page);
    const all = cal.locator('[data-cal-late-more]'); if (await all.count()) await all.click();
    await cal.getByRole('button', { name: 'Test Caterer: Allergy / dietary list' }).first().click();
    await expect(page.locator('[data-promise="allergy_dietary"]')).toBeInViewport();
    await expect(page.locator('[id="v-coi-v1"] .vd-link:visible'), 'premise: the insurance pair is on the card').toHaveCount(2);
    const lines = await page.locator('.line > .vd-link:visible, .line > .coi-keys > .vd-link:visible').evaluateAll((els) => els.map((el) => {
      const r = document.createRange(); r.selectNodeContents(el);
      return { key: el.textContent.trim(), lines: new Set([...r.getClientRects()].map((c) => Math.round(c.top))).size, clipped: el.scrollWidth > el.clientWidth };
    }));
    expect(lines.length, 'premise: the card has keys beside its rows').toBeGreaterThan(4);
    expect(lines.filter((x) => x.lines !== 1 || x.clipped)).toEqual([]);
    // The sentence is read at a line's width, not squeezed into a column beside its keys.
    const coi = await page.locator('[id="v-coi-v1"]').evaluate((row) => {
      const box = (e) => e.getBoundingClientRect();
      const [a, b] = [...row.querySelectorAll('.vd-link')].map(box);
      const text = row.querySelector(':scope > .vc-detail');
      return { pairOnOneRow: Math.abs(a.top - b.top) < 1, textShare: box(text).width / box(row).width, ownRow: a.top >= box(text).bottom - 1, rowW: box(row).width };
    });
    expect(coi.pairOnOneRow).toBe(true);
    if (coi.rowW < 420) expect(coi.ownRow, `a ${Math.round(coi.rowW)}px row puts its keys under the sentence`).toBe(true);
    expect(coi.textShare).toBeGreaterThan(0.45);
    console.log('COI', w, JSON.stringify(coi));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 'no sideways scroll').toBeLessThanOrEqual(0);
  });
}
