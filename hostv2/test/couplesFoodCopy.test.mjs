// ─── TWO COPY CONTRADICTIONS ON THE FOOD PAGE (couple trip, ?neu=1, 12/17/2026) ───
// 1. A stay that serves the meals (all-inclusive, a cruise) must not say the day needs a caterer or food people bring: the meals come with the stay.
// 2. A trip's Food page subtitle must not say "Menu" or "shopping list" when its lit key names meal questions: it is the plan row's own note.
// The owners are stayTypes.noKitchenWords (the card and the sheet line) and sectionDirectory.foodPageSub (the subtitle). e2e twin: e2e/couplesFoodReading.spec.mjs.
import { describe, it, expect } from 'vitest';
import { STAY_TYPES, noKitchenWords } from '@app/lib/stayTypes';
import { foodPageSub, rowVoice } from '@app/lib/sectionDirectory';
import { stepReading } from '@app/lib/partPath';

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
  // 12/17/2026: a couple eating out at a hotel or on a day trip needs no caterer and no dishes to bring either.
  for (const s of STAY_TYPES.filter((x) => x.meals !== 'all' && x.kitchen === false)) {
    it(`${s.id}: a trip with no kitchen and no meals offers no doors and says you will eat out`, () => {
      const w = noKitchenWords(couple({ stayType: s.id }));
      expect(w.card.doors, 'no Who brings what / Hire a caterer doors').toBe(false);
      expect(w.card.title).toBe('Nothing to shop for');
      expect(`${w.card.title} ${w.card.line} ${w.sheet}`).not.toMatch(/caterer|ready to eat|ready-to-eat|hire/i);
      expect(w.card.line).toMatch(/eat out/i);
      expect(`${w.figure} ${w.line} ${w.card.line} ${w.sheet}`, 'the British word is gone').not.toMatch(/eaten/i);
      expect(w.figure).toBe('Dining out');
      expect(w.card.line).toMatch(/Food across the trip/);
    });
    it(`${s.id}: the same stay on a party that is not a trip keeps its doors`, () => {
      const w = noKitchenWords({ ...cookout, stayType: s.id });
      expect(w.card.doors).toBe(true);
      expect(w.card.title).toBe('No shopping list here');
    });
  }
});

describe('3. a step with no value reads as its question alone', () => {
  it('a bare dash or nothing: no dash, no dot', () => {
    expect(stepReading({ val: '—', sub: 'Which meals are cooked in?' })).toBe('Which meals are cooked in?');
    expect(stepReading({ val: '', sub: 'Which meals are cooked in?' })).toBe('Which meals are cooked in?');
    expect(stepReading({ sub: 'Which meals are cooked in?' })).toBe('Which meals are cooked in?');
  });
  it('a real value still leads', () => expect(stepReading({ val: '3 lines', sub: 'Which meals are cooked in?' })).toBe('3 lines · Which meals are cooked in?'));
  it('a value alone is itself', () => expect(stepReading({ val: '3 lines' })).toBe('3 lines'));
});

describe('2. the Food page subtitle says what the trip row says', () => {
  for (const s of STAY_TYPES) {
    it(`${s.id}: no Menu, no shopping list`, () => expect(foodPageSub(couple({ stayType: s.id }))).not.toMatch(/menu|shopping list/i));
  }
  it('a trip with no stay recorded reads the same', () => expect(foodPageSub(couple({}))).toBe(rowVoice(couple({}), 'food').sub));
  it('a cookout keeps its words', () => expect(foodPageSub(cookout)).toBe('Menu, shopping list and who brings what'));
});
