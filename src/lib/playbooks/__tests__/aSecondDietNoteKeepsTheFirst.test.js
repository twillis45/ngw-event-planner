// A second diet or allergy must not replace the first. The Calls to make row is
// what the host shell writes through, so the row itself has to read as multi:
// it carries no `options` for decisionType.js to derive that from.
import { playbookDecisionBoard } from '..';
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
