// ─── TWO COPY CONTRADICTIONS ON THE FOOD PAGE (couple trip, ?neu=1, 12/17/2026) ───
// 1. A stay that serves the meals (all-inclusive, a cruise) must not say the day needs a caterer or food people bring: the meals come with the stay.
// 2. A trip's Food page subtitle must not say "Menu" or "shopping list" when its lit key names stay questions: it is the plan row's own note.
// The owners are stayTypes.noKitchenWords (the card and the sheet line) and sectionDirectory.foodPageSub (the subtitle). e2e twin: e2e/couplesFoodReading.spec.mjs.
import { describe, it, expect } from 'vitest';
import { STAY_TYPES, noKitchenWords } from '@app/lib/stayTypes';
import { foodPageSub, rowVoice } from '@app/lib/sectionDirectory';

const couple = (extra) => ({ id: 'c1', type: 'Couples Trip', isDestination: true, date: '2027-06-04', endDate: '2027-06-07', guestCount: 2, foodChoices: {}, guests: [], timeline: [], vendors: [], budget: [], ...extra });
const cookout = { id: 'k1', type: 'Backyard BBQ', date: '2027-06-04', guestCount: 20, foodChoices: {}, guests: [], timeline: [], vendors: [], budget: [] };

describe('1. a stay that serves the meals never offers a caterer', () => {
  for (const s of STAY_TYPES.filter((x) => x.meals === 'all')) {
    it(`${s.id}: the card says the meals come with the stay, with no doors`, () => {
      const c = noKitchenWords(couple({ stayType: s.id })).card;
      expect(c.doors, 'no Who brings what / Hire a caterer doors').toBe(false);
      expect(`${c.title} ${c.line} ${noKitchenWords(couple({ stayType: s.id })).sheet}`).not.toMatch(/caterer|ready to eat|ready-to-eat|restaurant|hire/i);
      expect(c.line).toMatch(/serves the meals|meals (are|come)/i);
    });
  }
  for (const s of STAY_TYPES.filter((x) => x.meals !== 'all' && x.kitchen === false)) {
    it(`${s.id}: a stay with no kitchen and no meals keeps its card and doors`, () => {
      const c = noKitchenWords(couple({ stayType: s.id })).card;
      expect(c.doors).toBe(true);
      expect(c.title).toBe('No shopping list here');
    });
  }
});

describe('2. the Food page subtitle says what the trip row says', () => {
  for (const s of STAY_TYPES) {
    it(`${s.id}: no Menu, no shopping list`, () => expect(foodPageSub(couple({ stayType: s.id }))).not.toMatch(/menu|shopping list/i));
  }
  it('a trip with no stay recorded reads the same', () => expect(foodPageSub(couple({}))).toBe(rowVoice(couple({}), 'food').sub));
  it('a cookout keeps its words', () => expect(foodPageSub(cookout)).toBe('Menu, shopping list and who brings what'));
});
