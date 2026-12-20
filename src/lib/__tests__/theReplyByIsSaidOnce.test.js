// ─── "EACH COUNT SAID ONCE" (owner 12/18/2026): the reply-by day is printed by the Guests head, so "Your answers" leaves it out ───
// Made-up plan; nothing is sent.
import { replyByShown } from '../guestRows';
import { answersLine } from '../guestPath';

const EV = (over = {}) => ({ id: 'e1', guestMode: 'list', guestEstimate: 25, rsvpDeadline: '2026-12-25', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', guests: [], ...over });

describe('replyByShown', () => {
  test('the day shows while someone is still out and it has not passed', () => {
    expect(replyByShown(EV(), { pending: 11, passed: false, late: null })).toBe('2026-12-25');
  });
  test('it is blank when nobody is out, when the day passed, or when a late guest is the news', () => {
    expect(replyByShown(EV(), { pending: 0, passed: false })).toBe('');
    expect(replyByShown(EV(), { pending: 3, passed: true })).toBe('');
    expect(replyByShown(EV(), { pending: 3, passed: false, late: { count: 1 } })).toBe('');
  });
  test('no date on the plan is blank, and no argument does not throw', () => {
    expect(replyByShown(EV({ rsvpDeadline: '' }), { pending: 3 })).toBe('');
    expect(replyByShown(null)).toBe('');
  });
});

describe('answersLine skips what is said elsewhere', () => {
  test('without a skip it says the reply-by day; with replyBy skipped it does not, and the rest is untouched', () => {
    const ev = EV();
    const all = answersLine(ev);
    const some = answersLine(ev, ['replyBy']);
    expect(all).toMatch(/repl/i);
    expect(some).not.toMatch(/replies by/i);
    expect(some.length).toBeLessThan(all.length);
  });
});
