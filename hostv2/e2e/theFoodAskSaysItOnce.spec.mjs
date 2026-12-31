// ─── THE FOOD ASK SAYS ITSELF ONCE, AND SAYS WHAT IT ASKS (audit 2 lane A P2) ──
//
// P2-2: the generic cook / cater / potluck ask printed "How you handle the food
// shapes both the budget and your day-of workload." twice, one above the other.
// P2-1: "Decide the menu." headlined food asks that are not about the menu —
// The Cookout's grill master among them. The headline is the call's own question.
import { test, expect, dateIn, settled } from './fixtures.mjs';

const seed = (type, id, extra) => ({
  id, name: 'Food ' + type, type, date: dateIn(70),
  guestMode: 'count', guestCount: 12, guestCountSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX',
  startTime: '18:00', startTimeSource: 'host', totalBudget: 60000,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: new Date().toISOString(),
  ...extra,
});
const boot = async (page, ev, look = '') => {
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&noanalytics=1' + look);
  await settled(page);
  await page.locator('.escreen.on h2.ask').first().waitFor();
};
// Walk the hero until it shows the food ask (a decopt row naming a food option).
const toFoodAsk = async (page, re) => {
  for (let k = 0; k < 8; k++) {
    const hero = page.locator('.escreen.on').first();
    if (await hero.locator('.decopt').filter({ hasText: re }).count()) return hero;
    const pick = page.locator('[data-pick-go]:visible');
    if (await pick.count()) { await pick.first().click(); await page.waitForTimeout(600); continue; }
    const mini = hero.locator('button.mini').filter({ hasText: /^Start at /i });
    if (await mini.count()) { await mini.first().click(); await page.waitForTimeout(600); continue; }
    const opt = hero.locator('button.decopt');
    if (await opt.count()) { await opt.first().click(); await page.waitForTimeout(600); continue; }
    break;
  }
  return null;
};

test('the generic food ask says its reason once', async ({ page }) => {
  await boot(page, seed('Client Dinner', 'ev-food-once'));
  const hero = await toFoodAsk(page, /We’ll cook it/);
  expect(hero, 'the generic food ask reached the hero').not.toBeNull();
  const text = await hero.innerText();
  expect(text.split('How you handle the food shapes').length - 1).toBeLessThanOrEqual(1);
});

test('the grill-master ask is headlined by its own question', async ({ page }) => {
  await boot(page, seed('The Cookout', 'ev-food-grill'));
  const hero = await toFoodAsk(page, /grill/i);
  expect(hero, 'the grill-master ask reached the hero').not.toBeNull();
  await expect(hero.locator('h2.ask')).not.toHaveText(/^Decide the menu\.?$/);
});

// THE RULED CARD SAYS ITS CALL ONCE (polish, 11/22/2026). Its record line names
// the call beside its count (owner's iPad ruling, 11/21/2026); the headline was
// that same question again ("Who cooks what?" over "Who cooks what? · 2 open"),
// or "Decide the menu." over a cook/cater/potluck call. It is now the food
// calls themselves.
test('the ruled food card names its call once, under a food-calls headline', async ({ page }) => {
  await boot(page, seed('Friendsgiving', 'ev-food-ruled'));
  const hero = page.locator('.escreen.on').first();
  await expect(hero.getByText(/^Who cooks what\? · \d+ open$/)).toBeVisible();
  await expect(hero.locator('h2.ask')).toHaveText(/^Make the food calls?\.$/);
  expect((await hero.innerText()).split('Who cooks what?').length - 1).toBe(1);
});

test('a cook, cater or potluck call is not headlined "Decide the menu."', async ({ page }) => {
  // The allergy ask comes first and is its own answer (owner, 12/22/2026: diets never settle allergies), so the seed carries it and the food ask is the one on the hero.
  await boot(page, seed('Dinner Party', 'ev-food-trio', { allergiesNoted: true }));
  const hero = page.locator('.escreen.on').first();
  await expect(hero.locator('.decopt').filter({ hasText: /We’ll cook it/ })).toBeVisible();
  await expect(hero.locator('h2.ask')).not.toHaveText(/Decide the menu/);
  await expect(hero.locator('h2.ask')).toHaveText('Who’s making the food?');
});

