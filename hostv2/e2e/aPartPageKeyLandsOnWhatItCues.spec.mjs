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

// "Shop the list" (owner 12/25: "Coming from next, there is no way to look up prices"): the key opens the first line still to buy,
// where the store links are, the same landing the Next-step hero's own "Shop the list" has.
for (const vp of VPS)
  test(`"Shop the list" opens a line with its price links, ${vp.name}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await openPage(browser, vp, { ...HOME, id: 'e2e-cue-shop', date: dateIn(3), foodChoices: FED, dietaryNoted: true, allergiesNoted: true }, 'Food');
    const key = keyNamed(page, 'Shop the list');
    await expect(key).toBeVisible();
    await press(key, vp);
    const links = page.locator('[data-shop-item-sheet] [data-retailer]');
    await expect(links.first()).toBeAttached({ timeout: 5000 });
    await expect(page.locator('#neu-item-title')).not.toBeEmpty();
    // the key lands on the links, like every other ask key here (owner 12/25/2026): on screen, uncovered, focused, halo drawn, at both heights
    await page.waitForTimeout(1500);
    const m = await measureLanding(page, '[data-shop-item-sheet] [data-retailer]');
    expect(owed(m, { ...vp, h: 0 }), JSON.stringify(m)).toEqual([]);
    await ctx.close();
  });
