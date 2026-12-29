// ONE REPLY ADDS AT MOST 20 TO THE PUBLIC NUMBER (review, 12/28/2026). The server
// caps what a reply adds to goingPeople (backend/app/going_count.py); the invite
// takes her own party out by the same rule. These are the server test's cases.
import { describe, it, expect } from 'vitest';
import { publicParty } from '../../src/lib/publicParty.js';

describe('her own party, as the public number holds it', () => {
  it.each([
    ['703-555-0142', 0, 2],
    ['+99999999', 0, 2],
    ['+3', 0, 4],
    ['', 500, 20],
    ['+20', 500, 20],
    ['Pat', 2, 4],
  ])('plus-one %j with %i kids is %i', (plusOne, kids, people) => {
    expect(publicParty({ plusOne, kids })).toBe(people);
  });
});
