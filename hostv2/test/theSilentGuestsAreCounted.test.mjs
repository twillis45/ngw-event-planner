import { describe, it, expect } from 'vitest';
import { guestsSilentOnDiet } from '../../src/lib/dietRows.js';
describe('guestsSilentOnDiet', () => {
  it('counts the guests who are coming (or not answered) and have given no dietary word', () => {
    const ev = { guests: [{ name: 'A', rsvp: 'yes', needs: 'nut allergy' }, { name: 'B', rsvp: 'yes' }, { name: 'C', rsvp: 'no' }, { name: 'D' }, { name: 'E', rsvp: 'yes', meal: 'Vegetarian' }, { name: 'F', rsvp: 'maybe', diets: ['Vegan'] }] };
    expect(guestsSilentOnDiet(ev)).toBe(2);
    expect(guestsSilentOnDiet({ guests: [] })).toBe(0);
    expect(guestsSilentOnDiet({})).toBe(0);
  });
});
