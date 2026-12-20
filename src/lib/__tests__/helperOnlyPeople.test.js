// ─── HELPER-ONLY PEOPLE (owner 12/19/2026) ──────────────────────────────────────────────────────────────────────────────────
// A person who only helps (a typed owner on a task or dish, no guest record) is listed on Guests as "Helping, not on the list".
// They are read from the ONE helper reader and are never a guest: nothing that counts guests may see them.
import { helperOnlyPeople, guestHelperRolesMap } from '../helperResponsibility';
import { guestCountFor } from '../guestCountFor';
import { partyTotals, turnoutLine, notToldYet, lateInvite } from '../guestRows';
import { buildVendorBriefPayload } from '../vendorBrief';

const ev = (over = {}) => ({
  id: 'ho1', name: 'Cookout', type: 'Cookout', date: '2026-08-01', guestMode: 'list', guestEstimate: 6, venueKind: 'home',
  guests: [
    { id: 'g1', name: 'Dana Ortiz', rsvp: 'Yes' },
    { id: 'g2', name: 'Marcus Bell', rsvp: 'Maybe' },
  ],
  timeline: [
    { id: 't1', task: 'Set up the tables', owner: 'Dana Ortiz' },
    { id: 't2', task: 'Cleanup crew', owner: 'Sam Whitfield' },
    { id: 't3', task: 'Drinks and ice', owner: 'sam whitfield' },
  ],
  vendors: [],
  ...over,
});

describe('helperOnlyPeople', () => {
  test('a helper with no guest record is one person with every job; a helper who is a guest is not listed', () => {
    const out = helperOnlyPeople(ev());
    expect(out).toHaveLength(1);
    expect(out[0].name).toBe('Sam Whitfield');
    expect(out[0].roles.map((r) => r.label).sort()).toEqual(['Cleanup crew', 'Drinks and ice']);
    expect(typeof out[0].key).toBe('string');
    expect(out[0].key).toBeTruthy();
  });
  test('the host is never a helper-only person; neither is a word for the host', () => {
    const e = ev({ hostName: 'Casey Morgan', timeline: [{ id: 't1', task: 'Grill', owner: 'Casey Morgan' }, { id: 't2', task: 'Chairs', owner: 'me' }] });
    expect(helperOnlyPeople(e)).toEqual([]);
  });
  test('a paid vendor is not a helper; an informal one with no guest record is', () => {
    const e = ev({ timeline: [], vendors: [{ id: 'v1', name: 'Lone Star Catering', category: 'Catering' }, { id: 'v2', name: 'Vida Haynes (day-of helper)', category: 'Helper', isInformal: true }] });
    const out = helperOnlyPeople(e);
    expect(out.map((p) => p.name)).toEqual(['Vida Haynes (day-of helper)']);
  });
  test('no helpers, no event, a malformed event: an empty list, never a throw', () => {
    expect(helperOnlyPeople(ev({ timeline: [] }))).toEqual([]);
    expect(helperOnlyPeople(null)).toEqual([]);
    expect(helperOnlyPeople({ guests: 'x', timeline: 5 })).toEqual([]);
  });
  test('it reads and never writes: event.guests is the same array with the same people', () => {
    const e = ev(); const before = JSON.stringify(e); const guests = e.guests;
    helperOnlyPeople(e);
    expect(e.guests).toBe(guests);
    expect(JSON.stringify(e)).toBe(before);
  });
  test('the guest map never holds them (a guest id is the only key)', () => {
    const map = guestHelperRolesMap(ev());
    expect([...map.keys()]).toEqual(['g1']);
  });
});

describe('a helper-only person is in no count', () => {
  const withHelper = ev();
  const without = ev({ timeline: [{ id: 't1', task: 'Set up the tables', owner: 'Dana Ortiz' }] });
  test('headcount, party totals, reply lines and the late-invite read are the same with and without them', () => {
    expect(guestCountFor(withHelper)).toEqual(guestCountFor(without));
    expect(partyTotals(withHelper.guests)).toEqual(partyTotals(without.guests));
    expect(turnoutLine(withHelper)).toEqual(turnoutLine(without));
    expect(notToldYet(withHelper)).toEqual(notToldYet(without));
    expect(lateInvite({ ...withHelper, invitesSentAt: '2026-07-01T00:00:00Z' })).toEqual(lateInvite({ ...without, invitesSentAt: '2026-07-01T00:00:00Z' }));
  });
  test('the vendor brief never carries a helper name', () => {
    const p = JSON.stringify(buildVendorBriefPayload({ event: withHelper, vendor: { id: 'v1', name: 'Lone Star Catering', category: 'Catering' } }) || {});
    expect(p).not.toMatch(/Sam Whitfield/);
  });
});
