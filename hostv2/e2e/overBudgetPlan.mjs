// The over-budget plan and its boot, shared by the over-budget panel's specs.
import { expect, settled, quietDateIn } from './fixtures.mjs';

// Friendsgiving for 15 at $200, the menu set: the plan's own lines come to
// more than the budget (the overrun fixture of
// src/lib/__tests__/aChoiceThatSetsTheCostLeadsTheOverrun.test.js).
export const OVER_PLAN = {
  id: 'bop-fg', name: 'My Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host',
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', totalBudget: 200, dietaryNoted: true, allergiesNoted: true,
  foodChoices: {
    hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish',
    main_dish: 'Roast turkey',
    drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free',
  },
};

export const bootOver = async (page, shell, ev = OVER_PLAN) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(`?elegant=1&shell=${shell}`);
  await settled(page);
  await expect(page.getByText('Bring the plan inside your budget.').first()).toBeVisible({ timeout: 15000 });
};

// The one visible panel (the hero's or Where you stand's).
export const visiblePanel = async (page) => {
  const all = page.locator('[data-bop]');
  const n = await all.count();
  const shown = [];
  for (let i = 0; i < n; i++) if (await all.nth(i).isVisible()) shown.push(all.nth(i));
  return shown;
};

