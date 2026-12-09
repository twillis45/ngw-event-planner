// THE MONTH'S DAYS SHOW THEIR DOTS (owner, 11/29/2026: the calendar renders
// approved, "what the dots mean" answered). A day in Month shows one dot per
// open thing due, up to three, then "+N". Amber means late, and a late one is
// never the one hidden in +N. Done and "sent" rows make no dot. A day names
// no items at any width, the iPad included: the picked day is listed in full
// under the month (owner, 12/6/2026, option C). Made-up items.
import { monthDayMarks, moreMarkWords } from '../planCalendar';

const it = (id, kind, over = {}) => ({ id, kind, date: '2026-12-07', label: id, done: false, overdue: false, ...over });

test('one dot per thing due, up to three, then +N', () => {
  const m = monthDayMarks([it('a', 'task'), it('b', 'vendor'), it('c', 'money'), it('d', 'task'), it('e', 'send')]);
  expect(m.dots).toHaveLength(3);
  expect(m.more).toBe(2);
  expect(m.count).toBe(5);
});

test('late comes first and stays visible, in amber', () => {
  const m = monthDayMarks([it('a', 'task'), it('b', 'task'), it('c', 'task'), it('late', 'task', { overdue: true })]);
  expect(m.dots[0]).toEqual({ kind: 'task', late: true });
  expect(m.dots.filter((d) => d.late)).toHaveLength(1);
  expect(m.late).toBe(true);
  expect(m).not.toHaveProperty('names');
});

test('done and sent make no dot; the event day is marked, not counted as a dot', () => {
  const m = monthDayMarks([it('ev', 'event'), it('a', 'task', { done: true }), it('s', 'sent'), it('b', 'task')]);
  expect(m.event).toBe(true);
  expect(m.dots).toEqual([{ kind: 'task', late: false }]);
  expect(m.more).toBe(0);
  expect(m.count).toBe(1);
  expect(m).not.toHaveProperty('names');
});

test('an empty day has nothing', () => {
  expect(monthDayMarks([])).toEqual({ dots: [], more: 0, count: 0, late: false, event: false });
});

// The +N is never wider than two characters, so it fits a phone's cell (owner, 12/8/2026).
test('the +N reads +1 to +9, then 9+', () => {
  expect([1, 4, 9].map(moreMarkWords)).toEqual(['+1', '+4', '+9']);
  expect([10, 11, 40].map(moreMarkWords)).toEqual(['9+', '9+', '9+']);
  expect(moreMarkWords(0)).toBe('+0');
});
