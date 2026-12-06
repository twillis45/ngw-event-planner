// ─── ONE HANDLED COUNT ON THE BOARD (owner's phone, 12/6/2026) ─────────────────
// The owner's winter cookout, 390 dark, Next step: the ribbon read "All 8
// handled" and, directly under the headline, "1 more handled since you were
// here · 7 of 8 now". Two counts of the same plan parts on one screen. The
// "since you were here" line kept a COPY of the count taken once at mount; when
// the plan moved after it, the ribbon followed and the line did not. Every
// "N of M" now reads the one reader (planParts), live, and the baseline the
// next visit counts from is that same reader's count.
//
// Reproduced with a made-up plan: a return (a snapshot three hours old), then the
// rain backup added from another tab, which the board adopts while it is open
// (the same path as an edit arriving from another device). Every request that is
// not a GET is aborted. Self-pinned: 390x844, dark.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EV = {
  id: 'one-count', name: 'Winter Cookout', type: 'The Cookout', createdAt: dateIn(-30), date: dateIn(6),
  startTime: '13:00', startTimeSource: 'host', venue: 'Our place', venueAddress: '12 Oak St, Springfield, VA 22150',
  venueCity: 'Springfield, VA', venueKind: 'home', guestMode: 'list', guestCount: 20, guestCountSource: 'host',
  guests: [{ id: 'g1', name: 'Sam Lee', email: 'sam@example.com', phone: '555-0142', rsvp: 'Yes' }],
  totalBudget: 5000, budget: [], vendors: [], timeline: [],
};
const SNAP = 'ngw-return-snap-' + EV.id;

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: 'dark' });

test('the "since you were here" count is the ribbon’s count, and stays it', async ({ page, context }, testInfo) => {
  await context.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
  await page.addInitScript(({ e, key }) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    // Her last visit, three hours ago, saw 3 of the 7 parts handled.
    localStorage.setItem(key, JSON.stringify({ seenAt: Date.now() - 3 * 3600e3, phase: 'pre_event', ready: { done: 3, total: 7 } }));
  }, { e: EV, key: SNAP });
  await page.goto('?elegant=1');
  await settled(page);
  const ribbon = page.locator('[data-pp-line]').first();
  const since = page.locator('.returnbeat').first();
  // PREMISE: a return, one more handled than last time, both counts agreeing.
  await expect(ribbon).toContainText('4 of 7 handled');
  await expect(since).toHaveText(/1 more handled since you were here · 4 of 7 now/);
  await page.screenshot({ path: testInfo.outputPath('one-count-390-dark-at-load.png') });

  // The rain backup is added in another tab; this board adopts it while open.
  const other = await context.newPage();
  await other.goto('catfish-hero.png');
  await other.evaluate(() => {
    const evs = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
    evs[0] = { ...evs[0], rainPlan: 'Move it into the garage' };
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(evs));
  });
  await other.close();
  await expect(ribbon).toContainText('5 of 7 handled');

  // ONE COUNT: the line under the headline says the ribbon's number, and the
  // delta is counted from what she saw last time (3), not from the mount.
  await expect(since).toHaveText(/2 more handled since you were here · 5 of 7 now/);
  const counts = async () => (await page.locator('body').innerText()).match(/\b\d+ of \d+(?= (?:handled|now|parts))/g) || [];
  expect(new Set(await counts()), 'every "N of M" on the board is one count').toEqual(new Set(['5 of 7']));
  await page.screenshot({ path: testInfo.outputPath('one-count-390-dark-after-change.png') });

  // The next visit counts from the number she saw, read by the ribbon's reader.
  const snap = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SNAP);
  expect(snap.ready).toEqual({ done: 5, total: 7 });
});

