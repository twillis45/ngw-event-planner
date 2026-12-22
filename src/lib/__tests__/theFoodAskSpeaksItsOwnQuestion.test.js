// "Decide the menu." headlined food asks that are not about the menu — the
// bartender, the grill master, the Super Bowl (audit 2 lane A P2-1). The food
// cue's headline is the question its panel shows. The generic cook / cater /
// potluck trio declares its own ("Who’s making the food?", owner-approved
// 12/22/2026); the restaurant variant of phase:food has none.
import { foodPanelQuestion, foodDecisionND } from '../decisionND';
import { playbookDecisionBoard } from '../playbooks';

const opts = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];

describe('the food panel names its own question', () => {
  test('a call with an authored ask is asked by it', () => {
    expect(foodPanelQuestion({ id: 'grill_master', options: opts, ask: 'Who runs the grill?' })).toBe('Who runs the grill?');
  });
  test('a call with only a label is asked as its question', () => {
    expect(foodPanelQuestion({ id: 'help', options: opts, label: 'Hire a bartender or cleaner' })).toBe('Hire a bartender or cleaner?');
  });
  test('the generic cook / cater / potluck trio asks who is making the food', () => {
    // CONTRACT CHANGE (12/22/2026): the trio used to have no question (null) and fell back to the
    // title ladder's "Decide the menu."; it now declares its own, read by every consumer from here.
    const ev = { id: 't', type: 'Dinner Party', date: '2027-02-01', guestMode: 'count', guestCount: 12, venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX' };
    const nd = foodDecisionND(ev, 12, [], null);
    expect(nd.id).toBe('phase:food');
    expect(nd.options.length).toBeGreaterThan(1);
    expect(foodPanelQuestion(nd)).toBe('Who’s making the food?');
  });
  test('the restaurant variant of phase:food (one option, the place serves it) has no question', () => {
    const ev = { id: 'r', type: 'Client Dinner', date: '2027-02-01', guestMode: 'count', guestCount: 6, venue: 'Harbor Grill', venueKind: 'restaurant', venueCity: 'Austin, TX' };
    const nd = foodDecisionND(ev, 6, [], null);
    expect(nd.id).toBe('phase:food');
    expect(nd.options).toHaveLength(1);
    expect(foodPanelQuestion(nd)).toBeNull();
  });
  test('an answered call has none', () => {
    expect(foodPanelQuestion({ id: 'phase:food', options: opts, ask: 'Who’s making the food?', selected: 'a' })).toBeNull();
    expect(foodPanelQuestion({ id: 'help', options: opts, ask: 'Who helps?', selected: 'a' })).toBeNull();
  });
  test('The Cookout’s food panel asks who runs the grill', () => {
    const ev = { id: 'c', type: 'The Cookout', date: '2027-02-01', guestMode: 'count', guestCount: 12, venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX' };
    const b = playbookDecisionBoard(ev, new Date('2026-11-22T12:00:00'));
    const q = foodPanelQuestion(foodDecisionND(ev, 12, [...(b.open || []), ...(b.locked || [])], null));
    expect(q).toBeTruthy();
    expect(q).not.toMatch(/menu/i);
  });
});
