// A COUNT IS "LOCKED" ONLY WHEN SHE LOCKED IT (found 11/28/2026 auditing the
// kit as the default Guests door). The kit read "locked" from guestMode 'count',
// which is also how a host who simply goes by headcount is stored, so a plan for
// 40 that was never locked read "Locked at 40", and the path showed The count as
// done. Locking now says so on the plan (guestCountLocked, the field the engine's
// turnout band already reads); reopening clears it. A
// plan locked before that flag existed reads "Planning for N", which is true.
import { guestPathState, guestPath } from '../guestPath';
import { lockCountEdit, reopenCountEdit, countEdit } from '../guestEdits';

const headcount = { guestMode: 'count', guestCount: 40, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-01-01', guests: [] };
const NOW = new Date(2026, 10, 28, 12);
const countStep = (ev) => guestPath(guestPathState(ev, { now: NOW })).steps.find((s) => s.k === 'count');

test('a headcount plan she never locked is not locked', () => {
  expect(guestPathState(headcount, { now: NOW }).locked).toBe(0);
  expect(countStep(headcount).val).not.toMatch(/Locked/);
  expect(countStep(headcount).state).not.toBe('done');
});

test('setting the planned number is not locking it', () => {
  const ev = { ...headcount, ...countEdit(headcount, 50).patch };
  expect(guestPathState(ev, { now: NOW }).locked).toBe(0);
});

test('locking says so, and the path reads Locked at N', () => {
  const ev = { ...headcount, ...lockCountEdit(38, 'yes').patch };
  expect(guestPathState(ev, { now: NOW }).locked).toBe(38);
  expect(countStep(ev)).toMatchObject({ val: 'Locked at 38', state: 'done' });
});

test('reopening clears the lock', () => {
  const locked = { ...headcount, ...lockCountEdit(38, 'yes').patch };
  const ev = { ...locked, ...reopenCountEdit().patch };
  expect(guestPathState(ev, { now: NOW }).locked).toBe(0);
});
