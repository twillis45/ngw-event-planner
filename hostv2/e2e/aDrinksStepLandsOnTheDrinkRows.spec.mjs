// ─── A DRINKS STEP LANDS ON THE DRINK ROWS (owner, 12/25/2026) ───────────────
// "Ask who's bringing the drinks" on Next step opened the Food part page: no
// Bringing section, no drink row, no name picker. A step or link that asks who
// is bringing something opens the food sheet on Bringing; one that names drinks
// lands with the drink rows in view (the host's own drinks included).
import { test, expect, settled, sheetSettled, dateIn, openSectionByName, checklistActionByTitle } from './fixtures.mjs';

test.use({ hasTouch: true });

const CASES = [
  { name: 'watch party, guests bring drinks', type: 'Football Watch Party', potluck: 'Host feeds, guests bring drinks', step: 't_bring_drinks', label: 'Ask who’s bringing the drinks' },
  { name: 'watch party, potluck snacks', type: 'Football Watch Party', potluck: 'Potluck snacks', step: 't_bring_snacks', label: 'Ask who’s bringing snacks and drinks', checklist: true },
  { name: 'backyard BBQ, guests bring drinks', type: 'Get-Together', potluck: 'Host grills, guests bring drinks', step: 't_bring_drinks', label: 'Ask who’s bringing the drinks' },
  { name: 'backyard BBQ, potluck sides', type: 'Get-Together', potluck: 'Potluck sides', step: 't_bring_sides', label: 'Ask who’s bringing sides and drinks', checklist: true },
];
// Every food call answered, so the seeded step is what Next step asks.
const CALLS = { 'Football Watch Party': { major_event: 'Super Bowl', tourney_span: 'Just this game/match', reg_sport: 'Football (NFL)', ppv_cost: 'Host covers it', menu: 'Wings + chips/dip', alcohol: 'Beer + soda + water', screen: 'Living-room TV', cook_method: 'Oven or stovetop indoors' },
  'Get-Together': { food_style: 'Host grills everything', menu: 'Burgers + dogs', alcohol: 'Beer + soda + water', shade: 'Existing patio/shade', fire_type: 'Charcoal grill' } };
// The dish step's sentence is past what a key holds (WORK_KEY_MAX, 12/30/2026), so its key wears the act's own label (lib/stepTarget BRINGING) under the ask.
const DISH_ASK = 'Ask who is bringing which dish.';
const DISH_KEY = 'Name who’s bringing what';
const VIEWPORTS = [[390, 844], [820, 1180], [690, 1000]];

const boot = async (page, c, query = '') => {
  const id = 'e2e-drinks';
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, {
    id, name: 'Game day', type: c.type, date: dateIn(2), startTime: '15:00', createdAt: dateIn(-20),
    venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
    guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', totalBudget: 900,   // over what 20 guests cost with their tables counted, or the overspend leads
    budget: [], vendors: [],
    guests: [{ id: 'g1', name: 'Ana Reyes', rsvp: 'yes' }], foodChoices: { ...CALLS[c.type], potluck: c.potluck },
    allergiesNoted: true,
    timeline: [{ id: `pbt-${id}-${c.step}`, task: c.label, leadDays: -7, week: '1 week out', done: false, owner: '', category: 'guest', phase: 'guest' },
      // Two steps added 12/31/2026 (J5 allergies, J1 tables for 20; owner/wave3/WORDING.md, approved); done, so the drinks step leads.
      { id: `pbt-${id}-hs-allergy`, task: 'Ask about food allergies', leadDays: -14, done: true, category: 'planning', phase: 'food' },
      { id: `pbt-${id}-hs-size-tables`, task: 'Count the tables and chairs', leadDays: -14, done: true, category: 'planning', phase: 'planning' }],
  });
  await page.goto(`?elegant=1${query}`);
  await settled(page);
};

