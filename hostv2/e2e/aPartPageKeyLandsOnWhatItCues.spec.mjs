// ─── A PART PAGE'S ASK KEY LANDS ON WHAT ITS CARD CUES (owner 12/25/2026: "Doesn't go to the cued input") ───
// Venue's "Check the space" opened the space sheet and left the host at the top of it. Every ask key that opens a sheet or a screen must end on the
// control its card names: focused, on screen, uncovered, halo drawn. 390x844 and 390x508 (the height left with a phone keyboard open).
// One landing helper (focusLanding.js); measured with computed styles and geometry. Made-up plans only.
import { test, expect, quietDateIn, dateIn, openSectionByName, settled, scratchDir } from './fixtures.mjs';
import { seedPlan, measureLanding, newPage, press, owed } from './focusLandingKit.mjs';

const KEYS_UP = 508;   // the height left on a 390x844 phone with its keyboard open
const VPS = [{ name: '390x844', w: 390, h: 844, touch: true, mobile: true }, { name: '390x508', w: 390, h: KEYS_UP, touch: true, mobile: true }];
const HOME = { type: 'Cookout', name: 'Test Cookout', date: quietDateIn(24), startTime: '3:00 PM', startTimeSource: 'host', venue: 'Our place', venueKind: 'home', venueConfirmed: true, venueCity: 'Bethesda', venueState: 'MD',
  venueAddress: '12 Elm St, Bethesda, MD', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800, budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const HALL = { ...HOME, venue: 'Elm Court Hall', venueKind: 'venue', venueConfirmed: true };
const SET = { indoorOutdoor: 'indoor', parkingNotes: 'Street both sides', houseRules: 'Music down by 9', venueContact: 'Sam Example' };
// Choices settled the way a host settles them, so the Food page's next step is the shopping.
const FED = { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', game_day: 'No — cookout only', fire_type: 'Charcoal grill', shade_seating: 'Pop-up canopies + chairs', music: 'Curated playlist + good speaker' };
const openPage = async (browser, vp, plan, section) => {
  const { ctx, page } = await newPage(browser, vp);
  await seedPlan(page, plan);
  await page.goto('?elegant=1&neu=1');
  await settled(page);
  // The date row sits in Your plan's "needs you" group, not among the section tiles.
  if (section === 'Date & time') {
    await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
    await page.getByRole('button', { name: /^Date & time/ }).first().click();
  } else await openSectionByName(page, section);
  return { ctx, page };
};
const keyNamed = (page, label) => page.locator('[data-parts-kit]:not([data-under])').last().getByRole('button', { name: label, exact: true }).first();

// id → the words on the key, the control its card cues, and that control's accessible name where the cue is one named field.
const CASES = [
  { id: 'space-home', plan: HOME, section: 'Venue', label: 'Check the space', sel: '[data-place-note-edit] input', named: 'Parking & access' },
  { id: 'space-rain', plan: { ...HOME, parkingNotes: 'Street both sides', indoorOutdoor: 'outdoor' }, section: 'Venue', label: 'Check the space', sel: '[data-rain-options] button' },
  { id: 'space-hall', plan: HALL, section: 'Venue', label: 'Check the space', sel: '[data-place-note-edit] input', named: 'Parking & access' },
  { id: 'book-hall', plan: { ...HALL, ...SET, vendors: [{ id: 'v1', name: 'Elm Court Hall', category: 'Venue', status: 'Researching' }] }, section: 'Venue', label: 'Book the venue', sel: '.vcard[data-vid="v1"] .vc-statuspick button' },
  { id: 'date-day', plan: { ...HOME, date: '' }, section: 'Date & time', label: 'Pick the day', sel: '[data-dt-daysheet] [data-dt-day]:not([disabled])' },
  { id: 'date-time', plan: { ...HOME, startTime: '', startTimeSource: undefined }, section: 'Date & time', label: 'Another time', sel: '[data-dt-timesheet] [data-dt-hour][aria-pressed="true"]' },
];

for (const vp of VPS) for (const c of CASES)
  test(`"${c.label}" lands on what it cues (${c.id}), ${vp.name}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await openPage(browser, vp, { ...c.plan, id: 'e2e-cue-' + c.id }, c.section);
    const key = keyNamed(page, c.label);
    await expect(key).toBeVisible();
    await press(key, vp);
    await page.waitForTimeout(1500);
    const m = await measureLanding(page, c.sel);
    // No on-screen keyboard here, so the kit's keyboard-safe line (h) is not used: a field is checked by shrinking the screen to the keyboard-open height.
    expect(owed(m, { ...vp, h: 0 }), JSON.stringify(m)).toEqual([]);
    await page.screenshot({ path: scratchDir('cue') + '/' + String(c.id || c.name).replace(/\W+/g, '-') + '-' + vp.name + '.png' });
    if (c.named) {
      await expect(page.locator(c.sel).first()).toHaveAttribute('aria-label', c.named);
      if (vp.h > KEYS_UP) {
        await page.setViewportSize({ width: vp.w, height: KEYS_UP });
        await page.waitForTimeout(800);
        const up = await measureLanding(page, c.sel);
        expect(owed(up, { ...vp, h: 0 }), 'with the keyboard open ' + JSON.stringify(up)).toEqual([]);
      }
    }
    await ctx.close();
  });

// "Shop the list" (owner 12/25: "Coming from next, there is no way to look up prices"): the key opens the first line still to buy and ends ON
// its store links: focused, on screen, uncovered, halo drawn. From Next step and from the Food page; phones (and the short and narrow ones), the
// upright iPad, and 1180x820, where the line opens in the page instead of a sheet.
const SHOP_VPS = [...VPS, ...[[375, 667], [360, 740], [320, 568], [844, 390]].map(([w, h]) => ({ name: w + 'x' + h, w, h, touch: true, mobile: true })),
  { name: '834x1194', w: 834, h: 1194, touch: true }, { name: '1180x820', w: 1180, h: 820, touch: true }];
const SHOP = { ...HOME, id: 'e2e-cue-shop', date: dateIn(3), foodChoices: FED, dietaryNoted: true, allergiesNoted: true };
const DOORS = [
  { door: 'the Food page', at: (page) => openSectionByName(page, 'Food'), key: (page) => keyNamed(page, 'Shop the list') },
  { door: 'Next step', named: true, at: async () => {}, key: (page) => page.getByRole('button', { name: 'Shop the list', exact: true }).filter({ visible: true }).first() },
  // The plate beside the sidebar says the same words, so it lands the same way (batch 2 item 25): Your plan, Food, then the plate's own key.
  { door: 'the sidebar', vps: [{ name: '1180x820', w: 1180, h: 820, touch: true }, { name: '1440x900', w: 1440, h: 900 }],
    at: async (page) => {
      await page.getByRole('button', { name: 'Your plan', exact: true }).filter({ visible: true }).first().click();
      // A tap on the already-open tile opens the Food page itself, so it is tapped only when another section holds the plate.
      const food = page.locator('[data-yp-section="food"]');
      await expect(page.locator('[data-dp-plate]')).toBeVisible();
      if ((await food.getAttribute('data-yp-open')) === null) await food.click();
      await expect(page.locator('[data-dp-key]')).toContainText('Shop the list');
    }, key: (page) => page.locator('[data-dp-key]') },
];
for (const d of DOORS) for (const vp of d.vps || SHOP_VPS)
  test(`"Shop the list" from ${d.door} opens a line with its price links, ${vp.name}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await newPage(browser, vp);
    await seedPlan(page, SHOP);
    await page.goto('?elegant=1&neu=1');
    await settled(page);
    await d.at(page);
    const key = d.key(page);
    await expect(key).toBeVisible();
    // What the card says before the key is pressed: on Next step the line that opens has to be the one it names.
    const card = d.named ? await page.locator('.hero-card[data-queue-card]').filter({ visible: true }).first().innerText() : '';   // the card alone: the page's other lines name other foods
    await press(key, vp);
    await page.waitForTimeout(1500);
    // Under 1024 the line is a sheet, and it names the line.
    if (vp.w < 1024 && vp.h > vp.w) await expect(page.locator('[data-shop-item-sheet] #neu-item-title')).not.toBeEmpty();
    const m = await measureLanding(page, '[data-food-open] [data-retailer]');
    expect(owed(m, { ...vp, h: 0 }), JSON.stringify(m)).toEqual([]);
    await page.screenshot({ path: scratchDir('cue') + '/shop-' + d.door.replace(/\W+/g, '-') + '-' + vp.name + '.png' });
    if (d.named) {
      const opened = (await page.locator('[data-shop-item-sheet] #neu-item-title, [data-food-open][role="region"]').first().evaluate((e) => e.getAttribute('aria-label') || e.textContent)).trim();
      expect(opened.length, 'the opened line has a name').toBeGreaterThan(2);
      expect(card.toLowerCase(), 'the card names the line that opened: ' + opened).toContain(opened.toLowerCase());
      console.log('OPENED ' + vp.name + ' ' + opened);
      // Closing goes back the way it came, as before this change: the line, then (under 1024) the list it opened in, then Next step.
      await page.keyboard.press('Escape');
      await page.waitForTimeout(800);
      await expect(page.locator('[data-food-open]'), 'the line closed').toHaveCount(0);
      const under = page.getByRole('dialog', { name: 'Food & supplies' });
      if (await under.count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(800); }
      await expect(page.locator('[data-parts-kit]'), 'closing does not leave the Food page up').toHaveCount(0);
      await expect(page.locator('.sheet'), 'closing does not leave a sheet up').toHaveCount(0);
      await expect(d.key(page), 'back on Next step, on its key').toBeVisible();
    }
    await ctx.close();
  });
