// H6 (audit batch 9): no "haven't said" before the invites go out; after, it counts only people invited.
import { describe, it, expect } from 'vitest';
import { guestsAsked } from '../../src/lib/invitesOut';
import { sectionDirectory } from '../../src/lib/sectionDirectory';
import { foodPathState } from '../../src/lib/partPaths';

const guests = [{ id: 'g1', name: 'A', email: 'a@example.com' }, { id: 'g2', name: 'B', email: 'b@example.com' }, { id: 'g3', name: 'C', rsvp: 'No' }];
const noReplies = guests.filter((g) => !g.rsvp);
const plan = (more) => ({ id: 'x', type: 'Wedding', date: '2027-06-03', guests, timeline: [], ...more });

describe('who was asked', () => {
  it('nobody before the invite goes out', () => {
    expect(guestsAsked(plan({ guests: noReplies }))).toEqual([]);
  });
  // lib/invitesOut, the app's one reader (owner OK 12/3/2026): an answer proves an invite reached them.
  it('one early reply, and no marked send, counts as the invite being out', () => {
    expect(guestsAsked(plan()).map((g) => g.id)).toEqual(['g1', 'g2']);
  });
  it('after a marked send, everyone who may still come; a No is not waited on', () => {
    expect(guestsAsked(plan({ invitesSentAt: '2027-01-01' })).map((g) => g.id)).toEqual(['g1', 'g2']);
  });
  it('a guest added after the send, with no invite and no reply, is not counted', () => {
    const late = { id: 'g4', name: 'D', email: 'd@example.com', contactAddedAt: '2027-01-02' };
    expect(guestsAsked(plan({ invitesSentAt: '2027-01-01', guests: [...guests, late] })).map((g) => g.id)).toEqual(['g1', 'g2']);
  });
});

describe('the food page’s diet line', () => {
  it('says no one is silent until they were asked', () => {
    expect(foodPathState(plan({ guests: noReplies }), null).dietSilent).toBe(0);
    expect(foodPathState(plan({ invitesSentAt: '2027-01-01' }), null).dietSilent).toBe(2);
  });
});