// One test per step, walking the three sizes; soft, so a failure names every size that misses.
for (const c of CASES) {
  test(`${c.name}: the step tap lands on the drink rows at 390x844, 820x1180 and 690x1000`, async ({ page }) => {
    if (c.checklist) test.slow(); // two landings at each of three sizes
    await boot(page, c);
    for (const [width, height] of VIEWPORTS) {
      const at = `${width}x${height}`;
      await page.setViewportSize({ width, height });
      await page.reload();
      await settled(page);
      if (c.checklist) await expect(page.getByRole('heading', { name: DISH_ASK, exact: true })).toBeVisible();
      await page.getByRole('button', { name: c.checklist ? DISH_KEY : c.label, exact: true }).filter({ visible: true }).first().tap();
      await sheetSettled(page);
      if (c.checklist) {
        await expect.soft(page.locator('.sheet [data-bringer-row]').first(), `dish row in view at ${at}`).toBeInViewport({ ratio: 1 });
        await page.reload();
        await settled(page);
        await openSectionByName(page, 'Your checklist');
        await sheetSettled(page);
        // Opened by the step's own words: its button's label is on the dish step too.
        await (await checklistActionByTitle(page, c.label)).tap();
        await sheetSettled(page);
      }
      const drink = page.locator('.sheet [data-food-section="bringing"] [data-bringer-row^="p_drinks"]').first();
      await expect.soft(drink, `drink row in view at ${at}`).toBeInViewport({ ratio: 1 });
      // The one landing helper put it there: focused, with the halo (owner 12/13/2026).
      await expect.soft(drink, `drink row focused at ${at}`).toBeFocused();
      await expect.soft(drink, `drink row ringed at ${at}`).toHaveAttribute('data-landed', '');
      // Her own drinks (no friend carries them on these steps) show without a tap on the door.
      if (c.checklist) await expect.soft(page.locator('.sheet [data-yours-door]'), `own rows unfolded at ${at}`).toHaveCount(0);
      if (process.env.DK_SHOTS) await page.screenshot({ path: `${process.env.DK_SHOTS}/${c.type.replace(/\W+/g, '')}-${c.step}-${at}.png` });
      if (!(await drink.count())) continue;
      // The row's name picker opens on a tap and is in view too.
      await drink.tap();
      await expect.soft(page.locator('.sheet').getByLabel(/Who is bringing/), `name picker in view at ${at}`).toBeInViewport({ ratio: 1 });
    }
  });
}

// The halo (drawn under ?neu=1) is 2px wide and 3px off the row: it may not cross the sentence over the first row (12/26/2026).
test('the landing ring clears the sentence above the drink rows at 390x844, 820x1180 and 690x1000', async ({ page }) => {
  const c = CASES[0];
  await boot(page, c, '&neu=1');
  for (const [width, height] of VIEWPORTS) {
    const at = `${width}x${height}`;
    await page.setViewportSize({ width, height });
    await page.reload();
    await settled(page);
    // The depth look opens on its one-thing-first card; it is closed once per session.
    const plan = page.getByRole('button', { name: 'Open the plan' });
    if (await plan.waitFor({ timeout: 4000 }).then(() => true, () => false)) { await plan.tap(); await settled(page); }
    await page.getByRole('button', { name: c.label, exact: true }).filter({ visible: true }).first().tap();
    await sheetSettled(page);
    const row = page.locator('.sheet [data-food-section="bringing"] [data-bringer-row^="p_drinks"]').first();
    await expect(row, `ringed at ${at}`).toHaveAttribute('data-landed', '');
    // Read off the page: the ring's own reach and the sentence's box.
    const clear = await row.evaluate((el) => {
      const st = getComputedStyle(el);
      const text = el.closest('[data-food-section]').querySelector('p.grounding').getBoundingClientRect();
      return { style: st.outlineStyle, gap: el.getBoundingClientRect().top - parseFloat(st.outlineOffset) - parseFloat(st.outlineWidth) - text.bottom };
    });
    expect(clear.style, `a ring is drawn at ${at}`).not.toBe('none');
    expect.soft(clear.gap, `ring top below the sentence at ${at}`).toBeGreaterThanOrEqual(0);
    if (process.env.DK_SHOTS) await page.screenshot({ path: `${process.env.DK_SHOTS}/ring-${at}.png` });
  }
});
