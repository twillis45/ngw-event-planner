// Open seats = the planned count less the people already on the list (lib/guestTally openSeats), never the
// rows: one reply of five against a plan of five leaves none. A "no" frees its seat (owner, 12/28/2026:
// "yes open").
import { describe, it, expect } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { openSeats } from '@app/lib/guestTally';
import { GuestCounts, GuestRoom } from '../src/NeuGuests.jsx';
import { Headcount } from '@app/guestsKit/GuestsPage.jsx';

const five = (id, rsvp = 'Yes') => ({ id, name: 'Dana ' + id, rsvp, plusOne: '+2 (Sam + Jo)', kids: 2 });
const counts = (yes, pending = 0, no = 0) => ({ yes, maybe: 0, pending, no });
const rings = (html) => (html.match(/neu-g-seat"/g) || []).length;
const room = (guests, planned, more = {}) => renderToStaticMarkup(h(GuestRoom, {
  guests, planned, showReplies: true, openGuest: () => {}, find: '', reply: null, row: () => null, helpOn: false, others: 0, adding: null, ...more,
}));
const header = (guests, planned, c, more = {}) => renderToStaticMarkup(h(GuestCounts, {
  ev: { guests }, ps: {}, planned, named: guests.length, counts: c, showReplies: true, onList: false, late: null, inPair: false, selecting: false, ...more,
}));

describe('open seats count people', () => {
  it('one definition', () => {
    expect(openSeats(5, [five('a')])).toBe(0);
    expect(openSeats(12, [five('a')])).toBe(7);
    expect(openSeats(12, [five('a'), five('b', 'No')])).toBe(7); // a declined row holds no seat
    expect(openSeats(0, [five('a')])).toBe(0);
  });

  it('the empty rings', () => {
    expect(rings(room([five('a')], 5))).toBe(0);
    expect(rings(room([five('a'), five('b'), five('c')], 15))).toBe(0);
    expect(room([five('a'), five('b'), five('c')], 15)).not.toContain('seats open');
    expect(rings(room([five('a')], 8))).toBe(3);
    expect(rings(room([five('a')], 8, { adding: [{ name: 'Lee', plusOne: 'Kim' }] }))).toBe(1);
  });

  it('the count header, the wide pair line and add-names', () => {
    for (const more of [{ showReplies: false }, { onList: true }]) {
      expect(header([five('a')], 5, counts(5), more)).not.toContain('open seat');
      expect(header([five('a')], 8, counts(5), more)).toContain('3 open seats');
    }
    expect(header([five('a', '')], 5, counts(0, 1), { inPair: true })).not.toContain('open');
    expect(header([five('a')], 8, counts(5), { onList: true, adding: [{ name: 'Lee', plusOne: 'Kim' }] })).toContain('1 open seat');
  });

  it('the old bar has no false open part', () => {
    const bar = (guests, of, c) => renderToStaticMarkup(h(Headcount, { counts: c, of, guests }));
    const none = bar([five('a', '')], 5, counts(0, 1));
    expect(none).not.toContain('class="open"');
    expect(none).toContain('0 of 5 seats filled');
    expect(bar([five('a')], 8, counts(5))).toContain('class="open"');
  });
});
