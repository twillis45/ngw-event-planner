// F-R3-3 (audit R3): the calm hero said "Quiet until Dec 17. All quiet" over a Calendar reading "14 late". The calm gate counted
// late rows with its own rule (taskWindowClosed over event.timeline); every other surface reads the Calendar's items
// (calendarLate). One reader now: lateItems() is the list, calendarLate() its length, and the gate reads the same list.
import { test, expect } from 'vitest';
import fs from 'node:fs';
import { calendarLate, lateItems, queueLate, lateWhere } from '../src/neuMode.js';

const items = [
  { id: 'task-a', date: '2026-12-01', kind: 'task', label: 'Book the DJ', done: false, overdue: true },
  { id: 'task-b', date: '2026-12-02', kind: 'task', label: 'Order cake', done: true, overdue: false },
  { id: 'dep-v1', date: '2026-12-03', kind: 'deposit', label: 'Venue deposit', done: false, overdue: true },
  { id: 'day', date: '2026-12-01', kind: 'event', label: 'The day', done: false, overdue: false },
  { id: 'task-c', date: '2026-12-20', kind: 'task', label: 'Confirm times', done: false, overdue: false },
];

test('calendarLate is the length of lateItems, and both skip done rows, the event itself and rows not late', () => {
  expect(lateItems(items, '2026-12-14').map((i) => i.id)).toEqual(['task-a', 'dep-v1']);
  expect(calendarLate(items, '2026-12-14')).toBe(lateItems(items, '2026-12-14').length);
});
test('a row with no overdue flag falls back to its date, as calendarLate always did', () => {
  expect(calendarLate([{ id: 'x', date: '2026-12-01', kind: 'task', done: false }], '2026-12-14')).toBe(1);
});
test('queueLate counts the asks whose dueInDays is below zero', () => {
  expect(queueLate([{ dueInDays: -2 }, { dueInDays: 0 }, { dueInDays: null }, null, { dueInDays: -1 }])).toBe(2);
  expect(queueLate(undefined)).toBe(0);
});
test('the shell\'s calm gate reads the Calendar late list, not a second rule over event.timeline', () => {
  const src = fs.readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
  const gate = src.slice(src.indexOf('const calmVeto = calmVetoFor('), src.indexOf('const mayBeCalm = '));
  expect(gate).toMatch(/overdueCount:\s*lateRows\.length/);
  expect(src).not.toMatch(/const overdueShown = /);
  expect(src).not.toMatch(/queue\.filter\(\(a\) => a && a\.dueInDays != null && Number\(a\.dueInDays\) < 0\)/);
});

test('one reader of where the late count lives: the Calendar\'s rows, else the first late ask', () => {
  const ask = [{ dueInDays: -2 }];
  expect(lateWhere([items[0]], ask, {}, '2026-12-14')).toBe('tasks');
  expect(lateWhere([], ask, {}, '2026-12-14')).toBe('late-ask');
  expect(lateWhere([], [], {}, '2026-12-14')).toBe('tasks');
  const src = fs.readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
  expect(src.match(/lateWhere\(/g), 'the idle line and Today\'s session both read it').toHaveLength(2);
  expect(src).not.toMatch(/lateOpens\(/);
});
// Owner, 12/26/2026: steps alone open the checklist, calls alone Calls to make, anything else the Calendar, a mix of the two included.
test('late steps and calls together are in the Calendar, on neither list alone', () => {
  const row = (kind, id) => ({ id, date: '2026-12-01', kind, label: id, done: false, overdue: true });
  expect(lateWhere([row('task', 'a'), row('task', 'b')], [], {}, '2026-12-14')).toBe('tasks');
  expect(lateWhere([row('call', 'a'), row('call', 'b')], [], {}, '2026-12-14')).toBe('decisions');
  expect(lateWhere([row('task', 'a'), row('call', 'b')], [], {}, '2026-12-14')).toBe('late');
});
