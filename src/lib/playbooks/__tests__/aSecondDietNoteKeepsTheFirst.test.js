// A second diet or allergy must not replace the first. The Calls to make row is
// what the host shell writes through, so the row itself has to read as multi:
// it carries no `options` for decisionType.js to derive that from.
import { playbookDecisionBoard, playbookDecisionOptions, playbookFoodPlan, playbookMilestones, playbookRisks } from '..';
import { settleChoicePatch } from '../../choiceProvenance';
import { answerList, isMultiDecision } from '../../decisionType';

const AS_OF = '2027-01-02';

it.each(['Dinner Party', 'Crab Feast', 'Bridal Shower', 'Baby Shower'])(
  '%s: the dietary row keeps the first note when a second is tapped',
  (type) => {
    const event = { id: 'e', type, date: '2027-01-20', guestCount: 12, foodChoices: { dietary: 'Vegetarian' } };
    const board = playbookDecisionBoard(event, AS_OF);
    const row = [...board.locked, ...board.open, ...board.deferred].find((r) => r.id === 'dietary');
    expect(row).toBeDefined();
    expect(isMultiDecision(row)).toBe(true);
    const patch = settleChoicePatch(event, row.id, 'Nut allergy', 'host', row);
    expect(answerList(patch.foodChoices.dietary)).toEqual(['Vegetarian', 'Nut allergy']);
  },
);

// Baby Shower's list has no default: a pre-picked "Pregnancy-safe" read as the
// host's answer. The pregnancy guidance never came from that default, so it has
// to stand on an event where nobody has answered, and beside an allergy.
it.each([['nothing answered', {}], ['a nut allergy noted', { dietary: ['Nut allergy'] }]])(
  'Baby Shower keeps its pregnancy-safe guidance with %s',
  (_name, foodChoices) => {
    const event = { id: 'e', type: 'Baby Shower', date: '2027-01-20', guestMode: 'count', guestCount: 12, foodChoices };
    const risk = playbookRisks(event).items.find((r) => r.trigger === 'Menu not screened for pregnancy-safe foods');
    expect(risk.severity).toBe('critical');
    expect(risk.mitigation).toMatch(/raw fish.*unpasteurized cheese.*deli meats.*high-mercury/i);
    expect(playbookMilestones(event, AS_OF).some((m) => /pregnancy-safe/.test(m.name))).toBe(true);
    const opts = playbookDecisionOptions(event, 'dietary');
    expect(opts.why).toMatch(/guest of honor is pregnant/);
    expect(opts.options).toContain('Pregnancy-safe (no raw/soft cheese/high-mercury)');
    expect(opts.chosen).toEqual(foodChoices.dietary || null);
  },
);

// The Food page writes through the food plan's own rows, built apart from the
// Calls rows. A saved answer is a string on older events and a list on newer.
it.each(['Dinner Party', 'Crab Feast', 'Bridal Shower', 'Baby Shower'].flatMap((type) => [
  [type, 'a saved string', 'Vegetarian', ['Vegetarian', 'Nut allergy']],
  [type, 'a saved list', ['Vegetarian', 'Gluten-free'], ['Vegetarian', 'Gluten-free', 'Nut allergy']],
]))('%s: the food plan row adds to %s', (type, _name, dietary, after) => {
  const event = { id: 'e', type, date: '2027-01-20', guestMode: 'count', guestCount: 12, foodChoices: { dietary } };
  const row = playbookFoodPlan(event).choices.find((c) => c.id === 'dietary');
  expect(row).toBeDefined();
  expect(isMultiDecision(row)).toBe(true);
  const patch = settleChoicePatch(event, row.id, 'Nut allergy', 'host', row);
  expect(answerList(patch.foodChoices.dietary)).toEqual(after);
});
