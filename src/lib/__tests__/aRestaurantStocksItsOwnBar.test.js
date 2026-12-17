// ─── A RESTAURANT STOCKS ITS OWN BAR ─────────────────────────────────────────
// NYE-25 walkthrough triage (12/16/2026), WP-3: "Ice or drinks run out before the
// end" is the host's risk when the host stocks the bar. In a restaurant's or a
// hotel's room the house does, so the shared risk follows the same fact the
// cleanup and running-late risks already follow (the place's kind, from
// venueFor().placeKind, or the host's own answer to the plan's venue call).
import { sharedCommonRisksFor } from '../playbooks/sharedCommon';
import { playbookRisks } from '../playbooks';

const ids = (ev) => ((playbookRisks(ev) || {}).items || []).map((r) => r.id);
const food = { recordKind: 'host_event', type: 'Dinner Party', guestCount: 12, guests: 12, date: '2027-03-12', startTime: '18:00' };

describe('the shared ice risk', () => {
  test('is attached when the host stocks the bar, not when the house does', () => {
    expect(sharedCommonRisksFor({ food: true }, [], 3).map((r) => r.topic)).toContain('ice');
    expect(sharedCommonRisksFor({ food: true, venueRunsTheRoom: true }, [], 3).map((r) => r.topic)).not.toContain('ice');
  });
});

describe('the plan reads the place once', () => {
  test('a dinner at home keeps ice, in a restaurant it goes', () => {
    expect(ids({ ...food, venue: 'Home', venueKind: 'home', venueCity: 'Alexandria', venueState: 'VA' })).toContain('r_common_ice');
    expect(ids({ ...food, venue: 'Harbor Grill, Birch Room, 110 King St, Alexandria, VA', venueKind: 'venue' })).not.toContain('r_common_ice');
    expect(ids({ ...food, venue: 'The Graduate Hotel', venueKind: 'venue' })).not.toContain('r_common_ice');
  });
  test('a rented hall keeps ice: the host still stocks it', () => {
    expect(ids({ ...food, venue: 'Elks Lodge Ballroom', venueKind: 'venue' })).toContain('r_common_ice');
  });
});

describe('the host answering the venue call with no place named', () => {
  const retire = { recordKind: 'host_event', type: 'Retirement Party', guestCount: 30, guests: 30, date: '2027-03-12', startTime: '18:00' };
  test('a retirement plan that only DEFAULTS to a restaurant room keeps its cleanup risk', () => {
    expect(ids(retire)).toContain('r_common_cleanup');
  });
  test('answered, the room runs itself: no cleanup, no ice', () => {
    const answered = { ...retire, foodChoices: { venue: 'Restaurant private room' } };
    expect(ids(answered)).not.toContain('r_common_cleanup');
    expect(ids(answered)).not.toContain('r_common_ice');
  });
});
