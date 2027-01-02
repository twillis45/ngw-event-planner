// The Dinner Party menu step (1/2/2027): the diets call asks "How many?" where it is answered, and the menu card says the list's own menu.
// The lib rules are src/lib/__tests__/theDinnerMenuStep.test.js.
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';
import { dateIn, settled, partSurface, openSectionByName, partStep } from './fixtures.mjs';

const BASE = previewUrl(Number(process.env.PW_BASE_PORT || 5233));
const ev = (over = {}) => ({ id: 'ev-menu', name: 'Backyard supper', type: 'Dinner Party', date: dateIn(9), startTime: '18:00', startTimeSource: 'host', venue: 'My house', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', totalBudget: 600, guestMode: 'count', guestCount: 8, guestEstimate: 8, guestCountSource: 'host', guestCountLocked: true, createdAt: dateIn(-200), foodChoices: { help: 'Fully DIY', format: 'Family-style', alcohol: 'Wine + one cocktail' }, ...over });
const ANSWERED = { dietaryNoted: true, allergiesNoted: true };
const SHOTS = process.env.MENU_SHOTS;

const open = async (page, e, query) => {
  await page.addInitScript(([seed]) => {
    if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([seed]));
    localStorage.setItem('ngw-hostv2-last-event', seed.id);
    localStorage.setItem('ngw-theme', 'light');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, [e]);
  await page.goto(`${BASE}${query}`);
  // "One thing first" stands in front in the depth look only.
  if (query) await page.getByRole('button', { name: 'Open the plan' }).click();
  await expect(page.locator('[data-neu-calm]')).toHaveCount(0);
  await settled(page);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const shot = async (page, name) => {
  if (!SHOTS) return;
  const card = page.locator('[data-menu-lock]').filter({ visible: true }).last();
  if (await card.count()) await card.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

// "Calls to make" (under the Next step) > the named row.
const toCall = async (page, name) => {
  if (page.viewportSize().width < 1000) {
    // The phone: Your plan.
    await page.getByRole('button', { name: 'Your plan', exact: true }).filter({ visible: true }).first().click();
    await settled(page);
    await page.getByRole('button', { name: /^Calls to make Open choices/ }).click();
  } else await page.getByRole('button', { name: /^Calls to make/ }).filter({ visible: true }).first().click();
  await settled(page);
  await page.getByRole('button', { name }).filter({ visible: true }).last().click();
  await settled(page);
};
// The Next step key on the menu step opens the menu page.
const toMenu = async (page) => {
  await page.getByRole('button', { name: /^(Settle it|Make the call)/ }).first().click();
  await settled(page);
  return page.locator('[data-menu-lock]');
};

for (const [look, query] of [['flat', ''], ['depth', '?neu=1']]) {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    test.describe(`${look} ${viewport.width}px`, () => {
      test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } });
      const tag = `${look}-${viewport.width}x${viewport.height}-light`;

      test('the diets call asks how many, and stays while she counts', async ({ page }) => {
        await open(page, ev(), query);
        await toCall(page, /Diets and preferences/);
        await page.getByRole('button', { name: /^Vegetarian/ }).or(page.getByRole('checkbox', { name: /^Vegetarian/ })).filter({ visible: true }).first().click();
        const go = page.locator('[data-calls-go]').filter({ visible: true }).filter({ hasText: /Go with/ });
        if (await go.count()) await go.first().click();
        await settled(page);
        const ask = page.locator('[data-meal-count="Vegetarian"]').filter({ visible: true }).last();   // the sheet draws over the page
        await expect(ask).toContainText('How many vegetarian guests?');
        expect((await stored(page)).dietCounts?.Vegetarian).toBeUndefined();
        await ask.scrollIntoViewIfNeeded();
        const answer = (name) => page.getByRole('checkbox', { name }).or(page.locator('button[aria-pressed]', { hasText: name })).filter({ visible: true }).last();
        await expect(answer(/^Vegetarian/)).toBeVisible();
        expect(await answer(/^Vegetarian/).evaluate((el) => el.getAttribute('aria-checked') || el.getAttribute('aria-pressed'))).toBe('true');
        await expect(page.locator('[data-calls-go]').filter({ visible: true, hasText: 'Not sure yet' })).toHaveCount(0);
        if (query) {
          // The question on its own line, the stepper under it, both inside the row.
          const [row, q, step] = await ask.evaluate((el) => [el, el.querySelector('.dm-q'), el.querySelector('.dm-step')].map((n) => n.getBoundingClientRect().toJSON()));
          expect(step.top).toBeGreaterThanOrEqual(q.bottom);
          expect(step.right).toBeLessThanOrEqual(row.right);
          await expect(page.locator('[data-calls-go]').filter({ visible: true, hasText: 'Done' }).last()).toBeDisabled();
        }
        await shot(page, `diets-how-many-${tag}`);
        const plus = ask.getByRole('button', { name: 'More vegetarian guests' });
        await plus.click();
        await settled(page);
        await plus.click();
        await settled(page);
        await expect(ask.locator('output')).toHaveText('2');
        expect((await stored(page)).dietCounts.Vegetarian).toBe(2);
        await page.getByRole(query ? 'checkbox' : 'button', { name: /^Halal/ }).filter({ visible: true }).last().click();
        if (query) await page.locator('[data-calls-go]').filter({ visible: true, hasText: /Go with/ }).last().click();
        await expect.poll(async () => (await stored(page)).foodChoices.dietary).toEqual(['Vegetarian', 'Halal']);
        await settled(page);
        await answer(/^Vegetarian/).evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await shot(page, `diets-two-ticked-${tag}`);
      });

      test('the menu card says the list, changes the main, and locks', async ({ page }) => {
        await open(page, ev({ ...ANSWERED, dietCounts: { Vegetarian: 2 } }), query);
        await expect(page.getByRole('heading', { name: 'Is this your menu?' }).filter({ visible: true }).first()).toBeVisible();
        await shot(page, `next-step-${tag}`);
        const card = await toMenu(page);
        await expect(card).toContainText('Here’s your menu');
        await expect(card).toContainText('Main: Beef short rib');
        await expect(card).toContainText('For 2 vegetarians: Mushroom & lentil wellington');
        await expect(card).toContainText('Sides: Roast potatoes, Roasted vegetables, Salad greens');
        await expect(card.locator('input, textarea')).toHaveCount(0);
        await expect(page.locator('[data-food-section="choices"]').filter({ visible: true }).last().locator('.fstat', { hasText: 'Menu' })).not.toContainText('all set');
        await shot(page, `menu-open-${tag}`);
        await card.getByRole('button', { name: 'Change the main' }).click();
        await shot(page, `menu-change-${tag}`);
        await card.getByRole('button', { name: 'Pork tenderloin' }).click();
        await expect(card).toContainText('Main: Pork tenderloin');
        await expect(page.getByText('Main changed to Pork tenderloin.').first()).toBeVisible();
        await card.getByRole('button', { name: 'Lock the menu' }).click();
        await expect(card).toContainText('Menu locked');
        await expect(card).toContainText('Main: Pork tenderloin');
        expect((await stored(page)).menuLocked).toBe(true);
        await shot(page, `menu-locked-${tag}`);
        await page.getByRole('button', { name: 'Undo' }).first().click();
        await expect.poll(async () => !!(await stored(page)).menuLocked).toBe(false);
        await card.getByRole('button', { name: 'Change the main' }).click();
        await card.getByRole('button', { name: 'I’m making something else' }).click();
        const box = page.locator('[data-food-add-name]');
        await box.fill('Lasagna');
        await page.locator('[data-food-add-commit]').click();
        await expect(card).toContainText('Main: Lasagna');
        await expect(card).not.toContainText('Beef');
        await shot(page, `menu-own-main-${tag}`);
        expect((await stored(page)).foodSkip.p_protein).toBe(true);
      });

      test('pork chosen before Halal: the card offers no pork main, and locks the one it shows', async ({ page }) => {
        const saved = ev({ ...ANSWERED, foodSwap: { p_protein: 'Pork tenderloin' }, menuLocked: true });
        await open(page, { ...saved, foodChoices: { ...saved.foodChoices, dietary: ['Halal'] } }, query);
        const card = await toMenu(page);
        await expect(card).toContainText('Main: Beef short rib');
        // The one line that says why; its words are pinned in src/lib/__tests__/theDinnerMenuStep.test.js.
        const why = card.locator('[data-pork-off]');
        await expect(why).toContainText('halal guests');
        expect((await card.innerText()).replace(await why.innerText(), '')).not.toMatch(/pork/i);
        await expect(card).not.toContainText('Menu locked');
        await shot(page, `menu-pork-then-halal-${tag}`);
        await card.getByRole('button', { name: 'Lock the menu' }).click();
        await expect(card).toContainText('Menu locked');
        await expect(card).toContainText('Main: Beef short rib');
        await expect(card.locator('[data-pork-off]')).toHaveCount(0);
        const after = await stored(page);
        expect([after.menuLocked, after.foodSwap]).toEqual([true, {}]);
      });

      // Owner 1/2/2027: charcuterie is set aside at a halal table, and Bring back holds. The rule is pinned in src/lib/__tests__.
      const toList = async (page, e) => {
        await open(page, e, query);
        await openSectionByName(page, /Food & supplies|Food/);
        await settled(page);
        await page.getByRole('button', { name: 'Shop the list', exact: true }).filter({ visible: true }).first().click();
        await settled(page);
        // In depth the key opens the first item over the list: close it, as she would.
        const item = page.locator('.neu-item-sheet');
        if (query) await item.getByRole('button', { name: 'Done', exact: true }).click();
        await expect(item).toHaveCount(0);
        return {
          row: (label) => page.locator(`button[aria-label="${label}"]`).filter({ visible: true }).last(),
          none: (label) => expect(page.locator(`button[aria-label="${label}"]`).filter({ visible: true })).toHaveCount(0),
        };
      };

      test('a halal table: the board waits on the list, its cheese stays, and Bring back keeps the board', async ({ page }) => {
        const saved = ev(ANSWERED);
        const list = await toList(page, { ...saved, foodChoices: { ...saved.foodChoices, dietary: ['Halal'] } });
        await expect(list.row('Mark Cheese for the board bought')).toBeVisible();
        await list.none('Bring back Cheese for the board');
        await list.row('Bring back Charcuterie board').click();
        await list.none('Bring back Charcuterie board');
        await expect(list.row('Mark Charcuterie board bought')).toBeVisible();
        expect((await stored(page)).foodSkip.p_appetizer).toBe(false);
      });

      // Review 3: the rule, not she, set the board aside, so her cheese comes back alone.
      test('a halal table: the cheese she skipped comes back without the board', async ({ page }) => {
        const saved = ev({ ...ANSWERED, foodSkip: { p_appetizer_cheese: true } });
        const list = await toList(page, { ...saved, foodChoices: { ...saved.foodChoices, dietary: ['Halal'] } });
        await list.row('Bring back Cheese for the board').click();
        await expect(list.row('Mark Cheese for the board bought')).toBeVisible();
        await expect(list.row('Bring back Charcuterie board')).toBeVisible();
        expect((await stored(page)).foodSkip).toEqual({});
      });

      // Review 4: her skip on the board is cleared, and the halal guest added since still holds it: her cheese is the only yes.
      test('a board she skipped, then a halal guest: the cheese comes back and the board waits', async ({ page }) => {
        const saved = ev({ ...ANSWERED, foodSkip: { p_appetizer: true } });
        const list = await toList(page, { ...saved, foodChoices: { ...saved.foodChoices, dietary: ['Halal'] } });
        await list.row('Bring back Cheese for the board').click();
        await expect(list.row('Mark Cheese for the board bought')).toBeVisible();
        await expect(list.row('Bring back Charcuterie board')).toBeVisible();
        await expect(page.getByText('Cheese for the board is back in the total.').first()).toBeVisible();
        expect((await stored(page)).foodSkip).toEqual({});
      });

      // Review 2: a part of a skipped dish comes back only with the dish, so its Bring back brings both.
      test('a board she skipped comes back from its cheese', async ({ page }) => {
        const list = await toList(page, ev({ ...ANSWERED, foodSkip: { p_appetizer: true } }));
        await list.row('Bring back Cheese for the board').click();
        await list.none('Bring back Cheese for the board');
        await expect(list.row('Mark Cheese for the board bought')).toBeVisible();
        await expect(list.row('Mark Charcuterie board bought')).toBeVisible();
        expect((await stored(page)).foodSkip).toEqual({});
      });

      test('with allergies open the card asks about them in place of the lock', async ({ page }) => {
        await open(page, ev({ dietaryNoted: true }), query);
        // With allergies open the menu waits in Calls, so it is reached from Food.
        await openSectionByName(page, /Food & supplies|Food/);
        await settled(page);
        await (await partStep(page, 'food', 'menu')).click({ force: true });
        await settled(page);
        const card = page.locator('[data-menu-lock]');
        await expect(card).toContainText('Ask about allergies first');
        await expect(card.getByRole('button', { name: 'Lock the menu' })).toHaveCount(0);
        await shot(page, `menu-allergies-${tag}`);
        await card.getByRole('button', { name: 'Ask about allergies first' }).click();
        await expect(page.locator('[data-allergy-decision]')).toBeInViewport();
        expect((await stored(page)).menuLocked).toBeFalsy();
      });
    });
  }
}
