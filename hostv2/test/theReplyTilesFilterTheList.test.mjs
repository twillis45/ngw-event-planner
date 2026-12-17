import { describe, it, expect } from 'vitest';
import { FIND_FROM } from '../../src/lib/guestRows.js';
import { guestTally } from '../../src/lib/guestTally.js';
import { replyFilterApplies, filterGuestsByReply, replyFilterLine, REPLY_KEYS } from '../../src/lib/guestReplyFilter.js';

const mk = (n, rsvp, extra = {}) => ({ id: 'g' + n, name: 'Guest ' + n, rsvp, ...extra });
const roster = (spec) => { let n = 0; const out = []; for (const [rsvp, count] of spec) for (let i = 0; i < count; i++) out.push(mk(++n, rsvp)); return out; };

describe('the reply tiles are the reply filter', () => {
  it('filters only from FIND_FROM names; below that the tiles stay readouts', () => {
    expect(replyFilterApplies(FIND_FROM - 1)).toBe(false);
    expect(replyFilterApplies(FIND_FROM)).toBe(true);
  });
  it('the four keys are the four tiles, in the tile order', () => {
    expect(REPLY_KEYS).toEqual(['yes', 'maybe', 'pending', 'no']);
  });
  it('the list and the tile read the same guests: rows shown equal the tile for names', () => {
    const g = roster([['Yes', 7], ['Maybe', 3], ['', 10], ['No', 3], ['Pending', 2]]);
    const t = guestTally({ guests: g });
    expect(filterGuestsByReply(g, 'maybe')).toHaveLength(t.maybe);
    expect(filterGuestsByReply(g, 'no')).toHaveLength(t.cantMakeIt);
    expect(filterGuestsByReply(g, 'pending')).toHaveLength(t.notReplied);
    expect(filterGuestsByReply(g, 'yes')).toHaveLength(7);
  });
  it('no key, or an unknown key, shows everyone', () => {
    const g = roster([['Yes', 9]]);
    expect(filterGuestsByReply(g, null)).toHaveLength(9);
    expect(filterGuestsByReply(g, 'bogus')).toHaveLength(9);
  });
  it('says people vs names when plus-ones and kids make them differ, in host words', () => {
    const g = roster([['Yes', 9]]); g[0].plusOne = 'Pat'; g[1].kids = 1;
    expect(replyFilterLine(g, 'yes')).toBe('Showing the 9 who are coming. With plus-ones and kids, 11 people.');
    expect(replyFilterLine(roster([['', 4]]), 'pending')).toBe('Showing the 4 who haven’t replied.');
    expect(replyFilterLine(roster([['No', 1]]), 'no')).toBe('Showing the 1 who can’t make it.');
    expect(replyFilterLine(roster([['', 1]]), 'maybe')).toBe('Nobody has said maybe.');
  });
});
