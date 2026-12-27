// "LOCK 20 IN" CLOSES "CONFIRM 20 GUESTS" (owner bug, 12/27/2026, Android: the
// tap did nothing). The tap wrote guestCount and said "locked in", and the call
// stayed open: a count call with no options ("Confirm guest count", Birthday and
// Graduation) had nothing that could answer it. The class, over every playbook:
// each call whose editor is the headcount stepper leaves the open board on the
// stepper's lock write.
import { playbookDecisionBoard, ALL_PLAYBOOKS } from '../playbooks';
import { editorKindFor } from '../heroEditor';
import { lockHeadcountEdit } from '../guestEdits';

const plan = (type) => ({ id: 'e', type, date: '2027-03-27', guestMode: 'count', guestEstimate: 20, guestCountSource: 'host' });
const openStepperCalls = (ev) => playbookDecisionBoard(ev).open.filter((r) => editorKindFor(r, ev) === 'guests');

const CALLS = ALL_PLAYBOOKS.flatMap((pb) => openStepperCalls(plan(pb.type)).map((r) => [pb.type, r.id]));

test('some playbook asks for the count with the stepper (the sweep is not empty)', () => {
  expect(CALLS).toContainEqual(['Birthday', 'headcount']);
});

test.each(CALLS)('%s: the %s call closes on the lock, and reads as settled', (type, id) => {
  const ev = plan(type);
  const after = { ...ev, ...lockHeadcountEdit(20).patch };
  const board = playbookDecisionBoard(after);
  expect(board.open.map((r) => r.id)).not.toContain(id);
  expect(board.locked.map((r) => r.id)).toContain(id);
});

test('a number she has not locked leaves the call open to confirm', () => {
  expect(openStepperCalls(plan('Birthday')).map((r) => r.label)).toContain('Confirm 20 guests');
});
