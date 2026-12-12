import { describe, it, expect } from 'vitest';
import { sectionGroups, rowVoice } from '../../src/lib/sectionDirectory.js';

const rows = (type) => Object.fromEntries(sectionGroups({ event: { type, date: '2027-01-15', endDate: '2027-01-20' } })[0].rows.map((r) => [r.k, r.label]));

describe('plan rows speak the workflow (owner 12/12/2026)', () => {
  it('a couples trip books and goes, it does not hire or seat', () => {
    const r = rows('Couples Trip');
    expect(r.venue).toBe('Where you’re going');
    expect(r.vendors).toBe('Bookings');
    expect(r.guests).toBe('Who’s going');
    expect(r.seating).toBeUndefined();
  });
  it('a group trip reads the same', () => {
    expect(rows('Group Trip').vendors).toBe('Bookings');
  });
  it('a cookout keeps its own names and its seating chart', () => {
    const r = rows('Cookout');
    expect(r.venue).toBe('Venue');
    expect(r.vendors).toBe('People you’re hiring');
    expect(r.seating).toBe('Who sits where');
    expect(rowVoice({ type: 'Cookout' }, 'vendors')).toBeNull();
  });
});