// ── THE ALL-HANDLED WORDS (owner rulings (a), (c), (d), 12/6/2026) ────────────
// The owner's exact screen, made up: every plan part of a cookout handled once
// the rain backup lands, and a step 4 days late leading as part of a tight-
// timeline bunch (the plan was made after that step's window closed). The
// ribbon names its unit ("All 7 plan parts handled", the hairline's words), the
// return line says "all 7 now", and the bunch's step leads in its own words.
const FOOD_CHOICES = {"grill_master": "Designated grill master (uncle / family pitmaster)", "cooking_model": "Host does meat + key sides, family brings the rest", "drinks": "Add a grown-folks section (brown liquor + mixers, beer)", "music": "Curated playlist + good speaker", "game_day": "No — cookout only", "shade_seating": "Pop-up canopies + chairs", "fire_type": "Charcoal grill"};
const FOOD_GOT = Object.fromEntries(["p_beans", "p_buns", "p_burgers_dogs", "p_burgers_dogs_hotdogs", "p_burgers_dogs_links", "p_chicken", "p_cleanup", "p_cleanup_gloves", "p_cleanup_sanitizing", "p_condiments", "p_condiments_cheese", "p_condiments_hotsauce", "p_condiments_ketchup", "p_condiments_lettuce", "p_condiments_mustard", "p_condiments_onion", "p_condiments_pickles", "p_cornbread", "p_dessert", "p_dessert_cobbler", "p_dessert_poundcake", "p_foil_pans", "p_foil_pans_foil", "p_foil_pans_spoons", "p_fuel", "p_fuel_fluid", "p_greens", "p_grown_folks", "p_grown_folks_liquor", "p_grown_folks_mixers", "p_ice", "p_mac", "p_mac_cheese", "p_potato_salad", "p_red_drink", "p_red_drink_sugar", "p_ribs", "p_seasoning", "p_seasoning_marinade", "p_slaw", "p_soda_water", "p_soda_water_water", "p_tableware", "p_tableware_cups", "p_tableware_cutlery", "p_tableware_napkins", "p_togo", "p_togo_foil", "p_togo_zip"].map((id) => [id, true]));
const STEPS = [
  { id: 'pbt-all-count-t_grillmaster', task: "Name the grill master out loud; confirm they are in and have a backup", category: 'planning', phase: 'planning', leadDays: -21, done: true, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_grillmaster' } },
  { id: 'pbt-all-count-t_spread', task: "Map the spread: meat + mac & cheese, potato salad, baked beans, greens, cornbread, slaw, desserts — assign each to the person known for it", category: 'planning', phase: 'planning', leadDays: -14, done: true, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_spread' } },
  { id: 'pbt-all-count-t_invite', task: "Spread the word (group text / flyer); lock who is bringing what; confirm the potato salad is claimed by the trusted hands", category: 'planning', phase: 'guest', leadDays: -12, done: true, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_invite' } },
  { id: 'pbt-all-count-t_music', task: "Book the DJ or build the playlist (old-school R&B, line dances, grown-folks slow jams); test the speaker", category: 'planning', phase: 'logistics', leadDays: -10, done: true, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_music' } },
  { id: 'pbt-all-count-t_seating', task: "Confirm canopies, chairs, tables; reserve a shaded, comfortable spot for the elders and a dedicated spades table", category: 'planning', phase: 'logistics', leadDays: -10, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_seating' } },
  { id: 'pbt-all-count-t_weather', task: "Check the forecast; firm the headcount; confirm shade/rain plan", category: 'planning', phase: 'guest', leadDays: -3, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_weather' } },
  { id: 'pbt-all-count-t_nonperish_shop', task: "Drinks (red drink mix, soda, water, grown-folks section), fuel, disposables, foil pans, to-go containers, trash bags", category: 'planning', phase: 'shopping', leadDays: -3, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_nonperish_shop' } },
  { id: 'pbt-all-count-t_meat_shop', task: "Grill master buys ribs, chicken, burgers, dogs, links + the spread groceries", category: 'planning', phase: 'shopping', leadDays: -2, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_meat_shop' } },
  { id: 'pbt-all-count-t_ft_charcoal_buy', task: "Buy the charcoal — and a chimney starter if you do not own one; it is the difference between coals in 20 minutes and an hour of fussing", category: 'planning', phase: 'food', leadDays: -2, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_ft_charcoal_buy' } },
  { id: 'pbt-all-count-t_season', task: "Season / marinate the meat overnight; start slow-cooked items (greens, beans, ribs prep)", category: 'planning', phase: 'food', leadDays: -1, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_season' } },
  { id: 'pbt-all-count-t_cook_spread', task: "Cook the make-ahead spread: baked mac & cheese, potato salad, beans, greens, desserts", category: 'planning', phase: 'food', leadDays: -1, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_cook_spread' } },
  { id: 'pbt-all-count-t_setup', task: "Set up canopies + seating, coolers + ice, food + drink tables, spades table, music; light the pit early", category: 'event-day', phase: 'setup', leadDays: 0, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_setup' } },
  { id: 'pbt-all-count-t_grill', task: "Grill master fires the pit and works batches all afternoon; elders served first; bless the food before the plates go", category: 'event-day', phase: 'food', leadDays: 0, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_grill' } },
  { id: 'pbt-all-count-t_togo', task: "Set out foil pans + to-go containers so everybody can make a plate to take home", category: 'event-day', phase: 'food', leadDays: 0, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_togo' } },
  { id: 'pbt-all-count-t_cleanup', task: "Cool + scrape the grill, pack leftovers into to-go pans, bag trash + recycling, fold canopies/chairs", category: 'event-day', phase: 'cleanup', leadDays: 0, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_cleanup' } },
  { id: 'pbt-all-count-t_ft_charcoal', task: "Light the chimney about 30 minutes before you want to cook — coals need 15-25 of that just to ash over, and lighter fluid is faster but taints the food", category: 'event-day', phase: 'food', leadDays: 0, done: false, owner: '', provenance: { source: 'The Cookout playbook', taskId: 't_ft_charcoal' } },
];
const ALL = { ...EV, id: 'all-count', createdAt: dateIn(-1), dietaryNoted: true, foodChoices: FOOD_CHOICES, foodGot: FOOD_GOT, timeline: STEPS };
const SEATING = 'Confirm canopies, chairs, tables; reserve a shaded, comfortable spot for the elders and a dedicated spades table.';

test('all handled: "All 7 plan parts handled", "all 7 now", and the late step in its own words', async ({ page, context }, testInfo) => {
  await context.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
  await page.addInitScript(({ e, key }) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem(key, JSON.stringify({ seenAt: Date.now() - 3 * 3600e3, phase: 'pre_event', ready: { done: 5, total: 7 } }));
  }, { e: ALL, key: 'ngw-return-snap-all-count' });
  await page.goto('?elegant=1');
  await settled(page);
  const ribbon = page.locator('[data-pp-line]').first();
  const since = page.locator('.returnbeat').first();
  const hero = page.locator('.hero').first();
  await expect(ribbon).toContainText('6 of 7 handled');
  await expect(since).toHaveText(/^1 more handled since you were here · 6 of 7 now/);
  // (a) The bunch is led by the late step, and the headline is that step.
  await expect(hero.locator('h2.ask').first()).toHaveText(SEATING);
  await expect(hero).toContainText('4 days late');
  await expect(hero).not.toContainText('Catch up on this step');
  await expect(page.locator('[data-hero-status]')).toHaveText('The date is close.');
  await page.screenshot({ path: testInfo.outputPath('all-count-390-dark-step-led.png') });

  const other = await context.newPage();
  await other.goto('catfish-hero.png');
  await other.evaluate(() => {
    const evs = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
    evs[0] = { ...evs[0], rainPlan: 'Move it into the garage' };
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(evs));
  });
  await other.close();
  // (c) The ribbon's complete line names its unit; (d) the return line says "all".
  await expect(ribbon).toContainText('All 7 plan parts handled');
  await expect(since).toHaveText(/^2 more handled since you were here · all 7 now/);
  // The six-second beat names the same count in the same words (planPartsCount),
  // not a count of its own ("all 7 handled").
  await expect(page.locator('.verdict.beat')).toHaveText(/^That was the last one — all 7 plan parts handled\. /);
  expect(await page.locator('body').innerText()).not.toMatch(/7 of 7/);
  await page.screenshot({ path: testInfo.outputPath('all-count-390-dark-all-handled.png') });
});
