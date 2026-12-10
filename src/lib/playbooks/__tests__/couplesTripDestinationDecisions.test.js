// ─── A COUPLES TRIP ASKS NO GROUP-WORDED DESTINATION CALLS (owner 12/10/2026) ──
// The destination steps written for a group carry `forGroup` and a pair plan
// (`meta.audience: 'pair'`) does not get them. The destination DECISIONS had no
// such tag, so a Couples Trip on a destination still asked "How are guests
// staying?" (room-block options), "How many guests are traveling in?", "Are you
// providing group transport?", "Any guests with heart or lung conditions?" and,
// with kids, "Childcare during the event?". All five are group wording: dropped
// for a pair plan by the same tag, read by the same filter. Group Trip, and every
// other type, is untouched.
import { injectedDecisionsFor, playbookDecisionBoard, playbookChecklist, playbookPacing, getPlaybook } from '../index';

const NOW = new Date('2026-12-10T12:00:00');
const GROUP_CALLS = ['dest_lodging', 'dest_travelmix', 'dest_transport', 'dest_health', 'dest_childcare'];
const trip = (type, extra = {}) => ({
  id: 'e1', type, name: 'Our trip', date: '2027-06-10', endDate: '2027-06-14', guestMode: 'count',
  guestCount: 2, guestEstimate: 2, isDestination: true, venueCity: 'Napa, CA', foodChoices: {}, kidsCount: 1, ...extra,
});
const injectedIds = (e) => injectedDecisionsFor(e, getPlaybook(e.type)).map((d) => d.id);
const taskIds = (e) => (playbookChecklist(e, NOW) || []).map((r) => String(r.id).replace(/^pbt-e1-/, ''));

describe('a destination Couples Trip', () => {
  test('is asked none of the five group-worded destination calls, kids or not', () => {
    GROUP_CALLS.forEach((id) => expect(injectedIds(trip('Couples Trip'))).not.toContain(id));
    GROUP_CALLS.forEach((id) => expect(injectedIds(trip('Couples Trip', { kidsCount: 0 }))).not.toContain(id));
  });
  test('the decision board shows none of them either', () => {
    const json = JSON.stringify(playbookDecisionBoard(trip('Couples Trip'), NOW));
    GROUP_CALLS.forEach((id) => expect(json).not.toContain(`"${id}"`));
  });
  test('keeps the ground-transport step, with no gate left on the dropped transport call', () => {
    expect(taskIds(trip('Couples Trip'))).toContain('dest_t_transport');
    // a stale answer from before the plan was a pair plan cannot hide a step whose question is gone
    expect(taskIds(trip('Couples Trip', { foodChoices: { dest_transport: 'No, guests self-manage' } }))).toContain('dest_t_transport');
  });
});

describe('the pacing template reads the health call only when it is asked', () => {
  // choiceShown treats an absent pick as "unanswered, show it", and the dropped
  // call has no default to fall back on: without a guard the destination days
  // told a couple "you said some guests have heart or lung conditions".
  const text = (e) => JSON.stringify(playbookPacing(e));
  test('a couple who was never asked is not told they said it', () => {
    expect(text(trip('Couples Trip'))).not.toMatch(/heart or lung/);
    expect(text(trip('Couples Trip', { foodChoices: { dest_health: 'Yes' } }))).not.toMatch(/heart or lung/);
  });
  test('a group that answered Yes still gets the line, and one that did not answer does not', () => {
    expect(text(trip('Group Trip', { guestCount: 8, foodChoices: { dest_health: 'Yes' } }))).toMatch(/heart or lung/);
    expect(text(trip('Group Trip', { guestCount: 8 }))).not.toMatch(/heart or lung/);
  });
});

describe('Group Trip keeps every one of them', () => {
  test('the five calls are still asked (the childcare call when kids are coming)', () => {
    const ids = injectedIds(trip('Group Trip', { guestCount: 8, guestEstimate: 8 }));
    GROUP_CALLS.forEach((id) => expect(ids).toContain(id));
  });
});
