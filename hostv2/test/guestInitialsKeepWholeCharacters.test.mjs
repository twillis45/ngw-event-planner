// A guest token's initials are whole characters: an emoji first name was cut to a lone surrogate (a broken glyph) on every Guests and Seats token.
import { describe, it, expect } from 'vitest';
import { initials } from '../src/NeuGuests.jsx';
describe('initials', () => {
  it('keeps an emoji whole', () => { const s = initials('😀 Party'); expect(s).toBe('😀P'); expect([...s].length).toBe(2); });
  it('still reads ordinary names', () => { expect(initials('Ana Cole')).toBe('AC'); expect(initials('  ')).toBe(''); expect(initials('Åsa Öberg')).toBe('ÅÖ'); });
});