// ONE ITEM IS ONE ITEM (audit 2 lane A P2-3, 11/22/2026): Client Dinner read
// "Open the menu (1 items) ›".
test('the spread link counts one item as one item', async ({ page }) => {
  await boot(page, seed('Client Dinner', 'ev-food-one-item'));
  const hero = await toFoodAsk(page, /We’ll cook it/);
  expect(hero, 'the food ask reached the hero').not.toBeNull();
  const link = hero.locator('.spread-link').first();
  await expect(link).toBeVisible();
  await expect(link).not.toHaveText(/\(1 items\)/);
  await expect(link).toHaveText(/^Open the menu \((1 item|([2-9]|\d{2,}) items)\) ›$/);
});

// THE PICK IS SAID ONCE AND TOLD, NOT TAPPED (live preview 749311c5f, 12/28/2026). "Fully DIY is the default…" was
// printed above the answers and again on our pick's own card, one above the other; and the card and "Go with fully DIY"
// were two buttons for one act. Where that button shows, the card is a note and the button is the one control.
// Since the styling diag of 12/31/2026 (owner: "Don't think it's consistent") the note wears the option row's look in the depth look:
// raised, with its radio lit. It is still no control: no button, no pointer, nothing on tap.
for (const look of ['&neu=1', '']) for (const [w, h] of [[390, 844], [834, 1194], [1194, 834], [1440, 900]]) {
  test(`our pick is a note said once, ${look ? 'depth look' : 'classic'} ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    // 25 days out this dinner's hero is already the DIY-or-help call: nothing is tapped to reach it.
    await boot(page, seed('Dinner Party', 'ev-food-diy', { allergiesNoted: true, date: dateIn(25) }), look);
    const hero = page.locator('.escreen.on').first();
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    const pick = hero.locator('.decopt.pick');
    await expect(pick).toContainText('Fully DIY');
    await expect(pick).toContainText('our pick');
    expect((await hero.innerText()).split('Fully DIY is the default').length - 1, 'the reason, as printed on the hero').toBe(1);
    await expect(pick).toContainText('Fully DIY is the default');
    await expect(pick).toHaveAttribute('role', 'note');
    const flat = await pick.evaluate((el) => { const c = getComputedStyle(el); return { tag: el.tagName, shadow: c.boxShadow, bg: c.backgroundImage + ' ' + c.backgroundColor,
      cursor: c.cursor, border: parseFloat(c.borderTopWidth) + parseFloat(c.borderBottomWidth), stops: el.querySelectorAll('button, a, [tabindex]').length, radio: !!el.querySelector('.optdot') }; });
    expect(flat).toMatchObject({ tag: 'DIV', cursor: 'default', stops: 0, radio: true });
    // Flat in the classic look; raised like its sibling rows in the depth look.
    if (look) { expect(flat.shadow).not.toBe('none'); expect(flat.border).toBe(0); } else expect(flat.shadow).toBe('none');
    // One control takes the pick.
    await expect(page.locator('[data-pick-go]:visible')).toHaveCount(1);
    await expect(page.locator('[data-pick-go]:visible')).toContainText(/Go with fully DIY/i);
    // The attention ring never points at the note.
    await page.waitForTimeout(700);
    await expect(page.locator('[data-told][data-cue]')).toHaveCount(0);
    // A tap on the note settles nothing.
    const before = await page.evaluate(() => localStorage.getItem('ngw-hostv2-custom-events'));
    await pick.click();
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => localStorage.getItem('ngw-hostv2-custom-events'))).toBe(before);
    await expect(pick).toContainText('Fully DIY');
  });
}
