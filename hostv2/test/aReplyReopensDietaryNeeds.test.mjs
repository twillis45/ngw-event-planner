// ─── C24 · A NEW ALLERGY REOPENS IT (canvas C24, ?neu=1) ─────────────────────────────────────────
// Dietary needs was noted; a guest then replies with one it did not cover. The page says who, what, and that the step
// is open again, with the noted needs beside the new one. Pure; the food page only draws what this returns.
import { describe, it, expect } from 'vitest';
import { dietReopen } from '../../src/lib/dietReopen.js';

const guests = [
  { id: 'a', name: 'Sam', rsvp: 'yes', diets: ['Vegetarian'] },
  { id: 'b', name: 'Kim', rsvp: 'yes', needs: 'shellfish allergy' },
];
const noted = { dietaryNoted: true, dietaryNotedTags: ['Vegetarian'] };

describe('dietReopen', () => {
  it('names the guest and the need, and says the step is open again', () => {
    const r = dietReopen({ guests, ...noted });
    expect(r).not.toBeNull();
    expect(r.title).toBe('Kim has a shellfish allergy.');
    expect(r.line).toBe('Dietary needs was done. It’s open again until you note this one.');
    expect(r.chips).toEqual([{ label: 'Vegetarian', isNew: false }, { label: 'Shellfish allergy', isNew: true }]);
  });
  it('says how many when two guests or two needs arrive', () => {
    const r = dietReopen({ guests: [...guests, { id: 'c', name: 'Lee', rsvp: 'yes', needs: 'nut allergy' }], ...noted });
    expect(r.title).toBe('2 new needs from replies.');
    expect(r.line).toBe('Dietary needs was done. It’s open again until you note these.');
  });
  it('says nothing when every reported need is noted, or when nothing was ever noted', () => {
    expect(dietReopen({ guests, dietaryNoted: true, dietaryNotedTags: ['Vegetarian', 'Shellfish'] })).toBeNull();
    expect(dietReopen({ guests: [{ id: 'b', name: 'Kim', rsvp: 'yes', needs: 'shellfish allergy' }] })).toBeNull();
  });
});
