// SENDING'S DOORS OPEN THE KIT (Wave 2 group D; owner-approved renders 12/1/2026,
// https://claude.ai/artifact/NpDqdjhkM4MaCG6Gt2G366). Behind ?parts=new the old
// invite sheets — the design, the check before it goes out, and "What went out" —
// open the Guests kit's own pages, the one home for each (no duplicate surfaces).
// Without the flag, or with the old Guests sheet (?guests=old), nothing changes.
import { describe, it, expect } from 'vitest';
import { kitPageForSheet, kitSheetForDoor } from '../src/sendingDoors.js';

const on = { guestsKitOn: true, partsNew: true, peopleMode: false };

describe('the sending doors', () => {
  it('open the kit page that owns each one, behind ?parts=new', () => {
    expect(kitPageForSheet({ kind: 'invite-design', from: { kind: 'meaning' } }, on)).toBe('invite-design');
    expect(kitPageForSheet({ kind: 'invite-check', title: 'Your invite', opts: {} }, on)).toBe('invite');
    expect(kitPageForSheet({ kind: 'invite-sent' }, on)).toBe('invite');
  });
  it('"What went out" opens Your invite with its sheet up', () => {
    expect(kitSheetForDoor({ kind: 'invite-sent' })).toBe('sent');
    expect(kitSheetForDoor({ kind: 'invite-check' })).toBe(null);
    expect(kitSheetForDoor(null)).toBe(null);
  });
  it('leave the old sheets alone without the flag, or with the old Guests sheet', () => {
    for (const kind of ['invite-design', 'invite-check', 'invite-sent']) {
      expect(kitPageForSheet({ kind }, { ...on, partsNew: false })).toBe(null);
      expect(kitPageForSheet({ kind }, { ...on, guestsKitOn: false })).toBe(null);
    }
  });
  it('keep what the kit already owned', () => {
    expect(kitPageForSheet({ kind: 'guests-kit', page: 'updates' }, on)).toBe('updates');
    expect(kitPageForSheet({ kind: 'guests' }, on)).toBe('guests');
    expect(kitPageForSheet({ kind: 'guests', focus: 'invites' }, on)).toBe(null);
    expect(kitPageForSheet({ kind: 'guests' }, { ...on, peopleMode: true })).toBe(null);
    expect(kitPageForSheet({ kind: 'vendors' }, on)).toBe(null);
    expect(kitPageForSheet(null, on)).toBe(null);
  });
  it('a sheet the kit opened one tap down (legacy) stays the old sheet', () => {
    expect(kitPageForSheet({ kind: 'invite-design', legacy: true }, on)).toBe(null);
  });
});
