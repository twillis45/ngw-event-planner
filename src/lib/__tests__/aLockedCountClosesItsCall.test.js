// "LOCK 20 IN" CLOSES "CONFIRM 20 GUESTS" (owner bug, 12/27/2026, Android: the
// tap did nothing). The tap wrote guestCount and said "locked in", and the call
// stayed open: a count call with no options ("Confirm guest count", Birthday and
// Graduation) had nothing that could answer it. The class, over every playbook:
// each call whose editor is the headcount stepper leaves the open board on the
// stepper's lock write.
import { playbookDecisionBoard, ALL_PLAYBOOKS } from '../playbooks';
import { editorKindFor } from '../heroEditor';
import { lockHeadcountEdit, modeEdit } from '../guestEdits';
import { nudgeRecipients } from '../replyNudge';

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
});

// ONE SETTLED ROW SAYS THE COUNT (review F3): "Headcount" and "Confirm guest count" read "20 guests" one above the other. The row
// that stays is the call's own, with the stepper, so the number can still be changed.
test.each(CALLS)('%s: after the lock one settled row says the count, and it has the stepper', (type) => {
  for (const [n, words] of [[20, '20 guests'], [1, '1 guest']]) {
    const after = { ...plan(type), ...lockHeadcountEdit(n).patch };
    const rows = playbookDecisionBoard(after).locked.filter((r) => /^\d+ guests?$/.test(r.because));
    expect(rows.map((r) => [r.because, editorKindFor(r, after)])).toEqual([[words, 'guests']]);
  }
});

// A LIST SWITCH RELEASES THE LOCK (review F1): a locked plan read as "by headcount" after "Start a guest list", and nobody was nudged.
test('lock, then a guest list: the quiet guests are still nudged', () => {
  const guests = ['a', 'b', 'c'].map((id) => ({ id, name: id, email: `${id}@example.invalid` }));
  const listed = { ...plan('Birthday'), ...lockHeadcountEdit(3).patch, ...modeEdit('list').patch, guests, invitesSentAt: '2027-01-02T12:00:00.000Z' };
  const r = nudgeRecipients(listed, new Date('2027-02-01T12:00:00.000Z'));
  expect(r.invited).toBe(3);
});

test('a number she has not locked leaves the call open to confirm', () => {
  expect(openStepperCalls(plan('Birthday')).map((r) => r.label)).toContain('Confirm 20 guests');
});
